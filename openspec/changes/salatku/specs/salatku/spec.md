# salatku

## ADDED Requirements

### Requirement: Surah salat pilihan sendiri
Aplikasi SHALL menyimpan daftar surah yang dibaca orangnya saat salat, dengan Al-Fatihah selalu ada, dan tombol Belajar SHALL mendahulukan surah itu sesudah Al-Fatihah. Surah yang dipilih lewat Ganti SHALL tetap menang.

#### Scenario: Belum memilih
- **WHEN** orangnya belum pernah memilih surah salat
- **THEN** yang dipakai Al-Ikhlas, Al-'Asr, Al-Kautsar, Al-Falaq, dan An-Nas

### Requirement: Ayat yang dipahami
Aplikasi SHALL menghitung satu ayat dipahami bila semua katanya yang punya arti sudah dikenal, dan SHALL NOT menampilkan jumlah bila data kata salah satu surahnya tidak tersedia.

#### Scenario: Data kata tidak tersedia
- **WHEN** data kata satu surah gagal dimuat
- **THEN** ayat, terjemahan, dan maknanya tetap bisa dibaca tanpa jumlah

### Requirement: Pelajaran berakhir di ayat salat
Sesudah pelajaran yang memuat kata baru dari surah salat, aplikasi SHALL menampilkan paling banyak dua ayatnya dengan kata baru itu menyala.

#### Scenario: Tidak ada yang cocok
- **WHEN** tidak ada kata baru yang muncul di surah salatnya
- **THEN** hasil pelajaran tampil seperti biasa

### Requirement: Surat satu surah
Surah yang semua ayatnya dipahami SHALL membuka suratnya sekali, berisi seluruh surah tanpa terjemahan sampai ayatnya diketuk.

#### Scenario: Dibaca lagi
- **WHEN** surat yang sudah dibuka dibaca lagi
- **THEN** isinya langsung tampil tanpa amplop

### Requirement: Ayat yang dibawa
Aplikasi SHALL menanyakan arti ayat yang dibawa satu kali, mulai keesokan harinya, dan SHALL NOT menanyakan atau mencatat salatnya.

#### Scenario: Keesokan harinya
- **WHEN** orangnya membuka tab Bahasa Arab atau Salatku sehari sesudah membawa ayat
- **THEN** arti ayat itu ditanyakan dengan paling banyak tiga pilihan
