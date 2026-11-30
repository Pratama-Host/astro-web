import { requireAdminApi } from '../../../lib/admin-api';
import type { APIRoute } from 'astro';
import { cleanText, logCmsAction, readJsonRequest, isPlainRecord } from '../../../lib/cms-admin';
import { getStorageBucket } from '../../../lib/supabase';
import { paginationMeta, parsePagination } from '../../../lib/pagination';

export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
  const adminAccess = requireAdminApi(request);
  if (adminAccess.response) return adminAccess.response;
  const db = adminAccess.db;
  const pagination = parsePagination(url, { defaultPageSize: 48, maxPageSize: 100 });
  const { data, error, count } = await db.from('galeri')
    .select('*', { count: 'exact' })
    .order('urutan', { ascending: true })
    .order('id', { ascending: true })
    .range(pagination.offset, pagination.offset + pagination.pageSize - 1);
  if (error) return Response.json({ error: 'Data galeri gagal dibaca. Periksa koneksi Supabase dan struktur tabel galeri.' }, { status: 500 });
  const storage = db.storage.from(getStorageBucket());
  const items = (data || []).map((row) => {
    const rawSrc = typeof row.src === 'string' ? row.src : '';
    let src: string | null = rawSrc || null;
    if (rawSrc.startsWith('storage://')) src = storage.getPublicUrl(rawSrc.slice('storage://'.length)).data.publicUrl;
    else if (rawSrc.startsWith('/assets/')) src = null;
    return { ...row, src, visible: row.visible !== false };
  });
  return Response.json({ data: items, ...paginationMeta(count, pagination) }, { headers: { 'Cache-Control': 'no-store' } });
};

export const PUT: APIRoute = async ({ request }) => {
  const adminAccess = requireAdminApi(request);
  if (adminAccess.response) return adminAccess.response;
  const db = adminAccess.db;
  const parsedBody = await readJsonRequest(request, 32768);
  if (parsedBody.error === 'too_large') return Response.json({ error: 'Ukuran JSON melebihi batas yang diizinkan.' }, { status: 413 });
  if (parsedBody.error || !isPlainRecord(parsedBody.data)) return Response.json({ error: 'JSON tidak valid.' }, { status: 400 });
  const body = parsedBody.data as any;
  if (body.visible !== undefined && typeof body.visible !== 'boolean') return Response.json({ error: 'Field visible harus berupa boolean.' }, { status: 400 });
  const id = cleanText(body?.id, 80);
  if (!id) return Response.json({ error: 'ID galeri wajib diisi.' }, { status: 400 });
  const patch = {
    title: cleanText(body.title, 180) || null,
    caption: cleanText(body.caption, 240) || null,
    description: cleanText(body.description, 3000) || null,
    category: cleanText(body.category, 80) || 'Kegiatan',
    taken_at: /^\d{4}-\d{2}-\d{2}$/.test(String(body.taken_at || '')) ? body.taken_at : null,
    alt_text: cleanText(body.alt_text, 240) || null,
    urutan: Math.max(0, Math.min(10000, Number(body.urutan) || 0)),
    visible: body.visible ?? true,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await db.from('galeri').update(patch).eq('id', id).select().single();
  if (error) return Response.json({ error: 'Item galeri gagal diperbarui.' }, { status: 500 });
  await logCmsAction(db, 'update', 'galeri', id, `Metadata galeri ${patch.title || patch.caption || id} diperbarui`);
  return Response.json({ ok: true, data });
};

export const DELETE: APIRoute = async ({ request }) => {
  const adminAccess = requireAdminApi(request);
  if (adminAccess.response) return adminAccess.response;
  const db = adminAccess.db;
  const parsedBody = await readJsonRequest(request, 8 * 1024);
  if (parsedBody.error === 'too_large') return Response.json({ error: 'Ukuran JSON melebihi batas yang diizinkan.' }, { status: 413 });
  if (parsedBody.error || !isPlainRecord(parsedBody.data)) return Response.json({ error: 'JSON tidak valid.' }, { status: 400 });
  const body = parsedBody.data as any;
  const id = cleanText(body?.id, 80);
  if (!id || body?.confirm !== true) return Response.json({ error: 'Konfirmasi penghapusan wajib diberikan.' }, { status: 400 });
  const { error } = await db.from('galeri').delete().eq('id', id);
  if (error) return Response.json({ error: 'Item galeri gagal dihapus.' }, { status: 500 });
  await logCmsAction(db, 'delete', 'galeri', id, `Item galeri ${id} dihapus`);
  return Response.json({ ok: true });
};
