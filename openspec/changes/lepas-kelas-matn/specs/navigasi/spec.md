# navigasi

## ADDED Requirements

### Requirement: Mufradat sebagai layar awal
Aplikasi SHALL membuka Mufradat bila alamatnya tidak menunjuk layar tertentu.

#### Scenario: Membuka aplikasi dari ikon
- **WHEN** pengguna yang sudah masuk membuka aplikasi
- **THEN** tab Mufradat tampil dan aktif

### Requirement: Tautan kelas lama diteruskan
Aplikasi SHALL meneruskan tautan kelas matn yang lama ke BIP dengan jalur yang sama.

#### Scenario: Tautan setor dari WhatsApp
- **WHEN** pengguna membuka `#/setor` di Nafahat
- **THEN** browser berpindah ke `https://bip.lzadhito.com/#/setor`
