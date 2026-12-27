# memahami-tilawah

## ADDED Requirements

### Requirement: Mulai dari ayat mana saja
Pembaca SHALL memilih surah serta ayat awal dan akhir yang ingin dipahaminya, tanpa harus mengikuti titik mulai tertentu.

#### Scenario: Sudah sampai Ar-Rahman
- **WHEN** pembaca memilih Ar-Rahman 1–25 sebagai pilihan pertamanya
- **THEN** surat untuk ayat itu langsung bisa dibuka

### Requirement: Tidak ada ayat yang terlewat
Surat-surat yang ditampilkan SHALL mencakup setiap ayat pilihan. Setiap ayat SHALL punya teks Arab, terjemahan, dan tafsir.

#### Scenario: Al-Baqarah 1–5
- **WHEN** pembaca memilih Al-Baqarah 1–5
- **THEN** ayat 1, 2, 3, 4, dan 5 semuanya tampil dengan tafsirnya

### Requirement: Penggabungan disebutkan
Bila pembahasan melebar ke luar pilihan, aplikasi SHALL menyebut ayat yang ikut digabungkan.

#### Scenario: Al-Baqarah 6–10
- **WHEN** pembaca membuka surat Al-Baqarah 8–16
- **THEN** ayat 11–16 ditandai "ikut digabungkan"

### Requirement: Urut sampai khatam
Sesudah semua surat pada pilihan dibuka, usulan berikutnya SHALL mulai tepat pada ayat sesudahnya, dan lanjut ke surah berikutnya di akhir surah.

#### Scenario: Selesai Ar-Rahman
- **WHEN** pembaca membuka semua surat sampai Ar-Rahman 78
- **THEN** pemilih menunjuk Al-Waqi'ah mulai ayat 1

### Requirement: Kutipan sesuai sumber
Kutipan SHALL sama dengan teks sumbernya, dengan "…" pada bagian yang dilewati, dan SHALL menyebut halaman buku atau nomor ayat tafsirnya.

#### Scenario: Kutipan Al-Mukhtashar
- **WHEN** kutipan berasal dari Al-Mukhtashar
- **THEN** setiap potongannya ditemukan persis di tafsir ayat yang disebut
