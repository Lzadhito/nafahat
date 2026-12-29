# Proposal: Lepas kelas matn

## Why

Kelas matn pindah ke aplikasi sendiri, Belajar Islam Perlahan (BIP, https://bip.lzadhito.com), supaya Nafahat fokus pada Bahasa Arab, Sirah, dan Tafsir.

## What Changes

- Hapus tab Matn beserta setoran, cek sendiri, koreksi, latihan kartu, pengingat, serta alat ustadz dan admin (orang, matn, pesan, laporan).
- Mufradat menjadi layar awal. Tautan kelas yang lama diteruskan ke BIP.
- Hapus jadwal cron dan pemakaian database audio. Pengaturan jam pengingat dan ukuran teks Arab ikut hilang karena hanya dipakai kelas.
- Kolom `orang.peran` tetap ada di database, tetapi tidak lagi menentukan tampilan apa pun.

## Out of scope

- Menyalin data kelas ke BIP.
- Menghapus tabel kelas di `nafahat-utama` dan database `nafahat-audio`; dilakukan sesudah BIP berjalan sekitar sebulan.
