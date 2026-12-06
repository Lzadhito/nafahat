// vitest — indeks pola di data/quran/pola/ sama dengan yang dihitung ulang dari data/quran/surah/.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'vitest';
import { POLA } from '../src/lib/tata-bahasa.js';
import { KELUAR, bangunIndeks, namaBerkas, serialisasi } from './quran-indeks.js';

test('setiap pola punya berkas indeks yang sama dengan hitungan ulang dari data surah', () => {
  const indeks = bangunIndeks();
  assert.equal(fs.readdirSync(KELUAR).length, POLA.length); // tidak ada berkas yatim
  for (const p of POLA) {
    assert.equal(fs.readFileSync(path.join(KELUAR, namaBerkas(p.id)), 'utf8'), serialisasi(indeks[p.id]), `${p.id}: jalankan npm run quran:data`);
  }
});
