# belajar-sirah

## ADDED Requirements

### Requirement: Sumber pada setiap adegan
Setiap adegan SHALL menampilkan jenis sumbernya dan tautan ke halaman buku; adegan hadis dan Al-Quran SHALL juga menautkan nomor hadis atau ayatnya.

#### Scenario: Adegan hadis
- **WHEN** murid membuka adegan berjenis hadis sahih
- **THEN** label "Hadis sahih", nomor al-Bukhari, dan halaman buku tampil sebagai tautan

### Requirement: Perbedaan riwayat disebutkan
Riwayat yang berbeda MUST NOT digabung diam-diam; perbedaannya SHALL disebut di adegan atau catatannya.

#### Scenario: Lama tinggal di Quba
- **WHEN** murid membaca adegan Masjid Quba
- **THEN** catatan menyebut empat hari (buku) dan empat belas malam (al-Bukhari 3932)

### Requirement: Surat terbuka berurutan
Hanya surat berikutnya sesudah surat yang disegel SHALL terbuka; surat lama bisa dibaca lagi.

#### Scenario: Tautan ke surat yang belum terbuka
- **WHEN** murid membuka tautan surat 5 sebelum surat 1 disegel
- **THEN** aplikasi kembali ke peta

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
