# gerak

## ADDED Requirements

### Requirement: Gerakan tidak menghalangi belajar
Animasi MUST NOT menunda tombol atau melebarkan halaman, dan teks Al-Qur'an MUST NOT digoyang.

#### Scenario: Soal berikutnya
- **WHEN** soal baru bergeser masuk
- **THEN** pilihannya langsung bisa diketuk dan halaman tetap selebar layar

### Requirement: Menghormati gerakan yang dikurangi
Aplikasi SHALL menampilkan setiap layar utuh tanpa animasi bila perangkat meminta gerakan dikurangi.

#### Scenario: Gerakan dikurangi
- **WHEN** perangkat meminta gerakan dikurangi
- **THEN** tidak ada animasi yang berjalan dan tidak ada isi yang tersembunyi
