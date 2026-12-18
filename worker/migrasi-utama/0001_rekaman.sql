-- Database utama: data rekaman uji fase 0 (metadata). Isi audio ada di database audio.
CREATE TABLE rekaman (
  id TEXT PRIMARY KEY,
  pemilik TEXT NOT NULL,
  cara TEXT NOT NULL CHECK (cara IN ('A', 'B')),
  status TEXT NOT NULL DEFAULT 'mengunggah' CHECK (status IN ('mengunggah', 'utuh')),
  bagian TEXT,            -- JSON: [{format, jumlah, ukuran, sha256, durasiMs}] setelah utuh
  info TEXT,              -- JSON: browser, cara buka, perangkat (dari klien)
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  selesai TEXT
);
CREATE INDEX rekaman_pemilik ON rekaman (pemilik);
