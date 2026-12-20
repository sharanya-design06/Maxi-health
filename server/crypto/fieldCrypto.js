const crypto = require('crypto');

function masterKey() {
  const key = process.env.MASTER_KEY || '';
  if (!/^[0-9a-fA-F]{64}$/.test(key)) throw new Error('MASTER_KEY must be 32 bytes in hex');
  return Buffer.from(key, 'hex');
}

function encryptField(value, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return [iv.toString('base64'), cipher.getAuthTag().toString('base64'), ciphertext.toString('base64')].join(':');
}

function decryptField(payload, key) {
  const [iv, tag, ciphertext] = String(payload).split(':');
  if (!iv || !tag || !ciphertext) throw new Error('Invalid encrypted field');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]).toString('utf8');
}

function createDataKey() { return crypto.randomBytes(32); }
function wrapKey(dataKey) { return encryptField(dataKey.toString('base64'), masterKey()); }
function unwrapKey(wrapped) { return Buffer.from(decryptField(wrapped, masterKey()), 'base64'); }

module.exports = { encryptField, decryptField, createDataKey, wrapKey, unwrapKey };
