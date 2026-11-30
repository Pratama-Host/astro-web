# Laporan eksekusi Fase 1 — 1 Desember 2026

## Status

**FASE 1 SOURCE: MERGED + CI PASS**  
**SUPABASE PRODUCTION-CLONE: DATABASE CHANGES APPLIED + SMOKE TESTS PASS**  
**CLOUDFLARE CLONE WORKER: DEPLOYED**  
**PRODUCTION UTAMA: NOT TOUCHED**

Source Fase 1 awal digabung melalui PR #10; pekerjaan database, enkripsi backup, dan retensi dilanjutkan melalui PR #12, lalu digabung ke `main` pada commit `5b53f2e0c995d66e134c4f54db170de347852d9b`. Semua perubahan database diterapkan ke Supabase project `qwffhznzcjorhapzzklr` yang dinyatakan pemilik proyek sebagai production-clone. Cloudflare Worker clone `astro-web` kemudian ter-deploy otomatis. Production utama tidak disentuh.

## Implementasi Fase 1

| Item roadmap | Status | Bukti |
|---|---|---|
| B-02 — prototype pollution | SELESAI | `src/lib/safe-deep-merge.ts`; key `__proto__`, `constructor`, `prototype` disaring dari base dan override |
| D-03 — audit log pada backup | SELESAI | Export API membuang `admin_audit_logs`; restore RPC tidak memasukkan audit logs; bundle lama tetap kompatibel |
| D-04 — enkripsi/retensi backup | SELESAI DI SOURCE + RETENSI DB AKTIF | Export baru AES-256-GCM; kunci diturunkan via HKDF-SHA-256 dari `ADMIN_SESSION_SECRET`; nonce 96-bit acak; import terenkripsi didekripsi server-side; plaintext legacy import tetap didukung. Snapshot internal disimpan di schema privat. pg_cron menghapus snapshot >30 hari sambil menyimpan 10 terbaru; riwayat cron >7 hari dibersihkan |
| D-05 — trigger `updated_at` | SELESAI DI CLONE | Trigger `BEFORE UPDATE` pada 13 tabel: `site_settings`, `anggota`, `site_page_drafts`, `announcements`, `agenda_events`, `site_pages`, `site_sections`, `site_navigation`, `media_assets`, `guru`, `skills`, `galeri`, `admin_users` |
| D-06 — indeks parsial `visible` | SELESAI DI CLONE | `anggota_public_visible_order_idx (urutan, nama) WHERE visible IS TRUE`; `galeri_public_visible_order_idx (urutan) WHERE visible IS TRUE` |
| D-07 — default privileges | VERIFIED / PLATFORM LIMITATION DOCUMENTED | Default ACL untuk objek yang dibuat `postgres` di `public` tidak memberi akses table/sequence/function kepada `anon` atau `authenticated`. ACL internal `supabase_admin` tidak dapat diubah oleh project owner menurut Supabase KB; tidak dicoba diakali |
| D-08 — Storage path | SELESAI SEBAGAI ALTERNATIF TOKEN ACAK | Upload baru memakai UUID penuh pada object path dan thumbnail version token. Bucket `astro` tetap publik agar kontrak `getPublicUrl()` dan halaman publik tidak rusak; objek lama tidak otomatis mendapat token path baru |
| D-09 — RLS | SELESAI DIVERIFIKASI PADA CLONE | `supabase/smoke/anon-access-smoke.sql` PASS; `supabase/smoke/cms-rpc-smoke.sql` PASS dan berakhir `ROLLBACK` |
| B-06 — envelope API | SELESAI | JSON `/api/admin/*` mendapat boolean `ok`; field lama dipertahankan |
| B-07 — helper auth | SELESAI | 14 route CMS memakai `requireAdminApi()` |
| Tata kelola konten | SELESAI DI SOURCE | Statistik beranda dihitung dari koleksi; fallback dan empty state diperbaiki. Konten CMS aktif tidak ditimpa |

## Snapshot dan retensi

- Snapshot pra-perubahan dibuat sebelum DDL: `2d48e9a4-e3b4-4b86-973d-bf8bcc226c2d`.
- `pg_cron` versi 1.6.4 aktif pada clone.
- Job `astro-cms-snapshot-retention`: setiap hari 03:17 UTC; hapus snapshot lebih tua dari 30 hari, kecuali 10 snapshot terbaru.
- Job `astro-cron-run-history-retention`: setiap hari 03:27 UTC; hapus riwayat cron lebih tua dari 7 hari.
- Kedua job diverifikasi tercatat dan aktif.
- Snapshot `backup_private.cms_snapshots` tetap berupa payload JSON di schema privat (RLS aktif tanpa policy publik); enkripsi aplikasi AES-256-GCM berlaku pada file export/import. Database storage at-rest dikelola platform.

## Migration dan rekonsiliasi

- Histori remote pada clone setelah perubahan: **42 versi**.
- Repository branch semula memiliki 13 migration files; dua migration Fase 1 baru ditambahkan, sehingga source saat ini memiliki 15 migration files.
- Dua migration baru yang cocok dengan versi remote:
  - `20261130174613_phase1_updated_at_triggers_and_public_partial_indexes.sql`
  - `20261130174832_phase1_backup_snapshot_retention.sql`
- Histori penuh 42 remote vs 15 lokal belum direkonsiliasi. Karena itu, jangan gunakan `db push` atau `migration repair` pada project lain/main berdasarkan branch ini sebelum pemetaan lengkap dilakukan. Perubahan Fase 1 yang dibutuhkan telah diterapkan langsung ke clone dan tercatat dalam migration history.
- Supabase `supabase_admin` default ACL yang dikelola platform tidak dapat dicabut dari project SQL. Pemeriksaan smoke membatasi klaim ke role creator `postgres`, yang memang dapat dikendalikan project owner.

## Smoke test database

1. `supabase/smoke/anon-access-smoke.sql` — PASS (DO block selesai tanpa exception).
2. `supabase/smoke/cms-rpc-smoke.sql` — PASS (DO block selesai tanpa exception; keseluruhan transaksi diakhiri `ROLLBACK`).
3. Verifikasi indeks parsial — PASS, dua index ditemukan di `pg_indexes`.
4. Verifikasi trigger — PASS, 13 trigger terpasang.
5. Verifikasi cron — PASS, extension 1.6.4 dan dua job aktif.
6. Snapshot pra-perubahan — PASS, ID tercatat di atas.

## Verifikasi source

Perubahan enkripsi backup dan UI import/export baru saja ditambahkan setelah CI terakhir yang mencatat 92/92 test lulus. Karena itu, status CI lama tidak boleh dipakai sebagai bukti final untuk perubahan terakhir. Jalankan ulang workflow GitHub Actions pada head branch terbaru dan pastikan test baru `backup-crypto.test.ts`, Astro check, ESLint, dan build lulus.

## Batas yang masih berlaku

- Cloudflare Worker clone `astro-web` telah menerima deployment versi di atas. Tidak ada deployment yang diarahkan ke production utama.
- Tidak ada perubahan pada production utama.
- Bucket Storage tetap publik; mitigasi token acak berlaku untuk objek baru, sedangkan media lama tetap memiliki path lama.
- Snapshot internal tidak memakai application-level encryption; aksesnya dibatasi oleh schema privat dan RLS.
- Full logical dump PostgreSQL dan salinan byte Storage off-site bukan deliverable Fase 1 pada roadmap; keduanya tetap bagian dari pemulihan bencana/operasional.
- Konten CMS aktif tidak diubah karena itu merupakan materi publik yang perlu persetujuan pemilik konten.
