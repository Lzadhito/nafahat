// node --test fase1/test.mjs
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { bolehDengar, hariLokal, mingguKe } from './akses.js';
import { buatRepo, Ditolak } from './repo-lokal.js';
import { dummy } from './seed.js';

const orang = (id) => dummy.orang.find((o) => o.id === id);

test('hari lokal: satu saat, dua tanggal berbeda antara WIB dan KST', () => {
  const saat = new Date('2026-12-01T16:30:00Z'); // WIB 23:30 hari ini, KST 01:30 besok
  assert.equal(hariLokal('Asia/Jakarta', saat), '2026-12-01');
  assert.equal(hariLokal('Asia/Seoul', saat), '2026-12-02');
});

test('minggu dimulai Senin', () => {
  assert.equal(mingguKe('2026-11-30'), mingguKe('2026-12-06')); // Senin..Minggu
  assert.equal(mingguKe('2026-12-07'), mingguKe('2026-11-30') + 1);
});

test('akses rekaman akhwat: hanya pemilik dan ustadz, tidak ada pengecualian', () => {
  const a1 = orang('a1');
  const boleh = (id) => bolehDengar(orang(id), a1, null);
  assert.equal(boleh('a1'), true);
  assert.equal(boleh('ust'), true);
  for (const id of ['adm', 'i1', 'i5']) assert.equal(boleh(id), false, id);
});

test('akses rekaman ikhwan: hanya pemilik dan ustadz, sama seperti akhwat', () => {
  const i1 = orang('i1');
  for (const id of ['i1', 'ust']) assert.equal(bolehDengar(orang(id), i1), true, id);
  for (const id of ['adm', 'i2', 'i5', 'a1']) assert.equal(bolehDengar(orang(id), i1), false, id);
});

test('repo: daftar rekaman hanya berisi baris yang boleh dilihat, tanpa path audio', async () => {
  const repo = buatRepo(dummy);
  const daftarI1 = (await repo.daftarRekaman('i1')).map((s) => s.id);
  assert.ok(!daftarI1.includes('r-a1'), 'akhwat tidak terlihat oleh ikhwan');
  assert.ok(daftarI1.includes('r-i1'));
  assert.ok((await repo.daftarRekaman('ust')).length === 3);
  assert.ok((await repo.daftarRekaman('adm'))[0].audio === undefined);
});

test('repo: bacaRekaman menolak akhwat dari sisi ikhwan dan admin, memberi pesan sama seperti "tidak ada"', async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.bacaRekaman('i1', 'r-a1'), Ditolak);
  await assert.rejects(repo.bacaRekaman('adm', 'r-a1'), Ditolak);
  await assert.rejects(repo.bacaRekaman('i1', 'tidak-ada'), Ditolak);
  assert.equal((await repo.bacaRekaman('ust', 'r-a1')).pemilik, 'a1');
});

test('repo: token pribadi, dibuat ulang admin, dan tidak pernah dikembalikan', async () => {
  const repo = buatRepo(dummy);
  const i1 = await repo.masuk('tok-i1');
  assert.equal(i1.id, 'i1');
  assert.equal(i1.token, undefined);
  const baru = await repo.buatUlangToken('adm', 'i1');
  assert.equal(await repo.masuk('tok-i1'), null);
  assert.equal((await repo.masuk(baru)).id, 'i1');
  await assert.rejects(repo.buatUlangToken('i1', 'i2'), Ditolak); // bukan admin
});
