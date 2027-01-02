-- Teman: lingkaran lewat tautan undangan, dan mengikuti orang yang memilih bisa ditemukan.
CREATE TABLE teman_profil (
  orang_id TEXT PRIMARY KEY REFERENCES orang(id),
  sembunyi INTEGER NOT NULL DEFAULT 0,     -- 1: hari belajarnya tidak dikirim ke siapa pun
  jelajah INTEGER NOT NULL DEFAULT 0,      -- 1: tampil di Cari teman (dipilih sendiri)
  jk TEXT CHECK (jk IN ('l', 'p')),        -- diisi sekali saat menyalakan Cari teman; ikhwan hanya melihat ikhwan, akhwat hanya akhwat
  minta TEXT                               -- Senin pada pekan orang ini minta disurati
);
-- Lingkaran: 2–7 orang yang bergabung lewat tautan. Satu orang hanya di satu lingkaran.
CREATE TABLE lingkar (
  id TEXT PRIMARY KEY,
  kode TEXT NOT NULL UNIQUE,               -- kode undangan di tautan; diganti bila ada yang dikeluarkan
  pembuat TEXT NOT NULL REFERENCES orang(id)
);
CREATE TABLE lingkar_anggota (
  orang_id TEXT PRIMARY KEY REFERENCES orang(id),
  lingkar_id TEXT NOT NULL REFERENCES lingkar(id),
  gabung TEXT NOT NULL
);
CREATE INDEX lingkar_anggota_lingkar ON lingkar_anggota (lingkar_id);
-- Mengikuti satu arah. Hari belajar baru terlihat setelah keduanya saling mengikuti.
CREATE TABLE teman_ikuti (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  diikuti TEXT NOT NULL REFERENCES orang(id),
  PRIMARY KEY (orang_id, diikuti)
);
CREATE INDEX teman_ikuti_diikuti ON teman_ikuti (diikuti);
CREATE TABLE teman_blokir (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  diblokir TEXT NOT NULL REFERENCES orang(id),
  PRIMARY KEY (orang_id, diblokir)
);
CREATE INDEX teman_blokir_diblokir ON teman_blokir (diblokir);
-- Dibaca pemilik aplikasi lewat konsol D1. Tiga pelapor berbeda menyembunyikan orangnya dari Cari teman.
CREATE TABLE teman_lapor (
  pelapor TEXT NOT NULL REFERENCES orang(id),
  dilapor TEXT NOT NULL REFERENCES orang(id),
  waktu TEXT NOT NULL,
  PRIMARY KEY (pelapor, dilapor)
);
-- Hanya surat yang belum dibuka. Dihapus begitu dibuka, dan surat baru ke teman yang sama menggantikannya, jadi tidak
-- ada riwayat, tidak bisa membanjiri, dan pengirim tidak tahu apakah suratnya sudah dibaca.
CREATE TABLE teman_surat (
  id TEXT PRIMARY KEY,
  dari TEXT NOT NULL REFERENCES orang(id),
  untuk TEXT NOT NULL REFERENCES orang(id),
  baris TEXT NOT NULL,                     -- kunci kalimat siap pakai, bukan teks bebas
  dikirim TEXT NOT NULL,
  UNIQUE (dari, untuk)
);
CREATE INDEX teman_surat_untuk ON teman_surat (untuk);
