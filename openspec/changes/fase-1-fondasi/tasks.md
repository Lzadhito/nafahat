# Tasks

## 1. Data dan API
- [x] 1.1 Migrasi orang, tautan, sesi, kode masuk, percobaan gagal; verifikasi migrasi berjalan di uji Worker
- [x] 1.2 Masuk lewat tautan, sesi, kode masuk, keluar, pengaturan; verifikasi uji: tautan palsu/dicabut ditolak, kode sekali pakai, pembatas 429
- [x] 1.3 API admin orang (buat, ubah, tautan buat ulang/cabut, nonaktif, satu admin tersisa); verifikasi uji hak akses per peran
- [x] 1.4 Aturan akses rekaman di `izin.js`; verifikasi uji: admin saja 403, peserta lain 403, ustadz dan pemilik 200, token di query ditolak
- [x] 1.5 Pembantu zona waktu `waktu.js`; verifikasi uji WIB vs Korea, pekan Kamis, batas Jumat 23.59 WIB

## 2. Layar
- [x] 2.1 Router, Masuk (kode), Beranda sementara, Pengaturan, Admin > Peserta; verifikasi `pnpm build` dan e2e
- [x] 2.2 Halaman uji rekam dipindah ke `#/uji` memakai sesi; verifikasi e2e fase 0 tetap lolos (19 pemeriksaan)

## 3. Gerbang (bergantung pada manusia)
- [ ] 3.1 Dito memasang ke Cloudflare, membuat admin pertama dengan `scripts/buat-admin.mjs`, dan mencoba masuk lewat tautan WhatsApp dan ikon layar utama di iPhone dan Android (kode masuk) — butuh akun Cloudflare dan HP asli
