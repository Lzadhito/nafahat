-- "Pahami Surah": soal makna yang sudah dijawab. ulang = tanggal lokal soal muncul lagi; NULL = sudah benar.
CREATE TABLE mufradat_pahami (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  soal TEXT NOT NULL,                 -- id di data/mufradat/pahami.json
  ulang TEXT,
  terakhir TEXT NOT NULL,
  PRIMARY KEY (orang_id, soal)
);
