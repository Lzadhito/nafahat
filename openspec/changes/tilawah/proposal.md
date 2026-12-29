# Proposal: Tilawah

## Why

Dito ingin rutinitas membaca Al-Quran terasa berbuah: sesudah membaca, pembaca langsung menemukan sesuatu yang baru dari ayat yang dibacanya. Kitab tafsir biasanya terlalu panjang untuk itu, dan tiap orang sampai di ayat yang berbeda.

## What Changes

- Tab "Tilawah": pembaca memilih surah dan ayat yang baru dibacanya, lalu membuka amplop berisi kutipan tafsir pendek serta terjemahan dan tafsir tiap ayat.
- 114 surah terbagi menjadi 1.017 surat yang bersambung (`public/tilawah/<surah>.json`).
- Surat yang sudah dibuka disimpan di perangkat dan di server (`tilawah_surat`).
- Tab tampil untuk semua peran. Tidak ada judul, pertanyaan, atau kalimat penghubung buatan AI (29 Des 2026: aplikasi tidak punya pengajar, jadi bersandar pada sumber terbitan).

## Out of scope

- Soal atau kuis.
- Alur persetujuan ustadz di dalam aplikasi.
