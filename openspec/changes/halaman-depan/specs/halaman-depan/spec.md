# halaman-depan

## ADDED Requirements

### Requirement: Halaman depan untuk pengunjung baru
Alamat polos SHALL menampilkan halaman depan hanya kepada orang yang belum pernah membuka aplikasinya di browser itu.

#### Scenario: Pertama kali datang
- **WHEN** orang tanpa catatan Nafahat membuka `/`
- **THEN** halaman depan tampil dengan ajakan mulai dari Sirah dan kaki halaman Lzadhito™

#### Scenario: Pernah membuka aplikasi
- **WHEN** orang yang pernah belajar, masuk, atau memasang aplikasinya membuka `/`
- **THEN** layar awal aplikasi langsung tampil
