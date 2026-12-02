// node --test fase1/test-fitur.mjs — papan, jadwal, koreksi, dan batas akses fitur tahap 2.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buatRepo, Ditolak } from './repo-lokal.mjs';
import { rangkaian } from './papan.mjs';
import { dummy } from './seed.mjs';

const set = (...t) => new Set(t);

test('rangkaian: satu hari bolong tidak memutus, dua hari berturut-turut memutus', () => {
  assert.equal(rangkaian(set('2026-12-01', '2026-12-02', '2026-12-03'), '2026-12-03'), 3);
  assert.equal(rangkaian(set('2026-12-01', '2026-12-02', '2026-12-04'), '2026-12-04'), 3); // 12-03 bolong sehari, rangkaian tetap lanjut
  assert.equal(rangkaian(set('2026-12-01', '2026-12-02', '2026-12-05'), '2026-12-05'), 1); // dua bolong berturut
});

test('rangkaian: hari ini belum disetor tidak dihitung bolong', () => {
  assert.equal(rangkaian(set('2026-12-01', '2026-12-02'), '2026-12-03'), 2);
});

test('jadwal: hari lokal tiap orang menentukan potongan yang tampil', async () => {
  const repo = buatRepo(dummy);
  const adm = await repo.jadwalSimpan('ust', { tanggal: '2026-12-02', hiwarId: 'h-dummy', dari: 1, sampai: 2 });
  assert.ok(adm);
  // 2026-12-01T16:30Z: WIB masih 1 Des, KST sudah 2 Des
  const waktu = new Date('2026-12-01T16:30:00Z');
  assert.equal((await repo.jadwalHari('i1', waktu)).jadwal, null);
  assert.equal((await repo.jadwalHari('i5', waktu)).jadwal.tanggal, '2026-12-02');
});

test('jadwal: hanya ustadz yang boleh menyimpan', async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.jadwalSimpan('i1', { tanggal: '2026-12-02', hiwarId: 'h-dummy' }), Ditolak);
});

test('koreksi: ustadz menulis, pemilik dan pasangan membaca, orang lain tidak', async () => {
  const repo = buatRepo(dummy);
  const k = await repo.tambahKoreksi('ust', 's-a1', { isi: 'Harakat kata kedua' });
  assert.ok(k.id);
  assert.equal((await repo.daftarKoreksi('a1', 's-a1')).length, 1);
  assert.equal((await repo.daftarKoreksi('ust', 's-a1')).length, 1);
  await assert.rejects(repo.daftarKoreksi('i1', 's-a1'), Ditolak);
  await assert.rejects(repo.tambahKoreksi('a1', 's-a1', { isi: 'x' }), Ditolak);
});

test('setoran: satu peran per hari lokal, tidak bisa dikirim dua kali', async () => {
  const repo = buatRepo(dummy);
  const waktu = new Date('2026-12-03T02:00:00Z');
  await repo.tambahSetoran('i2', { peran: 'A', audio: 'x', waktu });
  await assert.rejects(repo.tambahSetoran('i2', { peran: 'A', audio: 'y', waktu }), Ditolak);
  await repo.tambahSetoran('i2', { peran: 'B', audio: 'z', waktu });
});

test('papan: tanpa audio dan memuat status semua peserta', async () => {
  const repo = buatRepo(dummy);
  const rows = await repo.papan();
  assert.equal(rows.length, 7);
  assert.ok(rows.every((r) => !('audio' in r)));
  assert.equal(rows.find((r) => r.id === 'i1').rangkaian >= 0, true);
});

test('pasangan tabel: hanya admin', async () => {
  const repo = buatRepo(dummy);
  assert.equal((await repo.pasanganTabel('adm', '2026-12-01')).length, 3);
  await assert.rejects(repo.pasanganTabel('i1', '2026-12-01'), Ditolak);
});

test("ta'bir: jadwal tahap 2 tanpa hiwar, tema wajib", async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.jadwalSimpan('ust', { tanggal: '2026-12-02', tahap: 2, tema: ' ' }), Ditolak);
  const j = await repo.jadwalSimpan('ust', { tanggal: '2026-12-02', tahap: 2, tema: 'Perkenalan', target: "fi'il madhi" });
  assert.equal(j.tahap, 2);
  assert.equal((await repo.jadwalHari('i1', new Date('2026-12-02T03:00:00Z'))).jadwal.tema, 'Perkenalan');
});

test("ta'bir: balasan hanya untuk ta'bir pasangan; akhwat tidak bisa dibalas ikhwan", async () => {
  const repo = buatRepo(dummy);
  const w = new Date('2026-12-02T03:00:00Z');
  const tgl = '2026-12-02';
  const pas = await repo.pasanganSaya('i1', tgl);
  const t = await repo.tambahSetoran(pas.id, { peran: 'T', audio: 'x', waktu: w });
  const r = await repo.tambahSetoran('i1', { peran: 'R', audio: 'y', untuk: t.id, waktu: w });
  assert.equal(r.untuk, t.id);
  await assert.rejects(repo.tambahSetoran('i1', { peran: 'R', audio: 'z', untuk: t.id, waktu: w }), Ditolak); // dua kali
  const ta = await repo.tambahSetoran('a1', { peran: 'T', audio: 'x', waktu: w });
  const lain = ['i1', 'i2', 'i3', 'i4', 'i5', 'adm'].find((id) => id !== pas.id && id !== 'i1');
  await assert.rejects(repo.tambahSetoran(lain, { peran: 'R', audio: 'q', untuk: ta.id, waktu: w }), Ditolak);
  await assert.rejects(repo.tambahSetoran('i1', { peran: 'R', audio: 'q', untuk: 'tidak-ada', waktu: w }), Ditolak);
});
