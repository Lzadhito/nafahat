# Spec Delta

## ADDED Requirements

### Requirement: Masuk lewat tautan pribadi
Sistem SHALL menukar tautan pribadi yang berlaku menjadi sesi di perangkat itu, dan pembukaan berikutnya di tempat yang sama tidak butuh tautan lagi.

#### Scenario: Tautan sah
- **WHEN** pengguna membuka tautan pribadi yang belum dicabut
- **THEN** ia masuk ke beranda sesuai perannya dan tautan dihapus dari alamat browser

#### Scenario: Tautan dicabut
- **WHEN** admin mencabut atau membuat ulang tautan seseorang
- **THEN** tautan lama dan semua sesi orang itu langsung tidak berlaku

### Requirement: Kode masuk sekali pakai
Sistem SHALL menyediakan kode masuk singkat yang dibuat dari sesi yang sudah masuk, berlaku 10 menit, dan hanya bisa dipakai sekali.

#### Scenario: Ikon layar utama
- **WHEN** pengguna memasukkan kode yang berlaku di ikon layar utama
- **THEN** ikon itu mendapat sesi sendiri untuk orang yang sama

#### Scenario: Kode dipakai ulang atau kedaluwarsa
- **WHEN** kode dipakai kedua kali atau lewat 10 menit
- **THEN** ditolak

### Requirement: Pembatasan percobaan
Sistem SHALL menolak sementara (429) alamat yang gagal masuk 10 kali dalam 10 menit.

### Requirement: Rekaman hanya untuk pemilik dan ustadz
Sistem SHALL membatasi rekaman bacaan di sumber data: hanya pemilik dan ustadz yang bisa membaca metadata atau audionya; admin tanpa peran ustadz dan peserta lain tidak. Alamat audio tanpa header sesi ditolak.

#### Scenario: Admin
- **WHEN** admin yang bukan ustadz meminta audio rekaman peserta
- **THEN** ditolak 403

### Requirement: Admin mengelola orang
Admin SHALL dapat menambah orang, mengubah peran dan zona waktu, membuat ulang, mencabut tautan, dan menonaktifkan orang; selalu tersisa satu admin aktif.
