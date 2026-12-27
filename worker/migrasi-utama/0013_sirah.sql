-- Sirah: surat yang sudah selesai dibaca per orang.
CREATE TABLE sirah_surat (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  surat TEXT NOT NULL,                -- id di data/sirah/hijrah.json
  waktu TEXT NOT NULL,
  PRIMARY KEY (orang_id, surat)
);
