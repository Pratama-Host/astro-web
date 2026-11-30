import { requireAdminApi } from '../../../lib/admin-api';
import type { APIRoute } from 'astro';
import { isPlainRecord, logCmsAction, readJsonRequest } from '../../../lib/cms-admin';
import { AGENDA_COLUMNS, ANNOUNCEMENT_COLUMNS, validateAgendaEvent, validateAnnouncement } from '../../../lib/announcements';
import { paginationMeta, parsePagination } from '../../../lib/pagination';

export const prerender = false;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KINDS = { announcements: 'announcements', agenda: 'agenda_events' } as const;
type Kind = keyof typeof KINDS;
const kindOf = (url: URL): Kind | null => { const k = url.searchParams.get('type'); return k === 'announcements' || k === 'agenda' ? k : null; };
const noStore = { 'Cache-Control': 'no-store' };

export const GET: APIRoute = async ({ request, url }) => {
  const adminAccess = requireAdminApi(request);
  if (adminAccess.response) return adminAccess.response;
  const db = adminAccess.db;
  const kind = kindOf(url);
  if (!kind) return Response.json({ error: 'Jenis harus announcements atau agenda.' }, { status: 400 });
  const cols = kind === 'agenda' ? AGENDA_COLUMNS : ANNOUNCEMENT_COLUMNS;
  const pagination = parsePagination(url, { defaultPageSize: 25, maxPageSize: 100 });
  const { data, error, count } = await db.from(KINDS[kind])
    .select(cols, { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(pagination.offset, pagination.offset + pagination.pageSize - 1);
  if (error) return Response.json({ error: 'Data gagal dibaca.' }, { status: 500 });
  return Response.json({ data: data || [], ...paginationMeta(count, pagination) }, { headers: noStore });
};

/** Buat (tanpa id) atau ubah (dengan id) satu item. Draft→published→archived diatur lewat field status. */
export const POST: APIRoute = async ({ request, url }) => {
  const adminAccess = requireAdminApi(request);
  if (adminAccess.response) return adminAccess.response;
  const db = adminAccess.db;
  const kind = kindOf(url);
  if (!kind) return Response.json({ error: 'Jenis harus announcements atau agenda.' }, { status: 400 });
  const parsed = await readJsonRequest(request, 16384);
  if (parsed.error === 'too_large') return Response.json({ error: 'Ukuran JSON melebihi batas.' }, { status: 413 });
  if (parsed.error || !isPlainRecord(parsed.data)) return Response.json({ error: 'JSON tidak valid.' }, { status: 400 });
  const body = parsed.data;
  const id = body.id;
  if (id !== undefined && (typeof id !== 'string' || !UUID.test(id))) return Response.json({ error: 'ID tidak valid.' }, { status: 400 });
  const result = kind === 'agenda' ? validateAgendaEvent(body) : validateAnnouncement(body);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  const row = { ...result.value, updated_at: new Date().toISOString() };
  const table = KINDS[kind];
  // `row` menyatukan hasil dua validator berbeda; cast sempit agar tipe Supabase menerima payload valid.
  const values = row as never;
  const query = id ? db.from(table).update(values).eq('id', id).select('id').maybeSingle() : db.from(table).insert(values).select('id').maybeSingle();
  const { data, error } = await query;
  if (error) return Response.json({ error: 'Item gagal disimpan.' }, { status: 500 });
  if (!data) return Response.json({ error: 'Item tidak ditemukan.' }, { status: 404 });
  await logCmsAction(db, id ? 'update' : 'create', table, data.id, `${id ? 'Mengubah' : 'Membuat'} ${kind}: ${row.title} (${row.status})`);
  return Response.json({ ok: true, id: data.id }, { headers: noStore });
};
