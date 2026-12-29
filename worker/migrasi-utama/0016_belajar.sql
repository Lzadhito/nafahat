-- Istiqamah: hari belajar Sirah dan Tafsir, termasuk membaca ulang (sirah_surat/tilawah_surat hanya mencatat yang pertama).
CREATE TABLE hari_belajar (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  jenis TEXT NOT NULL,                -- 'sirah' | 'tafsir'
  tanggal TEXT NOT NULL,              -- YYYY-MM-DD menurut zona orangnya
  PRIMARY KEY (orang_id, jenis, tanggal)
);
-- Kapan aplikasi Istiqamah terakhir mengambil hari belajar orang ini (NULL = belum pernah terhubung).
ALTER TABLE orang ADD COLUMN istiqamah_sinkron TEXT;
