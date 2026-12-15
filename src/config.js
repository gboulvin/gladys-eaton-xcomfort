// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults mirror the manifest ones (checked by the tests).

export const DEFAULT_CONFIG = {
  bridge_ip: '',
  auth_key: '',
};

/**
 * Merge the user config with the defaults and trim the strings, so a pasted
 * address with a trailing space still connects.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    bridge_ip: String(raw.bridge_ip ?? DEFAULT_CONFIG.bridge_ip).trim(),
    auth_key: String(raw.auth_key ?? DEFAULT_CONFIG.auth_key).trim(),
  };
}

/** The bridge cannot be reached until both fields are filled in. */
export function isConfigured(config) {
  return config.bridge_ip !== '' && config.auth_key !== '';
}
