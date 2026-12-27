-- Tilawah: surat tafsir yang sudah dibuka per orang.
CREATE TABLE tilawah_surat (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  surat TEXT NOT NULL,                -- "surah:ayat pertama" di public/tilawah/<surah>.json
  waktu TEXT NOT NULL,
  PRIMARY KEY (orang_id, surat)
);
