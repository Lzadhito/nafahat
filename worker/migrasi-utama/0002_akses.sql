-- Fase 1: orang, peran, akses pribadi.
CREATE TABLE orang (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  peran TEXT NOT NULL,                       -- daftar dipisah koma: peserta, ustadz, admin
  zona TEXT NOT NULL DEFAULT 'Asia/Jakarta', -- zona waktu IANA
  jam_ingat TEXT NOT NULL DEFAULT '18:00',   -- jam pengingat latihan, jam lokal orang itu
  ingat_aktif INTEGER NOT NULL DEFAULT 1,
  wa TEXT,                                   -- nomor WhatsApp (untuk tautan salin pesan)
  aktif INTEGER NOT NULL DEFAULT 1,
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Tautan pribadi: hanya sidik SHA-256 yang disimpan.
CREATE TABLE tautan (
  sha256 TEXT PRIMARY KEY,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  dicabut TEXT
);
CREATE INDEX tautan_orang ON tautan (orang_id);
-- Sesi di satu perangkat/ikon. Tidak punya masa berlaku; berakhir bila dicabut.
CREATE TABLE sesi (
  sha256 TEXT PRIMARY KEY,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  terakhir TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX sesi_orang ON sesi (orang_id);
-- Kode masuk singkat sekali pakai (untuk ikon layar utama yang sesinya terpisah dari browser).
CREATE TABLE kode_masuk (
  sha256 TEXT PRIMARY KEY,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  kedaluwarsa TEXT NOT NULL,
  dipakai INTEGER NOT NULL DEFAULT 0
);
-- Pembatas percobaan masuk yang gagal, per alamat.
CREATE TABLE percobaan_gagal (
  kunci TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  sejak TEXT NOT NULL
);
-- Jenis rekaman: setoran (bacaan peserta), penjelasan (suara ustadz pada kartu), catatan (suara umum ustadz).
ALTER TABLE rekaman ADD COLUMN jenis TEXT NOT NULL DEFAULT 'setoran';
-- Terisi saat audio dihapus karena masa simpan habis; metadata tetap.
ALTER TABLE rekaman ADD COLUMN audio_dihapus TEXT;
