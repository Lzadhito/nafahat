# Proposal

## Why

Fase 5 (F6): kartu koreksi hanya berguna bila dilatih. Sesi harian ±5 menit dengan penilaian diri Ingat/Lupa dan jarak ulang bertahap menggantikan "baca ulang semuanya".

## What Changes

- Jadwal per peserta per kartu: tingkat 1..5 → jarak 1, 3, 7, 14, 30 hari; Ingat naik satu tingkat, Lupa kembali ke 1 hari.
- Sesi harian: maksimum 10 kartu dan 5 kartu baru per hari, yang paling lama jatuh tempo lebih dulu; hari mengikuti zona waktu peserta.
- Jawaban idempoten menurut `kunci` dari perangkat; antrean offline di perangkat memakai waktu asli (maks. 7 hari ke belakang) dan dikirim saat tersambung; jawaban lama yang terlambat tidak menimpa jadwal yang lebih baru.
- Layar Latihan: konteks gundul dengan kata target bergaris; "Buka jawaban" menampilkan bentuk benar, rujukan, kategori, alasan, dan suara ustadz; layar selesai dan "ulangan bebas" yang tidak mengubah jadwal.
- Ustadz hanya melihat ringkasan (hari berlatih, persen ingat), bukan jawaban per kartu. Beranda peserta menampilkan tindakan "Latihan harian".

## Capabilities

### New Capabilities
- `latihan-harian`

## Impact

Migrasi `0006_latihan.sql` (`jadwal`, `latihan_riwayat`). Modul murni `src/lib/latihan.js`; `worker/latihan.js`; layar `Latihan.jsx`; `src/lib/antreanLatihan.js`.
