# layar-pembuka

## ADDED Requirements

### Requirement: Hadis nafahat saat aplikasi dibuka
Aplikasi SHALL menampilkan hadis tentang nafahat beserta sumber dan penilaiannya setiap kali dibuka atau dimuat ulang, dalam bahasa yang dipilih.

#### Scenario: Membuka aplikasi
- **WHEN** orang membuka aplikasi
- **THEN** hadisnya tampil dengan kata nafahat tebal, lalu kata itu menjadi ikon dan aplikasinya tampil

#### Scenario: Membuka lagi di tab yang sama
- **WHEN** halaman dibuka lagi atau dimuat ulang di tab yang sama
- **THEN** layar pembuka SHALL tampil lagi

#### Scenario: Kembali dari latar belakang
- **WHEN** orang kembali ke aplikasi sesudah semenit atau lebih di latar belakang
- **THEN** layar pembuka SHALL tampil lagi di atas layar terakhirnya, tanpa memuat ulang aplikasi

#### Scenario: Mengganti bahasa
- **WHEN** aplikasi memuat ulang dirinya sesudah bahasa diganti
- **THEN** layar pembuka MUST NOT tampil

### Requirement: Tidak menahan orang
Layar pembuka SHALL langsung memutar animasi kata menjadi ikon saat diketuk atau saat tombol ditekan, SHALL tertutup pada ketukan kedua, dan MUST NOT menunggu jaringan lebih dari 8 detik.

#### Scenario: Gerakan dikurangi
- **WHEN** perangkat meminta gerakan dikurangi
- **THEN** hadis berganti menjadi ikon tanpa kata yang terbang
