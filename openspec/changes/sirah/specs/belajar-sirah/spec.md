# belajar-sirah

## ADDED Requirements

### Requirement: Sumber pada setiap adegan
Setiap adegan SHALL menampilkan jenis sumbernya dan tautan ke halaman buku; adegan hadis dan Al-Quran SHALL juga menautkan nomor hadis atau ayatnya.

#### Scenario: Adegan hadis
- **WHEN** murid membuka adegan berjenis hadis sahih
- **THEN** label "Hadis sahih", nomor al-Bukhari atau Muslim, dan halaman buku tampil sebagai tautan

### Requirement: Makna dan tafsir ayat
Setiap adegan ayat SHALL punya tombol yang membuka ayat utuh, arti per kata, terjemahan, dan tafsir terbitan di atas kisahnya. Membuka lembar itu MUST NOT menandai surat tafsir sebagai sudah dibuka.

#### Scenario: Sebagian ayat dikutip
- **WHEN** murid membuka makna At-Taubah 108 dari adegan Quba
- **THEN** seluruh ayat tampil, dan bagian yang dikutip adegan ditandai

#### Scenario: Kembali dari Tafsir
- **WHEN** murid membuka ayat sekitarnya di Tafsir lalu menutupnya
- **THEN** adegan yang sama terbuka lagi

### Requirement: Perbedaan riwayat disebutkan
Riwayat yang berbeda MUST NOT digabung diam-diam; perbedaannya SHALL disebut di adegan atau catatannya.

#### Scenario: Lama tinggal di Quba
- **WHEN** murid membaca adegan Masjid Quba
- **THEN** catatan menyebut empat hari (buku) dan empat belas malam (al-Bukhari 3932)

### Requirement: Surat terbuka berurutan
Di setiap perjalanan, hanya surat berikutnya sesudah surat yang disegel SHALL terbuka; surat lama bisa dibaca lagi. Perjalanan yang sudah berisi SHALL bisa dimulai dari mana saja.

#### Scenario: Tautan ke surat yang belum terbuka
- **WHEN** murid membuka tautan surat 5 sebelum surat 1 disegel
- **THEN** aplikasi kembali ke peta

### Requirement: Perjalanan yang belum berisi
Perjalanan yang belum berisi SHALL tetap tampil di daftar dengan tanda "Segera hadir" dan tidak bisa dibuka.

#### Scenario: Masa Madinah
- **WHEN** murid melihat perjalanan 11 sampai 30
- **THEN** judulnya terbaca, tanpa tombol, di bawah tanda "Segera hadir"

### Requirement: Kemajuan ikut akun
Surat yang disegel SHALL tetap tercatat saat luring dan disamakan dengan server ketika terhubung.

#### Scenario: Perangkat baru
- **WHEN** murid masuk di perangkat lain
- **THEN** surat yang sudah disegel tampil di peta

### Requirement: Gambar tanpa makhluk bernyawa
Peta dan gambar MUST hanya memuat tempat dan benda.

#### Scenario: Unta dan kuda dalam cerita
- **WHEN** adegan bercerita tentang unta atau kuda
- **THEN** gambarnya hanya jejak, tempat, atau benda

### Requirement: Ingat lagi
Sesudah kisah baru pertama pada hari itu disegel, aplikasi SHALL menawarkan satu pertanyaan dari kisah lama yang jatuh tempo (jarak 1, 3, 7, 30 hari), paling banyak tiga sehari, di layar sendiri yang menyebut kisah asalnya dan MUST bisa dilewati. Setiap pertanyaan MUST punya sumber. Tidak ada skor.

#### Scenario: Kisah disegel kemarin
- **WHEN** murid menyegel kisah baru pertama hari ini dan ada kisah yang jatuh tempo
- **THEN** sesudah halaman pelajaran, tombol "Lanjut" membuka pertanyaannya

#### Scenario: Dilewati
- **WHEN** murid mengetuk "Lewati"
- **THEN** tidak ada jawaban yang disimpan dan ia kembali ke peta

#### Scenario: Semua kisah sudah dibaca
- **WHEN** masa Makkah selesai dan ada pertanyaan jatuh tempo
- **THEN** pertanyaannya tampil di tab Sirah

### Requirement: Hasil tebakan di dalam kisah
Kisah SHALL dibuka dengan pengingat pertanyaan dan tebakan dari kisah sebelumnya tanpa menyebut benar atau salah, lalu hasilnya MUST tampil di adegan yang menjawabnya (`tebak.adegan`), tanpa kotak berwarna milik "Ingat lagi".

#### Scenario: Adegan yang menjawab
- **WHEN** murid sampai di adegan yang menjawab tebakannya
- **THEN** di bawah teksnya tampil "Tebakanmu tepat." atau "Ternyata bukan itu." beserta jawabannya

### Requirement: Satu kisah sehari terasa cukup
Sesudah kisah baru disegel, peta dan tab Sirah SHALL mengajak berhenti untuk hari itu, dan MUST tetap membiarkan murid melanjutkan tanpa batas. Alasannya SHALL tersedia lewat ikon (?), dengan sumbernya.

#### Scenario: Kisah baru disegel
- **WHEN** murid menyegel kisah baru
- **THEN** peta menampilkan "Cukup untuk hari ini" dengan tombol "Selesai" dan "Lanjut membaca"

#### Scenario: Hari berikutnya
- **WHEN** murid membuka Sirah keesokan harinya
- **THEN** tombol kisah berikutnya tampil seperti biasa
