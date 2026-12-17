-- Fase 4: koreksi dengan ketuk kata, kartu koreksi.
CREATE TABLE koreksi (
  id TEXT PRIMARY KEY,
  setoran_id TEXT NOT NULL UNIQUE REFERENCES setoran(id),
  ustadz_id TEXT NOT NULL REFERENCES orang(id),
  catatan_teks TEXT,
  catatan_rekaman_id TEXT REFERENCES rekaman(id),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'terkirim')),
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  dikirim TEXT,
  dibuka TEXT,                        -- saat peserta pertama kali membukanya
  detik_aktif INTEGER NOT NULL DEFAULT 0  -- waktu kerja ustadz (untuk ukuran keberhasilan)
);
CREATE TABLE kartu (
  id TEXT PRIMARY KEY,
  koreksi_id TEXT NOT NULL REFERENCES koreksi(id),
  kata_ids TEXT NOT NULL,             -- JSON array id kata (satu atau beberapa)
  waktu_ms INTEGER NOT NULL,          -- posisi di rekaman (sudah dimundurkan)
  kategori TEXT CHECK (kategori IS NULL OR kategori IN ('irab', 'sukun-berlebih', 'sharaf-wazan', 'sharaf-jenis', 'makna', 'huruf', 'lain')),
  suara_id TEXT REFERENCES rekaman(id),
  teks TEXT,
  dibaca TEXT,                        -- yang dibaca peserta, bila ustadz menuliskannya
  bentuk TEXT NOT NULL,               -- JSON array bentuk benar per kata (null = belum ada); SALINAN saat disetujui
  usulan TEXT,                        -- JSON array usulan peserta per kata (jalur cadangan)
  bentuk_status TEXT NOT NULL CHECK (bentuk_status IN ('lengkap', 'belum', 'menunggu')),
  konteks TEXT NOT NULL,              -- JSON {gundul[], harakat[], idx[]} salinan
  rujukan TEXT,                       -- 'surah:ayat' bila kata dari ayat
  dihapus INTEGER NOT NULL DEFAULT 0,
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX kartu_koreksi ON kartu (koreksi_id);
