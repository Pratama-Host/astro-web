import { describe, expect, it } from 'vitest';
import { withAdminResponseEnvelope } from '../src/lib/admin-api';

describe('admin API response envelope', () => {
  it('adds ok=true while preserving legacy data and snapshot fields', async () => {
    const response = await withAdminResponseEnvelope(Response.json({ data: [1], snapshot: [1] }));
    expect(await response.json()).toEqual({ data: [1], snapshot: [1], ok: true });
  });

  it('adds ok=false to JSON error responses', async () => {
    const response = await withAdminResponseEnvelope(Response.json({ error: 'Denied' }, { status: 401 }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Denied', ok: false });
  });

  it('does not overwrite an explicit boolean ok value', async () => {
    const original = Response.json({ ok: true, data: [] });
    const response = await withAdminResponseEnvelope(original);
    expect(await response.json()).toEqual({ ok: true, data: [] });
  });

  it('leaves non-JSON responses unchanged', async () => {
    const original = new Response('plain text', { headers: { 'Content-Type': 'text/plain' } });
    expect(await withAdminResponseEnvelope(original)).toBe(original);
  });
});
