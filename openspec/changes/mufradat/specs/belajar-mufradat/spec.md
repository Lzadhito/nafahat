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

### Requirement: Target harian dan istiqamah
Sistem SHALL menampilkan XP hari ini terhadap target pilihan pengguna dan jumlah hari beruntun yang memenuhi minimal satu pelajaran atau murajaah.
