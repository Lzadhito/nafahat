# Spec Delta

## ADDED Requirements

### Requirement: Harakat terbuka sesudah setoran terkirim
Sistem SHALL memberikan harakat halaman penugasan kepada pemiliknya hanya sesudah setorannya terkirim, dan hanya kata yang harakatnya dari mushaf atau disetujui ustadz.

#### Scenario: Belum setor
- **WHEN** murid membuka cek sebelum mengirim rekaman
- **THEN** ditolak 409 tanpa harakat

### Requirement: Tanda ragu dan meleset
Murid SHALL dapat menandai kata ragu sebelum harakat dibuka dan kata meleset sesudahnya; ustadz SHALL melihat keduanya saat mengoreksi; tanda itu SHALL NOT membuat kartu.

#### Scenario: Harakat sudah dibuka
- **WHEN** murid mengubah tanda ragu sesudah harakat dibuka
- **THEN** ditolak 409

### Requirement: Rekaman sesudah harakat diberi keterangan
Sistem SHALL memberi tahu ustadz bila rekaman dikirim sesudah murid pernah membuka harakat halaman yang sama.
