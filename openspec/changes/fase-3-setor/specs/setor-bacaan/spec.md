# Spec Delta

## ADDED Requirements

### Requirement: Penugasan mingguan oleh ustadz
Ustadz SHALL dapat menetapkan halaman untuk tiap peserta dalam satu layar; dua peserta boleh mendapat halaman yang sama; hanya halaman berstatus siap yang bisa ditugaskan.

#### Scenario: Peserta bukan ustadz
- **WHEN** peserta atau admin mencoba menetapkan penugasan
- **THEN** ditolak 403

### Requirement: Batas setor dalam jam lokal
Sistem SHALL menyimpan batas setor sebagai satu instan dan menampilkannya dalam jam lokal tiap peserta; nilai awal Jumat 23.59 WIB.

### Requirement: Setoran satu rekaman per halaman
Peserta SHALL dapat menautkan satu rekaman utuh miliknya ke penugasannya; setoran telat diterima dengan tanda telat; setoran dapat diganti selama ustadz belum mulai mengoreksi.

#### Scenario: Mengganti sebelum dikoreksi
- **WHEN** peserta mengirim rekaman baru sebelum ustadz mulai mengoreksi
- **THEN** rekaman lama dihapus dan setoran memakai rekaman baru

#### Scenario: Mengganti sesudah mulai dikoreksi
- **WHEN** ustadz sudah mulai mengoreksi
- **THEN** penggantian ditolak

### Requirement: Rekaman tahan putus sinyal
Perekam SHALL menyimpan rekaman di HP sampai server mengonfirmasi utuh dan setoran tertaut, dan SHALL mengirim ulang potongan yang belum diterima.

### Requirement: Beranda satu tindakan
Beranda SHALL menampilkan tindakan terpenting saat ini per peran lebih dulu.
