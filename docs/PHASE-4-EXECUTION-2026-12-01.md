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

PR #16 MERGED ke `main` (merge commit `1a012111f2655a78a9e138c7d8438133832a80b7`). GitHub Actions CI run #92: PASS — `npm ci`, `npm audit --audit-level=high`, Astro check 0 error/0 warning/3 hints, ESLint, Vitest 22 file/107 test, dan Astro build. Satu advisory npm moderate tetap ada. Live smoke run #3 sebelum deployment: keenam rute PASS untuk HTTP 200 dan HTML valid; run tersebut belum menguji HSTS setelah perubahan. Cloudflare Workers Build `be5b484e-e1c8-4d3a-8b83-b42af6006379` kemudian selesai dengan `build_outcome=success` untuk source `main` setelah PR #16. Worker clone menerima deployment `d7ecac33-0ffe-4877-a05e-7aa001b9e0ce`, version `06357406-cddd-4378-a6b1-3d92a83d78dd`, dengan 100% traffic. Live smoke run #4 pada PR #17 (workflow run ID `46495315741`) membuktikan keenam rute mengirim `Strict-Transport-Security: max-age=31536000` dan tetap mengembalikan HTTP 200 dengan HTML valid. HSTS pada Worker clone kini **RUNTIME-VERIFIED**. Monitoring tetap dijadwalkan setiap enam jam dan pemicu push main telah ditambahkan untuk perubahan middleware/security smoke.
