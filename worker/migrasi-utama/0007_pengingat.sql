-- Kotak keluar pengingat: pesan siap salin (kanal bawaan). Kunci unik mencegah pesan ganda.
CREATE TABLE pesan (
  id TEXT PRIMARY KEY,
  untuk TEXT NOT NULL REFERENCES orang(id),
  kunci TEXT NOT NULL UNIQUE,         -- mis. 'batas:<penugasan>', 'latihan:<orang>:<tanggal>'
  jenis TEXT NOT NULL,
  isi TEXT NOT NULL,                  -- tanpa rincian koreksi dan tanpa token
  tautan TEXT NOT NULL,               -- jalur layar, mis. '/setor'; alamat penuh disusun klien
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  terkirim TEXT                       -- ditandai admin setelah dikirim lewat kanal apa pun
);
CREATE INDEX pesan_terkirim ON pesan (terkirim, dibuat);
-- Penilaian ustadz per pekan: dibanding WhatsApp, koreksi terasa lebih ringan/sama/lebih berat.
CREATE TABLE penilaian (
  pekan TEXT NOT NULL,
  orang_id TEXT NOT NULL REFERENCES orang(id),
  nilai TEXT NOT NULL CHECK (nilai IN ('lebih-ringan', 'sama', 'lebih-berat')),
  dibuat TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (pekan, orang_id)
);
