# Spec Delta

## ADDED Requirements

### Requirement: Jalur bawaan menurun
Sistem SHALL menyusun jalur belajar bawaan dengan urutan Al-Fatihah, lalu Juz 30, Juz 29, dan seterusnya sampai Juz 1.

#### Scenario: Pengguna baru
- **WHEN** pengguna membuka mufradat pertama kali dan menyelesaikan onboarding
- **THEN** unit pertama yang ditawarkan berasal dari Al-Fatihah

### Requirement: Pilihan bebas
Pengguna SHALL dapat memilih surah atau juz mana pun untuk dipelajari tanpa kehilangan progres jalur bawaan.

### Requirement: Tanpa latihan berbicara
Sistem SHALL NOT meminta akses mikrofon atau menilai pelafalan. Latihan dengar MUST dapat dimatikan.

### Requirement: Arti dari sumber terbitan
Arti per kata dan terjemahan ayat MUST berasal dari sumber terbitan yang dicantumkan di layar Sumber dan atribusi; sistem SHALL NOT menampilkan arti buatan AI.

### Requirement: Penguasaan dan murajaah
Sistem SHALL mencatat tingkat penguasaan per lema (Baru, Kenal, Ingat, Paham, Mutqin) dan menjadwalkan kata yang jatuh tempo untuk diulang.

#### Scenario: Jawaban salah
- **WHEN** pengguna salah menjawab kata berstatus Ingat
- **THEN** tingkatnya turun satu dan kata itu jatuh tempo besok menurut tanggal lokal pengguna

#### Scenario: Benar sebelum jatuh tempo
- **WHEN** pengguna menjawab benar kata yang belum jatuh tempo
- **THEN** tingkat dan tanggal jatuh temponya tidak berubah

### Requirement: Kata yang kukenal
Sistem SHALL menampilkan semua kata yang dikenal pengguna menurut tingkat (Kenal sampai Mutqin).

### Requirement: Satu tombol belajar
Sistem SHALL menyediakan satu tombol "Belajar" dan SHALL NOT meminta pengguna memilih antara belajar kata baru dan murajaah.

#### Scenario: Kata lama disisipkan
- **WHEN** pengguna menekan "Belajar" dan kurang dari 12 kata jatuh tempo
- **THEN** pelajaran berikutnya dibuka dengan 4 sampai 6 kata lama disisipkan: yang jatuh tempo dulu, lalu yang paling lama tidak dijawab

#### Scenario: Kata lama menumpuk
- **WHEN** 12 kata atau lebih jatuh tempo, atau semua bagian sudah tuntas
- **THEN** sesi berisi paling banyak 12 kata lama tanpa kata baru

### Requirement: Target harian dan istiqamah
Sistem SHALL menampilkan XP hari ini terhadap target pilihan pengguna dan jumlah hari beruntun yang memenuhi minimal satu pelajaran atau murajaah.
