# Runbook backup dan pemulihan

## Empat jenis artefak yang berbeda

| Artefak | Mencakup | Tidak mencakup |
|---|---|---|
| CMS JSON (`/api/admin/backup`) | Data CMS pada tabel yang diekspor: pengaturan, anggota, galeri, guru, skills, konten/draft halaman, navigasi, sections, metadata media, revisi, announcements, agenda | Schema PostgreSQL, grants/RLS, function/trigger, auth users/config, byte file Storage, Cloudflare configuration/secrets |
| PostgreSQL logical dump | Schema dan/atau data sesuai opsi dump; bisa dipakai untuk pemulihan database di project terpisah | Objek file Storage; custom role passwords tidak disertakan dalam daily backups Supabase |
| Storage object copy | Byte file pada bucket, beserta manifest metadata/checksum yang dibuat operator | Schema dan data relasional PostgreSQL |
| Configuration/secrets inventory | Daftar nama setting, project identifiers, build/runtime compatibility dan prosedur pemulihan secret | Nilai secret tidak boleh dimasukkan ke repo/ZIP/log |

**CMS JSON bukan full backup.** Ia mengekspor `media_assets` metadata/path saja; file asli dan thumbnails berada di Storage. Pemulihan database tanpa salinan objek Storage dapat meninggalkan URL/path yang rusak. Backup Supabase juga tidak otomatis mencakup objek Storage. Lihat [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups).

## Kontrak CMS JSON

- Endpoint export: `GET /api/admin/backup`; restore: `POST /api/admin/backup` dengan sesi admin dan konfirmasi eksplisit.
- Limit request/hasil: 20 MiB; maximum 100.000 row per collection.
- Bundle mempertahankan identifier format historis `tkj-xi9-cms-backup`, version `1` untuk kompatibilitas file lama. Nama file unduhan baru menggunakan `tkj-xii9-cms-YYYY-MM-DD.enc.json`.
- Audit awal menemukan dua collection belum masuk ekspor. Pemeriksaan read-only pada clone tanggal 1 Desember 2026 kini memastikan RPC `export_tkj_cms_backup()` aktif mengembalikan array `announcements` dan `agenda_events`. Namun fungsi restore remote telah berevolusi melalui migration sesudah source lokal; histori remote 42 versi vs 15 file lokal. Migration `20261114150000_cms_backup_announcements_agenda.sql` adalah versi source lama, bukan salinan lengkap fungsi remote saat ini. Jangan menjalankan migration lokal atau `db push` sebelum rekonsiliasi penuh.
- Restore menggunakan upsert berdasarkan primary key, bukan replace-table: row yang tidak ada pada file tidak dihapus. File JSON v1 lama yang tidak punya keys announcement/agenda diterima sebagai collection kosong setelah migration baru diterapkan.
- Seluruh perubahan restore dilakukan lewat satu RPC/transaksi; jika satu upsert gagal, transaksi harus rollback. Restore bukan alat penghapusan data total.
- Cache HTML publik di-purge setelah restore berhasil.
- Audit log (`admin_audit_logs`) sengaja tidak disertakan pada export baru: tabel ini append-only dan restore tidak boleh mengubah/mengimpor ulang jejak audit. Bundle lama yang masih memuat field tersebut tetap kompatibel, tetapi field diabaikan.
- Isi backup tetap dapat berisi data internal/anggota, NIS, draft dan revisi. Export baru dibungkus envelope AES-256-GCM; kunci AES diturunkan melalui HKDF-SHA-256 dari secret server-side `ADMIN_SESSION_SECRET` (minimum 32 byte). Nonce acak 96-bit dibuat setiap export dan authentication tag GCM memverifikasi integritas saat import.
- Restore tetap menerima bundle JSON v1 plaintext lama untuk kompatibilitas. Import file terenkripsi harus melalui UI admin yang meminta konfirmasi eksplisit; dekripsi dilakukan server-side dan file tidak perlu dibuka/diubah di browser.
- Simpan salinan `ADMIN_SESSION_SECRET` di secret manager terpisah dan terlindungi. Rotasi secret akan membuat backup terenkripsi lama tidak dapat didekripsi kecuali secret lama dipertahankan untuk pemulihan; lakukan re-export/re-encrypt sebelum menghapus secret lama. Jangan commit secret atau backup.
- Snapshot internal `backup_private.cms_snapshots` menyimpan payload JSON dalam schema privat dengan RLS tanpa policy publik; ini bukan envelope AES aplikasi. Perlindungannya mengandalkan isolasi database dan enkripsi-at-rest platform. Snapshot otomatis dibersihkan setiap hari: lebih dari 30 hari dihapus, tetapi 10 snapshot terbaru dipertahankan.
- Riwayat eksekusi pg_cron dipertahankan 7 hari. Jadwal dapat diperiksa melalui Dashboard > Integrations > Cron atau `cron.job`/ `cron.job_run_details`.

## Logical backup PostgreSQL memakai Supabase CLI v3

Per 14 November 2026, Supabase CLI v3 menjalankan perintah database ke local stack secara default. Untuk database hosted, target harus ditentukan dengan `--remote=<project-ref>`; jangan mengandalkan asumsi `--linked`/target lama. Pastikan baris `Target:` menunjuk project yang memang dimaksud. Hosted changes meminta konfirmasi, tetapi `db dump` sendiri adalah operasi export. Baca [CLI v3 migration guide](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3) dan [CLI db dump reference](https://supabase.com/docs/reference/cli/supabase-db-dump) sebelum menjalankan.

Project yang teramati pada snapshot 14 November:

```text
project ref: qwffhznzcjorhapzzklr
project name: astro
region: ap-southeast-1
```

Jangan memasukkan password koneksi ke command history, file repo, atau chat. Siapkan folder backup terenkripsi di luar working tree dan storage tujuan off-site yang aksesnya dibatasi. Setelah CLI v3 terpasang serta login, jalankan **satu per satu**:

```bash
supabase link --project-ref qwffhznzcjorhapzzklr
supabase db dump --remote=qwffhznzcjorhapzzklr -f /path-di-luar-repo/astro-schema.sql
supabase db dump --remote=qwffhznzcjorhapzzklr --data-only --use-copy -x storage.buckets_vectors -x storage.vector_indexes -f /path-di-luar-repo/astro-data.sql
supabase db dump --remote=qwffhznzcjorhapzzklr --role-only -f /path-di-luar-repo/astro-roles.sql
```

CLI v3 `db dump` default hanya schema (tidak memuat data maupun custom roles); `--data-only` dan `--role-only` harus diminta eksplisit. Periksa ukuran dan header file; jangan mengunggah hasil dump ke repository publik. Simpan juga backup otomatis Supabase melalui Dashboard > Database > Backups sesuai retensi paket. Logical dump tidak menyertakan schema managed tertentu termasuk `storage`, jadi jangan menganggap hasilnya sebagai backup Storage.

## Storage object backup dan manifest

Belum ada salinan Storage off-site yang terbukti untuk project ini. Sebelum membuat perubahan media atau menjalankan restore:

1. Inventaris bucket `astro`, path objek, MIME type, ukuran, waktu modifikasi, dan references pada tabel `media_assets`, galeri, anggota, settings, serta konten.
2. Copy semua objek dan thumbnail ke storage terpisah yang dienkripsi dan tidak diakses publik. Gunakan prosedur object-storage copy yang didukung provider/S3 endpoint; jangan menyamakan copy metadata database dengan copy byte objek.
3. Simpan manifest minimal: `bucket`, `object_path`, `content_type`, `size_bytes`, `sha256`, waktu export, dan status copy. Jangan masukkan URL bertanda token atau data anggota ke report.
4. Verifikasi jumlah objek, ukuran total, dan SHA-256 source-vs-destination. Catat objek yang gagal, jangan menganggap transfer parsial sebagai backup berhasil.
5. Restore objek ke bucket/project terisolasi, verifikasi MIME/path, lalu cocokan referensi DB sebelum melakukan switch.

## Restore drill — hanya pada project disposable

- Buat project Supabase disposable/isolated. Pastikan project ref dan environment target terlihat di setiap perintah.
- Restore roles/schema/data menurut prosedur CLI yang sesuai, lalu periksa default privileges dan jalankan migration chain yang telah direkonsiliasi.
- Restore Storage bytes dari backup terpisah; cek checksum dan referensi `storage://`/public URL.
- Terapkan migration app yang telah diuji. Jalankan `supabase/smoke/anon-access-smoke.sql` dan `supabase/smoke/cms-rpc-smoke.sql` dalam transaksi sesuai petunjuk. Smoke CMS sementara mengubah `/tkj`, setting, revisions, audit, draft, announcements dan agenda; hanya disposable, dan file harus tetap berakhir `ROLLBACK`.
- Coba login, buka halaman publik, preview/publish, restore revisi, export/import JSON; pastikan draft/archived/scheduled tetap tidak terlihat publik dan NIS tetap privat.
- Tutup dengan bukti migration version, query privilege/RLS, row-count agregat, manifest/checksum, log smoke, serta hasil pemeriksaan browser.

## Status implementasi — snapshot diperbarui 1 Desember 2026

- Source backup CMS menggunakan AES-256-GCM dan HKDF dari `ADMIN_SESSION_SECRET`; validasi collection mencakup `announcements` dan `agenda_events`.
- Inspeksi read-only pada Supabase clone `qwffhznzcjorhapzzklr` membuktikan RPC export aktif sudah mengeluarkan kedua collection tersebut sebagai array. RPC mengeluarkan `admin_audit_logs` juga, tetapi API membuang field audit sebelum membuat file unduhan.
- Restore remote saat ini memiliki fungsi inti `restore_tkj_cms_backup(jsonb,text,text,uuid,text)` dan wrapper kompatibilitas `restore_tkj_cms_backup(jsonb,uuid,text)`; wrapper mendukung jalur merge lama yang dipakai API source. Fungsi inti mencakup mode merge/replace, state fingerprint, dan snapshot sebelum restore. Akses execute pada overload yang diperiksa hanya diberikan ke `service_role`.
- Histori Supabase clone: **42 migration versions**; repo saat ini: **15 migration files**. Migration remote yang menghasilkan implementasi backup/restore terbaru tidak tersedia lengkap sebagai file source lokal. **Jangan jalankan `db push`, migration repair, reset, atau apply migration lama** sampai seluruh histori dan definisi objek direkonsiliasi.
- Restore round-trip melalui `cms-rpc-smoke.sql` tidak dijalankan pada clone yang dipakai bersama; file smoke itu tetap dibatasi untuk target disposable dan wajib berakhir `ROLLBACK`.
- PostgreSQL full dump/off-site copy: **NEEDS_EXTERNAL_BACKUP**.
- Storage byte copy/manifest/checksum: **NEEDS_EXTERNAL_BACKUP**.
- Restore drill penuh ke project terpisah: **NEEDS_DISPOSABLE / NEEDS_EXTERNAL_BACKUP**.
