-- Sirah "Ingat lagi": kisah lama yang pertanyaannya sudah dijawab, dijadwalkan ulang seperti mufradat_pahami.
CREATE TABLE sirah_ulang (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  surat TEXT NOT NULL,                -- kisah di data/sirah/ulang.json
  tingkat INTEGER NOT NULL,           -- 1 Kenal .. 4 Mutqin
  jatuh_tempo TEXT NOT NULL,          -- tanggal lokal
  terakhir TEXT NOT NULL,
  PRIMARY KEY (orang_id, surat)
);
