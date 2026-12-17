-- Fase 5: latihan harian dengan jarak ulang.
CREATE TABLE jadwal (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  kartu_id TEXT NOT NULL REFERENCES kartu(id),
  tingkat INTEGER NOT NULL,           -- 1..5; 0 = belum pernah (tidak disimpan)
  jatuh_tempo TEXT NOT NULL,          -- tanggal lokal peserta (YYYY-MM-DD)
  terakhir TEXT NOT NULL,             -- instan jawaban terakhir yang dipakai menjadwal
  PRIMARY KEY (orang_id, kartu_id)
);
-- Riwayat jawaban. `kunci` dibuat klien sehingga pengiriman ulang (sinyal putus) tidak menggandakan.
CREATE TABLE latihan_riwayat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kunci TEXT NOT NULL UNIQUE,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  kartu_id TEXT NOT NULL REFERENCES kartu(id),
  waktu TEXT NOT NULL,                -- instan UTC
  tanggal TEXT NOT NULL,              -- tanggal lokal peserta saat menjawab
  hasil TEXT NOT NULL CHECK (hasil IN ('ingat', 'lupa')),
  baru INTEGER NOT NULL,              -- 1 bila kartu baru pertama kali dilatih
  tingkat_sebelum INTEGER NOT NULL,
  tingkat_sesudah INTEGER NOT NULL,
  jatuh_tempo TEXT NOT NULL
);
CREATE INDEX riwayat_orang_tanggal ON latihan_riwayat (orang_id, tanggal);
