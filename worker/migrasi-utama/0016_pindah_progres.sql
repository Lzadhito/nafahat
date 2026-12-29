-- Ditandai setiap kali progres akun diganti dengan progres dari perangkat (belajar tanpa akun, lalu masuk).
-- Perangkat lain membandingkannya supaya simpanan lamanya tidak mengirim balik progres yang sudah diganti.
ALTER TABLE orang ADD COLUMN progres_versi TEXT;
