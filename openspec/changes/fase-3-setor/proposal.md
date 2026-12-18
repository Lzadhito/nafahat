# Proposal

## Why

Fase 3 (F3): ustadz menetapkan halaman tiap peserta setiap Kamis; peserta membaca teks gundul halamannya dan mengirim satu rekaman yang tidak boleh hilang walau sinyal putus.

## What Changes

- Penugasan per pekan (Kamis–Rabu) per peserta, batas setor (bawaan Jumat 23.59 WIB, ditampilkan dalam jam lokal tiap peserta), dua peserta boleh sehalaman.
- Setoran: menautkan rekaman utuh ke penugasan; telat tetap diterima dengan tanda; bisa diganti sampai ustadz mulai mengoreksi (rekaman lama dihapus).
- Layar Penugasan (ustadz; admin hanya status), Setor (teks gundul + perekam yang menempel di bawah), Beranda dengan satu tindakan terpenting per peran.
- Komponen `Perekam` yang memakai kembali modul rekam fase 0 (simpan bertahap, antrean unggah, kirim ulang).

## Capabilities

### New Capabilities
- `setor-bacaan`: penugasan mingguan dan setoran bacaan.

## Impact

Migrasi `0004_penugasan.sql`. Halaman uji fase 0 tetap ada.
