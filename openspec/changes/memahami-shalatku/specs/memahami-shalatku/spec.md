# memahami-shalatku

## ADDED Requirements

### Requirement: Jalan shalat dari progres mufradat
Aplikasi SHALL menampilkan Al-Fatihah dan Al-Ikhlas dengan kata yang sudah dikenal menyala, dan pelajaran dari layar itu SHALL kembali ke layar itu.

#### Scenario: Selesai belajar dari jalan shalat
- **WHEN** pelajar menyelesaikan pelajaran yang dimulai dari "Memahami shalatku"
- **THEN** ia kembali ke layar itu dan boleh memilih satu kata untuk dibawa ke shalatnya

### Requirement: Kata bawaan ditanyakan kemudian
Aplikasi SHALL menanyakan arti kata bawaan pada hari berikutnya, tanpa skor dan tanpa mencatat ibadahnya.

#### Scenario: Keesokan harinya
- **WHEN** pelajar membuka layar itu sehari setelah membawa satu kata
- **THEN** arti kata itu ditanyakan dengan tiga pilihan

### Requirement: Membaca tanpa terjemahan
Aplikasi SHALL menawarkan membaca ayat tanpa terjemahan hanya bila semua kata ayat itu sudah dikenal, dan SHALL menyembunyikan terjemahan sampai urutan artinya benar.

#### Scenario: Urutan benar
- **WHEN** pelajar menyusun arti ayat dengan urutan yang benar
- **THEN** terjemahan Kemenag ayat itu ditampilkan
