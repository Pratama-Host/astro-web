# Changelog

Semua perubahan penting pada proyek ini didokumentasikan pada file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan proyek ini memakai penomoran versi semantik sebisanya.

## [Unreleased]

### Ditambahkan

- Fase 0 (Stabilisasi & Fondasi Rilis):
  - `tsconfig.json` dengan konfigurasi `astro/tsconfigs/strict` untuk type-check ketat.
  - ESLint flat config (`@eslint/js`, `typescript-eslint`, `eslint-plugin-astro`), script `npm run lint`, dan integrasi lint ke `npm run validate` sehingga menjadi gate CI.
  - `CONTRIBUTING.md` berisi alur branch, konvensi commit, aturan perubahan database, dan checklist PR.

### Diubah

- `engines.node` dinaikkan ke `>=24.0.0` agar selaras dengan `.nvmrc` (`24.22.1`) dan perkakas dev/CI.
- `session: false` pada `astro.config.mjs` karena autentikasi admin memakai cookie HMAC sendiri, sekaligus mencegah adapter Cloudflare menuntut binding KV `SESSION` yang tidak pernah didefinisikan.
- Perbaikan tipe di beberapa halaman/komponen agar lolos TypeScript strict (anotasi tipe eksplisit dan cast sempit).

### Dihapus

- `.github/workflows/azure-webapps-node.yml` (workflow Azure Web App yang tidak relevan).
- `libraries.txt` (daftar library Wokwi yang tidak relevan).
- `public/offline.html` (legacy; rute `/offline` dilayani `src/pages/offline.astro`).

### Diketahui (NEEDS_EXTERNAL)

- Rekonsiliasi migrasi lokal vs remote dan penerapan skema tertunda (butuh akses project Supabase).
- Backup off-site database/Storage beserta uji restore belum dilakukan (butuh infrastruktur eksternal).
- Item ini dilacak di `docs/DATABASE-STATE.md`, `docs/BACKUP-RESTORE-RUNBOOK.md`, dan `docs/EXECUTION-REPORT-2026-11-14.md`.

## [2026-11-14]

### Ditambahkan

- Validasi backup (`src/lib/backup-validation.ts`) dan endpoint backup CMS.
- Migrasi: `cms_backup_announcements_agenda`, `harden_public_default_privileges`, `cms_schema_advisor_cleanup`.
- Regression tests: backup validation, kontrak service worker, kontrak media upload, aksesibilitas dialog anggota.
- Dokumentasi operasional: `DATABASE-STATE.md`, `BACKUP-RESTORE-RUNBOOK.md`, `ADMIN-API-CONTRACT.md`.

### Diubah

- Sitemap SEO menghormati `noindex`; cache service worker dipersempit; batas query/list ditambahkan.
- Error detail internal ditutup pada sebagian API; batch media uploader diperkeras (allowlist, validasi signature/path, dry-run).

### Catatan

- Tidak ada perubahan pada Supabase hosted pada sesi ini; pemeriksaan bersifat read-only. Detail di `docs/EXECUTION-REPORT-2026-11-14.md`.
