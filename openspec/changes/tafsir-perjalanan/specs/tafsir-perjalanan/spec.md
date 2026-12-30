# tafsir-perjalanan

## ADDED Requirements

### Requirement: Jalan juz dan peta singgahan
Tab Tafsir SHALL menampilkan 30 juz, dan setiap juz yang tersedia SHALL menampilkan singgahannya menurut urutan pembahasan Tafsīr Ijmāliyy.

#### Scenario: Singgahan berikutnya
- **WHEN** sebuah singgahan tersegel
- **THEN** singgahan sesudahnya terbuka dan peta juz menampilkan satu kalimat buku dari singgahan tadi

#### Scenario: Juz belum tersedia
- **WHEN** isi sebuah juz belum ada
- **THEN** juz itu tampil "Segera hadir" dan tidak bisa dibuka

### Requirement: Tebak, baca, segel
Setiap singgahan SHALL dimulai dengan satu tebakan yang jawabannya ayat, dan ayat jawaban itu MUST ada di bacaannya.

#### Scenario: Tebakan salah
- **WHEN** orang salah menebak
- **THEN** singgahan tetap bisa dilanjutkan dan disegel, dan jawabannya tampil di akhir

#### Scenario: Pilihan jawaban
- **WHEN** sebuah tebakan atau ulangan ditampilkan
- **THEN** tiap pilihannya memuat teks Arab beserta terjemahannya untuk bagian ayat yang sama

### Requirement: Baca Al-Qur'an sebelum tafsir
Sesudah surat dan doa, setiap singgahan baru SHALL menampilkan halaman mushaf yang memuat ayat bacaannya sebelum tebakan, dengan tombol lewati di atasnya. Halaman semua singgahan MUST mencakup 604 halaman mushaf.

#### Scenario: Khatam
- **WHEN** sebuah halaman ditandai sudah dibaca
- **THEN** halaman itu tersimpan dan kemajuan khatam di tab Tafsir bertambah

#### Scenario: Dilewati
- **WHEN** orang memilih langsung ke tafsir
- **THEN** halamannya tidak dihitung dan ditawarkan lagi saat singgahan itu dibuka ulang

### Requirement: Tafsīr Ijmāliyy yang utama
Kutipan Tafsīr Ijmāliyy SHALL tampil lebih menonjol daripada tafsir lain. Al-Mukhtashar SHALL kecil dan terlipat di balik tombol yang jelas bisa diketuk.

### Requirement: Mengulang
Soal singgahan yang tersegel SHALL ditawarkan lagi sesudah 1, 3, 7, dan 30 hari, paling banyak tiga sehari dalam satu sesi, dan kembali ke 1 hari bila dijawab salah.

### Requirement: Sumber
Nama singgahan, soal, dan kalimat penyambung MUST berupa kutipan Tafsīr Ijmāliyy dengan halamannya. Layar SHALL menyebut bahwa pemilihan kutipan dan pembagian singgahan dibantu AI dan belum diperiksa ahli ilmu.

### Requirement: Gambar bergerak
Setiap singgahan SHALL punya satu gambar yang berubah mengikuti halaman yang dibaca. Gambar MUST NOT memuat makhluk bernyawa atau menggambarkan perkara gaib.

#### Scenario: Gerakan dikurangi
- **WHEN** perangkat meminta gerakan dikurangi
- **THEN** gambarnya tetap berganti mengikuti halaman, tanpa animasi
