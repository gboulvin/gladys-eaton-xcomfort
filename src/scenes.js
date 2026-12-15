// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js. The trigger side (`bridge_status_changed`) is fired by the hub.
// A scene action never fires a scene event itself: it would loop.

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Switch off every xComfort light and switch that is on.
  async switch_all_off(gladys, { hub }) {
    const count = await hub.allOff();
    logger.info(`Scene action switch_all_off -> ${count} device(s)`);
    return { count };
  },

  // Open a fresh session with the bridge (e.g. after a bridge restart).
  async reconnect_bridge(gladys, { hub, config }) {
    logger.info('Scene action reconnect_bridge');
    await hub.reconnect(config);
    return { requested: true };
  },
};
