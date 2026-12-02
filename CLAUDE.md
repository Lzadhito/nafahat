# Kelas Arab App

Aplikasi pendukung kelas bahasa Arab harian (7 peserta, 1 ustadz). Acuan produk: `docs/rencana-produk.md`. Latar belakang masalah: `docs/ringkasan-masalah-solusi.md`. Jangan menambah fitur di luar fase yang sedang dikerjakan.

## Aturan
- Semua teks yang tampil ke pengguna dalam Bahasa Indonesia; istilah Arab seperti dalam rencana.
- Pengguna: 7 orang, HP saja (iPhone & Android lewat browser). Prioritaskan ringan dan sederhana.
- Rekaman akhwat hanya boleh diakses akhwat itu sendiri dan ustadz. Ditegakkan di level database, bukan hanya di tampilan. Ini aturan keras.
- Admin tidak punya akses mendengar audio lewat aplikasi.
- Tiap orang punya zona waktu sendiri (satu peserta di KST, lainnya WIB).
- Stack di rencana hanyalah usulan. Keputusan teknis ada di pemilik proyek: tawarkan pilihan dengan kelebihan dan kekurangan, jangan diputuskan sendiri.
- Jangan pernah meng-commit PDF, audio, atau rahasia (kunci API, token). Semuanya di `assets/` atau `.env` dan masuk `.gitignore`.
- Jika menemukan keputusan produk yang belum ada di rencana, catat sebagai pertanyaan di akhir laporan, jangan diputuskan sendiri.

## Struktur folder
- `docs/` : rencana-produk.md dan ringkasan-masalah-solusi.md (acuan, jangan diubah tanpa diminta).
- `assets/` : PDF ABY (±128 MB) dan audio. Masuk `.gitignore`.
- `output/` : hasil uji ekstraksi dan keluaran sementara.

## Menangani PDF ABY
- `assets/aby.pdf` besar dan hak ciptanya milik penerbit. Jangan memuat seluruhnya ke konteks.
- Ambil halaman tertentu lewat alat baris perintah. Nomor halaman buku bisa berbeda dari indeks halaman PDF; cari berdasarkan teks (mis. judul "الحوار الثالث").
- Teks Arab berharakat hasil ekstraksi harus dilaporkan bersama gambar halamannya, dan baris atau harakat yang diragukan ditandai. Jangan menganggap hasil otomatis benar.

## Cara bekerja
- Satu fase per sesi. Berhenti di akhir tugas dan lapor: apa yang dibuat, cara mengujinya, pilihan teknis yang diambil, dan pertanyaan produk yang muncul.
- Fase 0 harus diuji di HP asli oleh pemilik proyek. Sediakan URL HTTPS sementara karena mikrofon membutuhkan HTTPS.
