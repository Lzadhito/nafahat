# Spec Delta

## ADDED Requirements

### Requirement: Halaman matn dua lapis
Sistem SHALL menyimpan halaman matn per kitab, per nomor/judul, per kata dengan lapis gundul dan lapis berharakat yang dipasangkan kata per kata.

#### Scenario: Halaman campuran
- **WHEN** admin memasukkan halaman yang memuat kutipan ayat, kalimat penulis, dan judul
- **THEN** kata ayat yang cocok persis dengan mushaf terisi otomatis berasal `mushaf`, dan kata bukan ayat dibiarkan kosong

### Requirement: Tidak ada tebakan
Sistem SHALL mengisi lapis berharakat hanya dari kecocokan persis dengan mushaf atau dari isian manusia, dan SHALL menandai kata yang tidak cocok, kosong, atau berstatus usulan.

#### Scenario: Rujukan salah
- **WHEN** rujukan kutipan menunjuk ayat yang kata-katanya berbeda
- **THEN** kata yang tidak cocok tetap kosong dan tampil sebagai bermasalah di layar pemeriksaan

### Requirement: Isian manual menunggu ustadz
Isian harakat oleh admin SHALL dipakai baru setelah ustadz menyetujui; huruf isian harus sama dengan teks matn.

### Requirement: Peserta hanya melihat gundul
Sistem SHALL menyajikan kepada peserta hanya teks gundul halaman berstatus siap, tanpa harakat dan tanpa petunjuk pencocokan.
