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

### Requirement: Kata baru dan murajaah terpisah
Sistem SHALL menyediakan dua tombol: "Murajaah" (kata lama saja) dan "Belajar kata baru" (kata baru saja). Sistem SHALL menyarankan murajaah saat ada yang jatuh tempo dan SHALL NOT menghalangi pengguna belajar kata baru.

#### Scenario: Ada kata jatuh tempo
- **WHEN** satu kata atau soal makna atau lebih jatuh tempo
- **THEN** halaman menyebut jumlah kata yang mulai pudar, tombol Murajaah menjadi tombol utama, kata itu tampak memudar di kotak ayat, dan ajakan murajaah tampil di atas kotak itu

#### Scenario: Tidak ada yang jatuh tempo
- **WHEN** semua kata masih segar
- **THEN** "Belajar kata baru" menjadi tombol utama dan halaman menyebut kapan murajaah berikutnya serta jumlah katanya

#### Scenario: Kata lama menumpuk
- **WHEN** 12 kata atau lebih jatuh tempo dan pengguna memulai kata baru
- **THEN** sekali sehari sistem menawarkan murajaah dulu, dengan pilihan tetap belajar kata baru

#### Scenario: Akhir sesi
- **WHEN** sebuah sesi selesai dan masih ada yang jatuh tempo
- **THEN** layar hasil menawarkan murajaah, dengan pilihan "Nanti saja"

#### Scenario: Isi sesi murajaah
- **WHEN** pengguna membuka murajaah
- **THEN** sesi memuat kata yang jatuh tempo, 4 sampai 12 kata, atau 12 kata yang paling lama tidak dijawab bila tidak ada yang jatuh tempo

### Requirement: Pahami Surah
Untuk surah yang punya bahan tafsir ringkas, sistem SHALL menawarkan sesi "Pahami Surah" sesudah mufradat surah itu tuntas: bacaan pendek berisi ayat dan kutipan tafsir, masing-masing diikuti satu soal makna, lalu pesan surah. Kutipan MUST disalin apa adanya dengan nama buku dan nomor halaman. Bahan yang disusun AI (judul, soal, rangkuman) MUST disebutkan sebagai bantuan AI.

#### Scenario: Surah tuntas
- **WHEN** mufradat An-Naba' tuntas dan soal maknanya belum semua dijawab
- **THEN** tombol "Belajar kata baru" membuka Pahami Surah An-Naba' sebelum pelajaran berikutnya

#### Scenario: Pengulangan berjarak
- **WHEN** soal makna sudah dijawab dan jatuh tempo menurut jadwal yang sama dengan kata
- **THEN** paling banyak tiga soal makna ditanyakan di sesi murajaah berikutnya; jawaban benar memperpanjang jaraknya, jawaban salah memendekkannya

#### Scenario: Soal makna salah
- **WHEN** pengguna salah menjawab soal makna
- **THEN** soal itu diulang di akhir sesi dan jatuh tempo lagi besok

### Requirement: Bunyi saat belajar
Pelajaran SHALL memainkan nada pendek yang berbeda untuk jawaban benar, jawaban salah, pasangan yang cocok, dan sesi selesai. Bunyi menyala secara bawaan dan SHALL bisa dimatikan di Pengaturan belajar, per perangkat.

#### Scenario: Bunyi dimatikan
- **WHEN** pengguna mematikan "Bunyi saat belajar"
- **THEN** pelajaran berjalan tanpa nada, dan tombol putar bacaan kata tetap berfungsi

### Requirement: Istiqamah dan susunan halaman
Halaman Mufradat SHALL menampilkan jumlah hari beruntun yang memenuhi minimal satu pelajaran atau murajaah sebagai ikon api dan angka saja di kiri judul bagian aktif, tanpa XP. Teks ayat bagian aktif SHALL berada dalam kotak yang bisa digulir sendiri, dan kata berikutnya digulirkan agar terlihat. "Kata yang kukenal" lalu tombol Murajaah dan Belajar kata baru SHALL menjadi dua isi terbawah halaman.

### Requirement: Kartu Kata
Mengetuk kata yang sudah dipelajari SHALL membuka Kartu Kata berisi arti, ayat asal, akar kata, dan paling banyak tiga ayat lain yang memakai akar yang sama beserta terjemahan Kemenag. Semua isinya MUST berasal dari sumber terbitan, kecuali arti tiap bagian di susunan kata, yang diberi keterangan tersendiri.

#### Scenario: Akar hanya ada di satu ayat
- **WHEN** akar kata tidak dipakai di ayat lain
- **THEN** kartu menampilkan ayat asal dan mengatakan bahwa tidak ada contoh lain

### Requirement: Beda kata yang mirip
Kartu Kata SHALL menampilkan kata lain yang artinya mirip berdampingan dengan kata itu bila ada di daftar pasangan. Bedanya MUST berupa kutipan persis dari tafsir terbitan, dengan sumber dan nomor versinya, bukan tulisan sendiri.

#### Scenario: Kata tidak punya pasangan
- **WHEN** kata tidak ada di daftar pasangan
- **THEN** bagian ini tidak ditampilkan

#### Scenario: Beda kata diujikan
- **WHEN** sesi belajar memuat kata yang punya pasangan
- **THEN** di akhir sesi muncul soal yang meminta memilih kata menurut kutipan tafsir, paling banyak dua pasangan, didahului perkenalan bila katanya baru; jawaban soal ini tidak mengubah tingkat kata

### Requirement: Kata seakar dipelajari dan ditanyakan
Pelajaran baru SHALL memuat paling banyak dua kata lain dari akar yang sama yang belum dikenal, memperkenalkan lalu mengujinya, dan memasukkannya ke jadwal murajaah. Pelajaran SHALL juga menanyakan arti kata seakar di ayat lain (paling banyak dua soal) tanpa mengubah tingkat kata asal.

#### Scenario: Sumber tambahan gagal dimuat
- **WHEN** contoh atau kata seakar tidak bisa dimuat
- **THEN** pelajaran tetap berjalan tanpa soal tambahan itu

### Requirement: Kata gabungan dipelajari per bagian
Di semua surah, sistem SHALL mengajarkan dan menguji kata inti dan imbuhan sebagai satuan terpisah. Satuan yang sudah dikenal dari surah mana pun MUST NOT dikenalkan lagi. Kata tanpa kata inti (huruf pembuka surah) dipelajari utuh. Kunci progres MUST NOT memuat arti, supaya koreksi arti tidak menghapus progres. Arti yang disusun dengan bantuan AI MUST diberi keterangan bahwa ustadz belum memeriksanya.

#### Scenario: Semua kata satu surah sudah dikenal
- **WHEN** pengguna membuka bagian yang seluruh satuannya sudah dikenal dari surah lain
- **THEN** sesi berisi ulangan kata-kata bagian itu, lalu bagian itu tuntas

#### Scenario: Uraikan kata
- **WHEN** pelajaran memuat kata gabungan
- **THEN** satu bagian kata ditandai di ayat dan pengguna memilih arti bagian itu, hanya untuk bagian yang sudah dikenalkan
- **AND** yang ditandai hanya bagian yang ditanyakan, dan penanda ال tidak ditanyakan

#### Scenario: Kata gabungan dari pelajaran lama
- **WHEN** kata gabungan yang dulu dipelajari utuh diulang
- **THEN** yang ditanyakan adalah kata intinya, dengan tingkat dan jadwal yang berlanjut, dan kata itu tetap menyala di mushaf
