// vitest — papan, orang, ayat Qur'an yang diperiksa ustadz, dan batas akses.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { tambahHari } from './akses.js';
import { tanpaHarakat } from './arab.js';
import { muatPola, muatSurah } from './quran.js';
import { buatRepo, Ditolak } from './repo-lokal.js';
import { dummy } from './seed.js';

test('papan: hanya sudah/belum belajar hari ini; kuis selesai menandai, rekaman tidak; urut nama; mengikuti hari lokal', async () => {
  const repo = repoQuran();
  for (const [s, a] of [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [55, 5], [55, 6], [18, 3], [2, 2]]) await repo.periksaAyat('ust', s, a);
  const hari = new Date('2026-12-08T01:00:00Z'); // WIB 08:00, KST 10:00
  const rows = await repo.papan(hari);
  assert.equal(rows.length, 7);
  assert.ok(rows.every((r) => Object.keys(r).sort().join() === 'id,nama,sudahHariIni'));
  assert.ok(rows.every((r) => r.sudahHariIni === false));

  await repo.kirimRekaman('i1', { audio: 'x', waktu: hari }); // rekaman mingguan tidak mengubah papan
  assert.equal((await repo.papan(hari)).find((r) => r.id === 'i1').sudahHariIni, false);

  const kuisSelesai = async (id, waktu, benar) => {
    const { pertanyaan } = await repo.bacaKuis(id, waktu);
    return repo.selesaiKuis(id, pertanyaan.map((q) => (benar ? q.benar : q.opsi.find((o) => o.id !== q.benar).id)), waktu);
  };
  await kuisSelesai('i1', hari, false); // nilai 0 tetap dihitung belajar
  await kuisSelesai('i5', hari, true);
  const jadi = await repo.papan(hari);
  assert.deepEqual(jadi.filter((r) => r.sudahHariIni).map((r) => r.id).sort(), ['i1', 'i5']);

  // Urutan tetap: sama sebelum dan sesudah ada yang selesai, dan menurut nama (bukan menurut siapa yang selesai).
  const nama = jadi.map((r) => r.nama);
  assert.deepEqual(nama, [...nama].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' })));
  assert.deepEqual(rows.map((r) => r.id), jadi.map((r) => r.id));

  // Hari lokal: pukul 16:30 UTC masih 8 Des di WIB tapi sudah 9 Des di KST.
  const malam = new Date('2026-12-08T16:30:00Z');
  const m = await repo.papan(malam);
  assert.equal(m.find((r) => r.id === 'i1').sudahHariIni, true); // WIB: masih hari yang sama
  assert.equal(m.find((r) => r.id === 'i5').sudahHariIni, false); // KST: hari baru, belum belajar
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
  assert.deepEqual((await repo.papan()).map((r) => r.nama), (await repo.papan()).map((r) => r.nama).sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' })));
  assert.ok((await repo.papan()).some((r) => r.id === baru));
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
const repoQuran = () => buatRepo(dummy, muatSurah, muatPola);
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
  await assert.rejects(repo.bacaAyat('i1', 55, 2), Ditolak);
  await assert.rejects(repo.bacaAyat('adm', 55, 2), Ditolak);
  await repo.periksaAyat('ust', 55, 2);
  await repo.periksaAyat('ust', 2, 255);
  await repo.periksaAyat('ust', 1, 1);
  assert.deepEqual(await repo.daftarAyatDiperiksa('a1'), [{ surah: 1, ayat: 1 }, { surah: 2, ayat: 255 }, { surah: 55, ayat: 2 }]);
  const a = await repo.bacaAyat('a1', 55, 2);
  assert.equal(a.diperiksa, true);
  assert.equal(a.kata.length, 2);
  assert.equal(a.kata[0].morf.akar, 'علم');
  assert.equal((await repo.bacaAyat('ust', 55, 3)).diperiksa, false); // ayat lain di surah yang sama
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

test('pilihan minggu: hanya ustadz yang mengatur; ayat harus sudah diperiksa; terikat pada minggu kelas', async () => {
  const repo = repoQuran();
  const selasa = new Date('2026-12-08T05:20:00+07:00'); // 5 menit setelah kelas dimulai
  assert.deepEqual(await repo.bacaPekan('i1', selasa), { pekan: '2026-12-07T22:15:00.000Z', pola: null, ayat: [], bacaan: null });

  // Peserta, admin, dan orang tak dikenal ditolak; tidak ada yang berubah.
  for (const id of ['i1', 'a1', 'adm']) {
    await assert.rejects(repo.setPola(id, 'aspek:IMPF', selasa), Ditolak, id);
    await assert.rejects(repo.setAyatPekan(id, [], selasa), Ditolak, id);
    await assert.rejects(repo.setAyatBacaan(id, null, selasa), Ditolak, id);
  }
  assert.equal((await repo.bacaPekan('ust', selasa)).pola, null);

  await assert.rejects(repo.setPola('ust', 'aspek:XYZ', selasa), Ditolak); // pola di luar daftar
  await repo.setPola('ust', 'aspek:IMPF', selasa);

  // Ayat yang belum diperiksa ditolak, juga yang tidak ada; daftar lama tidak rusak oleh penolakan.
  await assert.rejects(repo.setAyatPekan('ust', [{ surah: 55, ayat: 2 }], selasa), Ditolak);
  await assert.rejects(repo.setAyatBacaan('ust', { surah: 55, ayat: 2 }, selasa), Ditolak);
  await assert.rejects(repo.setAyatPekan('ust', [{ surah: 1, ayat: 99 }], selasa), Ditolak);
  await repo.periksaAyat('ust', 55, 2);
  await repo.periksaAyat('ust', 1, 2);
  await repo.setAyatPekan('ust', [{ surah: 55, ayat: 2 }, { surah: 55, ayat: 2 }], selasa);
  await assert.rejects(repo.setAyatPekan('ust', [{ surah: 1, ayat: 2 }, { surah: 55, ayat: 3 }], selasa), Ditolak);
  await repo.setAyatBacaan('ust', { surah: 1, ayat: 2 }, selasa);

  const itu = { pekan: '2026-12-07T22:15:00.000Z', pola: 'aspek:IMPF', ayat: [{ surah: 55, ayat: 2 }], bacaan: { surah: 1, ayat: 2 } };
  assert.deepEqual(await repo.bacaPekan('a1', selasa), itu); // peserta boleh membaca
  assert.deepEqual(await repo.bacaPekan('i1', new Date('2026-12-14T05:14:00+07:00')), itu); // masih minggu yang sama
  const berikut = await repo.bacaPekan('i1', new Date('2026-12-15T05:15:00+07:00')); // kelas berikutnya: kosong lagi
  assert.deepEqual([berikut.pola, berikut.ayat, berikut.bacaan], [null, [], null]);

  await repo.setPola('ust', null, selasa);
  await repo.setAyatBacaan('ust', null, selasa);
  assert.deepEqual([(await repo.bacaPekan('ust', selasa)).pola, (await repo.bacaPekan('ust', selasa)).bacaan], [null, null]);
});

test('cari ayat per pola: bentuk IX hanya di 3:106, 3:107, 12:84; kata yang cocok ditandai; halaman dan surah', async () => {
  const repo = repoQuran();
  await repo.periksaAyat('ust', 3, 107);
  const r = await repo.cariAyat('ust', 'bentuk:IX');
  assert.equal(r.total, 3);
  assert.deepEqual(r.hasil.map((x) => `${x.surah}:${x.ayat}`), ['3:106', '3:107', '12:84']); // urut mushaf
  assert.deepEqual(r.hasil.map((x) => x.diperiksa), [false, true, false]);
  const yusuf = r.hasil[2]; // 12:84 ... ٱبْيَضَّتْ عَيْنَاهُ: hanya kata ke-7 yang berpola
  assert.deepEqual(yusuf.kata.filter((k) => k.cocok).map((k) => k.no), [7]);
  assert.ok(yusuf.kata.length > 7);
  assert.equal(tanpaHarakat(yusuf.kata[6].teks), 'وٱبيضت'); // وَٱبْيَضَّتْ عَيْنَاهُ
  assert.deepEqual((await repo.cariAyat('ust', 'bentuk:IX', { dari: 1, jumlah: 1 })).hasil.map((x) => x.ayat), [107]);
  assert.equal((await repo.cariAyat('ust', 'bentuk:IX', { surah: 3 })).total, 2);
  assert.equal((await repo.cariAyat('ust', 'bentuk:IX', { surah: 4 })).total, 0);
  // 1:5 إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ: dua fi'il mudhari' (kata 2 dan 4)
  const f = (await repo.cariAyat('ust', 'aspek:IMPF', { surah: 1 })).hasil;
  assert.deepEqual(f.map((x) => x.ayat), [5]); // 1:6 «اهدنا» adalah fi'il amr
  assert.deepEqual(f[0].kata.filter((k) => k.cocok).map((k) => k.no), [2, 4]);
  // Bukan ustadz, pola atau halaman tidak sah.
  for (const id of ['i1', 'a1', 'adm']) await assert.rejects(repo.cariAyat(id, 'bentuk:IX'), Ditolak, id);
  await assert.rejects(repo.cariAyat('ust', 'bentuk:XYZ'), Ditolak);
  for (const salah of [{ surah: 0 }, { surah: 115 }, { dari: -1 }, { jumlah: 0 }, { jumlah: 101 }]) await assert.rejects(repo.cariAyat('ust', 'bentuk:IX', salah), Ditolak, JSON.stringify(salah));
});

test('juz 29 dan 30 (surah 67-114) tidak dipakai: tidak bisa diperiksa, tidak muncul di pencarian', async () => {
  const repo = repoQuran();
  // Batas: 66:12 (ayat terakhir At-Tahrim) boleh, 67:1 (awal Al-Mulk, awal juz 29) ditolak, begitu juga ayat di juz 30.
  await repo.periksaAyat('ust', 66, 12);
  for (const [s, a] of [[67, 1], [78, 1], [112, 1], [114, 6]]) await assert.rejects(repo.periksaAyat('ust', s, a), Ditolak, `${s}:${a}`);
  assert.deepEqual(await repo.daftarAyatDiperiksa('ust'), [{ surah: 66, ayat: 12 }]); // penolakan tidak menandai apa pun
  // Karena tidak bisa diperiksa, tidak bisa dipilih untuk minggu ini maupun ayat rekaman.
  await assert.rejects(repo.setAyatPekan('ust', [{ surah: 112, ayat: 1 }]), Ditolak);
  await assert.rejects(repo.setAyatBacaan('ust', { surah: 67, ayat: 1 }), Ditolak);

  // Pola yang banyak di juz 30 (fi'il amr, mis. «قُلْ» di 112:1): hasil pencarian hanya surah 1-66, jumlahnya cocok dengan indeks.
  const indeks = Object.keys(await muatPola('aspek:IMPV')).map((k) => Number(k.split(':')[0]));
  assert.ok(indeks.some((s) => s >= 67), 'indeks memang memuat juz 29 dan 30');
  const hasil = [];
  for (let dari = 0; ; dari += 100) {
    const r = await repo.cariAyat('ust', 'aspek:IMPV', { dari, jumlah: 100 });
    hasil.push(...r.hasil);
    if (dari + 100 >= r.total) { assert.equal(r.total, indeks.filter((s) => s <= 66).length); break; }
  }
  assert.ok(hasil.length > 0 && hasil.every((x) => x.surah <= 66));
  assert.equal((await repo.cariAyat('ust', 'aspek:IMPV', { surah: 112 })).total, 0);
  assert.equal((await repo.cariAyat('ust', 'aspek:IMPV', { surah: 67 })).total, 0);
});
