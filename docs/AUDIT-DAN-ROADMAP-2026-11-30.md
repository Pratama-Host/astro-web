# Audit Menyeluruh & Roadmap Pengembangan — astro-web

> **Tanggal audit:** 30 November 2026
> **Objek:** Repositori `astro-web` (Website Kelas TKJ XII-9 SMK Muhammadiyah Belitang + CMS)
> **Lingkup:** Seluruh lapisan — frontend (Astro/CSS/JS), backend (API + lib), database (Supabase), testing, CI, tooling, dokumentasi.
> **Sifat:** Read-only. Tidak ada perubahan pada source aplikasi, database, atau deployment yang dilakukan saat audit. Satu-satunya aksi tulis adalah dokumen ini.

---

## 1. Ringkasan Eksekutif

`astro-web` adalah aplikasi **Astro SSR** (Astro 7.4.5 + `@astrojs/cloudflare` 14.4.4) yang di-deploy sebagai **Cloudflare Worker**, memakai **Supabase** (PostgreSQL + Storage) sebagai backend, dan dilengkapi **CMS internal** di `/pengembang/admin`. Kode dibagi menjadi lapisan presentasi, aplikasi, data, media, dan runtime yang cukup rapi untuk proyek kelas sekolah.

**Kabar baik terverifikasi:** Pada audit ini seluruh rantai validasi **lulus** di lingkungan sandbox:

| Perintah | Hasil |
|---|---|
| `npm ci` | ✅ Sukses (454 paket) |
| `astro check` (bagian `npm run validate`) | ✅ Lulus |
| `vitest run` | ✅ **15 file test, 80 test lulus** |
| `astro build` | ✅ Sukses (server output, Cloudflare adapter) |

Ini penting karena dokumen `docs/EXECUTION-REPORT-2026-11-14.md` menyatakan status `NOT RUN / NEEDS_RUNTIME` untuk check/test/build. Pada audit ini status tersebut **naik menjadi terverifikasi lulus** untuk check, test, dan build.

**Kabar yang perlu ditindaklanjuti:** Fondasi keamanan runtime sudah baik (HMAC session, rate limit login, magic-byte media validation, RLS + column grants, error generik), tetapi terdapat **kesenjangan tooling (lint & TypeScript strict tidak aktif), utang arsitektur CSS, drift migrasi database, celah operasional (tidak ada staging/backup teruji), serta beberapa risiko konfigurasi deploy**. Sebagian besar temuan bersifat **Medium**, dengan beberapa **High** pada area operasional & fondasi.

### Skor kematangan (0–5)

| Area | Skor | Catatan singkat |
|---|:--:|---|
| Arsitektur & struktur kode | 4 | Pemisahan lapisan jelas, dependency minimal (3 runtime). |
| Keamanan (dasar) | 3.5 | Kontrol kuat, tapi session stateless & blast radius service-role. |
| Database & RLS | 3 | Desain RLS baik, tapi drift migrasi & tanpa trigger/index tertentu. |
| Frontend & UI/UX | 3 | Berfungsi, tetapi utang CSS besar & intro memblokir. |
| Aksesibilitas | 3 | Ada dasar (skip link, fokus, reduced-motion), belum tuntas. |
| Testing | 3 | 80 unit test baik; **tidak ada** integrasi/E2E. |
| CI & Tooling | 2.5 | CI jalan, tapi lint & TS strict tidak aktif; workflow Azure mati. |
| Dokumentasi | 4 | Sangat lengkap (7 dokumen), tetapi beberapa file rujukan hilang. |
| Operasional & rilis | 2 | Belum ada staging/disposable, backup teruji, observabilitas error. |
| **Rata-rata** | **3.1 / 5** | Fondasi kuat, kematangan operasional & tooling jadi prioritas. |

---

## 2. Metodologi & Bukti

1. **Analisis statis menyeluruh** atas 107 berkas source (~25.452 baris) di `src/`, seluruh `supabase/migrations/`, `tests/`, `scripts/`, `public/`, `.github/`, serta konfigurasi root.
2. **Pembedahan per lapisan** oleh 4 alur audit paralel: frontend, backend/API+lib, database, dan testing/CI/tooling.
3. **Eksekusi nyata (bukan klaim):** pemasangan dependency dan menjalankan `npm run validate` (check + test + build).
4. **Verifikasi silang** klaim dokumentasi internal (README, `docs/DATABASE-STATE.md`, `docs/EXECUTION-REPORT-2026-11-14.md`, `docs/UIUX-REFORM.md`) terhadap source dan hasil build.

**Batas bukti:** Audit **tidak** melakukan deploy, tidak menyentuh Supabase hosted, dan tidak menjalankan browser/E2E. Temuan yang bergantung pada runtime hosted (RLS aktual, hasil deploy, perilaku Worker) ditandai *NEEDS_RUNTIME/NEEDS_DEPLOY*.

---

## 3. Peta Sistem (ringkas)

```text
Browser / Admin
   │
   ▼
Cloudflare Worker (Astro SSR, output: 'server', assets → ./dist)
   │  middleware.ts  → security headers + kebijakan cache (no-store admin/draft)
   ├── Halaman publik  ─────────► src/lib/data.ts ─► Supabase PUBLIC client (anon + RLS)
   │        └── fallback lokal G.json bila Supabase gagal
   ├── API admin /api/admin/* ──► isAdminRequest (HMAC cookie + origin) ─► Supabase ADMIN client (service-role)
   │        └── logCmsAction ─► admin_audit_logs + purge cache 'site-html'
   └── API publik /api/public/settings ─► getSettings()
                                          │
Supabase: PostgreSQL (15 tabel + RLS + RPC)  •  Storage bucket 'astro' (publik, 20 MiB, MIME allowlist)
```

**Titik masuk penting**

| Lapisan | Berkas kunci |
|---|---|
| Middleware | `src/middleware.ts` |
| Data access | `src/lib/data.ts` (mapping, fallback, TTL cache, resolusi `storage://`) |
| Supabase clients | `src/lib/supabase.ts` (public/anon vs admin/service-role) |
| Auth admin | `src/lib/admin-auth.ts` (HMAC cookie, origin check, password) |
| Validasi CMS | `src/lib/cms-admin.ts` (batas byte stream, validasi URL/media) |
| Validasi media | `src/lib/media-validation.ts` (magic bytes) |
| API admin | `src/pages/api/admin/*.ts` (17 endpoint) |
| Skema DB | `supabase/migrations/*.sql` (13 berkas) |
| CMS UI | `src/pages/pengembang/admin.astro` + `src/scripts/admin/*.js` |

---

## 4. Inventaris & Metrik

| Metrik | Nilai |
|---|---:|
| Total berkas source | 107 |
| Total baris source (`src`) | ~25.452 |
| Halaman `.astro` publik | 11 + `sitemap.xml.ts`, `robots.txt.ts` |
| Komponen | 12 |
| Layout | 2 (`Layout.astro`, `DeveloperLayout.astro`) |
| Skrip klien | 30 (`src/scripts/*.js` + `src/scripts/admin/*.js`) |
| Stylesheet | 18 |
| Endpoint API admin | 17 |
| Berkas migrasi SQL | 13 (~1.149 baris) |
| Berkas test | 15 (~696 baris, 80 test) |
| `!important` di CSS | **299** (ui.css 60, tombol.css 53, anggota.css 49, …) |
| Penggunaan `as any` | 10 (6 berkas TS) |
| Dependency runtime | 3 (`astro`, `@astrojs/cloudflare`, `@supabase/supabase-js`) |

**Berkas terbesar (kandidat refactor):** `developer-portfolio.css` 3.555 baris, `admin.css` 1.772, `ui.css` 1.174, `tata-letak.css` 1.146, `animasi.css` 897, `developer-portfolio.js` 855, `pengembang.astro` 552.

---

## 5. Temuan Audit

Legenda severitas: 🔴 **High** · 🟠 **Medium** · 🟡 **Low** · ✅ **Baik**

### 5A. Build, Tooling, CI & DX

| ID | Sev | Temuan | Bukti | Dampak | Rekomendasi |
|---|:--:|---|---|---|---|
| T-01 | 🔴 | **ESLint dikonfigurasi tetapi tidak terpasang.** Ada `eslint.config.js`, tetapi `eslint` bukan dependency dan tidak ada script `lint`/step CI. | `eslint.config.js`; `package.json` (tidak ada `eslint`); `.github/workflows/ci.yml` | Lint tidak pernah berjalan; aturan hanya dekoratif. | Tambahkan `eslint` (+`@typescript-eslint`, plugin Astro) sebagai devDependency, script `lint`, dan gate CI. |
| T-02 | 🔴 | **Tidak ada `tsconfig.json`.** `astro check` berjalan dengan default yang longgar. | Tidak ada `tsconfig.json` di root (terverifikasi) | TypeScript longgar → `as any`, kesalahan tipe mudah lolos. | Tambahkan `tsconfig.json` dengan `strict: true` dan `extends: astro/tsconfigs/strict`, lalu perbaiki error bertahap. |
| T-03 | 🟠 | **Workflow Azure mati/keliru.** `azure-webapps-node.yml` menargetkan Azure Web App (bukan Cloudflare), pakai Node `20.x`, dan `npm install` (bukan `npm ci`). | `.github/workflows/azure-webapps-node.yml:28,47,74` | Dead code membingungkan; risiko gagal/deploy keliru bila diaktifkan. | Hapus berkas ini. |
| T-04 | 🟠 | **Inkonsistensi versi Node.** `engines >=22.23.4`, `.nvmrc = 24.22.1`, workflow Azure `20.x`. | `package.json:52-54`, `.nvmrc:1`, `azure-webapps-node.yml:28` | Ekspektasi lingkungan tak seragam. | Selaraskan pada satu versi LTS (mis. 24.x) di seluruh berkas. |
| T-05 | 🟠 | **`CONTRIBUTING.md` dan `CHANGELOG.md` hilang** padahal dirujuk README & PR template. | `README.md:1274`; `.github/PULL_REQUEST_TEMPLATE.md:10` (terverifikasi tidak ada filenya) | Checklist PR tak dapat dipenuhi; kontributor bingung. | Buat kedua berkas atau hapus rujukannya. |
| T-06 | 🟡 | **CI tidak menjalankan lint/format, tidak ada artifact, tidak ada gate coverage.** `vitest` hanya `reporter: ['text']` tanpa threshold. | `.github/workflows/ci.yml`; `vitest.config.ts:7` | Kualitas tidak terjaga otomatis. | Tambah lint + coverage dengan threshold minimum. |
| T-07 | 🟡 | **`libraries.txt` tidak relevan** (isi "Wokwi Library List" — simulator Arduino). | `libraries.txt` | Sisa proyek lain; mengotori repo. | Hapus. |
| T-08 | ✅ | **CI dasar solid:** `contents: read`, `npm ci`, `npm audit --audit-level=high`, `npm run validate`. | `.github/workflows/ci.yml:8-27` | Prinsip least-privilege terjaga. | Pertahankan; tambahkan langkah yang hilang. |
| T-09 | 🟠 | **Risiko deploy: binding `SESSION` (KV) tidak didefinisikan** padahal adapter melaporkan mengaktifkan session Cloudflare KV. | `wrangler.json` (tak ada `kv_namespaces`); log build: *"Enabling sessions with Cloudflare KV with the 'SESSION' KV binding."* | Potensi error runtime pada Worker bila session disentuh. | Verifikasi saat deploy; tambahkan binding KV `SESSION` **atau** nonaktifkan sessions Astro secara eksplisit. *NEEDS_DEPLOY.* |

### 5B. Frontend, UI/UX & Aksesibilitas

| ID | Sev | Temuan | Bukti | Dampak | Rekomendasi |
|---|:--:|---|---|---|---|
| F-01 | 🟠 | **Intro memblokir konten ~4,8 detik.** 3500 ms progress + 500 ms jeda + 800 ms fade. | `src/scripts/beranda.js:57,62-71`; `src/components/Intro.astro` | Menahan akses konten utama; buruk untuk konversi & persepsi performa. | Jadikan non-blocking (konten langsung terlihat), tombol lewati lebih terlihat, hormati reduced-motion (sudah ada). |
| F-02 | 🟠 | **Utang CSS besar:** 299 `!important`; `ui.css` adalah lapisan override ber-`!important` yang dimuat terakhir. | `src/styles/ui.css` (60), `tombol.css` (53), `anggota.css` (49), dst. | Sulit dipelihara, risiko regresi saat ubah gaya. | Ratchet-down per berkas (turunkan baseline di `tests/css-quality.test.ts`) dimulai dari `animasi.css`, `ui.css`, `tombol.css`, `anggota.css`. |
| F-03 | 🟠 | **Berkas monolitik:** `developer-portfolio.css` 3.555 baris & `developer-portfolio.js` 855 baris. | `src/styles/developer-portfolio.css`, `src/scripts/developer-portfolio.js` | Sulit diuji & di-refactor. | Pecah per komponen/fitur; ekstrak state SPA. |
| F-04 | 🟠 | **`aria-modal="false"` pada dialog intro** (pola ARIA tidak konsisten). | `src/components/Intro.astro:6-9` | Membingungkan pembaca layar. | Gunakan `aria-modal="true"` atau hapus atribut; sinkronkan dengan manajemen fokus. |
| F-05 | 🟠 | **Tema `red` mati:** CSS mendefinisikan `[data-theme="red"]`, tetapi kode hanya mengizinkan `light/dark/blue`. | `src/styles/dasar.css:179-202`; `src/scripts/tema.js:5`; `Layout.astro:34` | Kode mati & kebingungan desain. | Hapus gaya `red` atau daftarkan sebagai tema resmi. |
| F-06 | 🟡 | **`offline.html` adalah sisa legacy.** Merujuk `./pokok/gaya/dasar.css` dan `./index.html`; `sw.js` justru memakai `/offline`. | `public/offline.html:31,101`; `public/sw.js:12` | Dead asset ikut dikirim; membingungkan. | Hapus `public/offline.html`. |
| F-07 | 🟡 | **Sisa penamaan proyek lama** ("TKJ XI-9", `pokok/skrip/…`, `halaman/beranda/…`) pada komentar & header skrip. | 32 kemunculan di 23 berkas (mis. `src/scripts/utama.js:1`, `beranda.js:1`) | Kebingungan pemeliharaan. | Bersihkan penamaan/komentar. |
| F-08 | 🟡 | **Polusi scope global & properti non-standar** pada skrip klien (`window.terbukaLightbox`, `document.hasUserInteracted`). | `src/scripts/galeri.js`, `src/scripts/audio.js` | Risiko bentrok & sulit diuji. | Ganti dengan modul/state lokal. |
| F-09 | 🟡 | **Animasi dek-oratif tanpa guard reduced-motion** (mis. glitch 404, marquee). | `src/pages/404.astro` | Ketidaknyamanan bagi pengguna reduce-motion. | Bungkus dengan `@media (prefers-reduced-motion: reduce)`. |
| F-10 | 🟡 | **404 melakukan redirect otomatis** (laporan UX). | `src/pages/404.astro` | Menghilangkan kendali pengguna. | Nonaktifkan redirect otomatis. |
| F-11 | ✅ | **Dasar aksesibilitas baik:** skip link, breadcrumbs + JSON-LD, fokus, dialog pakai `inert`, beberapa animasi hormati reduced-motion. | `Layout.astro:149`; `src/components/Breadcrumbs.astro`; `tests/member-dialog-accessibility.test.ts` | Fondasi siap dikembangkan. | Lanjutkan audit a11y menyeluruh (WCAG AA). |

### 5C. Backend, API & Keamanan

| ID | Sev | Temuan | Bukti | Dampak | Rekomendasi |
|---|:--:|---|---|---|---|
| B-01 | 🔴 | **Session stateless tanpa revokasi.** Logout hanya menghapus cookie; token HMAC berlaku 8 jam tanpa cara menonaktifkan. | `src/lib/admin-auth.ts:25-38`; `src/pages/api/admin/logout.ts` | Token bocor = akses penuh hingga 8 jam; tak ada "logout semua perangkat"/ganti password invalidasi. | Tambahkan penyimpanan session server-side (tabel/KV) dengan ID + revokasi, atau token versioning. |
| B-02 | 🟠 | **`deepMerge` rentan prototype pollution.** Tidak menyaring key `__proto__`/`constructor`. | `src/lib/data.ts:40-51` | Data settings/backup yang dimanipulasi dapat mencemari prototype. | Tolak key berbahaya (`__proto__`, `constructor`, `prototype`) sebelum merge. |
| B-03 | 🟠 | **Cache-tag `site-html` terlalu luas & merangkap JSON API.** Setiap mutasi mem-purge seluruh HTML; `/api/public/settings` (JSON) memakai tag `site-html`. | `src/lib/cms-admin.ts:29`; `src/middleware.ts:55`; `src/pages/api/public/settings.ts:9` | Invalidasi boros; tag tidak tepat semantik. | Pisahkan tag per jenis (mis. `public-html`, `public-json`); purge selektif. |
| B-04 | 🟠 | **Blast radius service-role luas.** Client admin (service-role) dipakai juga jalur publik (`getNavigation`), melewati RLS. | `src/lib/data.ts:240`; `src/lib/supabase.ts` | Satu celah injeksi pada jalur admin berdampak ke seluruh DB. | Kurangi pemakaian service-role; untuk navigasi, andalkan RLS/kolom aman bila memungkinkan. |
| B-05 | 🟠 | **Rate limit hanya per-IP.** Tidak ada pembatasan per-akun/distributed; IP bergantung `cf-connecting-ip`. | `src/pages/api/admin/login.ts:25-33` | Rentan brute-force terdistribusi. | Tambah rate limit per-akun + backoff; perkuat verifikasi IP produksi. |
| B-06 | 🟠 | **Inkonsistensi bentuk respons API.** Sebagian `{data}`, sebagian `{ok:true,data}`; `snapshot` ada/tidak tak seragam. | 17 endpoint `src/pages/api/admin/*` | Klien CMS rawan salah parsing. | Standarkan envelope respons (`{ok, data}` / `{ok:false, error}`). |
| B-07 | 🟡 | **Boilerplate auth+cek Supabase berulang** di tiap endpoint. | 17 berkas `src/pages/api/admin/*` | Duplikasi; mudah lupa. | Ekstrak helper `requireAdmin()`/`withAdmin()`. |
| B-08 | 🟡 | **CSP longgar pada `img-src/media-src` (`http:`)** dan `script-src 'unsafe-inline'`. | `src/middleware.ts:8-9,5` | Permukaan serangan lebih luas. | Persempit `img/media-src` ke `https:`; evaluasi nonce untuk script. |
| B-09 | 🟡 | **`public/_headers` tidak setara middleware:** tanpa `X-Frame-Options` & `frame-ancestors`. | `public/_headers` vs `src/middleware.ts:12,26` | Aset statis kurang proteksi clickjacking. | Samakan header antara `_headers` dan middleware. |
| B-10 | 🟡 | **`as any` (10×)** menurunkan type safety di beberapa route. | `media.ts`(2), `anggota.ts`(3), `gallery.ts`(2), `collections.ts`, `sections.ts`, `navigation.ts` | Bug tipe tersembunyi. | Perbaiki setelah TS strict aktif (T-02). |
| B-11 | 🟡 | **`logCmsAction` fire-and-forget** & selalu purge cache. | `src/lib/cms-admin.ts:15-30` | Audit gagal senyap; invalidasi berlebih. | Pertahankan best-effort, tapi pisahkan purge dari logging. |
| B-12 | ✅ | **Kontrol kuat yang sudah benar:** batas byte pada stream (`readRequestBytes`), validasi URL/media, magic-byte upload + penolakan SVG, error generik, rate-limit login via RPC, path-traversal guard. | `src/lib/cms-admin.ts:41-95`; `src/lib/media-validation.ts`; `src/pages/api/admin/media.ts:20-28`; `tests/media-validation.test.ts` | Pertahanan berlapis nyata. | Pertahankan & tambah integration test (lihat E-01). |

### 5D. Database, RLS & Migrasi

| ID | Sev | Temuan | Bukti | Dampak | Rekomendasi |
|---|:--:|---|---|---|---|
| D-01 | 🔴 | **Drift migrasi lokal vs remote.** Lokal 13 berkas; remote 21 migrasi; baseline tak boleh dijalankan ulang; perbedaan timestamp (`20261113211300` vs `20261113143902`). | `supabase/migrations/`; `docs/DATABASE-STATE.md:22-66` | Rollout migrasi berisiko; blocker operasional. | Rekonsiliasi histori (bandingkan definisi fungsi/policy/grant aktual) sebelum `db push`; uji di project disposable. |
| D-02 | 🔴 | **Tanpa environment disposable/staging** → migrasi tak dapat diuji aman. | `docs/EXECUTION-REPORT-2026-11-14.md` (DB-04 BLOCKED) | Perubahan skema berisiko ke data aktif. | Buat project Supabase disposable khusus uji migrasi. |
| D-03 | 🟠 | **Restore CMS menimpa/menambah `admin_audit_logs`** → integritas jejak audit berisiko. | `supabase/migrations/20261114150000_...sql` (restore menyertakan audit) | Audit trail dapat dirusak oleh restore. | Kecualikan `admin_audit_logs` dari restore, atau tandai sebagai append-only. |
| D-04 | 🟠 | **Backup memuat PII (NIS)** & data privat; penanganan/tanpa retensi terjadwal. | `export_tkj_cms_backup()`; `docs/DATA-CLASSIFICATION.md:23-26` | Risiko privasi bila file backup bocor. | Enkripsi backup, akses terbatas, tetapkan kebijakan retensi. |
| D-05 | 🟠 | **Tidak ada trigger `updated_at`.** Hanya `default now()`; update bergantung kode. | Tidak ada `CREATE TRIGGER` di `supabase/migrations/*` | `updated_at` bisa basi pada update langsung. | Tambah trigger `set_updated_at` per tabel. |
| D-06 | 🟡 | **Indeks kurang untuk filter RLS & query publik** (`anggota.visible`, `galeri.visible`). | `20261106000100_baseline.sql:180-193` | Potensi seq scan saat data bertumbuh. | Tambah indeks parsial pada kolom `visible` bila volume naik. |
| D-07 | 🟡 | **Default privileges hanya dicabut untuk `postgres`/`supabase_admin`.** | `20261114150100_harden_public_default_privileges.sql` | Role creator lain bisa tetap memberi akses. | Perluas cakupan role creator setelah verifikasi. |
| D-08 | 🟡 | **Bucket Storage publik tanpa proteksi path** → objek draft dapat diakses bila path ditebak. | `20261113130520_...sql:30-38`; `docs/DATABASE-STATE.md:113` | Media belum-publik berpotensi terekspos. | Pertimbangkan private bucket + signed URL, atau token acak pada path. |
| D-09 | ✅ | **RLS menyeluruh & column-grant baik:** 15 tabel RLS aktif; `anggota.nis` tak dibaca anon; RPC hanya `service_role`; SMOKE test memverifikasi. | `supabase/smoke/anon-access-smoke.sql`; `20261113130505_...sql` | Perlindungan PII nyata. | Pertahankan; jalankan smoke di disposable. |

### 5E. Testing & Kualitas

| ID | Sev | Temuan | Bukti | Dampak | Rekomendasi |
|---|:--:|---|---|---|---|
| E-01 | 🟠 | **Tidak ada integration/E2E test.** Semua uji adalah unit test fungsi lib; halaman `.astro`, middleware, dan endpoint tidak dijalankan. | `tests/*` (15 berkas); `vitest.config.ts` | Integrasi DB/HTTP tak divalidasi. | Tambah E2E (Playwright) + integration test API terhadap Supabase disposable. |
| E-02 | 🟠 | **Sebagian test bersifat "kontrak string-matching"** (bukan perilaku). | `tests/member-dialog-accessibility.test.ts`, `service-worker-contract.test.ts`, `media-upload-contract.test.ts` | Memberi rasa aman palsu; tak menangkap regresi runtime. | Lengkapi dengan test perilaku nyata (DOM/SW simulate). |
| E-03 | 🟡 | **Tidak ada coverage threshold** & belum ada test untuk rate-limit, audit logging, sitemap/robots, middleware header. | `vitest.config.ts`; `tests/*` | Area kritis tanpa jaring pengaman. | Tetapkan threshold & tambah test area tersebut. |
| E-04 | ✅ | **80 unit test lulus** mencakup auth, validasi CMS, media, mapper data, kontras warna, TTL cache, guardrail CSS. | `npm run validate` (30 Nov 2026) | Kualitas inti terjaga. | Pertahankan & perluas. |

### 5F. Dokumentasi & Operasional

| ID | Sev | Temuan | Bukti | Dampak | Rekomendasi |
|---|:--:|---|---|---|---|
| O-01 | 🟠 | **Tidak ada observabilitas error/error-tracking** (hanya `observability.enabled` + log console). | `wrangler.json:13-15`; `src/lib/data.ts:12` | Insiden sulit dideteksi proaktif. | Integrasikan error tracking (mis. Sentry/Cloudflare Logpush) + alerting. |
| O-02 | 🟠 | **Backup off-site & restore drill belum ada.** | `docs/BACKUP-RESTORE-RUNBOOK.md`; `docs/EXECUTION-REPORT...` (DB-06) | DR tak terbukti. | Jadwalkan dump + Storage backup ke lokasi terpisah; uji restore berkala. |
| O-03 | 🟡 | **Dokumentasi menyebut status verifikasi yang kini usang** (build/test sudah lulus). | `docs/EXECUTION-REPORT-2026-11-14.md` | Membingungkan pembaca. | Perbarui status setelah audit ini. |
| O-04 | ✅ | **Dokumentasi sangat lengkap:** README, kontrak API, runbook backup, klasifikasi data, state DB, reconciliation, reform UI/UX. | `docs/*.md` (7+ berkas) | Onboarding kuat. | Jaga keakuratannya. |

---

## 6. Matriks Prioritas (Impact × Effort)

| Prioritas | Item | Impact | Effort |
|---|---|:--:|:--:|
| **P0** | D-01/D-02 Rekonsiliasi migrasi + environment disposable | tinggi | sedang |
| **P0** | T-01/T-02 Aktifkan lint + `tsconfig` strict | tinggi | sedang |
| **P0** | T-09 Verifikasi/nonaktifkan binding `SESSION` KV sebelum deploy | tinggi | rendah |
| **P0** | O-02 Backup off-site + uji restore | tinggi | sedang |
| **P1** | B-01 Revokasi session server-side | tinggi | sedang |
| **P1** | B-02 Prototype pollution guard | sedang | rendah |
| **P1** | B-03/B-11 Cache tag & purge selektif | sedang | rendah |
| **P1** | F-01 Intro non-blocking | sedang | rendah |
| **P1** | T-03/T-05 Bersihkan workflow Azure, buat CONTRIBUTING/CHANGELOG | sedang | rendah |
| **P2** | F-02/F-03 Refactor CSS & pecah monolit | sedang | tinggi |
| **P2** | E-01 E2E + integration test | tinggi | tinggi |
| **P2** | D-03/D-04/D-05 Integritas backup, PII, trigger `updated_at` | sedang | sedang |
| **P3** | F-04/F-05/F-06/F-09/F-10 Perbaikan a11y & kebersihan | rendah | rendah |
| **P3** | O-01 Error tracking | sedang | rendah |

---

## 7. Rundown Pengembangan Besar-Besaran (Roadmap)

Roadmap disusun **berfase**, dengan prinsip: *stabilkan fondasi → benahi data → rapikan pengalaman → perkuat CMS → skala & matangkan*.

### Fase 0 — Stabilisasi & Fondasi Rilis (P0)
**Tujuan:** menjadikan proyek aman untuk dirilis & dipelihara; menghapus blocker operasional.

Deliverable:
- Rekonsiliasi histori migrasi lokal vs remote; dokumentasikan pemetaan; siapkan `supabase` project **disposable** untuk uji migrasi (D-01, D-02).
- `tsconfig.json` strict + perbaikan error bertahap (T-02).
- ESLint terpasang + script `lint` + gate CI (T-01, T-06).
- Verifikasi/penetapan binding KV `SESSION` **atau** menonaktifkan Astro sessions sebelum deploy (T-09).
- Hapus `azure-webapps-node.yml` & `libraries.txt`; selaraskan versi Node (T-03, T-04, T-07).
- Buat `CONTRIBUTING.md` & `CHANGELOG.md` atau hapus rujukan (T-05).
- Backup off-site + **uji restore** pertama di staging (O-02).

**Exit criteria:** CI hijau dengan lint+strict; migrasi tervalidasi di disposable; deploy smoke test lulus; restore drill terdokumentasi.

### Fase 1 — Data & Konten yang Tepercaya (P1)
**Tujuan:** menjadikan lapisan data aman, konsisten, dan berintegritas.

Deliverable:
- Guard prototype pollution pada `deepMerge` (B-02).
- Kebijakan backup: kecualikan/append-only `admin_audit_logs`; enkripsi backup & kebijakan retensi PII (D-03, D-04).
- Trigger `updated_at` per tabel + indeks parsial `visible` (D-05, D-06).
- Jalankan smoke SQL RLS di disposable; perluas cakupan default-privileges (D-07, D-09).
- Strategi Storage: private bucket + signed URL **atau** token acak pada path media (D-08).
- Standarkan envelope respons API & ekstrak helper auth (B-06, B-07).
- Tata kelola konten: sumber tunggal statistik, audit nada bahasa, empty state Galeri/Pengumuman yang informatif.

**Exit criteria:** backup/restore terbukti dapat diandalkan; RLS & PII terverifikasi; API konsisten.

### Fase 2 — Desain Sistem, UX & Aksesibilitas (P1–P2)
**Tujuan:** pengalaman publik yang cepat, konsisten, dan inklusif.

Deliverable:
- Definisikan design token terpadu (warna, tipografi, spacing, radius, elevation, fokus, motion) & dokumentasikan.
- **Intro non-blocking** + tombol lewati jelas + `prefers-reduced-motion` menyeluruh (F-01, F-09).
- Ratchet-down `!important` per berkas, pecah `developer-portfolio.css/js` (F-02, F-03).
- Perbaikan a11y: `aria-modal`, fokus, kontras WCAG AA, target sentuh 44px, hapus redirect otomatis 404, hapus tema/asset mati (F-04, F-05, F-06, F-10).
- Redesain halaman berdasarkan pekerjaan pengguna (Beranda, Anggota, Struktur, Keahlian/TKJ, Galeri, Pengumuman) sesuai `docs/UIUX-REFORM.md`.
- Perbaiki breakpoint header untuk tablet/laptop kecil.

**Exit criteria:** tanpa overflow 320–1440px; WCAG AA; LCP p75 < 2,5 dtk, INP < 200 ms, CLS < 0,1 pada ponsel.

### Fase 3 — CMS & Operasional Kelas (P2)
**Tujuan:** CMS yang aman, jelas, dan efisien bagi pengelola non-teknis.

Deliverable:
- Perbaiki alur draft→preview→publish; konfirmasi perubahan; validasi inline; pemulihan konten.
- Pagination UI + peringatan batas list (kini hanya cap server).
- Penampil audit log & revisi yang ramah.
- (Opsional) Multi-user admin dengan peran (RBAC) + revokasi session server-side (B-01).
- Media manager: cari/filter, pencegahan referensi putus (sudah kuat), thumbnail pipeline.

**Exit criteria:** pengelola dapat menerbitkan/mengembalikan konten tanpa risiko salah terbit; audit & revisi mudah ditelusuri.

### Fase 4 — Kualitas, Observabilitas & Skala (P2–P3)
**Tujuan:** jaring pengaman otomatis dan kesiapan pertumbuhan.

Deliverable:
- E2E (Playwright) + integration test API terhadap disposable; coverage threshold (E-01, E-02, E-03).
- Error tracking + alerting (O-01); dashboard kesehatan Worker/Supabase.
- Preview deployments per PR + smoke test otomatis pasca-deploy.
- Performance budget di CI; audit dependency berkelanjutan.

**Exit criteria:** regresi tertangkap otomatis; insiden terdeteksi & teralarm.

### Fase 5 — Backlog Fitur Besar (inkubasi)
Kandidat fitur setelah fondasi matang (lihat §8).

---

## 8. Backlog Fitur Besar (Kandidat)

| Fitur | Nilai | Ketergantungan |
|---|---|---|
| Multi-user admin + RBAC + revokasi session | keamanan & kolaborasi pengelola | Fase 3 |
| Kalender agenda + ekspor ICS / RSS pengumuman | distribusi informasi | Fase 1 |
| Pencarian anggota/galeri (server + UI) | temu-informasi | Fase 2 |
| Pipeline gambar modern (WebP/AVIF, `srcset`, Astro Image/Cloudflare Images) | performa | Fase 2 |
| Galeri album/kategori + lightbox lanjutan | pengalaman | Fase 2 |
| Profil mandiri anggota (self-service dengan moderasi) | keterlibatan | Fase 3 |
| Analitik privasi (mis. Plausible) | wawasan tanpa cookie | Fase 4 |
| Halaman pernyataan aksesibilitas & kebijakan privasi | kepatuhan | Fase 2 |
| Backup otomatis terjadwal ke R2/off-site | ketahanan | Fase 1 |
| PWA lanjutan (precache cerdas, update prompt) | offline | Fase 4 |

---

## 9. Kriteria Sukses & Definition of Done

**Definition of Done umum (per pekerjaan):**
1. `npm run validate` (check + test + build) **hijau**; bila relevan, lint juga hijau.
2. Tidak ada rahasia/kredensial di diff; `.env` tidak ter-commit.
3. Perubahan skema disertai migrasi aditif + dokumentasi, diuji di disposable.
4. Perubahan API mempertahankan validasi input, auth, dan kebijakan `no-store`.
5. Perubahan UI diuji minimal 1 viewport ponsel + 1 desktop; perubahan a11y diuji keyboard.

**KPI produk & teknis:**
- Semua halaman utama dapat dipakai pada 320–1440 px tanpa overflow.
- Tidak ada intro yang menahan konten; semua animasi dapat dikurangi/dihentikan.
- Kontras teks WCAG AA; fokus keyboard terlihat; tugas utama selesai tanpa mouse.
- LCP p75 < 2,5 dtk · INP p75 < 200 ms · CLS < 0,1 pada ponsel.
- Tidak ada statistik/klaim tanpa sumber; empty state punya penjelasan + langkah lanjut.
- Backup & restore diuji berkala; RLS & PII terverifikasi otomatis.

---

## 10. Risiko & Catatan Penting

1. **Blocker rollout migrasi (D-01/D-02):** jangan `db push`/`migration repair`/reset remote sebelum histori direkonsiliasi & diuji di disposable.
2. **Deploy (T-09):** verifikasi binding `SESSION` sebelum merilis; sesuaikan `wrangler.json` bila perlu.
3. **Batas bukti audit:** temuan bertanda *NEEDS_RUNTIME/NEEDS_DEPLOY* (RLS hosted aktual, perilaku Worker, header di produksi) belum divalidasi dan harus dikonfirmasi saat staging/deploy.
4. **Jangan menurunkan kontrol keamanan** (RLS, validasi upload, service-role server-only) untuk mengatasi error — perbaiki akar masalahnya.
5. **Utang CSS besar:** kerjakan per berkas dengan tangkapan layar sebelum/sesudah dan turunkan baseline `tests/css-quality.test.ts`.
6. **Audit ini tidak mengubah apa pun** pada source, database, atau deployment.

---

## 11. Lampiran — Item Verifikasi Cepat (Quick Wins)

- [ ] Hapus `public/offline.html`, `.github/workflows/azure-webapps-node.yml`, `libraries.txt`.
- [ ] Tambah `tsconfig.json` strict + `eslint` + script `lint`.
- [ ] Buat `CONTRIBUTING.md` & `CHANGELOG.md`.
- [ ] Selaraskan versi Node (engines/.nvmrc/CI).
- [ ] Guard `__proto__` pada `deepMerge`.
- [ ] Pisahkan cache-tag JSON vs HTML.
- [ ] Tambahkan `X-Frame-Options`/`frame-ancestors` ke `public/_headers`.
- [ ] Nonaktifkan auto-redirect 404; perbaiki `aria-modal` intro.
- [ ] Hapus tema/`data-theme="red"` yang tak terpakai.
- [ ] Buat `tsconfig`/lint gate di CI; tambah coverage threshold.

---

*Dokumen ini dihasilkan dari audit read-only pada 30 November 2026. Semua temuan disertai rujukan berkas/baris dan, bila memungkinkan, diverifikasi melalui eksekusi `npm run validate` yang lulus.*
