// Turns the bridge payloads into the small model the rest of the code uses:
//   { id, name, kind: 'switch' | 'dimmer' | 'room', on, dim, temperature, humidity }
// `id` is the bridge's own numeric id prefixed by its family (`d` device, `r`
// room): it is what the Gladys external ids are built from, never the name.

import { DEVICE_TYPES } from './protocol.js';

const KINDS = { [DEVICE_TYPES.SWITCH]: 'switch', [DEVICE_TYPES.DIMMER]: 'dimmer' };

const clampPercent = (value) => Math.max(0, Math.min(100, Math.round(Number(value))));

/** Fields present in a (possibly partial) bridge update. */
function stateOf(raw) {
  const state = {};
  if (raw.switch !== undefined) state.on = raw.switch === true || raw.switch === 1;
  if (raw.dimmvalue !== undefined) state.dim = clampPercent(raw.dimmvalue);
  if (raw.temp !== undefined) state.temperature = Number(raw.temp);
  if (raw.humidity !== undefined) state.humidity = Number(raw.humidity);
  return state;
}

/** Full snapshot (SET_ALL_DATA): the devices Gladys can expose. */
export function parseSnapshot(payload = {}) {
  const devices = (payload.devices ?? [])
    .filter((raw) => KINDS[raw.devType] !== undefined)
    .map((raw) => ({
      id: `d${raw.deviceId}`,
      name: String(raw.name ?? `xComfort ${raw.deviceId}`),
      kind: KINDS[raw.devType],
      ...stateOf(raw),
    }));
  // Only rooms that report a temperature are worth a sensor.
  const rooms = (payload.rooms ?? [])
    .filter((raw) => raw.temp !== undefined)
    .map((raw) => ({
      id: `r${raw.roomId}`,
      name: String(raw.name ?? `Room ${raw.roomId}`),
      kind: 'room',
      ...stateOf(raw),
    }));
  return [...devices, ...rooms];
}

/** Incremental update (device or room state): `{ id, ...changedFields }`. */
export function parseUpdate(payload = {}) {
  return (payload.item ?? []).map((raw) => {
    const id = raw.deviceId !== undefined ? `d${raw.deviceId}` : `r${raw.roomId}`;
    return { id, ...stateOf(raw) };
  });
}
