// node --test fase5/test.mjs — pengingat tiba di jam lokal masing-masing dan tidak berulang.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { buatRepo, Ditolak } from '../src/lib/repo-lokal.js';
import { dummy } from '../src/lib/seed.js';
import { jalankanPengingat } from './pengingat.js';

const sub = (id) => ({ endpoint: `https://push.example/${id}`, keys: { p256dh: 'p', auth: 'a' } });

async function siap() {
  const repo = buatRepo(structuredClone(dummy));
  for (const t of ['2026-12-02', '2026-12-03']) await repo.jadwalSimpan('ust', { tanggal: t, hiwarId: 'h-dummy' });
  await repo.simpanLangganan('i1', sub('i1')); // WIB
  await repo.simpanLangganan('i5', sub('i5')); // KST
  await repo.setJam('adm', 'i5', '06:00');
  return repo;
}
const ids = async (repo, w) => (await repo.pengingatSiap(new Date(w))).map((x) => x.orangId).sort();

test('jam pengingat mengikuti zona waktu masing-masing (i1 05:00 WIB, i5 06:00 KST = 21:00Z)', async () => {
  const repo = await siap();
  assert.deepEqual(await ids(repo, '2026-12-01T20:59:00Z'), []);
  assert.deepEqual(await ids(repo, '2026-12-01T21:00:00Z'), ['i5']); // 06:00 KST, 2 Des
  assert.deepEqual(await ids(repo, '2026-12-01T22:00:00Z'), ['i1', 'i5']); // 05:00 WIB tiba
  assert.deepEqual(await ids(repo, '2026-12-01T23:00:00Z'), ['i1']); // i5 lewat batas 2 jam
});

test('tidak diingatkan: lewat 2 jam, sudah setor, tanpa jadwal, tanpa langganan', async () => {
  const repo = await siap();
  assert.deepEqual(await ids(repo, '2026-12-02T01:00:00Z'), []); // 08:00 WIB: lewat batas
  assert.deepEqual(await ids(repo, '2026-12-03T22:00:00Z'), []); // 4 Des WIB: tidak ada jadwal
  assert.deepEqual(await ids(repo, '2026-12-01T22:40:00Z'), ['i1', 'i5']);
  await repo.tambahSetoran('i1', { peran: 'A', audio: 'x', waktu: new Date('2026-12-01T22:30:00Z') });
  assert.deepEqual(await ids(repo, '2026-12-01T22:40:00Z'), ['i5']); // i1 sudah setor
  await repo.simpanLangganan('adm', sub('adm'));
  assert.deepEqual(await ids(repo, '2026-12-01T22:40:00Z'), ['adm', 'i5']);
});

test('jalankanPengingat: sekali sehari, 410 menghapus langganan, galat lain diulang', async () => {
  const repo = await siap();
  const w = new Date('2026-12-01T22:00:00Z');
  const baik = async (_s, isi) => { assert.ok(!JSON.stringify(isi).includes('tok-')); };
  assert.equal((await jalankanPengingat(repo, baik, w)).terkirim, 2);
  assert.equal((await jalankanPengingat(repo, baik, w)).terkirim, 0); // tidak ganda

  const r2 = await siap();
  const mati = async (s) => { throw Object.assign(new Error('x'), { statusCode: s.endpoint.endsWith('i1') ? 410 : 503 }); };
  assert.deepEqual(await jalankanPengingat(r2, mati, w), { terkirim: 0, dihapus: 1, gagal: 1 });
  assert.equal((await jalankanPengingat(r2, baik, w)).terkirim, 1); // i5 dicoba lagi, i1 sudah dihapus
});

test('setJam dan simpanLangganan: validasi dan hak akses', async () => {
  const repo = await siap();
  await assert.rejects(repo.setJam('i1', 'i1', '06:00'), Ditolak); // bukan admin
  await assert.rejects(repo.setJam('adm', 'i1', '25:00'), Ditolak);
  await assert.rejects(repo.simpanLangganan('i1', { endpoint: 'http://x', keys: {} }), Ditolak);
});
