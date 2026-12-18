-- Fase 3: penugasan mingguan dan setoran bacaan.
CREATE TABLE penugasan (
  id TEXT PRIMARY KEY,
  pekan TEXT NOT NULL,                 -- tanggal Kamis awal pekan (YYYY-MM-DD)
  orang_id TEXT NOT NULL REFERENCES orang(id),
  halaman_id TEXT NOT NULL REFERENCES halaman(id),
  batas TEXT NOT NULL,                 -- batas setor, instan UTC; ditampilkan dalam jam lokal peserta
  ditetapkan_oleh TEXT NOT NULL REFERENCES orang(id),
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (pekan, orang_id)             -- dua peserta boleh sehalaman, satu peserta satu halaman per pekan
);
CREATE INDEX penugasan_orang ON penugasan (orang_id, pekan);
CREATE TABLE setoran (
  id TEXT PRIMARY KEY,
  penugasan_id TEXT NOT NULL UNIQUE REFERENCES penugasan(id),
  rekaman_id TEXT NOT NULL REFERENCES rekaman(id),
  durasi_ms INTEGER,
  dikirim TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  telat INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'sudah-setor' CHECK (status IN ('sudah-setor', 'sedang-dikoreksi', 'sudah-dikoreksi', 'sudah-dibuka')),
  mulai_koreksi TEXT,
  diganti INTEGER NOT NULL DEFAULT 0
);
