# Klasifikasi data publik vs privat

Aturan berikut dipakai saat menambah endpoint, komponen, atau field CMS. Status publik ditentukan oleh kebutuhan halaman dan persetujuan pengelola kelas, bukan hanya karena sebuah kolom tersedia pada tabel.

| Kelompok data | Penanganan publik | Catatan |
|---|---|---|
| Profil anggota yang disetujui | Boleh dibaca sesuai status visibilitas | Gunakan daftar kolom publik eksplisit pada `src/lib/public-data-policy.ts`. |
| Foto, audio, dan tautan sosial | Tampilkan hanya sesuai persetujuan dan kebutuhan halaman | Sediakan proses koreksi atau penarikan persetujuan. |
| Identitas internal, metadata teknis, dan penanda operasional | Tidak ditampilkan pada halaman atau endpoint publik | Simpan hanya untuk proses server/admin yang memang membutuhkannya. |
| Draft, revisi, audit, percobaan login, dan metadata internal CMS | Privat | Akses hanya melalui API admin yang telah mengotorisasi sesi dan memakai client server-side. |
| Pengumuman dan agenda | Publik hanya setelah berstatus terbit | Policy RLS dan helper publik membatasi konten sesuai status serta jendela waktu. |

## Lapisan perlindungan

- RLS membatasi baris; grant kolom membatasi field yang dapat dibaca. Keduanya harus diperiksa bersama.
- Peran publik hanya mendapat hak baca minimum yang dibutuhkan halaman.
- Penulisan CMS dilakukan melalui server Astro dengan service-role key yang hanya tersedia di lingkungan server.
- Jangan menaruh secret, session token, kredensial, atau data operasional internal pada HTML, JSON publik, JavaScript browser, maupun log publik.
- Periksa ulang kebijakan RLS, privilege tabel/kolom, serta policy Storage setiap kali modul atau tabel baru ditambahkan.

## Backup, publikasi dan siklus hidup

- Export CMS memuat member records (termasuk identifier internal), draft, revisions, dan metadata operasional. Endpoint export baru mengecualikan `admin_audit_logs` karena audit bersifat append-only; bundle lama yang memuat audit tetap diterima tetapi data audit diabaikan saat restore.
- Export CMS baru dienkripsi oleh aplikasi dengan AES-256-GCM; kunci diturunkan melalui HKDF-SHA-256 dari `ADMIN_SESSION_SECRET` server-side (minimum 32 byte). Nonce unik/acak dan tag autentikasi digunakan pada setiap file. Bundle plaintext lama masih dapat diimpor untuk kompatibilitas, tetapi export baru tidak menghasilkan plaintext.
- Secret `ADMIN_SESSION_SECRET` harus dipertahankan secara aman di secret manager. Rotasi secret memutus kemampuan mendekripsi backup lama bila secret sebelumnya tidak disimpan; re-encrypt backup sebelum penghapusan secret lama.
- Snapshot sebelum restore tetap disimpan sebagai JSON pada schema privat `backup_private` (RLS aktif tanpa policy publik), bukan dienkripsi lagi di tingkat aplikasi. Retensi otomatis: hapus snapshot lebih dari 30 hari sambil mempertahankan 10 snapshot terbaru. Riwayat cron dibersihkan setelah 7 hari.
- `media_assets` adalah metadata/index referensi; byte asli, audio, foto, dokumen dan thumbnail tersimpan terpisah pada Supabase Storage. Backup DB/CMS JSON saja tidak memulihkan file yang terhapus.
- NIS merupakan identifier internal (termasuk bila dipakai sebagai unique key admin); jangan pernah tampilkan pada HTML/JSON publik atau dokumentasi. Jalur publik memakai kolom eksplisit dan `SHOW_MEMBER_NIS = false`.
- Foto, audio, social links dan karya siswa memerlukan persetujuan pengelola/ pemilik data. Prosedur pencabutan dan retensi per cohort belum diputuskan dalam source ini; minta keputusan pengelola sebelum implementasi penghapusan/retensi otomatis.
- Untuk prosedur backup/restore dan batas setiap artefak lihat `docs/BACKUP-RESTORE-RUNBOOK.md`.
