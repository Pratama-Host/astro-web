# Panduan Kontribusi

Dokumen ini menjelaskan alur kerja, konvensi, dan aturan perubahan untuk proyek **TKJ XII-9 Website** (Astro SSR + Cloudflare Workers + Supabase). Tujuannya menjaga agar setiap perubahan konsisten, teruji, dan aman.

---

## 1. Prasyarat

- Node.js sesuai [`.nvmrc`](.nvmrc) (saat ini `24.22.1`). `package.json` menetapkan `engines.node >=24.0.0`.
- npm `10.9.2` (lihat `packageManager`).
- Wrangler untuk deploy Cloudflare (sudah ada sebagai devDependency).

```bash
npm ci
```

## 2. Perintah Utama

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Astro. |
| `npm run check` | Type-check (`astro check`) dengan TypeScript strict. |
| `npm run lint` | ESLint (flat config: `typescript-eslint` + `eslint-plugin-astro`). |
| `npm test` | Menjalankan seluruh unit test Vitest. |
| `npm run build` | Build produksi Astro (output Cloudflare Worker). |
| `npm run validate` | **Gate wajib**: `check` → `lint` → `test` → `build`. |

Selalu jalankan `npm run validate` sebelum membuka pull request. CI menjalankan perintah yang sama, sehingga build lokal yang lolos akan lolos CI.

## 3. Alur Branch dan Commit

1. Buat branch dari `main` dengan nama deskriptif, mis. `feat/galeri-filter`, `fix/session-cookie`, `docs/backup-runbook`.
2. Commit dalam unit kecil yang fokus.
3. Buka pull request ke `main` memakai [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).
4. Minimal satu review sebelum merge.

### Konvensi pesan commit

Gunakan bentuk imperatif singkat dengan prefiks tipe:

```text
feat: tambah filter kategori pada galeri
fix: tolak upload SVG pada endpoint media
docs: lengkapi runbook backup dan restore
chore: hapus workflow CI yang tidak terpakai
refactor: pisahkan helper validasi CMS
test: tambah kontrak service worker
```

Satu commit = satu perubahan logis. Jelaskan **kenapa**, bukan hanya **apa**.

## 4. Konvensi Kode

- **TypeScript strict** aktif (lihat [`tsconfig.json`](tsconfig.json)). Jangan melemahkan `strict` untuk menghindari error; perbaiki tipenya.
- Hindari `any` yang tidak perlu. Jika terpaksa (mis. batas antar-library), batasi ke baris tersempit dan beri komentar singkat.
- Tidak ada `console.log` yang tertinggal di jalur produksi.
- Ikuti aturan yang sudah ada di [`eslint.config.js`](eslint.config.js). Blok `catch {}` kosong dan regex karakter kontrol diizinkan karena memang disengaja.
- Utamakan mengedit file yang sudah ada daripada membuat file baru.

## 5. Aturan Perubahan Database

- **Tidak ada perubahan destruktif.** Semua perubahan skema harus **aditif** dan berupa migrasi baru di `supabase/migrations/`.
- Jangan mengedit migrasi yang sudah pernah diterapkan ke remote; buat migrasi baru.
- Pertahankan Row Level Security (RLS) dan column grant. Role publik tidak boleh mendapat hak mutasi tabel.
- Fungsi sensitif hanya boleh dieksekusi `service_role`.
- Setiap migrasi baru harus dapat dijalankan ulang tanpa merusak data (idempoten bila memungkinkan).
- Sebelum menerapkan ke project hosted, konfirmasi target dan status riwayat migrasi. Lihat [`docs/DATABASE-STATE.md`](docs/DATABASE-STATE.md) dan [`docs/RECONCILIATION-2026-11-13.md`](docs/RECONCILIATION-2026-11-13.md).

## 6. Keamanan

- Jangan pernah menulis secret, token, atau kredensial ke source, log, atau commit.
- Gunakan Environment Variables untuk `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, dan `SUPABASE_STORAGE_BUCKET`.
- Semua input dari pengguna harus divalidasi di batas sistem (endpoint API / form).
- Aktivitas admin dicatat melalui `logCmsAct`.

## 7. Checklist Pull Request

- [ ] `npm run validate` lolos (`check` + `lint` + `test` + `build`).
- [ ] Tidak ada secret di diff.
- [ ] Perubahan database (jika ada) berupa migrasi baru yang aditif.
- [ ] [`CHANGELOG.md`](CHANGELOG.md) diperbarui pada bagian `Unreleased`.
- [ ] Dokumentasi terkait diperbarui (README / `docs/`) bila perilaku berubah.
