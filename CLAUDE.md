# Nafahat

Aplikasi pendukung kelas bahasa Arab (7 peserta, 1 ustadz) untuk memahami Al-Qur'an kata demi kata: kuis harian otomatis dan satu rekaman bacaan per minggu. Kelas nahwu/sharaf bertemu Selasa 05:15 WIB. Tidak ada peringkat atau skor yang ditampilkan ke orang lain. Acuan produk: `README.md` dan `openspec/specs/`. Jangan menambah fitur di luar fase yang sedang dikerjakan.

## Aturan
- Semua teks yang tampil ke pengguna dalam Bahasa Indonesia; istilah Arab seperti dalam rencana.
- Pengguna: 7 orang, HP saja (iPhone & Android lewat browser). Prioritaskan ringan dan sederhana.
- Rekaman akhwat hanya boleh diakses akhwat itu sendiri dan ustadz. Ditegakkan di server/repo (satu-satunya jalur ke data), bukan hanya di tampilan. Ini aturan keras. Hasil kuis hanya boleh dibaca pemiliknya.
- Admin tidak punya akses mendengar audio lewat aplikasi.
- Tiap orang punya zona waktu sendiri (peserta bisa berada di zona waktu berbeda).
- Juz 29 dan 30 (surah 67-114) tidak dipakai: para murid kemungkinan besar sudah menghafalnya. Hanya ayat yang sudah diperiksa ustadz yang boleh masuk kuis atau tugas.
- Lisensi GPLv3. Data Qur'an dan morfologi (Quranic Arabic Corpus) dan arti kata ada di `data/quran/` dengan atribusi di `data/quran/LICENSE`; sumber mentah tidak diubah.
- Stack di rencana hanyalah usulan. Keputusan teknis ada di pemilik proyek: tawarkan pilihan dengan kelebihan dan kekurangan, jangan diputuskan sendiri.
- Jangan pernah meng-commit PDF, audio, atau rahasia (kunci API, token). Semuanya di `assets/` atau `.env` dan masuk `.gitignore`.
- Jika menemukan keputusan produk yang belum ada di spec, catat sebagai pertanyaan di akhir laporan, jangan diputuskan sendiri.

## Struktur folder
- `data/quran/` : teks Qur'an dan morfologi per surah (`surah/`), indeks pola (`pola/`, dibuat `npm run quran:data`), sumber mentah (`sumber/`). Masuk git (GPLv3).
- `assets/` : PDF buku dan audio (mis. ABY, tidak lagi dipakai aplikasi). Masuk `.gitignore`.
- `output/` : keluaran sementara dan berkas pribadi (mis. roster). Masuk `.gitignore`.

## Istilah
- Pekan: minggu kelas, dari kelas nahwu sampai kelas berikutnya. Pola: satu fitur tata bahasa yang dipilih ustadz tiap pekan (mis. fi'il mudhari'). Ayat diperiksa: ayat yang artinya sudah dicek ustadz, satu-satunya yang boleh dipakai.
- Hiwar (dialog buku ABY) dan ta'bir sudah dihapus dari aplikasi (perubahan `quran-understanding`); riwayatnya ada di git.

## Cara bekerja
- Satu fase per sesi. Berhenti di akhir tugas dan lapor: apa yang dibuat, cara mengujinya, pilihan teknis yang diambil, dan pertanyaan produk yang muncul.
- Fase 0 harus diuji di HP asli oleh pemilik proyek. Sediakan URL HTTPS sementara karena mikrofon membutuhkan HTTPS.
