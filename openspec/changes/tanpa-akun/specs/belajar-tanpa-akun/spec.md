# belajar-tanpa-akun

## ADDED Requirements

### Requirement: Masuk tidak wajib
Aplikasi SHALL membuka Mufradat, Sirah, dan Tilawah tanpa akun, dan SHALL menyimpan progresnya di perangkat.

#### Scenario: Pertama kali membuka aplikasi
- **WHEN** orang tanpa akun membuka aplikasi
- **THEN** layar awal Mufradat tampil, dan progresnya tetap ada sesudah aplikasi dimuat ulang

### Requirement: Progres dipindahkan ke akun kosong
Saat orang masuk ke akun yang belum punya progres, progres perangkat SHALL disimpan ke akun tanpa bertanya.

#### Scenario: Mendaftar sesudah belajar
- **WHEN** orang yang sudah belajar tanpa akun masuk untuk pertama kali
- **THEN** kata, jadwal ulang, istiqamah, surat sirah, dan surat tafsirnya ada di akun

#### Scenario: Jaringan gagal
- **WHEN** pindahan gagal
- **THEN** progres SHALL tetap ada di perangkat dan bisa dicoba lagi

### Requirement: Memilih bila keduanya berisi
Bila akun dan perangkat sama-sama punya progres, aplikasi SHALL menampilkan pratinjau keduanya dan MUST NOT mengubah atau menghapus apa pun sebelum orangnya memilih.

#### Scenario: Memilih progres perangkat
- **WHEN** orang memilih progres perangkat
- **THEN** progres akun diganti dalam satu transaksi, dan perangkat lain tidak mengirim balik progres lama
