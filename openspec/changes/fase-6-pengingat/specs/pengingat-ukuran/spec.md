# Spec Delta

## ADDED Requirements

### Requirement: Pengingat tidak menggandakan dan tidak membocorkan
Sistem SHALL membuat paling banyak satu pesan per kunci (penugasan, batas, koreksi, latihan per hari lokal, ustadz per hari lokal); pesan SHALL tidak memuat token atau rincian koreksi.

#### Scenario: Cron berjalan dua kali
- **WHEN** pemicu berkala berjalan lagi dalam hari yang sama
- **THEN** tidak ada pesan baru untuk kunci yang sama

### Requirement: Pengingat latihan menurut jam lokal
Pengingat latihan SHALL dibuat pada atau sesudah jam ingat menurut zona waktu peserta, dilewati bila sudah berlatih hari itu, tidak ada kartu, atau pengingat dimatikan.

### Requirement: Masa simpan audio
Audio setoran dan catatan umum SHALL dihapus setelah 90 hari; suara penjelasan ustadz SHALL tetap selama kartunya ada.

### Requirement: Ukuran keberhasilan hanya untuk admin
Ukuran (waktu koreksi, ketepatan setor, koreksi dibuka ≤48 jam, hari berlatih, kesalahan per kategori, penilaian ustadz) SHALL hanya terbaca oleh admin dan berupa hitungan.
