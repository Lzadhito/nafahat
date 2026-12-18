# Proposal

## Why

Fase 2 rencana produk (F2): admin harus bisa menyiapkan satu halaman matn penuh dengan dua lapis (gundul, berharakat) per kata, kata ayat terisi otomatis dari mushaf, dan kata bermasalah terlihat jelas. Fase 0 sudah membuktikan pencocokan (gerbang b); fase ini membawanya ke server dan layar.

## What Changes

- Skema kitab → halaman → nomor/judul → kata, dengan lapis gundul, lapis berharakat, asal harakat (mushaf/admin/peserta) dan status persetujuan.
- API impor halaman dari turath.io (atau HTML yang ditempel), pencocokan kata ayat dengan Tanzil simple di Worker, perbaikan rujukan per kutipan oleh admin (pencocokan diulang di server), isian harakat manual oleh admin yang menunggu persetujuan ustadz.
- Layar Admin > Matn dan layar pemeriksaan dua lapis berdampingan dengan penyaring "perlu diperiksa" dan "kosong".
- Aturan data: peserta hanya mendapat id dan gundul dari halaman berstatus siap.

Di luar cakupan: pengisian harakat non-ayat secara menyeluruh; harakat edisi turath untuk teks bukan ayat tidak disimpan dan tidak dipakai sampai ustadz menyetujui edisinya.

## Capabilities

### New Capabilities
- `perpustakaan-matn`: menyimpan, mencocokkan, dan memeriksa halaman matn dua lapis.

## Impact

Migrasi `0003_matn.sql`; Tanzil simple (1,3 MB) ikut dibundel ke Worker. Teks turath diambil saat impor dan disimpan di D1 hanya dalam bentuk gundul; tidak ada teks turath atau mushaf yang di-commit selain berkas Tanzil fase 0.
