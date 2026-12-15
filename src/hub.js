// -----------------------------------------------------------------------------
// The hub owns the bridge connection and the known devices. index.js, the
// scene actions and the widget all go through it; the bridge client is
// injected, so the tests drive it with a fake.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { Bridge } from './xcomfort/bridge.js';
import { FEATURE, buildDevice, isActuator, statesOf } from './devices/index.js';

const logger = createLogger({ name: 'hub' });

export const BRIDGE_STATUS_TRIGGER = 'bridge_status_changed';
const TEST_TIMEOUT_MS = 12_000;

const text = (en, fr, de, es) => ({ en, fr, de, es });

export function createHub(
  gladys,
  { createBridge = (options) => new Bridge(options), onChange } = {},
) {
  const devices = new Map();
  let bridge = null;
  let status = 'unconfigured'; // unconfigured | connected | disconnected

  const notify = () => onChange?.();

  async function setStatus(next) {
    if (next === status) return;
    status = next;
    const connected = next === 'connected';
    // Best effort: a publication failure must not break the bridge session.
    try {
      await gladys.setConnectionStatus(
        connected,
        connected
          ? undefined
          : text(
              'Cannot reach the xComfort bridge.',
              'Pont xComfort injoignable.',
              'xComfort-Bridge nicht erreichbar.',
              'No se puede acceder al puente xComfort.',
            ),
      );
      if (next !== 'unconfigured') {
        await gladys.publishSceneEvent(BRIDGE_STATUS_TRIGGER, { status: next });
      }
    } catch (err) {
      logger.error('Publishing the bridge status failed', err);
    }
    notify();
  }

  const byExternalId = (device) =>
    [...devices.values()].find(
      (x) => gladys.externalIds(x.kind, x.id).device === device.external_id,
    );

  async function onSnapshot(list) {
    devices.clear();
    for (const xDevice of list) devices.set(xDevice.id, xDevice);
    try {
      await gladys.publishDiscoveredDevices(list.map((x) => buildDevice(gladys, x)));
      await gladys.publishStates(list.flatMap((x) => statesOf(gladys, x)));
    } catch (err) {
      logger.error('Publishing the devices failed', err);
    }
    notify();
  }

  async function onUpdate(updates) {
    const states = [];
    for (const update of updates) {
      const known = devices.get(update.id);
      if (!known) continue;
      Object.assign(known, update);
      states.push(...statesOf(gladys, update.kind ? update : { ...update, kind: known.kind }));
    }
    if (states.length === 0) return;
    try {
      await gladys.publishStates(states);
    } catch (err) {
      logger.error('Publishing the states failed', err);
    }
  }

  function stop() {
    bridge?.removeAllListeners();
    bridge?.on('error', () => {});
    bridge?.close();
    bridge = null;
  }

  return {
    get status() {
      return status;
    },
    get devices() {
      return [...devices.values()];
    },

    /** The discovery payload of the devices the bridge reported. */
    discovered() {
      return [...devices.values()].map((x) => buildDevice(gladys, x));
    },

    start(config) {
      stop();
      if (!isConfigured(config)) {
        devices.clear();
        return setStatus('unconfigured');
      }
      bridge = createBridge({ host: config.bridge_ip, authKey: config.auth_key });
      bridge.on('status', (connected) => setStatus(connected ? 'connected' : 'disconnected'));
      bridge.on('devices', onSnapshot);
      bridge.on('update', onUpdate);
      // Never log the key: the error messages carry none.
      bridge.on('error', (err) => logger.warn(`xComfort bridge: ${err.message}`));
      bridge.connect();
      return Promise.resolve();
    },

    stop,

    async setValue(device, featureValue, value) {
      const xDevice = byExternalId(device);
      if (!xDevice || !bridge)
        throw new Error(`Unknown or unavailable device ${device.external_id}`);
      const ids = gladys.externalIds(xDevice.kind, xDevice.id);
      if (featureValue.external_id === ids.feature(FEATURE.ON_OFF)) {
        await bridge.switchDevice(xDevice.id, value === 1);
        xDevice.on = value === 1;
      } else if (featureValue.external_id === ids.feature(FEATURE.BRIGHTNESS)) {
        const level = Math.max(0, Math.min(100, Math.round(value)));
        await bridge.dimDevice(xDevice.id, level);
        xDevice.dim = level;
        xDevice.on = level > 0;
      } else {
        throw new Error(`Unknown feature ${featureValue.external_id}`);
      }
      // Optimistic: the bridge confirms with its own update right after.
      await gladys.publishStates(statesOf(gladys, xDevice));
    },

    /** Switch every light and switch that is on off; resolves how many. */
    async allOff() {
      if (!bridge) throw new Error('The xComfort bridge is not configured');
      const on = [...devices.values()].filter((x) => isActuator(x) && x.on);
      for (const xDevice of on) {
        await bridge.switchDevice(xDevice.id, false);
        xDevice.on = false;
        if (xDevice.dim !== undefined) xDevice.dim = 0;
      }
      await gladys.publishStates(on.flatMap((x) => statesOf(gladys, x)));
      return on.length;
    },

    /** Drop the session and connect again. */
    reconnect(config) {
      return this.start(config);
    },

    /** Try a throwaway connection with the given config (Configuration button). */
    testConnection(config) {
      if (!isConfigured(config)) {
        return Promise.resolve(
          text(
            'Fill in the bridge address and key first.',
            "Renseignez d'abord l'adresse et la clé du pont.",
            'Tragen Sie zuerst Adresse und Schlüssel der Bridge ein.',
            'Introduzca primero la dirección y la clave del puente.',
          ),
        );
      }
      const probe = createBridge({ host: config.bridge_ip, authKey: config.auth_key });
      return new Promise((resolve) => {
        const finish = (message) => {
          clearTimeout(timer);
          probe.removeAllListeners();
          probe.on('error', () => {});
          probe.close();
          resolve(message);
        };
        const timer = setTimeout(
          () =>
            finish(
              text(
                'No answer from the bridge: check the address and the key.',
                'Pas de réponse du pont : vérifiez l’adresse et la clé.',
                'Keine Antwort der Bridge: Adresse und Schlüssel prüfen.',
                'Sin respuesta del puente: compruebe la dirección y la clave.',
              ),
            ),
          TEST_TIMEOUT_MS,
        );
        probe.on('error', () => {});
        probe.on('status', (connected) => {
          if (connected)
            finish(
              text(
                'Connection to the bridge works.',
                'La connexion au pont fonctionne.',
                'Die Verbindung zur Bridge funktioniert.',
                'La conexión con el puente funciona.',
              ),
            );
        });
        probe.connect();
      });
    },
  };
}
