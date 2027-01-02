-- Teman tanpa lingkaran: semua orang bisa ditemukan sesudah menjawab pemberitahuan satu kali. Kolom jelajah dan jk serta
-- tabel lingkar tidak dipakai lagi; dibuang pada pembaruan berikutnya.
ALTER TABLE teman_profil ADD COLUMN tahu INTEGER NOT NULL DEFAULT 0;   -- 1: sudah menjawab pemberitahuan
ALTER TABLE teman_profil ADD COLUMN tutup INTEGER NOT NULL DEFAULT 0;  -- 1: tidak tampil di daftar ("Sembunyikan aku")
ALTER TABLE teman_profil ADD COLUMN kode TEXT;                         -- kode tautan undangan pribadi
CREATE UNIQUE INDEX teman_profil_kode ON teman_profil (kode);
-- Yang pernah mematikan Cari teman tetap tersembunyi.
UPDATE teman_profil SET tutup = 1 WHERE jk IS NOT NULL AND jelajah = 0;
-- Yang pernah menyalakannya diberi tahu hanya sejenis yang melihat, jadi belum tampil sampai menjawab (tahu = 0).
UPDATE teman_profil SET jk = NULL, jelajah = 0;
-- Tautan lingkaran lama menjadi tautan pribadi pembuatnya.
INSERT INTO teman_profil (orang_id, kode) SELECT pembuat, min(kode) FROM lingkar WHERE 1 GROUP BY pembuat
  ON CONFLICT (orang_id) DO UPDATE SET kode = excluded.kode;
-- Sesama anggota lingkaran menjadi saling mengikuti, kecuali yang saling memblokir.
INSERT OR IGNORE INTO teman_ikuti (orang_id, diikuti)
  SELECT a.orang_id, b.orang_id FROM lingkar_anggota a JOIN lingkar_anggota b ON b.lingkar_id = a.lingkar_id AND b.orang_id != a.orang_id
  WHERE NOT EXISTS (SELECT 1 FROM teman_blokir x WHERE (x.orang_id = a.orang_id AND x.diblokir = b.orang_id) OR (x.orang_id = b.orang_id AND x.diblokir = a.orang_id));
DELETE FROM lingkar_anggota;
DELETE FROM lingkar;
