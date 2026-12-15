import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims pasted values', () => {
  const config = normalizeConfig({ bridge_ip: ' 192.168.1.50 ', auth_key: 'abc\n' });
  assert.deepEqual(config, { bridge_ip: '192.168.1.50', auth_key: 'abc' });
});

test('isConfigured needs both the address and the key', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ bridge_ip: '10.0.0.2' })), false);
  assert.equal(isConfigured(normalizeConfig({ bridge_ip: '10.0.0.2', auth_key: 'k' })), true);
});
