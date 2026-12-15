// Client of the xComfort Bridge: opens the encrypted session (see protocol.js),
// keeps it alive with a backoff reconnection, and surfaces these events:
//   'status'  (connected: boolean)
//   'devices' (devices[])        full snapshot, on every (re)connection
//   'update'  (partialDevice[])  incremental state changes
//   'error'   (Error)            handshake failure (a retry follows)
// and two commands: switchDevice(id, on) and dimDevice(id, percent).

import { EventEmitter } from 'node:events';
import { randomBytes } from 'node:crypto';
import {
  CLIENT,
  MESSAGES,
  decryptMessage,
  encryptMessage,
  encryptSecret,
  hashPassword,
} from './protocol.js';
import { parseSnapshot, parseUpdate } from './model.js';

const STEP_TIMEOUT_MS = 10_000;
const MAX_BACKOFF_MS = 60_000;
const CLEAR_STEPS = ['start', 'confirm', 'key'];

export class Bridge extends EventEmitter {
  constructor({ host, authKey, WebSocketImpl = globalThis.WebSocket }) {
    super();
    this.host = host;
    this.authKey = authKey;
    this.WebSocketImpl = WebSocketImpl;
    this.closed = false;
    this.attempt = 0;
    this.counter = 0;
    this.session = null;
  }

  /** Start connecting; reconnects by itself until close() is called. */
  connect() {
    this.closed = false;
    this.#open();
  }

  close() {
    this.closed = true;
    clearTimeout(this.retryTimer);
    this.ws?.close();
  }

  switchDevice(id, on) {
    return this.#command(MESSAGES.SWITCH_DEVICE, { deviceId: Number(id.slice(1)), switch: on });
  }

  dimDevice(id, percent) {
    return this.#command(MESSAGES.DIM_DEVICE, {
      deviceId: Number(id.slice(1)),
      dimmvalue: percent,
    });
  }

  #open() {
    // Fresh state for every attempt: a half-done handshake is never resumed.
    const session = { step: 'start', key: randomBytes(32), iv: randomBytes(16) };
    this.session = session;
    const ws = new this.WebSocketImpl(`ws://${this.host}/`);
    this.ws = ws;
    // A handshake that stalls is abandoned (the close handler retries).
    const timer = setTimeout(() => ws.close(), STEP_TIMEOUT_MS);
    ws.addEventListener('message', (event) => {
      try {
        this.#onMessage(session, String(event.data), timer);
      } catch (err) {
        this.emit('error', err);
        ws.close();
      }
    });
    ws.addEventListener('close', () => {
      clearTimeout(timer);
      if (session.step === 'ready') this.emit('status', false);
      if (this.session === session) this.session = null;
      if (!this.closed) this.#scheduleRetry();
    });
    ws.addEventListener('error', () => {});
  }

  #scheduleRetry() {
    this.attempt += 1;
    const delay = Math.min(1000 * 2 ** this.attempt, MAX_BACKOFF_MS);
    this.retryTimer = setTimeout(() => this.#open(), delay);
  }

  #send(type, payload, encrypted) {
    this.counter += 1;
    const text = JSON.stringify({ type_int: type, mc: this.counter, payload });
    const { key, iv } = this.session;
    this.ws.send(encrypted ? encryptMessage(text, key, iv) : text);
  }

  #command(type, payload) {
    if (this.session?.step !== 'ready') {
      return Promise.reject(new Error('The xComfort bridge is not connected'));
    }
    this.#send(type, payload, true);
    return Promise.resolve();
  }

  #onMessage(session, data, timer) {
    const text = CLEAR_STEPS.includes(session.step)
      ? data
      : decryptMessage(data, session.key, session.iv);
    const { type_int: type, payload = {} } = JSON.parse(text);

    if (type === MESSAGES.CONNECTION_DECLINED) throw new Error('Bridge declined the connection');
    if (type === MESSAGES.CONNECTION_START) {
      session.deviceId = payload.device_id;
      this.#send(
        MESSAGES.CONNECTION_CONFIRM,
        {
          client_type: CLIENT.type,
          client_id: CLIENT.id,
          client_version: CLIENT.version,
          connection_id: payload.connection_id,
        },
        false,
      );
      session.step = 'confirm';
    } else if (type === MESSAGES.ACK && session.step === 'confirm') {
      this.#send(MESSAGES.SECURE_INIT, {}, false);
      session.step = 'key';
    } else if (type === MESSAGES.SECURE_PUBLIC_KEY) {
      const secret = encryptSecret(payload.public_key, session.key, session.iv);
      this.#send(MESSAGES.SECURE_CLIENT_KEY, { secret }, false);
    } else if (type === MESSAGES.SECURE_ESTABLISHED) {
      session.step = 'login';
      const salt = randomBytes(6).toString('hex');
      const password = hashPassword(session.deviceId, this.authKey, salt);
      this.#send(MESSAGES.LOGIN, { username: 'default', password, salt }, true);
    } else if (type === MESSAGES.LOGIN_ACCEPTED) {
      this.#send(MESSAGES.APPLY_TOKEN, { token: payload.token }, true);
    } else if (type === MESSAGES.TOKEN_APPLIED) {
      clearTimeout(timer);
      session.step = 'ready';
      this.attempt = 0;
      this.#send(MESSAGES.REQUEST_ALL_DATA, {}, true);
      this.emit('status', true);
    } else if (type === MESSAGES.NACK && session.step !== 'ready') {
      throw new Error('Bridge refused the credentials');
    } else if (type === MESSAGES.SET_ALL_DATA) {
      this.emit('devices', parseSnapshot(payload));
    } else if (type === MESSAGES.SET_DEVICE_STATE || type === MESSAGES.SET_ROOM_STATE) {
      this.emit('update', parseUpdate(payload));
    }
  }
}
