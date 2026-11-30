import { isAdminRequest, unauthorizedResponse } from './admin-auth';
import { getSupabaseAdmin } from './supabase';

type AdminApiAccess =
  | { db: NonNullable<ReturnType<typeof getSupabaseAdmin>>; response: null }
  | { db: null; response: Response };

/** Shared authorization and server-only database availability guard for CMS routes. */
export function requireAdminApi(
  request: Request,
  unavailableMessage = 'Supabase belum tersedia.',
): AdminApiAccess {
  if (!isAdminRequest(request)) return { db: null, response: unauthorizedResponse() };
  const db = getSupabaseAdmin();
  if (!db) {
    return {
      db: null,
      response: Response.json({ error: unavailableMessage }, {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      }),
    };
  }
  return { db, response: null };
}

/** Adds a stable { ok, ...payload } envelope while preserving legacy fields. */
export async function withAdminResponseEnvelope(response: Response): Promise<Response> {
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) return response;
  let payload: unknown;
  try { payload = await response.clone().json(); } catch { return response; }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return response;
  if (typeof (payload as Record<string, unknown>).ok === 'boolean') return response;

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('content-md5');
  return new Response(JSON.stringify({
    ...(payload as Record<string, unknown>),
    ok: response.status >= 200 && response.status < 300,
  }), { status: response.status, statusText: response.statusText, headers });
}
