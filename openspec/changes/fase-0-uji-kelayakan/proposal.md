# Proposal

## Why

Dua hal menentukan apakah PWA Setoran Matn layak dibangun: (a) rekaman bacaan 10 menit harus bisa direkam, dikirim, dan diputar lintas iPhone dan Android dari browser biasa, browser di dalam WhatsApp, dan ikon layar utama, tanpa hilang saat sinyal putus; (b) kata-kata ayat di matn Al-Wasithiyyah harus bisa dipasangkan otomatis dengan teks mushaf berharakat. Bila salah satunya gagal, rancangan dibahas ulang sebelum fase berikutnya (rencana produk bagian 10).

## What Changes

- Halaman uji rekam (bukan aplikasi akhir) yang dipasang di HTTPS `*.workers.dev`: rekam satu sesi panjang dengan jeda/lanjut, simpan bertahap di HP, unggah per potongan dengan kirim ulang, lalu putar dari HP lain.
- Worker + D1 minimal untuk menerima, menyimpan per potongan, dan menyajikan rekaman uji hanya kepada pemegang token uji; tanpa alamat file publik.
- Alat pencocokan ayat: membaca teks gundul satu halaman matn (diberikan manusia dari turath.io) dan teks mushaf Tanzil "simple", lalu memasangkan kata per kata lewat rujukan surah:ayat dan melaporkan yang cocok, tidak cocok, dan kosong. Tidak ada kata yang diisi dengan tebakan.
- Laporan hasil uji di HP asli (matriks perangkat x cara buka) yang diisi Dito, sebagai bukti gerbang.
- Rangka proyek: Solid 2 + daisyUI (Vite), Cloudflare Worker + D1, Vitest.

Di luar cakupan: akses pribadi (F1), peran, penugasan, koreksi, latihan, pengingat. Data uji memakai rekaman contoh, bukan rekaman peserta.

## Capabilities

### New Capabilities
- `rekaman-bacaan`: merekam bacaan satu halaman, menyimpannya di HP sampai terkirim, mengunggah per potongan dengan kirim ulang, dan memutarnya di perangkat lain hanya untuk yang berhak.
- `pencocokan-ayat`: memasangkan kata ayat dalam matn gundul dengan teks mushaf berharakat lewat rujukan surah:ayat, termasuk potongan ayat, dan menandai yang gagal.

### Modified Capabilities
(tidak ada; repositori masih kosong)

## Impact

- Kode baru: rangka Vite + Solid 2, Worker, skema D1 untuk potongan audio, skrip pencocokan.
- Dependensi baru: `solid-js` 2.x, `vite-plugin-solid` (rilis untuk Solid 2 masih "next"), Tailwind 4 + daisyUI 5, `wrangler`, Vitest, paket npm teks Tanzil "simple" (CC BY 3.0, wajib atribusi dan tanpa ubahan).
- Akun Cloudflare Dito (paket gratis) untuk memasang Worker dan D1.
- Butuh dari Dito: teks gundul Al-Wasithiyyah hlm. 62–63 dari turath.io (host itu diblokir jaringan lingkungan Claude) dan waktu uji di iPhone dan Android asli.
