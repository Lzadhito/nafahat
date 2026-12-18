-- Fase 2: perpustakaan matn. Teks matn gundul untuk semua; lapis berharakat hanya untuk ustadz/admin
-- (peserta melihatnya hanya di kartu miliknya). Harakat edisi turath untuk teks bukan ayat TIDAK disimpan.
CREATE TABLE kitab (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  muhaqqiq TEXT,
  sumber TEXT,                -- mis. turath.io
  turath_buku TEXT,           -- nomor buku di turath.io
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE halaman (
  id TEXT PRIMARY KEY,
  kitab_id TEXT NOT NULL REFERENCES kitab(id),
  cetak_awal INTEGER NOT NULL,        -- nomor halaman cetak (sesuai cetakan)
  cetak_akhir INTEGER NOT NULL,
  urutan INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'siap')),
  asal TEXT,                          -- JSON: url turath, sidik, versi mushaf, waktu
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (kitab_id, cetak_awal, cetak_akhir)
);
CREATE TABLE kata (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  halaman_id TEXT NOT NULL REFERENCES halaman(id),
  urut INTEGER NOT NULL,              -- urutan baca di seluruh halaman
  butir INTEGER NOT NULL,             -- satu judul atau satu nomor
  letak TEXT NOT NULL,                -- 'Judul' atau nomor (mis. '25')
  jenis TEXT NOT NULL CHECK (jenis IN ('judul', 'kalimat', 'kutipan')),
  bagian INTEGER NOT NULL,            -- bagian dalam butir (kalimat/kutipan berselang-seling)
  rujukan_teks TEXT,                  -- rujukan seperti tertulis di matn
  rujukan TEXT,                       -- rujukan terurai 'surah:dari-sampai' (diberikan manusia/terbaca)
  galat TEXT,
  gundul TEXT NOT NULL,
  berharakat TEXT,                    -- NULL = kosong
  asal TEXT CHECK (asal IN ('mushaf', 'admin', 'peserta')),
  status TEXT NOT NULL,               -- cocok | cocok-longgar | tidak-cocok | kosong-bukan-ayat | kosong-rujukan
  usulan TEXT,                        -- usulan longgar; tidak pernah terisi otomatis
  pembanding TEXT,
  posisi_mushaf TEXT,
  disetujui INTEGER NOT NULL DEFAULT 0,  -- mushaf = 1; isian admin/peserta menunggu persetujuan ustadz
  UNIQUE (halaman_id, urut)
);
CREATE INDEX kata_halaman ON kata (halaman_id, urut);
