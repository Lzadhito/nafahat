-- "Pahami Surah": soal makna yang sudah dijawab, dijadwalkan ulang seperti mufradat_kata.
CREATE TABLE mufradat_pahami (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  soal TEXT NOT NULL,                 -- id di data/mufradat/pahami.json
  tingkat INTEGER NOT NULL,           -- 1 Kenal .. 4 Mutqin
  jatuh_tempo TEXT NOT NULL,          -- tanggal lokal
  terakhir TEXT NOT NULL,
  PRIMARY KEY (orang_id, soal)
);
