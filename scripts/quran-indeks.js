// Membuat data/quran/pola/<fitur>-<nilai>.json dari data/quran/surah/: untuk tiap pola ustadz (tata-bahasa.js),
// ayat mana yang memuatnya dan kata nomor berapa. Dibaca layar ustadz supaya pencarian ayat per pola tidak
// perlu memuat 114 surah (±14 MB). Jalankan: node scripts/quran-indeks.js (atau npm run quran:data).
// Bentuk satu berkas: { "surah:ayat": [nomor kata, ...] } dalam urutan mushaf.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { POLA, cocok } from '../src/lib/tata-bahasa.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SURAH = path.join(AKAR, 'data/quran/surah');
export const KELUAR = path.join(AKAR, 'data/quran/pola');

export const namaBerkas = (id) => `${id.replace(':', '-')}.json`;

export function bacaSurah(nomor) {
  return JSON.parse(fs.readFileSync(path.join(SURAH, `${String(nomor).padStart(3, '0')}.json`), 'utf8'));
}

// { polaId: { 'surah:ayat': [noKata] } }
export function bangunIndeks() {
  const indeks = Object.fromEntries(POLA.map((p) => [p.id, {}]));
  for (let s = 1; s <= 114; s++) {
    for (const v of bacaSurah(s)) {
      for (const p of POLA) {
        const no = v.kata.filter((k) => cocok(k, p)).map((k) => k.no);
        if (no.length) indeks[p.id][`${s}:${v.ayat}`] = no;
      }
    }
  }
  return indeks;
}

export const serialisasi = (isi) => `{\n${Object.entries(isi).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}\n`;

export function tulisIndeks() {
  fs.mkdirSync(KELUAR, { recursive: true });
  const indeks = bangunIndeks();
  for (const [id, isi] of Object.entries(indeks)) fs.writeFileSync(path.join(KELUAR, namaBerkas(id)), serialisasi(isi));
  return indeks;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const indeks = tulisIndeks();
  for (const [id, isi] of Object.entries(indeks)) console.log(`${id}: ${Object.keys(isi).length} ayat`);
}
