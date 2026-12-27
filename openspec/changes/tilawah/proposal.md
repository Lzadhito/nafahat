# Proposal: Tilawah

## Why

Dito ingin rutinitas membaca Al-Quran terasa berbuah: sesudah membaca, pembaca langsung menemukan sesuatu yang baru dari ayat yang dibacanya. Kitab tafsir biasanya terlalu panjang untuk itu, dan tiap orang sampai di ayat yang berbeda.

## What Changes

- Tab "Tilawah": pembaca memilih surah dan ayat yang baru dibacanya, lalu membuka amplop berisi kutipan tafsir pendek serta terjemahan dan tafsir tiap ayat.
- 114 surah terbagi menjadi 1.017 surat yang bersambung (`public/tilawah/<surah>.json`).
- Surat yang sudah dibuka disimpan di perangkat dan di server (`tilawah_surat`).
- Tab hanya tampil untuk ustadz dan admin selama isinya belum diperiksa.

## Out of scope

- Soal atau kuis.
- Alur persetujuan ustadz di dalam aplikasi.
