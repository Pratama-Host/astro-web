# Fase 5 — Penguatan autentikasi dan verifikasi backup

**Scope:** P1 SEC-02 + verifikasi read-only DB-02 + hardening live smoke untuk HSTS.  
**Batas:** Supabase clone diperiksa read-only; tidak ada migration, restore, perubahan Storage, atau deployment manual.

## 1. SEC-02 — Regresi autentikasi dan sesi

`tests/admin-auth.test.ts` diperluas untuk menguji:
- Safe methods GET/HEAD/OPTIONS dan pembatasan Origin pada mutasi.
- Penolakan Origin lintas-origin, sibling subdomain, port berbeda, scheme tidak aman, `null`, malformed, dan Origin yang hilang.
- Cookie HMAC: atribut HttpOnly/SameSite/Path/Max-Age, signature valid, masa berlaku 8 jam dan batas expired tepat pada detik kedaluwarsa.
- Penolakan cookie/session yang kosong, malformed, signature rusak, payload non-numerik, expired, atau secret hilang/kurang dari 32 byte.
- Cookie logout dengan atribut pembatas yang sesuai.
- Validasi password benar, salah, kosong, tidak tersedia, dan panjang berbeda.

Test tidak memakai kredensial nyata dan tidak menampilkan token, cookie, password, atau secret.

## 2. DB-02 — Verifikasi backup pada Supabase clone

Target diperiksa: `qwffhznzcjorhapzzklr` (`astro`, `ap-southeast-1`, PostgreSQL 17.11, `ACTIVE_HEALTHY`).

Pemeriksaan read-only membuktikan:
- Histori migration remote berisi 42 versi; repo `main` berisi 15 file migration.
- RPC export aktif mengembalikan array `announcements` dan `agenda_events`.
- RPC export menyertakan `admin_audit_logs`, tetapi API source membuang bagian append-only ini melalui `stripAuditLogsFromBackup()` sebelum membuat file.
- RPC export hanya dapat dieksekusi oleh `service_role` dari role yang diperiksa.
- Restore aktif memiliki fungsi inti mode `merge|replace` dengan state fingerprint dan wrapper kompatibilitas merge yang dipakai source API. Overload yang diperiksa hanya dapat dieksekusi oleh `service_role`.

Jumlah baris yang diamati hanya metadata agregat, tanpa membaca isi record: anggota 20, galeri 21, guru 3, skills 6, announcements 0, agenda 0, media_assets 2, revisions 10, sections 15, navigation 8, settings 1, site_pages 0, drafts 0, audit logs 19.

### Risiko migration drift

Remote memiliki rangkaian migration 26–30 November yang tidak tersedia lengkap sebagai source lokal, termasuk migrasi backup preview/fingerprint dan provisioning admin/session. File lokal `20261114150000_cms_backup_announcements_agenda.sql` adalah implementasi lama, bukan definisi lengkap RPC restore remote saat ini. Jangan menjalankan `db push`, migration repair, reset, atau migration lama sampai semua migration dan definisi objek direkonsiliasi.

Restore round-trip tidak dijalankan karena `supabase/smoke/cms-rpc-smoke.sql` ditujukan hanya untuk project disposable dan menulis sementara ke tabel CMS sebelum `ROLLBACK`. Verifikasi fase ini hanya membaca definisi RPC, privileges, nama section, tipe JSON, dan row counts agregat.

## 3. HSTS dan live monitoring

Cloudflare Build `be5b484e-e1c8-4d3a-8b83-b42af6006379` selesai sukses; Worker clone deployment `d7ecac33-0ffe-4877-a05e-7aa001b9e0ce` mengarahkan 100% traffic ke version `06357406-cddd-4378-a6b1-3d92a83d78dd`.

Smoke script diperketat sehingga setiap rute harus memenuhi:
- HTTP 200.
- Content-Type HTML dan body non-trivial.
- Header `Strict-Transport-Security` dengan `max-age=31536000`.

Workflow live smoke dijalankan pada PR, manual, terjadwal setiap enam jam, dan pada push `main` yang menyentuh middleware/security smoke. Dengan demikian perubahan security middleware memicu pengujian live pasca-merge.

## 4. Status verifikasi

**CI #95 — PASS** (run ID `46495315874`): `npm ci`, `npm audit --audit-level=high`, Astro check 0 error/0 warning/3 hints, ESLint, Vitest 22 file / 119 tests, dan Astro build. Satu advisory npm moderate tetap ada.  
**Live smoke #4 — PASS** (run ID `46495315741`): keenam rute mengembalikan HTTP 200, HTML non-trivial, dan `Strict-Transport-Security: max-age=31536000`.  
**Supabase:** read-only verification complete; no database mutation.  
**Browser/device/manual accessibility:** tidak termasuk karena membutuhkan perangkat/browser dan pemeriksaan manusia.  
**Full PostgreSQL dump, off-site Storage backup, dan restore drill:** belum dilakukan.
