import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createHub, BRIDGE_STATUS_TRIGGER } from '../src/hub.js';
import { normalizeConfig } from '../src/config.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { BRIDGE_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const config = normalizeConfig({ bridge_ip: '10.0.0.2', auth_key: 'k' });
const flush = () => new Promise((resolve) => setImmediate(resolve));

class FakeBridge extends EventEmitter {
  commands = [];
  connect() {
    this.connected = true;
  }
  close() {
    this.closed = true;
  }
  async switchDevice(id, on) {
    this.commands.push(['switch', id, on]);
  }
  async dimDevice(id, level) {
    this.commands.push(['dim', id, level]);
  }
}

const SNAPSHOT = [
  { id: 'd1', name: 'Lamp', kind: 'dimmer', on: true, dim: 80 },
  { id: 'd2', name: 'Plug', kind: 'switch', on: true },
  { id: 'r7', name: 'Kitchen', kind: 'room', temperature: 21.5, humidity: 48 },
];

async function setup() {
  const gladys = createFakeGladys();
  const bridge = new FakeBridge();
  const hub = createHub(gladys, { createBridge: () => bridge });
  await hub.start(config);
  bridge.emit('status', true);
  bridge.emit('devices', structuredClone(SNAPSHOT));
  await flush();
  return { gladys, bridge, hub };
}

test('Gladys accepts the discovery payload, with every column it needs', async () => {
  const { gladys } = await setup();
  assert.equal(gladys.fake.discoveredDevices.length, 3);
  for (const device of gladys.fake.discoveredDevices) {
    for (const f of device.features) {
      assert.ok(f.name && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
  const [lamp, plug, room] = gladys.fake.discoveredDevices;
  assert.equal(lamp.features.length, 2);
  assert.equal(plug.features.length, 1);
  assert.equal(room.features.length, 2, 'temperature and humidity');
});

test('the snapshot states are published', async () => {
  const { gladys } = await setup();
  const ids = gladys.externalIds('room', 'r7');
  assert.equal(gladys.fake.lastState(ids.feature('temperature')), 21.5);
  assert.equal(gladys.fake.lastState(gladys.externalIds('dimmer', 'd1').feature('brightness')), 80);
});

test('a bridge update is published, an unknown device ignored', async () => {
  const { gladys, bridge } = await setup();
  bridge.emit('update', [
    { id: 'd2', on: false },
    { id: 'd99', on: true },
  ]);
  await flush();
  assert.equal(gladys.fake.lastState(gladys.externalIds('switch', 'd2').feature('on-off')), 0);
});

test('onSetValue switches and dims through the bridge, then publishes the state', async () => {
  const { gladys, bridge, hub } = await setup();
  const ids = gladys.externalIds('dimmer', 'd1');
  const device = { external_id: ids.device };
  await hub.setValue(device, { external_id: ids.feature('on-off') }, 0);
  await hub.setValue(device, { external_id: ids.feature('brightness') }, 140);
  assert.deepEqual(bridge.commands, [
    ['switch', 'd1', false],
    ['dim', 'd1', 100],
  ]);
  assert.equal(gladys.fake.lastState(ids.feature('brightness')), 100);
  await assert.rejects(hub.setValue({ external_id: 'nope' }, { external_id: 'x' }, 1), /Unknown/);
});

test('the bridge status fires bridge_status_changed once per change', async () => {
  const { gladys, bridge } = await setup();
  bridge.emit('status', true);
  bridge.emit('status', false);
  await flush();
  const events = gladys.fake.sceneEvents;
  assert.deepEqual(
    events.map((e) => [e.key, e.data.status]),
    [
      [BRIDGE_STATUS_TRIGGER, 'connected'],
      [BRIDGE_STATUS_TRIGGER, 'disconnected'],
    ],
  );
  assert.equal(gladys.fake.connectionStatus.connected, false);
});

test('without configuration nothing connects and nothing is fired', async () => {
  const gladys = createFakeGladys();
  let created = 0;
  const hub = createHub(gladys, { createBridge: () => (created += 1) && new FakeBridge() });
  await hub.start(normalizeConfig());
  assert.equal(created, 0);
  assert.equal(hub.status, 'unconfigured');
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('switch_all_off turns off what is on and returns the declared output', async () => {
  const { bridge, hub, gladys } = await setup();
  const outputs = await SCENE_ACTIONS.switch_all_off(gladys, { hub, config });
  assert.deepEqual(outputs, { count: 2 });
  assert.deepEqual(bridge.commands, [
    ['switch', 'd1', false],
    ['switch', 'd2', false],
  ]);
  assert.deepEqual(await SCENE_ACTIONS.switch_all_off(gladys, { hub, config }), { count: 0 });
});

test('reconnect_bridge opens a new session', async () => {
  const { hub, gladys } = await setup();
  assert.deepEqual(await SCENE_ACTIONS.reconnect_bridge(gladys, { hub, config }), {
    requested: true,
  });
});

test('the widget content is valid and its button is handled', async () => {
  const { hub, gladys } = await setup();
  const widget = WIDGETS[BRIDGE_STATUS_WIDGET];
  const content = await widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    hub,
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, hub, config });
  assert.ok(toast.en.length <= 200);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', hub, config }),
    /Unknown widget action/,
  );
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, [BRIDGE_STATUS_WIDGET]);
});

test('testConnection reports success, and times out on a silent bridge', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const gladys = createFakeGladys();
  const probe = new FakeBridge();
  const hub = createHub(gladys, { createBridge: () => probe });
  const ok = hub.testConnection(config);
  probe.emit('status', true);
  assert.match((await ok).en, /works/);
  assert.equal(probe.closed, true);

  const silent = new FakeBridge();
  const hub2 = createHub(gladys, { createBridge: () => silent });
  const ko = hub2.testConnection(config);
  t.mock.timers.tick(15_000);
  assert.match((await ko).en, /No answer/);
  assert.match((await hub2.testConnection(normalizeConfig())).en, /Fill in/);
});
