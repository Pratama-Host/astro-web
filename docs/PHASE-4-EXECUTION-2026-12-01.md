# Fase 4 — Reliability dan monitoring

## Cakupan yang diimplementasikan

Fase ini memilih pengujian yang bisa dijalankan otomatis tanpa kredensial admin dan tanpa mutasi data.

- Workflow GitHub Actions `.github/workflows/phase4-smoke.yml` dapat dijalankan manual dan dijadwalkan setiap enam jam.
- Script `scripts/smoke-live.mjs` mengirim GET read-only ke halaman publik production-clone: `/`, `/pengembang`, `/anggota`, `/struktur`, `/tkj`, dan `/galeri`.
- Setiap rute harus mengembalikan HTTP 200, Content-Type HTML, dan body lebih dari 100 byte.
- Permintaan memiliki timeout 20 detik dan maksimal tiga percobaan.
- Script melaporkan keberadaan lima security headers sebagai peringatan diagnostik. Live smoke awal menemukan `Strict-Transport-Security` belum ada pada keenam respons. Middleware kemudian diperbarui untuk mengirim HSTS hanya pada request HTTPS (`max-age=31536000`); penerapan live menunggu merge/deployment dan harus dikonfirmasi oleh smoke run berikutnya.

## Batas dan keamanan

- Target hanya Worker production-clone: `astro-web.mabarpropesonal234.workers.dev`.
- Tidak ada request POST/PUT/PATCH/DELETE, login admin, perubahan CMS, perubahan Supabase, perubahan Storage, atau deployment ke production utama.
- Monitor menguji ketersediaan dan bentuk respons dasar, bukan rendering visual, fungsi JavaScript sisi klien, login, transaksi CMS, atau kualitas konten.
- Schedule GitHub Actions bukan SLA dan dapat tertunda oleh kuota/availability GitHub Actions.
- Audit visual, keyboard, WCAG manual, Core Web Vitals lapangan, dan browser E2E lintas perangkat tetap memerlukan manusia/perangkat/browser nyata.

## Status verifikasi

CI PR #15 sebelum perbaikan HSTS: PASS (`npm ci`, `npm audit --audit-level=high`, Astro check 0 error/0 warning/3 hints, ESLint, Vitest 22 file/107 test, Astro build). Live smoke PR #15: PASS untuk keenam rute sebelum perubahan HSTS masuk ke deployment (keenam HTTP 200, HTML valid). HSTS fix sudah masuk branch, tetapi belum live-verified sampai Worker clone menerima deployment baru dan monitor berjalan kembali. Monitoring berkala belum dapat diklaim aktif teruji sebelum ada run terjadwal setelah deployment.
