# Proposal

## Why

Fase 1 rencana produk: orang, peran, akses pribadi (F1), aturan privasi, dan zona waktu. Semua fase berikutnya bergantung pada siapa yang memanggil API dan apa yang boleh dilihatnya.

## What Changes

- Tabel orang (peran bisa lebih dari satu, zona waktu, jam pengingat, nomor WhatsApp), tautan pribadi (hanya sidik SHA-256), sesi per perangkat, dan kode masuk sekali pakai.
- Tukar tautan `/#t=TOKEN` menjadi sesi; pembukaan berikutnya tanpa tautan; kode masuk 8 karakter berlaku 10 menit untuk ikon layar utama; pembatas percobaan gagal.
- Admin mengelola orang dan tautan (buat, buat ulang, cabut, nonaktifkan); pencabutan seketika menghapus sesi.
- Satu modul aturan akses (`worker/izin.js`) dengan uji per peran. Admin tanpa peran ustadz tidak punya jalan ke rekaman.
- Ganti token uji fase 0 dengan sesi; halaman uji rekam tetap ada di `#/uji` untuk uji HP asli.
- Layar: Masuk, Beranda sementara, Pengaturan (jam pengingat, kode masuk), Admin > Peserta.

Di luar cakupan: matn, penugasan, koreksi, latihan, pengingat.

## Capabilities

### New Capabilities
- `akses-pribadi`: tautan pribadi, sesi, kode masuk, pencabutan, peran, dan aturan akses rekaman.

### Modified Capabilities
- `rekaman-bacaan` (fase 0): akses audio kini berdasarkan sesi dan peran, bukan dua token uji.

## Impact

Migrasi `0002_akses.sql`. `TOKEN_UJI` dan `scripts/buat-token.mjs` dihapus; admin pertama dibuat dengan `scripts/buat-admin.mjs`.
