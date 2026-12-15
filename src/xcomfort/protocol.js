// -----------------------------------------------------------------------------
// Wire protocol of the Eaton xComfort Bridge (local WebSocket, port 80).
//
// IMPORTANT: this follows the community reverse-engineering of the bridge
// (the Home Assistant `xcomfort` library) and has NOT been validated against a
// real bridge by the author of this integration. The message numbers live in
// this single file so they are easy to correct once checked on hardware.
//
// Session: the bridge sends its connection id, the client confirms, the
// bridge sends an RSA public key, the client answers with a random AES-256
// key + IV encrypted with it; every following message is AES-256-CBC
// encrypted (zero-padded, base64). The login then proves knowledge of the
// bridge authentication key with a salted SHA-256 hash: the key itself is
// never sent.
// -----------------------------------------------------------------------------

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  publicEncrypt,
  constants,
} from 'node:crypto';

export const MESSAGES = {
  ACK: 1,
  NACK: 2,
  CONNECTION_START: 10,
  CONNECTION_CONFIRM: 11,
  CONNECTION_DECLINED: 13,
  SECURE_INIT: 240,
  SECURE_PUBLIC_KEY: 241,
  SECURE_CLIENT_KEY: 242,
  SECURE_ESTABLISHED: 243,
  LOGIN: 154,
  LOGIN_ACCEPTED: 155,
  APPLY_TOKEN: 156,
  TOKEN_APPLIED: 157,
  SUBSCRIBE: 3,
  SET_ALL_DATA: 300,
  SET_DEVICE_STATE: 310,
  SET_ROOM_STATE: 311,
  REQUEST_ALL_DATA: 301,
  SWITCH_DEVICE: 281,
  DIM_DEVICE: 280,
};

// Device types of the bridge, mapped to what Gladys exposes.
export const DEVICE_TYPES = { SWITCH: 100, DIMMER: 101 };

export const CLIENT = { type: 'shl-app', id: 'gladys-xcomfort', version: '3.0.0' };

const pad = (text) =>
  Buffer.concat([Buffer.from(text), Buffer.alloc((16 - (Buffer.byteLength(text) % 16)) % 16)]);

/** Salted hash proving the authentication key without sending it. */
export function hashPassword(deviceId, authKey, salt) {
  const inner = createHash('sha256').update(`${deviceId}${authKey}`).digest('hex');
  return createHash('sha256').update(`${salt}${inner}`).digest('hex');
}

/** Encrypt the AES session secret (`key:::iv`) with the bridge RSA key. */
export function encryptSecret(publicKeyPem, key, iv) {
  const secret = `${key.toString('hex')}:::${iv.toString('hex')}`;
  return publicEncrypt(
    { key: publicKeyPem, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(secret),
  ).toString('base64');
}

export function encryptMessage(text, key, iv) {
  const cipher = createCipheriv('aes-256-cbc', key, iv);
  cipher.setAutoPadding(false);
  return Buffer.concat([cipher.update(pad(text)), cipher.final()]).toString('base64');
}

export function decryptMessage(base64, key, iv) {
  const decipher = createDecipheriv('aes-256-cbc', key, iv);
  decipher.setAutoPadding(false);
  const plain = Buffer.concat([decipher.update(Buffer.from(base64, 'base64')), decipher.final()]);
  // The bridge pads with NUL bytes.
  return plain.toString('utf8').replace(/\0+$/, '');
}
