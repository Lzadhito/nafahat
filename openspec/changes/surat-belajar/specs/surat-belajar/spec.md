# surat-belajar

## ADDED Requirements

### Requirement: Surat dan doa sebelum belajar
Aplikasi SHALL menampilkan surat bersegel berisi judul pelajaran, lalu doa Thaha: 114, sebelum kisah Sirah yang baru, sebelum singgahan Tafsir yang baru, dan sebelum setiap pelajaran Bahasa Arab.

#### Scenario: Mulai belajar
- **WHEN** orang mengetuk tombol belajar, membuka suratnya, lalu mengetuk "Mulai belajar"
- **THEN** pelajarannya tampil

#### Scenario: Batal
- **WHEN** orang mengetuk "Ke menu" di layar surat
- **THEN** tab asalnya tampil dan tidak ada progres yang tercatat

#### Scenario: Bukan pelajaran baru
- **WHEN** orang membaca ulang kisah atau singgahan, kembali dari Tafsir, atau ikut tes penempatan
- **THEN** surat MUST NOT tampil

### Requirement: Doa tidak dikhususkan
Layar doa MUST NOT menyebut ayatnya sebagai doa khusus sebelum belajar.

#### Scenario: Gerakan dikurangi
- **WHEN** perangkat meminta gerakan dikurangi
- **THEN** doa langsung tampil tanpa animasi
