-- Cek sendiri: murid menandai kata yang ragu saat membaca, lalu (sesudah setorannya terkirim) membuka harakat
-- halaman itu, mendengar rekamannya, dan menandai kata yang meleset. Terlihat oleh pemilik dan ustadz.
CREATE TABLE cek_bacaan (
  penugasan_id TEXT PRIMARY KEY REFERENCES penugasan(id),
  ragu TEXT NOT NULL DEFAULT '[]',      -- JSON array id kata; terkunci begitu harakat dibuka
  meleset TEXT NOT NULL DEFAULT '[]',   -- JSON array id kata
  dibuka TEXT,                          -- pertama kali harakat dibuka
  selesai TEXT
);
-- Rekaman dikirim sesudah murid pernah melihat harakat halaman ini (bukan bacaan gundul murni).
ALTER TABLE setoran ADD COLUMN sesudah_harakat INTEGER NOT NULL DEFAULT 0;
