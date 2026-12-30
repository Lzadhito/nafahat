# foto-kata

## ADDED Requirements

### Requirement: Foto hanya untuk benda yang terlihat
Foto MUST NOT menampilkan manusia atau hewan, dan kata tentang perkara gaib MUST NOT bergambar.

#### Scenario: Kata abstrak
- **WHEN** kata tidak punya foto
- **THEN** pelajarannya tampil seperti biasa tanpa foto

### Requirement: Atribusi
Aplikasi SHALL menyebut pemotret, lisensi, dan tautan sumber tiap foto.

#### Scenario: Layar Sumber
- **WHEN** pengguna membuka Sumber di Bahasa Arab
- **THEN** semua foto terdaftar dengan pemotret dan tautannya
