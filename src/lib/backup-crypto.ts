import process from 'node:process';

const FORMAT = 'tkj-xii9-cms-backup-encrypted';
const VERSION = 1;
const KEY_CONTEXT = 'astro-web/cms-backup/aes-256-gcm/v1';
const AAD = new TextEncoder().encode(FORMAT + ':' + VERSION);

export type EncryptedBackupEnvelope = {
  format: typeof FORMAT;
  version: typeof VERSION;
  algorithm: 'AES-256-GCM';
  key_id: 'admin-session-secret-v1';
  nonce: string;
  ciphertext: string;
};

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || '';
  if (new TextEncoder().encode(secret).byteLength < 32) {
    throw new Error('Kunci enkripsi backup tidak tersedia atau terlalu pendek.');
  }
  return secret;
}

async function deriveKey(secret = getSecret()): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'HKDF',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new TextEncoder().encode(KEY_CONTEXT),
      info: new TextEncoder().encode('backup-encryption-key'),
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function isEncryptedBackupEnvelope(value: unknown): value is EncryptedBackupEnvelope {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return item.format === FORMAT &&
    item.version === VERSION &&
    item.algorithm === 'AES-256-GCM' &&
    item.key_id === 'admin-session-secret-v1' &&
    typeof item.nonce === 'string' &&
    typeof item.ciphertext === 'string';
}

export async function encryptCmsBackup(payload: unknown): Promise<EncryptedBackupEnvelope> {
  const key = await deriveKey();
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: AAD, tagLength: 128 },
    key,
    plaintext,
  );
  return {
    format: FORMAT,
    version: VERSION,
    algorithm: 'AES-256-GCM',
    key_id: 'admin-session-secret-v1',
    nonce: toBase64(nonce),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptCmsBackup(envelope: EncryptedBackupEnvelope): Promise<unknown> {
  if (!isEncryptedBackupEnvelope(envelope)) throw new Error('Format backup terenkripsi tidak dikenali.');
  const nonce = fromBase64(envelope.nonce) as Uint8Array<ArrayBuffer>;
  const ciphertext = fromBase64(envelope.ciphertext) as Uint8Array<ArrayBuffer>;
  if (nonce.byteLength !== 12 || ciphertext.byteLength < 17) {
    throw new Error('Data backup terenkripsi tidak valid.');
  }
  const key = await deriveKey();
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: AAD, tagLength: 128 },
    key,
    ciphertext,
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}
