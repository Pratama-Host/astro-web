import { afterEach, describe, expect, it } from 'vitest';
import process from 'node:process';
import {
  decryptCmsBackup,
  encryptCmsBackup,
  isEncryptedBackupEnvelope,
} from '../src/lib/backup-crypto';

const originalSecret = process.env.ADMIN_SESSION_SECRET;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = originalSecret;
});

describe('encrypted CMS backup', () => {
  it('encrypts and decrypts a backup payload', async () => {
    process.env.ADMIN_SESSION_SECRET = 'test-only-session-secret-with-at-least-32-bytes';
    const payload = { format: 'tkj-xi9-cms-backup', version: 1, anggota: [{ nis: 'internal-id' }] };
    const encrypted = await encryptCmsBackup(payload);
    expect(isEncryptedBackupEnvelope(encrypted)).toBe(true);
    expect(JSON.stringify(encrypted)).not.toContain('internal-id');
    await expect(decryptCmsBackup(encrypted)).resolves.toEqual(payload);
  });

  it('uses a fresh nonce for every export', async () => {
    process.env.ADMIN_SESSION_SECRET = 'test-only-session-secret-with-at-least-32-bytes';
    const first = await encryptCmsBackup({ anggota: [] });
    const second = await encryptCmsBackup({ anggota: [] });
    expect(first.nonce).not.toBe(second.nonce);
  });

  it('rejects tampered ciphertext', async () => {
    process.env.ADMIN_SESSION_SECRET = 'test-only-session-secret-with-at-least-32-bytes';
    const encrypted = await encryptCmsBackup({ anggota: [] });
    const altered = { ...encrypted, ciphertext: encrypted.ciphertext.slice(0, -4) + 'AAAA' };
    await expect(decryptCmsBackup(altered)).rejects.toThrow();
  });

  it('fails closed when the encryption secret is unavailable', async () => {
    delete process.env.ADMIN_SESSION_SECRET;
    await expect(encryptCmsBackup({ anggota: [] })).rejects.toThrow(/kunci enkripsi/i);
  });
});
