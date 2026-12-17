# Spec Delta

## Purpose

Memastikan bacaan peserta untuk satu halaman matn bisa direkam, disimpan di HP sampai terkirim, dikirim tanpa hilang, dan diputar di perangkat lain hanya oleh yang berhak.

## ADDED Requirements

### Requirement: Satu rekaman untuk satu halaman
Sistem SHALL merekam bacaan satu halaman sebagai satu rekaman yang bisa dijeda, dilanjutkan, didengar ulang, dan direkam ulang sebelum dikirim, dengan panjang minimal 15 menit.

#### Scenario: Jeda lalu lanjut
- **WHEN** pengguna menjeda rekaman lalu menekan lanjut
- **THEN** bagian sesudah jeda tersambung ke rekaman yang sama dan terputar berurutan saat didengar ulang

#### Scenario: Rekam ulang sebelum kirim
- **WHEN** pengguna memilih rekam ulang sebelum mengirim
- **THEN** rekaman lama dibuang setelah pengguna mengonfirmasi, dan rekaman baru dimulai dari awal

#### Scenario: Rekaman panjang
- **WHEN** pengguna merekam selama 10 menit tanpa jeda
- **THEN** rekaman tersimpan utuh dan durasinya tercatat sekitar 10 menit

### Requirement: Layar tetap menyala saat merekam
Sistem SHALL meminta layar tetap menyala selama perekaman berlangsung, dan memberi tahu pengguna bila perangkat tidak mendukungnya.

#### Scenario: Perangkat mendukung
- **WHEN** perekaman dimulai di perangkat yang mendukung penahan layar
- **THEN** layar tidak mati sendiri sampai perekaman dijeda atau selesai

#### Scenario: Perangkat tidak mendukung
- **WHEN** perekaman dimulai di perangkat yang tidak mendukung penahan layar
- **THEN** pengguna melihat pesan untuk menjaga layar tetap menyala

### Requirement: Rekaman disimpan bertahap di HP
Sistem SHALL menyimpan rekaman di HP secara bertahap selama merekam, paling lambat setiap 10 detik, dan menyimpannya sampai server mengonfirmasi rekaman diterima utuh.

#### Scenario: Aplikasi tertutup saat merekam
- **WHEN** aplikasi tertutup atau dimuat ulang di tengah perekaman
- **THEN** saat dibuka lagi, bagian yang sudah terekam masih ada dan pengguna ditawari melanjutkan atau mengirimnya

#### Scenario: Gangguan telepon atau layar terkunci
- **WHEN** perekaman terhenti karena telepon masuk, layar terkunci, atau aplikasi berpindah ke latar belakang
- **THEN** bagian sebelum gangguan tetap tersimpan dan pengguna ditawari melanjutkan dari bagian terakhir

### Requirement: Pengiriman tahan putus sinyal
Sistem SHALL mengirim rekaman per potongan, mengulang potongan yang gagal secara otomatis, tidak mengirim ulang potongan yang sudah diterima, dan menandai rekaman terkirim hanya setelah server menerima semua potongan.

#### Scenario: Sinyal putus di tengah pengiriman
- **WHEN** koneksi putus setelah sebagian potongan terkirim, lalu tersambung lagi
- **THEN** pengiriman berlanjut dari potongan yang belum diterima, dan rekaman di server sama persis dengan yang di HP

#### Scenario: Potongan terkirim dua kali
- **WHEN** potongan yang sama diterima server lebih dari sekali
- **THEN** server menyimpannya sekali dan rekaman tetap utuh

#### Scenario: Status terkirim
- **WHEN** server mengonfirmasi semua potongan diterima dan ukurannya cocok
- **THEN** pengguna melihat status terkirim dan salinan di HP boleh dihapus

### Requirement: Rekaman bisa diputar lintas perangkat
Sistem SHALL menyimpan atau menyajikan rekaman dalam format yang bisa diputar, digeser, dan diputar dengan kecepatan berbeda di iPhone (Safari) dan Android (Chrome).

#### Scenario: Dari iPhone ke Android
- **WHEN** rekaman dari iPhone diputar di Android
- **THEN** rekaman terputar dari awal sampai akhir dan bisa digeser ke posisi mana pun

#### Scenario: Dari Android ke iPhone
- **WHEN** rekaman dari Android diputar di iPhone
- **THEN** rekaman terputar dari awal sampai akhir dan bisa digeser ke posisi mana pun

### Requirement: Rekaman hanya untuk yang berhak
Sistem SHALL menyajikan rekaman hanya kepada permintaan yang membawa kredensial yang berhak atasnya, ditegakkan di server, dan tidak pernah lewat alamat file yang bisa dibuka tanpa kredensial.

#### Scenario: Alamat disalin ke orang lain
- **WHEN** alamat rekaman dibuka tanpa kredensial yang berhak
- **THEN** server menolak dan tidak mengirim isi rekaman

#### Scenario: Kredensial yang berhak
- **WHEN** rekaman diminta dengan kredensial yang berhak
- **THEN** rekaman tersaji dan bisa diputar

### Requirement: Izin mikrofon dan cara buka yang tidak didukung
Sistem SHALL menjelaskan langkah berikutnya bila izin mikrofon ditolak atau perekaman tidak tersedia di cara buka saat ini.

#### Scenario: Izin ditolak
- **WHEN** pengguna menolak izin mikrofon
- **THEN** pengguna melihat cara mengizinkannya lagi di perangkatnya

#### Scenario: Browser di dalam WhatsApp tidak bisa merekam
- **WHEN** perekaman tidak tersedia di browser di dalam WhatsApp
- **THEN** pengguna melihat petunjuk membuka halaman yang sama di browser biasa
