import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, privateDecrypt, constants, randomBytes } from 'node:crypto';
import { EventEmitter } from 'node:events';
import {
  MESSAGES,
  decryptMessage,
  encryptMessage,
  encryptSecret,
  hashPassword,
} from '../src/xcomfort/protocol.js';
import { parseSnapshot, parseUpdate } from '../src/xcomfort/model.js';
import { Bridge } from '../src/xcomfort/bridge.js';

test('AES messages round-trip, whatever their length', () => {
  const key = randomBytes(32);
  const iv = randomBytes(16);
  for (const text of ['a', '{"x":1}', 'é'.repeat(16), 'x'.repeat(48)]) {
    assert.equal(decryptMessage(encryptMessage(text, key, iv), key, iv), text);
  }
});

test('the session secret is decryptable by the bridge private key only', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = randomBytes(32);
  const iv = randomBytes(16);
  const secret = encryptSecret(publicKey.export({ type: 'spki', format: 'pem' }), key, iv);
  const plain = privateDecrypt(
    { key: privateKey, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(secret, 'base64'),
  ).toString();
  assert.equal(plain, `${key.toString('hex')}:::${iv.toString('hex')}`);
});

test('the login hash depends on the salt and never contains the key', () => {
  const a = hashPassword('dev', 'secret-key', 'salt1');
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, hashPassword('dev', 'secret-key', 'salt2'));
  assert.ok(!a.includes('secret-key'));
});

test('the snapshot keeps switches, dimmers and rooms with a temperature', () => {
  const devices = parseSnapshot({
    devices: [
      { deviceId: 1, name: 'Lamp', devType: 101, switch: true, dimmvalue: 140 },
      { deviceId: 2, name: 'Plug', devType: 100, switch: false },
      { deviceId: 3, name: 'Unsupported', devType: 999 },
    ],
    rooms: [
      { roomId: 7, name: 'Kitchen', temp: 21.5, humidity: 48 },
      { roomId: 8, name: 'No sensor' },
    ],
  });
  assert.deepEqual(
    devices.map((d) => [d.id, d.kind]),
    [
      ['d1', 'dimmer'],
      ['d2', 'switch'],
      ['r7', 'room'],
    ],
  );
  assert.equal(devices[0].dim, 100, 'brightness is clamped to 0-100');
  assert.equal(devices[0].on, true);
  assert.equal(devices[2].temperature, 21.5);
});

test('an update only carries the changed fields', () => {
  assert.deepEqual(
    parseUpdate({
      item: [
        { deviceId: 1, switch: false },
        { roomId: 7, temp: 19 },
      ],
    }),
    [
      { id: 'd1', on: false },
      { id: 'r7', temperature: 19 },
    ],
  );
});

// A scripted bridge: answers the handshake like the protocol file describes.
class FakeSocket extends EventEmitter {
  constructor() {
    super();
    this.sent = [];
    FakeSocket.last = this;
    queueMicrotask(() =>
      this.reply({
        type_int: MESSAGES.CONNECTION_START,
        payload: { connection_id: 'c', device_id: 'dev' },
      }),
    );
  }
  addEventListener(name, handler) {
    this.on(name, handler);
  }
  reply(message, session) {
    const text = JSON.stringify(message);
    this.emit('message', { data: session ? encryptMessage(text, session.key, session.iv) : text });
  }
  send(data) {
    this.sent.push(data);
  }
  close() {
    this.emit('close', {});
  }
}

test('the bridge completes the handshake, reads the snapshot and sends commands', async () => {
  const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const bridge = new Bridge({ host: '10.0.0.2', authKey: 'k', WebSocketImpl: FakeSocket });
  const events = [];
  bridge.on('status', (s) => events.push(['status', s]));
  bridge.on('devices', (d) => events.push(['devices', d.length]));
  bridge.connect();
  await new Promise((r) => setImmediate(r));
  const ws = FakeSocket.last;
  const session = bridge.session;

  ws.reply({ type_int: MESSAGES.ACK });
  ws.reply({
    type_int: MESSAGES.SECURE_PUBLIC_KEY,
    payload: { public_key: publicKey.export({ type: 'spki', format: 'pem' }) },
  });
  ws.reply({ type_int: MESSAGES.SECURE_ESTABLISHED });
  ws.reply({ type_int: MESSAGES.LOGIN_ACCEPTED, payload: { token: 't' } }, session);
  ws.reply({ type_int: MESSAGES.TOKEN_APPLIED }, session);
  ws.reply(
    {
      type_int: MESSAGES.SET_ALL_DATA,
      payload: { devices: [{ deviceId: 1, name: 'L', devType: 100, switch: false }] },
    },
    session,
  );

  assert.deepEqual(events, [
    ['status', true],
    ['devices', 1],
  ]);
  await bridge.switchDevice('d1', true);
  const last = JSON.parse(decryptMessage(ws.sent.at(-1), session.key, session.iv));
  assert.equal(last.type_int, MESSAGES.SWITCH_DEVICE);
  assert.deepEqual(last.payload, { deviceId: 1, switch: true });
  // The authentication key itself is never sent.
  assert.ok(!ws.sent.some((m) => m.includes('"k"')));
  bridge.close();
});

test('commands are refused while the bridge is not connected', async () => {
  const bridge = new Bridge({ host: 'h', authKey: 'k', WebSocketImpl: FakeSocket });
  await assert.rejects(bridge.switchDevice('d1', true), /not connected/);
});
