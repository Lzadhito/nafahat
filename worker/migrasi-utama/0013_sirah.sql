-- Sirah: surat yang sudah selesai dibaca per orang.
CREATE TABLE sirah_surat (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  surat TEXT NOT NULL,                -- id surat di data/sirah/*.json
  waktu TEXT NOT NULL,
  PRIMARY KEY (orang_id, surat)
);
