# Tata kelola konten — pemeriksaan 1 Desember 2026

## Temuan pada konten CMS aktif

Pemeriksaan read-only terhadap `site_settings` dan fallback `src/data/G.json` menemukan:

- Statistik "Anggota" pada CMS bernilai 22, sedangkan inspeksi tabel `anggota` pada saat yang sama menunjukkan 20 baris. Angka tersebut tidak memiliki sumber tunggal yang konsisten.
- "Prestasi" bernilai 0, tetapi daftar prestasi memuat lima entri humor/romantis yang bukan bukti penghargaan kelas.
- "Tahun Bersama" bernilai 3 tanpa sumber perhitungan yang dinyatakan.
- "Semangat Belajar" bernilai 70% tanpa metode pengukuran.
- Visi dan misi aktif memakai tema romantis/percakapan pribadi, bukan tujuan pembelajaran Teknik Komputer dan Jaringan.

Temuan ini adalah masalah kepercayaan konten, bukan sekadar gaya bahasa. Klaim angka dan daftar prestasi tidak boleh ditampilkan sebagai fakta tanpa sumber atau bukti.

## Perubahan source yang diterapkan

- Statistik beranda sekarang dihitung dari koleksi publik yang sama dengan halaman: jumlah anggota terlihat, pengajar, foto galeri, dan keahlian.
- Statistik manual lama pada fallback JSON dihapus.
- Konten fallback visi/misi diubah menjadi bahasa pendidikan yang relevan dengan kompetensi TKJ.
- Daftar prestasi fallback dikosongkan sampai ada prestasi yang dapat diverifikasi.
- Empty state Galeri, Pengumuman, dan Agenda menjelaskan mengapa konten belum tampil.

Perubahan fallback tidak menimpa nilai `site_settings` yang sudah tersimpan di Supabase. Statistik runtime dihitung ulang dari koleksi publik, tetapi visi/misi dan prestasi CMS aktif tetap memerlukan persetujuan pengelola sebelum diubah.

## Usulan tata kelola

1. Statistik kuantitatif hanya berasal dari data aplikasi yang dapat dihitung otomatis.
2. Persentase, peringkat, dan durasi hanya boleh ditampilkan bila metode perhitungan dan periode pengukuran dicatat.
3. Prestasi wajib memiliki minimal nama kegiatan/kompetisi, tingkat, tahun, dan bukti/rujukan internal.
4. Visi, misi, dan profil kelas memakai bahasa informatif, sopan, dan sesuai konteks sekolah.
5. Draft konten diperiksa pengelola sebelum publikasi; perubahan konten lama tetap dapat ditelusuri melalui revisi CMS.

## Batas perubahan

Tidak ada perubahan langsung pada `site_settings` hosted dalam pekerjaan ini. Konten aktif yang saat ini tersimpan di Supabase harus ditinjau dan disetujui pengelola sebelum diedit atau diterbitkan ulang.
