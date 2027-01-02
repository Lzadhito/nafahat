# layar-pembuka

## ADDED Requirements

### Requirement: Hadis nafahat saat aplikasi dibuka
Aplikasi SHALL menampilkan hadis tentang nafahat beserta sumber dan penilaiannya, dalam bahasa yang dipilih, hanya saat dibuka dari awal (sekali per sesi peramban).

#### Scenario: Membuka aplikasi
- **WHEN** orang membuka aplikasi yang sebelumnya sudah ditutup
- **THEN** hadisnya tampil dengan kata nafahat tebal, lalu kata itu menjadi ikon dan aplikasinya tampil

#### Scenario: Dimuat ulang dalam sesi yang sama
- **WHEN** halaman dimuat ulang, termasuk sesudah bahasa diganti
- **THEN** layar pembuka MUST NOT tampil

#### Scenario: Kembali dari latar belakang
- **WHEN** orang kembali ke aplikasi yang berada di latar belakang, selama apa pun
- **THEN** layar pembuka MUST NOT tampil

### Requirement: Tidak menahan orang
Layar pembuka SHALL langsung memutar animasi kata menjadi ikon saat diketuk atau saat tombol ditekan, SHALL tertutup pada ketukan kedua, dan MUST NOT menunggu jaringan lebih dari 8 detik.

#### Scenario: Gerakan dikurangi
- **WHEN** perangkat meminta gerakan dikurangi
- **THEN** hadis berganti menjadi ikon tanpa kata yang terbang
