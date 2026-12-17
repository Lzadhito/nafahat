-- Database audio: potongan rekaman, satu baris per potongan (<= 512 KB, batas baris D1 2 MB).
CREATE TABLE potongan (
  rekaman_id TEXT NOT NULL,
  bagian INTEGER NOT NULL,
  nomor INTEGER NOT NULL,
  ukuran INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (rekaman_id, bagian, nomor)
);
