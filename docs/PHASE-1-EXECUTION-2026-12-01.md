# Laporan eksekusi Fase 1 — 1 Desember 2026

## Status

**SOURCE IMPLEMENTATION: CI PASS**  
**HOSTED DATABASE: BLOCKED — NOT MODIFIED**  
**FASE 1: BELUM MEMENUHI EXIT CRITERIA**

Pekerjaan source berada pada branch `work/phase-1-trusted-data` dan Pull Request #10 (draft). `main` tidak diubah dan tidak ada deployment.

## Perubahan source

| Item roadmap | Status | Bukti |
|---|---|---|
| B-02 — prototype pollution | SELESAI | `src/lib/safe-deep-merge.ts`; key `__proto__`, `constructor`, `prototype` disaring pada base dan override |
| D-03 — audit log pada backup | SELESAI DI LAPISAN API | Export endpoint menghapus `admin_audit_logs`; bundle lama tetap diterima, tetapi audit tidak diimpor |
| D-04 — enkripsi/retensi backup | BELUM SELESAI | Dokumentasi mengklasifikasikan JSON export sebagai plaintext privat; enkripsi aplikasi dan retensi otomatis belum dibuat |
| D-05 — trigger `updated_at` | BLOCKED | 13 tabel memiliki kolom `updated_at`, tetapi tidak ditemukan trigger pada tabel-tabel tersebut |
| D-06 — indeks parsial `visible` | BLOCKED | Tidak ditemukan indeks `visible` pada `anggota` dan `galeri` |
| D-07 — default privileges | BLOCKED | Default ACL `supabase_admin` pada hosted masih memberi hak luas ke `anon` dan `authenticated` |
| D-08 — Storage draft/private | PARTIAL MITIGATION | Upload baru memakai UUID penuh pada object path, tetapi bucket `astro` tetap publik dan path lama tetap dapat diakses publik; private bucket/signed URL belum diterapkan |
| D-09 — RLS | READ-ONLY VERIFIED | 17/17 tabel public memiliki RLS aktif; smoke test belum dijalankan pada disposable |
| B-06 — envelope API | SELESAI | Semua JSON `/api/admin/*` mendapat boolean `ok`, field lama `data`, `snapshot`, dan `error` dipertahankan |
| B-07 — helper auth | SELESAI | 14 route CMS memakai `requireAdminApi()` |
| Tata kelola konten | SELESAI DI SOURCE, CMS AKTIF MENUNGGU REVIEW | Statistik beranda dihitung dari koleksi publik; fallback dan empty state diperbaiki; konten hosted tidak diubah |

## Pemeriksaan Supabase hosted (read-only)

Project ref: `qwffhznzcjorhapzzklr`.

- Histori migrasi remote: **40** versi.
- File migrasi pada repository: **13**.
- Tidak tersedia Supabase branch/disposable pada project saat pemeriksaan.
- Seluruh 17 tabel public yang diperiksa memiliki RLS aktif.
- Tidak ditemukan trigger `updated_at` pada 13 tabel yang memiliki kolom tersebut.
- Tidak ditemukan indeks yang menggunakan kolom `visible` pada tabel `anggota` dan `galeri`.
- Default privileges milik `supabase_admin` masih memberi `anon` dan `authenticated` hak table/sequence/function yang luas untuk objek baru.
- Bucket `astro` bersifat publik, batas file 20 MiB, dan memakai allowlist MIME. Upload baru kini memakai UUID penuh pada object path; ini mengurangi kemungkinan path ditebak, tetapi bukan pengganti otorisasi private bucket.
- `admin_audit_logs` memiliki trigger konteks aktor serta trigger penolak update/delete. Fungsi restore tidak memasukkan tabel tersebut ke daftar tabel yang dipulihkan. Fungsi export database masih menghasilkan field audit; endpoint aplikasi sekarang membuang field tersebut sebelum mengirim file.

## Verifikasi source

GitHub Actions pada commit `af071e56e9b643c8e0f0b647ec2a760d2b58b34f`:

- `npm ci` — PASS
- `npm audit --audit-level=high` — PASS (terdapat temuan moderate yang tidak memenuhi ambang gate)
- `astro check` — 0 error, 0 warning, 2 hint
- ESLint — PASS
- Vitest — **18 file, 91 test PASS**
- `astro build` — PASS

CI memvalidasi source pada runner GitHub. Pemeriksaan tersebut tidak membuktikan RLS runtime, migrasi, Storage, atau deploy hosted.

## Mengapa pekerjaan database dihentikan

Repository memiliki 13 migration file sementara hosted mencatat 40 versi, termasuk versi remote yang tidak ada di lokal dan versi lokal yang tidak muncul pada histori remote. Menjalankan `db push`, `migration repair`, reset, atau DDL langsung pada project aktif tanpa rekonsiliasi berisiko membuat histori dan skema semakin berbeda.

Tidak ada database, Storage, maupun konten hosted yang diubah. Tidak ada migration baru yang dibuat atau diterapkan. Tidak tersedia disposable branch untuk menguji migrasi dengan aman.

## Pekerjaan wajib sebelum Fase 1 dapat dinyatakan selesai

1. Siapkan Supabase disposable/staging yang disetujui dan pastikan biaya/retensinya diketahui.
2. Rekonsiliasi seluruh 40 versi remote terhadap 13 file lokal; bandingkan definisi function, policy, grant, trigger, index, dan schema.
3. Setelah histori selaras, buat migration baru melalui Supabase CLI.
4. Uji trigger `updated_at`, indeks parsial, dan default privileges di disposable.
5. Jalankan smoke test RLS/anon dan RPC CMS pada disposable.
6. Tentukan pemisahan media publik dan draft. Upload baru memakai UUID penuh sebagai mitigasi sementara; jangan ubah bucket `astro` menjadi private sebelum signed URL dan rendering publik diuji.
7. Putuskan enkripsi export dan retensi backup; saat ini CMS JSON masih plaintext.
8. Review dan setujui konten CMS aktif sebelum visi/misi/prestasi diubah.

## Batas eksekusi

Clone lokal tidak berhasil disiapkan pada runtime ini. Source diperiksa dan diperbarui melalui integrasi GitHub (blob/tree/commit) pada branch terpisah. Karena itu, pengujian dilakukan oleh GitHub Actions, bukan command lokal. Tidak ada klaim bahwa aplikasi sudah di-deploy atau database sudah dimigrasikan.
