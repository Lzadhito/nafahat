// vitest — pemetaan istilah dan pola mencakup seluruh data Qur'an.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'vitest';
import { POLA, ISTILAH, cocok, golongan, istilah } from './tata-bahasa.js';

const DIR = new URL('../../data/quran/surah/', import.meta.url);
const semuaKata = Array.from({ length: 114 }, (_, i) => `${String(i + 1).padStart(3, '0')}.json`)
  .flatMap((f) => JSON.parse(fs.readFileSync(new URL(f, DIR), 'utf8')))
  .flatMap((v) => v.kata);

describe('pemetaan istilah', () => {
  test('setiap nilai tag yang ada di data punya istilah (tidak ada yang belum dipetakan)', () => {
    const belum = new Set();
    for (const { morf } of semuaKata) {
      for (const fitur of Object.keys(ISTILAH)) {
        if (morf[fitur] !== undefined && !istilah(fitur, morf[fitur])) belum.add(`${fitur}:${morf[fitur]}`);
      }
      if (!golongan(morf.jenis)) belum.add(`golongan:${morf.jenis}`);
    }
    assert.deepEqual([...belum], []);
  });

  test('istilah inti sesuai kelas', () => {
    assert.equal(istilah('kasus', 'NOM'), "marfu'");
    assert.equal(istilah('kasus', 'ACC'), 'manshub');
    assert.equal(istilah('kasus', 'GEN'), 'majrur');
    assert.equal(istilah('aspek', 'PERF'), "fi'il madhi");
    assert.equal(istilah('aspek', 'IMPF'), "fi'il mudhari'");
    assert.equal(istilah('aspek', 'IMPV'), "fi'il amr");
    assert.deepEqual(['N', 'V', 'P'].map(golongan), ['isim', "fi'il", 'harf']);
  });
});

describe('daftar pola', () => {
  test('setiap pola punya kata yang cocok di Qur\'an', () => {
    for (const p of POLA) {
      assert.ok(semuaKata.some((k) => cocok(k, p)), `pola ${p.id} tidak punya kata`);
    }
  });

  test('pola bentuk hanya cocok untuk fi\'il (bukan isim turunan)', () => {
    const iv = POLA.find((p) => p.id === 'bentuk:IV');
    const nomina = semuaKata.find((k) => k.morf.bentuk === 'IV' && k.morf.jenis === 'N');
    assert.ok(nomina, 'data punya isim bentuk IV');
    assert.equal(cocok(nomina, iv), false);
  });

  test('pola mood hanya cocok untuk fi\'il mudhari\'; pola jenis kata cocok dengan kata dari jenis itu', () => {
    const majzum = POLA.find((p) => p.id === 'mood:JUS');
    const cocokMajzum = semuaKata.filter((k) => cocok(k, majzum));
    assert.ok(cocokMajzum.length > 1000);
    assert.ok(cocokMajzum.every((k) => k.morf.jenis === 'V' && k.morf.aspek === 'IMPF'));
    const jar = POLA.find((p) => p.id === 'jenis:P');
    assert.equal(semuaKata.filter((k) => cocok(k, jar)).length, semuaKata.filter((k) => k.morf.jenis === 'P').length);
    assert.equal(cocok({ morf: { jenis: 'NEG' } }, jar), false);
    assert.equal(jar.nama, 'huruf jar');
  });

  test('setiap pola punya kelompok dan nama; pola jenis kata hanya isim atau huruf', () => {
    for (const p of POLA) assert.ok(p.grup && p.nama, p.id);
    for (const p of POLA.filter((x) => x.fitur === 'jenis')) assert.ok(['isim', 'harf'].includes(golongan(p.nilai)), p.id);
  });

  test('id pola unik', () => {
    assert.equal(new Set(POLA.map((p) => p.id)).size, POLA.length);
  });
});
