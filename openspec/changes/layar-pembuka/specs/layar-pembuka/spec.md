# layar-pembuka

## ADDED Requirements

### Requirement: Hadis nafahat saat aplikasi dibuka
Aplikasi SHALL menampilkan hadis tentang nafahat beserta sumber dan penilaiannya saat dibuka, sekali per sesi tab, dalam bahasa yang dipilih.

#### Scenario: Membuka aplikasi
- **WHEN** orang membuka aplikasi
- **THEN** hadisnya tampil dengan kata nafahat tebal, lalu kata itu menjadi ikon dan aplikasinya tampil

#### Scenario: Memuat ulang di sesi yang sama
- **WHEN** halaman dimuat ulang di tab yang sama
- **THEN** layar pembuka MUST NOT tampil lagi

### Requirement: Tidak menahan orang
Layar pembuka SHALL langsung tertutup saat diketuk atau saat tombol ditekan, dan MUST NOT menunggu jaringan lebih dari 8 detik.

#### Scenario: Gerakan dikurangi
- **WHEN** perangkat meminta gerakan dikurangi
- **THEN** hadis berganti menjadi ikon tanpa kata yang terbang
