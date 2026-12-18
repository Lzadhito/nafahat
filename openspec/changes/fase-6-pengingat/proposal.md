# Proposal

## Why

Fase 6 (F7 dan ukuran keberhasilan): peserta dan ustadz perlu diingatkan pada saat yang tepat tanpa menambah beban, dan kita perlu angka untuk tahu apakah produk berhasil (bagian 11 rencana).

## What Changes

- Keputusan "kapan dan apa" dipisah dari kanal: modul murni `src/lib/pengingat.js`. Kanal bawaan: kotak keluar berisi pesan siap salin (tombol Salin dan tautan WhatsApp) yang dikirim admin; Web Push bersifat opsional dan menjadi keputusan Dito.
- Pemicu: halaman baru ditetapkan; belum setor dalam 24 jam sebelum batas (sekali); koreksi terkirim; latihan harian pada jam ingat lokal (dilewati bila sudah berlatih hari itu atau dimatikan); ustadz bila ada setoran menunggu (paling banyak sekali sehari). Pesan hanya berisi ajakan dan alamat layar (tanpa token, tanpa rincian koreksi); kunci unik mencegah pesan ganda.
- Worker `scheduled` tiap 15 menit untuk pemicu berbasis waktu; pembersihan masa simpan 90 hari (audio setoran dan catatan; suara penjelasan tetap selama kartu ada).
- Layar admin Pesan: kotak keluar dan ukuran (waktu koreksi ustadz per pekan, % setor sebelum batas, % koreksi dibuka ≤48 jam, hari berlatih per peserta per pekan dengan target ≥4, kesalahan per kategori, penilaian ustadz). Ustadz menilai sekali per pekan: lebih ringan / sama / lebih berat dibanding WhatsApp.

## Capabilities

### New Capabilities
- `pengingat-ukuran`

## Impact

Migrasi `0007_pengingat.sql` (`pesan`, `penilaian`); `wrangler.jsonc` mendapat pemicu cron.
