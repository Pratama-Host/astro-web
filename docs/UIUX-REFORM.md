# Reformasi UI/UX — 15 November 2026

Dokumen ini mencatat keputusan desain dan cara memeliharanya.

## Token warna (dihitung di `Layout.astro` per tema)
| Token | Fungsi |
| --- | --- |
| `--accent` | Warna merek untuk isian/dekorasi (nilai pilihan CMS, tidak diubah). |
| `--accent-text` | Aksen untuk **teks**; otomatis digeser sampai kontras ≥ 4,5:1 terhadap `--bg`. |
| `--on-accent` | Warna teks di atas isian aksen (putih atau `#0b1220`, mana yang lebih kontras). |
| `--btn-end` | Ujung gradien tombol utama; menjaga kontras teks di seluruh gradien. |

Aturan: `color: var(--accent)` dilarang untuk teks (tes `css-quality` akan gagal). Gunakan `var(--accent-text, var(--accent))`.

## Ergonomi
- Font minimum 12px (`--text-xs`).
- Kontrol header 44px pada layar sentuh (40px pada ≤ 360px).
- Di ≤ 480px, tombol animasi & musik pindah ke menu hamburger (meneruskan klik ke tombol asli; status disinkronkan).
- Logo header adalah `<button>` sungguhan.

## Performa
- `getSettings` dan `getNavigation` memakai cache TTL 3 detik + de-duplikasi (`src/lib/ttl-cache.ts`). Hasil fallback akibat error tidak disimpan. `resetSharedDataCache()` tersedia untuk tes.
- Google Fonts non-blocking; animasi kanvas berhenti saat tab tidak terlihat.

## Guardrail CI
`tests/css-quality.test.ts` mengunci: jumlah `!important` per file tidak boleh naik (turunkan angka baseline saat membersihkan), tidak ada font < 12px, tidak ada teks beraksen mentah, token kontras tetap ada.

## Utang yang disengaja
Baseline CI saat ini mengunci **295 deklarasi `!important`** di seluruh stylesheet yang memiliki baseline. Jumlah ini turun dibanding baseline terdahulu; penghapusan selanjutnya tetap dilakukan per file dengan pemeriksaan visual, lalu angka baseline diturunkan. Jangan menghapus aturan hanya untuk memperbaiki angka bila cascade atau identitas tema bisa berubah.


## Token sistem terpadu — 1 Desember 2026

Token pada `src/styles/dasar.css` melengkapi token warna yang sudah dihitung oleh `Layout.astro`.

| Kelompok | Token | Penggunaan |
| --- | --- | --- |
| Spacing | `--space-1` sampai `--space-8` | Jarak 4–32px pada skala 4px |
| Elevation | `--elevation-1` sampai `--elevation-3` | Bayangan permukaan ringan hingga overlay |
| Fokus | `--focus-outline`, `--focus-offset`, `--focus-glow` | Fokus keyboard yang konsisten |
| Motion | `--motion-fast`, `--motion-normal`, `--motion-slow` | Durasi transisi umum |

Radius, skala tipografi, dan transisi dasar yang telah ada tetap dipakai. Hindari membuat token duplikat pada stylesheet halaman; tambahkan alias hanya bila kontrak komponen memerlukannya.

## Implementasi UI/aksesibilitas — Fase 2

- Intro beranda adalah pemberitahuan kecil yang tidak menutup konten. Konten utama langsung tersedia; pemberitahuan bisa ditutup dan hanya muncul sekali per sesi ketika storage browser tersedia.
- Preferensi `prefers-reduced-motion` diterapkan sebagai guard global, selain guard lokal yang sudah dimiliki komponen tertentu.
- Halaman 404 tidak mengunci scroll, tidak menjalankan animasi terminal berulang, dan menghentikan glitch/grid ketika pengguna meminta reduced motion.
- Header mendapat breakpoint perapian untuk tablet/laptop kecil. Kontrol utama memakai target 44px; pengecualian 40px pada layar sangat sempit (≤360px) dipertahankan agar susunan header tidak meluap.
- Tema merah yang tidak didukung oleh siklus tema (dark/light/blue) dihapus dari stylesheet dasar.
- Jumlah `!important` berhasil diturunkan pada `animasi.css` (33→31), `dasar.css` (19→17), dan `admin.css` (7→6). Baseline CI diperbarui untuk mengunci perbaikan tersebut.

Fase 2 masih memerlukan inspeksi visual browser pada viewport 320, 360, 390, 768, 1024, dan 1440px. CI build dan tes CSS tidak menggantikan uji visual maupun audit WCAG manual. Lapisan finishing/responsif portfolio sudah dipisahkan ke `developer-portfolio-finish.css`; helper URL dan clipboard juga dipisahkan ke modul JavaScript. Entry stylesheet dan script utama masih cukup besar dan perlu dipecah bertahap per domain (navigasi, cerita, quotes, animasi) dengan visual regression.

## Implementasi CMS/operasional — Fase 3

- Draft halaman menyimpan perubahan secara privat; pratinjau membutuhkan sesi admin; publikasi dilakukan melalui RPC transaksional; pemulihan revisi menyimpan kondisi sebelumnya sebagai snapshot baru.
- Editor JSON draft kini memvalidasi object secara inline, menandai field invalid, memperingatkan perubahan yang belum disimpan, dan menolak preview/publish sebelum draft terbaru disimpan.
- Publikasi draft meminta konfirmasi bahwa pratinjau telah diperiksa. Perubahan pengaturan global dan penyimpanan pengumuman/agenda yang langsung berstatus terbit/arsip juga meminta konfirmasi.
- Daftar anggota, galeri, media, pengumuman, agenda, dan riwayat revisi menggunakan pagination server-side. Pencarian anggota dilakukan di database (nama, NIS, kelas, jabatan); pencarian media tetap mendukung filter kategori dan nama file.
- Media mempertahankan pemeriksaan referensi sebelum penghapusan, metadata/alt text, preview thumbnail, penggantian file, dan batas scanning Storage. Daftar Storage dapat menandai hasil terpotong pada 10.000 entri; pesan warning harus diperhatikan dan halaman berikutnya tidak boleh dianggap memuat seluruh bucket.
- Audit log tetap memakai filter dan pagination. Riwayat revisi kini tidak berhenti pada 30 baris pertama.

### Batas yang diketahui

- Guru dan skills tetap berupa editor penggantian daftar dengan batas maksimum 100 item per jenis; ini sesuai bentuk koleksi kecil saat ini, tetapi bukan pagination per item.
- Pengaturan global dan pengumuman/agenda tidak memiliki draft terpisah; konfirmasi menekan risiko salah simpan, tetapi tidak menggantikan preview-draft untuk setiap perubahan.
- Multi-user admin/RBAC dan revokasi sesi server-side belum menjadi deliverable pada implementasi ini.
- Full E2E browser, uji keyboard manual, verifikasi WCAG AA untuk semua halaman, serta metrik Core Web Vitals belum diukur oleh CI saat ini.
