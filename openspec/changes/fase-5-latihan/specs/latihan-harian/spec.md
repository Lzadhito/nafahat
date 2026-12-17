# Spec Delta

## ADDED Requirements

### Requirement: Jarak ulang bertahap
Sistem SHALL menjadwalkan ulang tiap kartu menurut tingkat 1..5 dengan jarak 1, 3, 7, 14, 30 hari; jawaban Ingat menaikkan tingkat (maks. 5), jawaban Lupa mengembalikannya ke 1 hari.

#### Scenario: Kartu dilupakan
- **WHEN** peserta menjawab Lupa
- **THEN** kartu jatuh tempo besok menurut tanggal lokal peserta

### Requirement: Sesi harian terbatas
Sesi SHALL berisi paling banyak 10 kartu dan 5 kartu baru per hari lokal, yang paling lama jatuh tempo lebih dulu; kartu yang bentuk benarnya belum disetujui tidak ikut.

### Requirement: Jawaban tahan jaringan putus
Jawaban SHALL bersifat idempoten menurut kunci dan dapat dikirim terlambat dengan waktu aslinya tanpa menimpa jadwal dari jawaban yang lebih baru.

### Requirement: Privasi hasil latihan
Ustadz SHALL hanya melihat ringkasan (hari berlatih, persen ingat), bukan jawaban per kartu; ulangan bebas SHALL tidak mengubah jadwal.
