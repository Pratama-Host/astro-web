# Fase 4 — Reliability dan monitoring

## Cakupan yang diimplementasikan

Fase ini memilih pengujian yang bisa dijalankan otomatis tanpa kredensial admin dan tanpa mutasi data.

- Workflow GitHub Actions `.github/workflows/phase4-smoke.yml` dapat dijalankan manual dan dijadwalkan setiap enam jam.
- Script `scripts/smoke-live.mjs` mengirim GET read-only ke halaman publik production-clone: `/`, `/pengembang`, `/anggota`, `/struktur`, `/tkj`, dan `/galeri`.
- Setiap rute harus mengembalikan HTTP 200, Content-Type HTML, dan body lebih dari 100 byte.
- Permintaan memiliki timeout 20 detik dan maksimal tiga percobaan.
- Script melaporkan keberadaan lima security headers sebagai peringatan diagnostik; header yang belum ada tidak otomatis dianggap gagal karena konfigurasi header aktual belum diverifikasi melalui browser/HTTP dari sesi pengerjaan ini.

## Batas dan keamanan

- Target hanya Worker production-clone: `astro-web.mabarpropesonal234.workers.dev`.
- Tidak ada request POST/PUT/PATCH/DELETE, login admin, perubahan CMS, perubahan Supabase, perubahan Storage, atau deployment ke production utama.
- Monitor menguji ketersediaan dan bentuk respons dasar, bukan rendering visual, fungsi JavaScript sisi klien, login, transaksi CMS, atau kualitas konten.
- Schedule GitHub Actions bukan SLA dan dapat tertunda oleh kuota/availability GitHub Actions.
- Audit visual, keyboard, WCAG manual, Core Web Vitals lapangan, dan browser E2E lintas perangkat tetap memerlukan manusia/perangkat/browser nyata.

## Status verifikasi

Status CI dan hasil eksekusi live smoke harus diisi setelah workflow dijalankan pada branch/PR. File workflow tersedia sebagai implementasi; keberhasilan monitoring berkala belum boleh diklaim sebelum ada run sukses.
