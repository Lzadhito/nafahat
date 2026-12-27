# Proposal

## Why

Peserta ingin memahami arti kata demi kata dari bacaan yang mereka hafal, bukan hanya melafalkannya. Dito meminta fitur belajar mufradat bergaya aplikasi belajar bahasa (rujukan: Lughati, https://lughati.hellomaarif.workers.dev), dimulai dari Al-Fatihah yang dibaca setiap hari, lalu Juz 30, 29, dan seterusnya menurun.

## What Changes

- **Jalur belajar**: Al-Fatihah → Juz 30 → Juz 29 → … → Juz 1 secara bawaan. Pengguna boleh memilih surah atau juz lain dari pemilih; jalur bawaan tetap tersimpan.
- **Pelajaran pendek** (±14 latihan) dari kata-kata satu potongan ayat:
  - E1 Kata baru: kata dalam ayatnya, arti per kata, pecahan kata, akar, frekuensi dalam Al-Qur'an.
  - E2 Pilih arti kata Arab; E3 Pilih kata Arab untuk sebuah arti.
  - E5 Pasangkan kata dengan artinya; E6 Lengkapi ayat (pilih kata yang hilang).
  - E7 Susun arti potongan ayat; E8 Pilih arti di antara kata yang bentuknya mirip (mengganti soal ketik arti, 27 Des 2026: arti bisa ditulis dengan banyak cara).
  - E4 Dengar lalu pilih arti: opsional, bisa dimatikan. **Tidak ada latihan berbicara atau mikrofon.**
- **Penguasaan dan murajaah**: tingkat Baru, Kenal, Ingat, Paham, Mutqin per kata (lema); kata jatuh tempo diulang dengan jarak bertahap.
- **Motivasi**: target XP harian (ringan/rutin/tekun/intens), istiqamah (hari beruntun), ringkasan selesai pelajaran.
- **Onboarding singkat**: tujuan, menit per hari, cek cepat Al-Fatihah (boleh dilewati).
- Layar **Sumber dan atribusi**.

## Capabilities

### New Capabilities
- `belajar-mufradat`

## Out of scope

Latihan berbicara/rekam suara; papan peringkat; lencana selain hitungan sederhana; mengisi arti dari ingatan/AI.

## Keputusan

1. (19 Des, Dito) Sumber arti per kata: **Quran Foundation API** (glosa Indonesia, teks kata, audio kata), seperti Lughati. Terjemahan ayat: Kemenag via QuranEnc (`indonesian_affairs` v1.0.1). Akar/morfologi: Quranic Arabic Corpus.
2. Asumsi sementara, menunggu konfirmasi: progres disimpan per akun (D1) dengan antrean offline; urutan dalam Juz 30 mengikuti mushaf mulai An-Naba'.

## Impact

Migrasi baru `mufradat` (progres per lema, riwayat jawaban, XP harian). Modul murni `src/lib/mufradat/` (penyusun pelajaran, penilaian, jadwal). Rute Worker `/api/mufradat/*`. Layar baru di tab peserta. Klien Quran Foundation di Worker (OAuth client credentials, rahasia `QF_CLIENT_ID`/`QF_CLIENT_SECRET` lewat `wrangler secret put`) dengan cache per surah di D1.
