# perkenalan

## ADDED Requirements

### Requirement: Perkenalan Sirah sesudah mendaftar
Aplikasi SHALL menampilkan perkenalan Sirah satu kali kepada orang yang akunnya baru dibuat, dan perkenalan itu SHALL bisa dilewati.

#### Scenario: Mendaftar
- **WHEN** orang masuk dengan Google dan akunnya baru dibuat
- **THEN** tab Sirah menampilkan perkenalan, dan tetap menampilkannya sesudah dimuat ulang sampai selesai atau dilewati

#### Scenario: Masuk ke akun lama
- **WHEN** orang masuk ke akun yang sudah ada
- **THEN** perkenalan MUST NOT tampil

#### Scenario: Sudah membaca tanpa akun
- **WHEN** orang yang sudah menyegel kisah tanpa akun lalu mendaftar
- **THEN** perkenalan MUST NOT tampil

### Requirement: Perkenalan Bahasa Arab
Tab Bahasa Arab SHALL menampilkan perkenalan selama target belajar belum dipilih, dengan atau tanpa akun.

#### Scenario: Memilih titik mulai
- **WHEN** orang memilih target lalu titik mulai
- **THEN** targetnya tersimpan dan pelajaran pertama, tes penempatan, atau pemilih surah terbuka

#### Scenario: Melewati penjelasan
- **WHEN** orang mengetuk Lewati
- **THEN** langkah memilih target terbuka
