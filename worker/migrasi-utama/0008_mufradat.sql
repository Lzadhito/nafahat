-- Belajar mufradat (arti kata Al-Qur'an).
-- Cache data per surah dari sumber terbitan (Quran Foundation: kata + arti per kata; QuranEnc: terjemahan Kemenag).
CREATE TABLE mufradat_surah (
  surah INTEGER PRIMARY KEY,
  data TEXT NOT NULL,                 -- JSON {surah, ayat:[{a, terjemah, kata:[{p, ar, arti}]}], sumber}
  diambil TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE mufradat_profil (
  orang_id TEXT PRIMARY KEY REFERENCES orang(id),
  target TEXT NOT NULL DEFAULT 'rutin',     -- ringan | rutin | tekun | intens
  dengar INTEGER NOT NULL DEFAULT 0,        -- latihan dengar (E4) aktif?
  pilihan TEXT,                             -- id bagian pilihan pengguna; NULL = jalur bawaan
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
-- Penguasaan per kata (kunci = kerangka huruf + arti). lokasi = tempat kata pertama dipelajari (untuk murajaah).
CREATE TABLE mufradat_kata (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  kunci TEXT NOT NULL,
  lokasi TEXT NOT NULL,
  tingkat INTEGER NOT NULL,           -- 1 Kenal .. 4 Mutqin
  jatuh_tempo TEXT NOT NULL,          -- tanggal lokal
  terakhir TEXT NOT NULL,             -- instan jawaban yang dipakai menjadwal
  PRIMARY KEY (orang_id, kunci)
);
-- Pelajaran/murajaah yang selesai. `kunci` dari klien: kiriman ulang tidak menggandakan.
CREATE TABLE mufradat_riwayat (
  kunci TEXT PRIMARY KEY,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  waktu TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('pelajaran', 'murajaah')),
  pelajaran TEXT,
  xp INTEGER NOT NULL,
  benar INTEGER NOT NULL,
  jumlah INTEGER NOT NULL
);
CREATE INDEX mufradat_riwayat_orang ON mufradat_riwayat (orang_id, tanggal);
CREATE TABLE mufradat_bagian (
  orang_id TEXT NOT NULL REFERENCES orang(id),
  bagian TEXT NOT NULL,
  tuntas TEXT NOT NULL,
  PRIMARY KEY (orang_id, bagian)
);
