-- Tes penempatan Al-Fatihah: riwayat boleh berjenis 'penempatan' (benar/jumlah = skor tes).
-- SQLite tidak bisa mengubah CHECK, jadi tabel dibangun ulang (tidak ada tabel lain yang merujuknya).
CREATE TABLE mufradat_riwayat_baru (
  kunci TEXT PRIMARY KEY,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  waktu TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('pelajaran', 'murajaah', 'penempatan')),
  pelajaran TEXT,
  xp INTEGER NOT NULL,
  benar INTEGER NOT NULL,
  jumlah INTEGER NOT NULL
);
INSERT INTO mufradat_riwayat_baru SELECT kunci, orang_id, waktu, tanggal, jenis, pelajaran, xp, benar, jumlah FROM mufradat_riwayat;
DROP TABLE mufradat_riwayat;
ALTER TABLE mufradat_riwayat_baru RENAME TO mufradat_riwayat;
CREATE INDEX mufradat_riwayat_orang ON mufradat_riwayat (orang_id, tanggal);
