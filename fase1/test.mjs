// node --test fase1/test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bolehDengar, hariLokal, mingguKe, pasanganMinggu } from './akses.mjs';
import { buatRepo, Ditolak } from './repo-lokal.mjs';
import { dummy } from './seed.mjs';

const IKHWAN = ['adm', 'i1', 'i2', 'i3', 'i4', 'i5'];
const orang = (id) => dummy.orang.find((o) => o.id === id);

test('pasangan: 5 minggu berbeda, tiap minggu pasangan lengkap, semua kombinasi muncul', () => {
  const semua = new Set();
  for (let m = 0; m < 5; m++) {
    const p = pasanganMinggu(IKHWAN, m);
    assert.equal(p.size, 6);
    for (const [a, b] of p) {
      assert.equal(p.get(b), a);
      semua.add([a, b].sort().join('-'));
    }
  }
  assert.equal(semua.size, 15); // 6 orang: 15 pasangan unik
});

test('hari lokal: satu saat, dua tanggal berbeda antara WIB dan KST', () => {
  const saat = new Date('2026-12-01T16:30:00Z'); // WIB 23:30 hari ini, KST 01:30 besok
  assert.equal(hariLokal('Asia/Jakarta', saat), '2026-12-01');
  assert.equal(hariLokal('Asia/Seoul', saat), '2026-12-02');
});

test('minggu dimulai Senin', () => {
  assert.equal(mingguKe('2026-11-30'), mingguKe('2026-12-06')); // Senin..Minggu
  assert.equal(mingguKe('2026-12-07'), mingguKe('2026-11-30') + 1);
});

test('akses setoran akhwat: hanya pemilik dan ustadz, tidak ada pengecualian', () => {
  const a1 = orang('a1');
  const boleh = (id) => bolehDengar(orang(id), a1, null);
  assert.equal(boleh('a1'), true);
  assert.equal(boleh('ust'), true);
  for (const id of ['adm', 'i1', 'i5']) assert.equal(boleh(id), false, id);
});

test('akses setoran ikhwan: pemilik, pasangan minggu itu, dan ustadz saja', () => {
  const pemilik = orang('i1');
  const pasangan = pasanganMinggu(IKHWAN, mingguKe('2026-12-01')).get('i1');
  for (const id of ['i1', pasangan, 'ust']) assert.equal(bolehDengar(orang(id), pemilik, pasangan), true, id);
  for (const id of IKHWAN.filter((x) => x !== 'i1' && x !== pasangan)) {
    assert.equal(bolehDengar(orang(id), pemilik, pasangan), false, id);
  }
});

test('repo: daftar setoran hanya berisi baris yang boleh dilihat, tanpa path audio', async () => {
  const repo = buatRepo(dummy);
  const daftarI1 = (await repo.daftarSetoran('i1')).map((s) => s.id);
  assert.ok(!daftarI1.includes('s-a1'), 'akhwat tidak terlihat oleh ikhwan');
  assert.ok(daftarI1.includes('s-i1'));
  assert.ok((await repo.daftarSetoran('ust')).length === 3);
  assert.ok((await repo.daftarSetoran('adm'))[0].audio === undefined);
});

test('repo: bacaSetoran menolak akhwat dari sisi ikhwan dan admin, memberi pesan sama seperti "tidak ada"', async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.bacaSetoran('i1', 's-a1'), Ditolak);
  await assert.rejects(repo.bacaSetoran('adm', 's-a1'), Ditolak);
  await assert.rejects(repo.bacaSetoran('i1', 'tidak-ada'), Ditolak);
  assert.equal((await repo.bacaSetoran('ust', 's-a1')).pemilik, 'a1');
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

test('repo: hiwar hanya bisa ditambah admin; setoran memakai tanggal lokal pemilik', async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.tambahHiwar('i1', { judul: 'x', baris: [] }), Ditolak);
  await repo.tambahHiwar('adm', { judul: 'x', baris: [] });
  const s = await repo.tambahSetoran('i5', { peran: 'A', audio: 'a.m4a', waktu: new Date('2026-12-01T16:30:00Z') });
  assert.equal(s.tanggal, '2026-12-02'); // i5 di KST
});
