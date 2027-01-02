-- Surah yang dibaca orangnya saat salat (selain Al-Fatihah), JSON [nomor surah] menurut urutan belajarnya.
-- Tidak ada baris = surah bawaan (SALAT_BAWAAN di src/lib/mufradat/jalur.js). Dipelajari lebih dulu sesudah Al-Fatihah.
CREATE TABLE mufradat_salat (
  orang_id TEXT PRIMARY KEY REFERENCES orang(id),
  surah TEXT NOT NULL
);
