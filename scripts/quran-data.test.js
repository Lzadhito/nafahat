// vitest — data Qur'an hasil scripts/quran-data.js lengkap dan cocok dengan corpus.quran.com.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'vitest';
import { bacaQac, bangunIndeksArti, bangunSurah, keArab } from './quran-data.js';

const SURAH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data/quran/surah');
const baca = (n) => JSON.parse(fs.readFileSync(path.join(SURAH, `${String(n).padStart(3, '0')}.json`), 'utf8'));
const semua = Array.from({ length: 114 }, (_, i) => baca(i + 1));
const kata = (s, a, k) => semua[s - 1].find((v) => v.ayat === a).kata.find((w) => w.no === k);

describe('data/quran/surah', () => {
  test('114 surah, 6.236 ayat, 77.429 kata', () => {
    assert.equal(fs.readdirSync(SURAH).filter((f) => /^\d{3}\.json$/.test(f)).length, 114);
    assert.equal(semua.reduce((n, s) => n + s.length, 0), 6236);
    assert.equal(semua.reduce((n, s) => n + s.reduce((m, v) => m + v.kata.length, 0), 0), 77429);
  });

  test('nomor ayat dan nomor kata berurutan tanpa lubang', () => {
    for (const [i, s] of semua.entries()) {
      s.forEach((v, j) => {
        assert.equal(v.ayat, j + 1, `surah ${i + 1}`);
        v.kata.forEach((w, k) => assert.equal(w.no, k + 1, `${i + 1}:${v.ayat}`));
      });
    }
  });

  // Nilai pembanding dari halaman corpus.quran.com/wordmorphology.jsp (dicek 5 Des 2026).
  test('1:1:2 = nama diri, majrur, akar أ-ل-ه', () => {
    const w = kata(1, 1, 2);
    assert.equal(w.teks, '\u0671\u0644\u0644\u0651\u064E\u0647\u0650'); // ٱلله dengan syaddah sebelum fathah (urutan QAC)
    assert.deepEqual([w.morf.jenis, w.morf.kasus, w.morf.akar], ['PN', 'GEN', 'اله']);
  });

  test('2:255: 50 kata, kata pertama nama diri marfu\'', () => {
    assert.equal(semua[1].find((v) => v.ayat === 255).kata.length, 50);
    const w = kata(2, 255, 1);
    assert.equal(w.teks, '\u0671\u0644\u0644\u0651\u064E\u0647\u064F');
    assert.deepEqual([w.morf.jenis, w.morf.kasus], ['PN', 'NOM']);
  });

  test('112:1:1 = fi\'il amr orang kedua mudzakkar mufrad, akar ق-و-ل', () => {
    assert.equal(semua[111].find((v) => v.ayat === 1).kata.length, 4);
    const w = kata(112, 1, 1);
    assert.equal(w.teks, 'قُلْ');
    assert.deepEqual(
      [w.morf.jenis, w.morf.aspek, w.morf.bentuk, w.morf.jumlah, w.morf.gender, w.morf.akar],
      ['V', 'IMPV', 'I', 'S', 'M', 'قول'],
    );
  });

  test('kata dengan awalan menyimpan segmennya; teks = gabungan segmen', () => {
    const w = kata(1, 1, 1); // bismi = bi + smi
    assert.deepEqual(w.seg.map((s) => s[0]), ['PREFIX', 'STEM']);
    assert.equal(w.seg.map((s) => s[1]).join(''), w.teks);
    assert.equal(w.morf.jenis, 'N');
  });
});

describe('pembuatan data', () => {
  test('transliterasi Buckwalter ke huruf Arab; karakter asing ditolak', () => {
    assert.equal(keArab('bisomi'), 'بِسْمِ');
    assert.throws(() => keArab('b2'), /tidak dikenal/);
  });

  test('arti: homograf tanpa harakat dibedakan, tanpa kecocokan pasti arti kosong', () => {
    const qac = bacaQac('(1:1:1:1)\tmalik\tN\tSTEM|POS:N|LEM:malik|ROOT:mlk|M|GEN\n(1:1:2:1)\tmuluk\tN\tSTEM|POS:N|LEM:muluk|ROOT:mlk|M|GEN');
    const indeks = bangunIndeksArti([
      { arabic: 'مَلَك', root: 'م-ل-ك', category: 'noun', arti: 'Malaikat' },
      { arabic: 'مَلِك', root: 'م-ل-ك', category: 'noun', arti: 'raja' },
      { arabic: 'مُلْك', root: 'م-ل-ك', category: 'noun', arti: 'kerajaan' },
    ]);
    const { surah } = bangunSurah(qac, indeks);
    const [a] = surah.get(1);
    assert.equal(a.kata[0].arti, 'raja'); // malik, bukan malak
    assert.equal(a.kata[1].arti, ''); // muluk: tidak ada yang persis sama
  });

  test('nomor kata yang melompat dilaporkan', () => {
    const qac = bacaQac('(1:1:1:1)\ta\tN\tSTEM|POS:N\n(1:1:3:1)\tb\tN\tSTEM|POS:N');
    assert.deepEqual(bangunSurah(qac, new Map()).laporan.noKataTidakUrut, ['1:1:3']);
  });
});
