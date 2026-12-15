// Dashboard widget: the state of the bridge at a glance, with a reconnect
// button. The content is declarative (the core renders it); see the SDK README.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isActuator } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const BRIDGE_STATUS_WIDGET = 'bridge_status';
const ACTIONS = { RECONNECT: 'reconnect' };

const STATUS = {
  connected: {
    value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  disconnected: {
    value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
    color: WIDGET_COLORS.DANGER,
  },
  unconfigured: {
    value: {
      en: 'Not configured',
      fr: 'Non configuré',
      de: 'Nicht konfiguriert',
      es: 'Sin configurar',
    },
    color: WIDGET_COLORS.WARNING,
  },
};

export const WIDGETS = {
  [BRIDGE_STATUS_WIDGET]: {
    async get(gladys, { hub }) {
      logger.debug(`onWidgetGet <- ${BRIDGE_STATUS_WIDGET}`);
      const actuators = hub.devices.filter(isActuator);
      return {
        // The hub nudges the widget on every change: the TTL is a safety net.
        ttl_seconds: 300,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Bridge', fr: 'Pont', de: 'Bridge', es: 'Puente' },
                icon: 'wifi',
                ...STATUS[hub.status],
              },
              {
                label: { en: 'Devices', fr: 'Appareils', de: 'Geräte', es: 'Dispositivos' },
                icon: 'cpu',
                value: String(hub.devices.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Switched on',
                  fr: 'Allumés',
                  de: 'Eingeschaltet',
                  es: 'Encendidos',
                },
                icon: 'zap',
                value: String(actuators.filter((x) => x.on).length),
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Reconnect', fr: 'Reconnecter', de: 'Neu verbinden', es: 'Reconectar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.RECONNECT },
          },
        ],
      };
    },

    async action(gladys, { actionKey, hub, config }) {
      logger.info(`onWidgetAction <- ${BRIDGE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.RECONNECT) {
        await hub.reconnect(config);
        return {
          en: 'Reconnecting to the bridge…',
          fr: 'Reconnexion au pont…',
          de: 'Verbindung zur Bridge wird neu aufgebaut…',
          es: 'Reconectando con el puente…',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
