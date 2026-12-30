## ADDED Requirements

### Requirement: Tidak ada yang terkunci dan ibadah tidak dihitung
Semua surah dan momen SHALL bisa dibuka sejak awal. Aplikasi MUST NOT menanyakan apakah orangnya sudah salat atau mengamalkan suatu pelajaran.

#### Scenario: Surah yang belum dipelajari
- **WHEN** orang menyiapkan bacaan salat
- **THEN** semua surah pendek bisa dipilih

### Requirement: Pengecoh tidak dibuat-buat
Jawaban salah SHALL berupa pelajaran bersumber dari kisah lain atau ayat dari surah yang sama.

#### Scenario: Pertanyaan momen
- **WHEN** momen ditanyakan
- **THEN** ketiga pilihannya adalah pelajaran dari `data/sirah`

### Requirement: Yang dibawa ditanyakan besoknya
Satu hal yang dibawa SHALL ditanyakan mulai hari berikutnya, dan yang jatuh tempo (1, 3, 7, 30 hari) SHALL tampil meredup.

#### Scenario: Keesokan hari
- **WHEN** quest dibuka sehari sesudah ayat dibawa
- **THEN** ayatnya tampil dengan pertanyaan penjelasannya
