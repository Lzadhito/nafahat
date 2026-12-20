-- Masuk dengan Google: orang dikenali dari alamat email Google-nya (huruf kecil).
ALTER TABLE orang ADD COLUMN email TEXT;
CREATE UNIQUE INDEX orang_email ON orang (email) WHERE email IS NOT NULL;
