import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  isAdminRequest,
  isSameOriginAdminMutation,
  verifyAdminPassword,
} from '../src/lib/admin-auth';

const originalSecret = process.env.ADMIN_SESSION_SECRET;
const originalPassword = process.env.ADMIN_PASSWORD;
const secret = 'test-only-session-secret-with-more-than-32-bytes';
const cookieName = 'tkj_admin_session';

function signedToken(payload: string, signingSecret = secret): string {
  const signature = createHmac('sha256', signingSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function requestWithCookie(
  token: string,
  options: { method?: string; origin?: string; url?: string } = {},
): Request {
  const headers = new Headers({ cookie: `theme=dark; ${cookieName}=${token}` });
  if (options.origin !== undefined) headers.set('Origin', options.origin);
  return new Request(options.url || 'https://site.example/api/admin/cms', {
    method: options.method || 'GET',
    headers,
  });
}

afterEach(() => {
  if (originalSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = originalSecret;
  if (originalPassword === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = originalPassword;
  vi.useRealTimers();
});

describe('same-origin protection for admin mutations', () => {
  it('allows safe read methods without requiring an Origin header', () => {
    const url = 'https://site.example/api/admin/content';
    for (const method of ['GET', 'HEAD', 'OPTIONS']) {
      expect(isSameOriginAdminMutation(new Request(url, { method }))).toBe(true);
    }
  });

  it('does not require Origin for safe methods even when a foreign Origin is present', () => {
    const request = new Request('https://site.example/api/admin/content', {
      method: 'GET',
      headers: { Origin: 'https://evil.example' },
    });
    expect(isSameOriginAdminMutation(request)).toBe(true);
  });

  it('accepts exact same-origin mutation requests, including the default HTTPS port', () => {
    const url = 'https://site.example/api/admin/content';
    expect(isSameOriginAdminMutation(new Request(url, {
      method: 'POST', headers: { Origin: 'https://site.example' },
    }))).toBe(true);
    expect(isSameOriginAdminMutation(new Request(url, {
      method: 'PATCH', headers: { Origin: 'https://site.example:443' },
    }))).toBe(true);
  });

  it.each([
    ['foreign origin', 'https://evil.example'],
    ['same-site sibling subdomain', 'https://sub.site.example'],
    ['alternate port', 'https://site.example:8443'],
    ['insecure scheme', 'http://site.example'],
    ['null origin', 'null'],
    ['malformed origin', 'not-a-url'],
  ])('rejects %s for mutations', (_label, origin) => {
    const request = new Request('https://site.example/api/admin/content', {
      method: 'POST',
      headers: { Origin: origin },
    });
    expect(isSameOriginAdminMutation(request)).toBe(false);
  });

  it('rejects mutations when Origin is absent', () => {
    expect(isSameOriginAdminMutation(new Request(
      'https://site.example/api/admin/content',
      { method: 'DELETE' },
    ))).toBe(false);
  });
});

describe('signed admin session', () => {
  it('creates a signed HttpOnly, SameSite=Strict, root-path cookie with an eight-hour expiry', () => {
    vi.useFakeTimers();
    const now = new Date('2026-12-01T00:00:00.000Z');
    vi.setSystemTime(now);
    process.env.ADMIN_SESSION_SECRET = secret;

    const cookie = createAdminSessionCookie();
    expect(cookie).not.toBeNull();
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Max-Age=28800');

    const cookiePair = cookie?.split(';')[0] || '';
    const token = cookiePair.slice(cookieName.length + 1);
    const [payload, signature] = token.split('.');
    expect(Number(payload)).toBe(Math.floor(now.getTime() / 1000) + 8 * 60 * 60);
    expect(signature).toBe(createHmac('sha256', secret).update(payload).digest('base64url'));

    expect(isAdminRequest(new Request('https://site.example/api/admin/cms', {
      headers: { cookie: cookiePair },
    }))).toBe(true);
  });

  it('accepts a valid session on safe requests and same-origin mutations only', () => {
    process.env.ADMIN_SESSION_SECRET = secret;
    const token = signedToken(String(Math.floor(Date.now() / 1000) + 600));

    expect(isAdminRequest(requestWithCookie(token))).toBe(true);
    expect(isAdminRequest(requestWithCookie(token, {
      method: 'POST',
      origin: 'https://site.example',
    }))).toBe(true);
    expect(isAdminRequest(requestWithCookie(token, {
      method: 'POST',
      origin: 'https://attacker.example',
    }))).toBe(false);
  });

  it('rejects malformed, missing, tampered, and expired session tokens', () => {
    process.env.ADMIN_SESSION_SECRET = secret;
    const expiredPayload = String(Math.floor(Date.now() / 1000) - 1);
    const futurePayload = String(Math.floor(Date.now() / 1000) + 600);
    const validSignature = signedToken(futurePayload).split('.')[1];

    const invalidTokens = [
      '',
      'missing-separator',
      '12345.',
      `not-a-number.${signedToken('not-a-number').split('.')[1]}`,
      `${futurePayload}.invalid-signature`,
      `${Number(futurePayload) + 1}.${validSignature}`,
      signedToken(expiredPayload),
    ];

    for (const token of invalidTokens) {
      expect(isAdminRequest(requestWithCookie(token))).toBe(false);
    }

    expect(isAdminRequest(new Request('https://site.example/api/admin/cms'))).toBe(false);
  });

  it('expires a correctly signed session at the exact expiry second', () => {
    vi.useFakeTimers();
    const now = new Date('2026-12-01T00:00:00.000Z');
    vi.setSystemTime(now);
    process.env.ADMIN_SESSION_SECRET = secret;

    const cookie = createAdminSessionCookie();
    const pair = cookie?.split(';')[0] || '';
    const token = pair.slice(cookieName.length + 1);
    const expiresAt = Number(token.slice(0, token.lastIndexOf('.')));

    vi.setSystemTime(new Date(expiresAt * 1000 - 1));
    expect(isAdminRequest(new Request('https://site.example/api/admin/cms', {
      headers: { cookie: pair },
    }))).toBe(true);

    vi.setSystemTime(new Date(expiresAt * 1000));
    expect(isAdminRequest(new Request('https://site.example/api/admin/cms', {
      headers: { cookie: pair },
    }))).toBe(false);
  });

  it('fails closed when the session secret is missing or shorter than 32 bytes', () => {
    delete process.env.ADMIN_SESSION_SECRET;
    expect(createAdminSessionCookie()).toBeNull();
    expect(isAdminRequest(requestWithCookie(signedToken('2000000000')))).toBe(false);

    process.env.ADMIN_SESSION_SECRET = 'too-short';
    expect(createAdminSessionCookie()).toBeNull();
    expect(isAdminRequest(requestWithCookie(signedToken('2000000000')))).toBe(false);
  });

  it('clears the session cookie with the same path and restrictive flags', () => {
    const cookie = clearAdminSessionCookie();
    expect(cookie).toContain(`${cookieName}=`);
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Max-Age=0');
  });

  it('compares the configured password without accepting missing, empty, or different-length input', () => {
    process.env.ADMIN_PASSWORD = 'a-test-password';
    expect(verifyAdminPassword('a-test-password')).toBe(true);
    expect(verifyAdminPassword('wrong')).toBe(false);
    expect(verifyAdminPassword('a-test-password-extra')).toBe(false);
    expect(verifyAdminPassword('')).toBe(false);

    delete process.env.ADMIN_PASSWORD;
    expect(verifyAdminPassword('a-test-password')).toBe(false);
  });
});
