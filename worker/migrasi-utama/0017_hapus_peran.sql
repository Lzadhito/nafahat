-- Peran (peserta, ustadz, admin) hanya dipakai kelas matn yang sudah pindah ke BIP. Nilainya ikut terhapus.
ALTER TABLE orang DROP COLUMN peran;
