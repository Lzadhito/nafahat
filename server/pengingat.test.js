// vitest — pengingat harian (kuis belum selesai) dan mingguan (rekaman belum terkirim): jam lokal, tidak berulang.
// Kelas Selasa 05:15 WIB; minggu 8-15 Des 2026, Sabtu anjuran 12 Des. Jam pengingat awal 18:00 lokal:
// 18:00 WIB = 11:00Z, 18:00 KST = 09:00Z.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { muatPola, muatSurah } from '../src/lib/quran.js';
import { buatRepo, Ditolak } from '../src/lib/repo-lokal.js';
import { dummy } from '../src/lib/seed.js';
import { ISI, jalankanPengingat } from './pengingat.js';

const sub = (id) => ({ endpoint: `https://push.example/${id}`, keys: { p256dh: 'p', auth: 'a' } });

async function siap({ ayat = true, tambahan = {} } = {}) {
  const repo = buatRepo({ ...structuredClone(dummy), ...tambahan }, muatSurah, muatPola);
  if (ayat) await repo.periksaAyat('ust', 55, 2);
  await repo.simpanLangganan('i1', sub('i1')); // WIB
  await repo.simpanLangganan('i5', sub('i5')); // KST
  return repo;
}
const ids = async (repo, w) => (await repo.pengingatSiap(new Date(w))).map((x) => `${x.orangId}:${x.jenis}`).sort();

test('jam pengingat 18:00 mengikuti zona masing-masing (i5 KST = 09:00Z, i1 WIB = 11:00Z); dua jam jendela kirim', async () => {
  const repo = await siap();
  assert.equal((await repo.bacaOrang()).find((o) => o.id === 'i1').jam, '18:00');
  assert.deepEqual(await ids(repo, '2026-12-09T08:59:00Z'), []);
  assert.deepEqual(await ids(repo, '2026-12-09T09:00:00Z'), ['i5:harian']); // 18:00 KST
  assert.deepEqual(await ids(repo, '2026-12-09T10:59:00Z'), ['i5:harian']); // masih dalam 2 jam
  assert.deepEqual(await ids(repo, '2026-12-09T11:00:00Z'), ['i1:harian']); // 18:00 WIB tiba; i5 sudah lewat 2 jam
});

test('harian tidak dikirim: kuis hari itu sudah selesai (menurut hari lokalnya), tanpa langganan, bukan peserta', async () => {
  // i1 selesai kuis 9 Des; i5 hanya selesai kuis 8 Des (bukan hari ini).
  const repo = await siap({ tambahan: { kuis: [
    { pemilik: 'i1', tanggal: '2026-12-09', jawaban: [], benar: 0, waktu: '2026-12-09T03:00:00Z' },
    { pemilik: 'i5', tanggal: '2026-12-08', jawaban: [], benar: 5, waktu: '2026-12-08T03:00:00Z' },
  ] } });
  assert.deepEqual(await ids(repo, '2026-12-09T11:00:00Z'), []); // i1 sudah belajar
  assert.deepEqual(await ids(repo, '2026-12-09T09:00:00Z'), ['i5:harian']); // kuis kemarin tidak dihitung
  await repo.simpanLangganan('adm', sub('adm'));
  await repo.setJam('adm', 'adm', '18:00');
  assert.deepEqual(await ids(repo, '2026-12-09T11:00:00Z'), ['adm:harian']);
  await repo.simpanLangganan('ust', sub('ust')); // ustadz bukan peserta
  assert.deepEqual(await ids(repo, '2026-12-09T11:00:00Z'), ['adm:harian']);
});

test('mingguan: hanya pada Sabtu lokal di jam pengingat, bila rekaman minggu ini belum terkirim', async () => {
  const repo = await siap();
  // Jumat dan Minggu: hanya harian.
  assert.deepEqual(await ids(repo, '2026-12-11T11:00:00Z'), ['i1:harian']);
  assert.deepEqual(await ids(repo, '2026-12-13T11:00:00Z'), ['i1:harian']);
  // Sabtu: keduanya, di jam masing-masing. Rekaman seed i1 adalah milik minggu lalu, tidak dihitung.
  assert.deepEqual(await ids(repo, '2026-12-12T09:00:00Z'), ['i5:harian', 'i5:mingguan']); // KST
  assert.deepEqual(await ids(repo, '2026-12-12T11:00:00Z'), ['i1:harian', 'i1:mingguan']); // WIB
  // Rekaman sudah terkirim sebelum Sabtu: tanpa pengingat mingguan, harian tetap.
  await repo.kirimRekaman('i1', { audio: 'x', waktu: new Date('2026-12-10T03:00:00Z') });
  assert.deepEqual(await ids(repo, '2026-12-12T11:00:00Z'), ['i1:harian']);
  assert.deepEqual(await ids(repo, '2026-12-12T09:00:00Z'), ['i5:harian', 'i5:mingguan']); // peserta lain tidak terpengaruh
});

test('mingguan: Sabtu mengikuti tanggal lokal masing-masing; kuis selesai tidak menghapus pengingat rekaman', async () => {
  const repo = await siap({ tambahan: { kuis: [{ pemilik: 'i1', tanggal: '2026-12-12', jawaban: [], benar: 3, waktu: '2026-12-12T01:00:00Z' }] } });
  assert.deepEqual(await ids(repo, '2026-12-12T11:00:00Z'), ['i1:mingguan']);
  // 18:00 WIB hari Jumat = 11 Des 11:00Z, bukan Sabtu di zona mana pun.
  assert.deepEqual(await ids(repo, '2026-12-11T09:00:00Z'), ['i5:harian']); // 18:00 KST Jumat
});

test('mingguan tidak dikirim bila belum ada ayat rekaman; minggu baru memulai pengingat dari awal', async () => {
  const repo = await siap({ ayat: false });
  assert.deepEqual(await ids(repo, '2026-12-12T11:00:00Z'), ['i1:harian']); // tidak ada ayat diperiksa
  await repo.periksaAyat('ust', 55, 2);
  assert.deepEqual(await ids(repo, '2026-12-12T11:00:00Z'), ['i1:harian', 'i1:mingguan']);
  // Sabtu minggu berikutnya (19 Des) tugas minggu itu belum dikirim: pengingat lagi.
  await repo.kirimRekaman('i1', { audio: 'x', waktu: new Date('2026-12-12T12:00:00Z') });
  assert.deepEqual(await ids(repo, '2026-12-19T11:00:00Z'), ['i1:harian', 'i1:mingguan']);
});

test('jendela telat: terkirim sampai 119 menit sesudah jam pengingat, tidak sesudahnya (WIB dan KST)', async () => {
  const repo = await siap();
  assert.deepEqual(await ids(repo, '2026-12-12T12:59:00Z'), ['i1:harian', 'i1:mingguan']); // 19:59 WIB
  assert.deepEqual(await ids(repo, '2026-12-12T13:00:00Z'), []); // 20:00 WIB
  assert.deepEqual(await ids(repo, '2026-12-12T10:59:00Z'), ['i5:harian', 'i5:mingguan']); // 19:59 KST
  assert.deepEqual(await ids(repo, '2026-12-12T11:00:00Z').then((x) => x.filter((y) => y.startsWith('i5'))), []); // 20:00 KST
});

test('jalankanPengingat: sekali per jenis per hari; Sabtu dua notifikasi berbeda tanpa token; 410 menghapus; galat lain diulang', async () => {
  const repo = await siap();
  const w = new Date('2026-12-12T11:00:00Z'); // Sabtu 18:00 WIB
  const dikirim = [];
  const baik = async (s, isi) => { dikirim.push([s.endpoint.split('/').pop(), isi.tag]); assert.ok(!JSON.stringify(isi).includes('tok-')); };
  assert.equal((await jalankanPengingat(repo, baik, w)).terkirim, 2);
  assert.deepEqual(dikirim.sort(), [['i1', 'pengingat-harian'], ['i1', 'pengingat-mingguan']]);
  assert.equal((await jalankanPengingat(repo, baik, w)).terkirim, 0); // tidak ganda
  assert.equal(ISI.harian.isi.includes('kuis'), true);
  assert.equal(ISI.mingguan.isi.includes('rekam'), true);

  // Satu jenis gagal sementara: hanya jenis itu yang dicoba lagi.
  const r2 = await siap();
  const gagalMingguan = async (_s, isi) => { if (isi.tag === 'pengingat-mingguan') throw Object.assign(new Error('x'), { statusCode: 503 }); };
  assert.deepEqual(await jalankanPengingat(r2, gagalMingguan, w), { terkirim: 1, dihapus: 0, gagal: 1 });
  const ulang = [];
  await jalankanPengingat(r2, async (_s, isi) => { ulang.push(isi.tag); }, w);
  assert.deepEqual(ulang, ['pengingat-mingguan']);

  // 410 menghapus langganan; pada putaran berikutnya orang itu tidak lagi dicoba.
  const r3 = await siap();
  const mati = async () => { throw Object.assign(new Error('x'), { statusCode: 410 }); };
  assert.deepEqual(await jalankanPengingat(r3, mati, new Date('2026-12-09T11:00:00Z')), { terkirim: 0, dihapus: 1, gagal: 0 });
  assert.deepEqual(await ids(r3, '2026-12-09T11:00:00Z'), []);
});

test('setJam: peserta hanya mengubah jamnya sendiri; admin boleh; ustadz dan jam tidak sah ditolak; peserta baru 18:00', async () => {
  const repo = await siap();
  const jam = async (id) => (await repo.bacaOrang()).find((o) => o.id === id).jam;
  await repo.setJam('i1', 'i1', '20:30');
  assert.equal(await jam('i1'), '20:30');
  await assert.rejects(repo.setJam('i1', 'i2', '20:30'), Ditolak); // jam orang lain
  await assert.rejects(repo.setJam('a1', 'i1', '07:00'), Ditolak);
  await assert.rejects(repo.setJam('ust', 'ust', '07:00'), Ditolak); // ustadz bukan peserta
  await assert.rejects(repo.setJam('i1', 'i1', '25:00'), Ditolak);
  await assert.rejects(repo.setJam('i1', 'i1', ''), Ditolak);
  await assert.rejects(repo.setJam('tidak-ada', 'i1', '07:00'), Ditolak);
  assert.equal(await jam('i1'), '20:30'); // penolakan tidak mengubah apa pun
  assert.equal(await jam('i2'), '18:00');
  await repo.setJam('adm', 'i2', '19:00');
  assert.equal(await jam('i2'), '19:00');

  // Jam baru berlaku pada pengingat berikutnya: 20:30 WIB = 13:30Z.
  assert.deepEqual(await ids(repo, '2026-12-09T11:00:00Z'), []);
  assert.deepEqual(await ids(repo, '2026-12-09T13:30:00Z'), ['i1:harian']);

  // Peserta yang baru ditambahkan admin mulai di 18:00 menurut zonanya.
  const token = await repo.tambahOrang('adm', { nama: 'Baru', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Seoul' });
  assert.equal((await repo.masuk(token)).jam, '18:00');
});
