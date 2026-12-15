// -----------------------------------------------------------------------------
// Mapping between the xComfort model (src/xcomfort/model.js) and Gladys devices.
//
// The bridge decides which devices exist, so there is no static catalog: every
// xComfort device becomes one Gladys device, built from its `kind`.
//   switch  -> a switch      (on/off)
//   dimmer  -> a light       (on/off + brightness)
//   room    -> a sensor      (temperature, humidity when reported)
// External ids are built from the bridge's numeric id, never from the name.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const FEATURE = {
  ON_OFF: 'on-off',
  BRIGHTNESS: 'brightness',
  TEMPERATURE: 'temperature',
  HUMIDITY: 'humidity',
};

// Every feature carries name, min, max, read_only and has_feedback: Gladys
// stores them NOT NULL.
const feature = (ids, name, key, extra) => ({
  name,
  external_id: ids.feature(key),
  keep_history: true,
  ...extra,
});

export function buildDevice(gladys, xDevice) {
  const ids = gladys.externalIds(xDevice.kind, xDevice.id);
  const features = [];
  if (xDevice.kind === 'switch' || xDevice.kind === 'dimmer') {
    const isLight = xDevice.kind === 'dimmer';
    features.push(
      feature(ids, 'On/Off', FEATURE.ON_OFF, {
        category: isLight ? DEVICE_FEATURE_CATEGORIES.LIGHT : DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: isLight ? DEVICE_FEATURE_TYPES.LIGHT.BINARY : DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
      }),
    );
    if (isLight) {
      features.push(
        feature(ids, 'Brightness', FEATURE.BRIGHTNESS, {
          category: DEVICE_FEATURE_CATEGORIES.LIGHT,
          type: DEVICE_FEATURE_TYPES.LIGHT.BRIGHTNESS,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: false,
          has_feedback: true,
        }),
      );
    }
  } else {
    features.push(
      feature(ids, 'Temperature', FEATURE.TEMPERATURE, {
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CELSIUS,
        min: -40,
        max: 100,
        read_only: true,
        has_feedback: false,
      }),
    );
    if (xDevice.humidity !== undefined) {
      features.push(
        feature(ids, 'Humidity', FEATURE.HUMIDITY, {
          category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
        }),
      );
    }
  }
  return { name: xDevice.name, external_id: ids.device, features };
}

/** The states to publish for the fields a (partial) device carries. */
export function statesOf(gladys, xDevice) {
  const ids = gladys.externalIds(xDevice.kind, xDevice.id);
  const states = [];
  const add = (key, state) =>
    state !== undefined && states.push({ device_feature_external_id: ids.feature(key), state });
  if (xDevice.on !== undefined) add(FEATURE.ON_OFF, xDevice.on ? 1 : 0);
  add(FEATURE.BRIGHTNESS, xDevice.dim);
  add(FEATURE.TEMPERATURE, xDevice.temperature);
  add(FEATURE.HUMIDITY, xDevice.humidity);
  return states;
}

export const isActuator = (xDevice) => xDevice.kind === 'switch' || xDevice.kind === 'dimmer';
