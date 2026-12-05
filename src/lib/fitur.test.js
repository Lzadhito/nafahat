// vitest — papan, koreksi, setoran, orang, ayat Qur'an yang diperiksa ustadz, dan batas akses.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { tambahHari } from './akses.js';
import { tanpaHarakat } from './arab.js';
import { muatSurah } from './quran.js';
import { buatRepo, Ditolak } from './repo-lokal.js';
import { dummy } from './seed.js';

test('koreksi: ustadz menulis, pemilik membaca, orang lain tidak', async () => {
  const repo = buatRepo(dummy);
  const k = await repo.tambahKoreksi('ust', 's-a1', { isi: 'Harakat kata kedua' });
  assert.ok(k.id);
  assert.equal((await repo.daftarKoreksi('a1', 's-a1')).length, 1);
  assert.equal((await repo.daftarKoreksi('ust', 's-a1')).length, 1);
  await assert.rejects(repo.daftarKoreksi('i1', 's-a1'), Ditolak);
  await assert.rejects(repo.tambahKoreksi('a1', 's-a1', { isi: 'x' }), Ditolak);
});

test('setoran: satu per hari lokal, tidak bisa dikirim dua kali', async () => {
  const repo = buatRepo(dummy);
  const waktu = new Date('2026-12-03T02:00:00Z');
  await repo.tambahSetoran('i2', { audio: 'x', waktu });
  await assert.rejects(repo.tambahSetoran('i2', { audio: 'y', waktu }), Ditolak);
  await repo.tambahSetoran('i2', { audio: 'z', waktu: new Date('2026-12-04T02:00:00Z') }); // hari berikutnya boleh
});

test('papan: hanya status hari ini, tanpa audio dan tanpa hitungan; mengikuti tanggal lokal peserta', async () => {
  const repo = buatRepo(dummy);
  const rows = await repo.papan();
  assert.equal(rows.length, 7);
  assert.ok(rows.every((r) => Object.keys(r).sort().join() === 'id,nama,sudahHariIni'));
  assert.equal(rows.find((r) => r.id === 'i1').sudahHariIni, false);
  await repo.tambahSetoran('i1', { audio: 'x' }); // sekarang
  assert.equal((await repo.papan()).find((r) => r.id === 'i1').sudahHariIni, true);
});

test('tambah hari: melewati akhir bulan dan tahun, mundur juga', () => {
  assert.equal(tambahHari('2026-12-31', 1), '2027-01-01');
  assert.equal(tambahHari('2026-12-01', -1), '2026-11-30');
  assert.equal(tambahHari('2026-03-01', -1), '2026-02-28');
});

test('jadwal kelas: default Selasa 05:15 WIB, hanya admin yang mengubah, nilai tidak sah ditolak', async () => {
  const repo = buatRepo(dummy);
  assert.deepEqual(await repo.bacaKelas(), { hari: 2, jam: '05:15', zona: 'Asia/Jakarta' });
  const baru = { hari: 4, jam: '19:30', zona: 'Asia/Seoul' };
  for (const id of ['ust', 'i1', 'a1']) await assert.rejects(repo.setKelas(id, baru), Ditolak, id);
  for (const salah of [{ hari: 7 }, { hari: -1 }, { hari: 2.5 }, { hari: '2' }, { jam: '24:00' }, { jam: '5:15' }, { zona: 'Asia/Nowhere' }]) {
    await assert.rejects(repo.setKelas('adm', { ...baru, ...salah }), Ditolak, JSON.stringify(salah));
  }
  assert.equal((await repo.bacaKelas()).hari, 2); // penolakan tidak mengubah apa pun
  await repo.setKelas('adm', baru);
  assert.deepEqual(await repo.bacaKelas(), baru);
  assert.deepEqual(await buatRepo({ ...dummy, kelas: { jam: '06:00' } }).bacaKelas(), { hari: 2, jam: '06:00', zona: 'Asia/Jakarta' });
});

test('orang: admin menambah peserta, tautannya langsung berlaku dan muncul di papan', async () => {
  const repo = buatRepo(dummy);
  const token = await repo.tambahOrang('adm', { nama: 'Peserta baru', peran: ['peserta'], gender: 'akhwat', zona: 'Asia/Jakarta' });
  const baru = (await repo.masuk(token)).id;
  assert.ok(baru);
  assert.equal((await repo.papan()).at(-1).id, baru); // akhwat selalu di akhir
  await assert.rejects(repo.tambahOrang('i1', { nama: 'x', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' }), Ditolak);
  await assert.rejects(repo.tambahOrang('adm', { nama: ' ', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' }), Ditolak);
  await assert.rejects(repo.tambahOrang('adm', { nama: 'x', peran: ['peserta'], gender: null, zona: 'Asia/Jakarta' }), Ditolak);
  await assert.rejects(repo.tambahOrang('adm', { nama: 'x', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Nowhere' }), Ditolak);
  await assert.rejects(repo.tambahOrang('adm', { nama: 'x', peran: ['ustadz'], gender: null, zona: 'Asia/Jakarta' }), Ditolak);
});

test('orang: admin mengubah data peserta tanpa mengganti tautan; ustadz dan peran admin sendiri dijaga', async () => {
  const repo = buatRepo(dummy);
  await repo.ubahOrang('adm', 'i5', { nama: 'Peserta 5', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' });
  const i5 = await repo.masuk('tok-i5');
  assert.equal(i5.zona, 'Asia/Jakarta');
  assert.equal(i5.nama, 'Peserta 5');
  await assert.rejects(repo.ubahOrang('adm', 'ust', { nama: 'x', peran: ['ustadz'], gender: null, zona: 'Asia/Jakarta' }), Ditolak);
  await assert.rejects(repo.ubahOrang('adm', 'adm', { nama: 'Admin', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' }), Ditolak);
  await assert.rejects(repo.ubahOrang('i1', 'i2', { nama: 'x', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' }), Ditolak);
});

// --- ayat Qur'an: baca, arti suntingan ustadz, status diperiksa ---
const repoQuran = () => buatRepo(dummy, muatSurah);
const artiKata = async (repo, lihat, s, a) => (await repo.bacaAyat(lihat, s, a)).kata.map((k) => k.arti);

test('ayat: arti suntingan ustadz menggantikan arti awal, kata lain tetap, ayat lain tidak terpengaruh', async () => {
  const repo = repoQuran();
  const awal = await artiKata(repo, 'ust', 1, 3); // ayat 1:3 belum diperiksa: ustadz boleh membukanya
  assert.equal(awal.length, 2);
  await repo.periksaAyat('ust', 1, 3, { 1: '  Maha Pengasih (disunting) ' });
  assert.deepEqual(await artiKata(repo, 'i1', 1, 3), ['Maha Pengasih (disunting)', awal[1]]);
  await repo.periksaAyat('ust', 1, 3, { 2: 'Maha Penyayang (disunting)' }); // sunting kedua tidak menghapus yang pertama
  assert.deepEqual(await artiKata(repo, 'i1', 1, 3), ['Maha Pengasih (disunting)', 'Maha Penyayang (disunting)']);
  await repo.periksaAyat('ust', 1, 3, { 1: awal[0] }); // mengirim arti awal membatalkan suntingan
  assert.deepEqual(await artiKata(repo, 'i1', 1, 3), [awal[0], 'Maha Penyayang (disunting)']);
  await repo.periksaAyat('ust', 1, 3, { 1: '' }); // dikosongkan sengaja: kata itu tanpa arti
  assert.equal((await artiKata(repo, 'i1', 1, 3))[0], '');
});

test('ayat: hanya ayat yang diperiksa muncul di daftar dan boleh dibuka peserta', async () => {
  const repo = repoQuran();
  assert.deepEqual(await repo.daftarAyatDiperiksa('i1'), []);
  await assert.rejects(repo.bacaAyat('i1', 112, 1), Ditolak);
  await assert.rejects(repo.bacaAyat('adm', 112, 1), Ditolak);
  await repo.periksaAyat('ust', 112, 1);
  await repo.periksaAyat('ust', 2, 255);
  await repo.periksaAyat('ust', 1, 1);
  assert.deepEqual(await repo.daftarAyatDiperiksa('a1'), [{ surah: 1, ayat: 1 }, { surah: 2, ayat: 255 }, { surah: 112, ayat: 1 }]);
  const a = await repo.bacaAyat('a1', 112, 1);
  assert.equal(a.diperiksa, true);
  assert.equal(a.kata.length, 4);
  assert.equal(a.kata[0].morf.akar, 'قول');
  assert.equal((await repo.bacaAyat('ust', 112, 2)).diperiksa, false); // ayat lain di surah yang sama
});

test('ayat: peserta, admin, dan orang tak dikenal tidak bisa memeriksa; ayat dan kata harus ada', async () => {
  const repo = repoQuran();
  for (const id of ['i1', 'a1', 'adm']) await assert.rejects(repo.periksaAyat(id, 1, 1, { 1: 'x' }), Ditolak, id);
  assert.deepEqual(await repo.daftarAyatDiperiksa('ust'), []); // penolakan tidak menandai apa pun
  for (const [s, a] of [[0, 1], [115, 1], [1, 8], [1, 0], [1.5, 1]]) await assert.rejects(repo.periksaAyat('ust', s, a), Ditolak, `${s}:${a}`);
  await assert.rejects(repo.periksaAyat('ust', 1, 1, { 5: 'x' }), Ditolak); // 1:1 hanya 4 kata
  await assert.rejects(repo.periksaAyat('ust', 1, 1, { 1: 7 }), Ditolak);
  assert.deepEqual(await repo.daftarAyatDiperiksa('ust'), []); // penolakan di tengah tidak menyimpan sebagian
});

test('ayat: hasil bacaAyat salinan, mengubahnya tidak mengubah data', async () => {
  const repo = repoQuran();
  const a = await repo.bacaAyat('ust', 1, 1);
  a.kata[0].teks = 'rusak';
  assert.notEqual((await repo.bacaAyat('ust', 1, 1)).kata[0].teks, 'rusak');
});

test('tanpa harakat: 1:1 dan 2:255 kehilangan semua tanda, huruf tidak berubah', async () => {
  const repo = repoQuran();
  const teks = async (s, a) => (await repo.bacaAyat('ust', s, a)).kata.map((k) => k.teks);
  assert.equal((await teks(1, 1)).map(tanpaHarakat).join(' '), 'بسم ٱلله ٱلرحمن ٱلرحيم');
  const kursi = (await teks(2, 255)).map(tanpaHarakat);
  assert.equal(kursi.length, 50);
  const tanda = (c) => { const k = c.codePointAt(0); return (k >= 0x64B && k <= 0x65F) || k === 0x670 || (k >= 0x6D6 && k <= 0x6ED) || k === 0x640; };
  const asli = (await teks(2, 255)).join('');
  assert.equal(kursi.join(''), [...asli].filter((c) => !tanda(c)).join('')); // yang tersisa persis huruf-huruf aslinya, urutan sama
  assert.ok(![...kursi.join('')].some(tanda));
  assert.ok([...kursi.join('')].every((c) => (c >= '\u0621' && c <= '\u064A') || c === '\u0671'), 'hanya huruf');
  assert.equal(tanpaHarakat('\u0643\u0640\u064E'), '\u0643'); // tatwil ikut dibuang
});
