// node --test fase1/test-fitur.mjs — papan, jadwal, koreksi, dan batas akses fitur tahap 2.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { tambahHari } from './akses.js';
import { rencanaJadwal, sisiHiwar } from './jadwal.js';
import { buatRepo, Ditolak } from './repo-lokal.js';
import { rangkaian } from './papan.js';
import { dummy } from './seed.js';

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

test('koreksi: ustadz menulis, pemilik membaca, orang lain tidak', async () => {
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

test("ta'bir: jadwal tahap 2 tanpa hiwar, tema wajib", async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.jadwalSimpan('ust', { tanggal: '2026-12-02', tahap: 2, tema: ' ' }), Ditolak);
  const j = await repo.jadwalSimpan('ust', { tanggal: '2026-12-02', tahap: 2, tema: 'Perkenalan', target: "fi'il madhi" });
  assert.equal(j.tahap, 2);
  assert.equal((await repo.jadwalHari('i1', new Date('2026-12-02T03:00:00Z'))).jadwal.tema, 'Perkenalan');
});

test("ta'bir: direkam sekali per hari, dan tidak terlihat peserta lain", async () => {
  const repo = buatRepo(dummy);
  const w = new Date('2026-12-02T03:00:00Z');
  const t = await repo.tambahSetoran('i1', { peran: 'T', audio: 'x', waktu: w });
  await assert.rejects(repo.tambahSetoran('i1', { peran: 'T', audio: 'y', waktu: w }), Ditolak);
  assert.equal((await repo.daftarSetoran('i2')).some((s) => s.id === t.id), false);
  assert.equal((await repo.daftarSetoran('ust')).some((s) => s.id === t.id), true);
});

test('tambah hari: melewati akhir bulan dan tahun, mundur juga', () => {
  assert.equal(tambahHari('2026-12-31', 1), '2027-01-01');
  assert.equal(tambahHari('2026-12-01', -1), '2026-11-30');
  assert.equal(tambahHari('2026-03-01', -1), '2026-02-28');
});

test('rencana hiwar seminggu: tiap hari dapat potongan berikutnya, hari terakhir terpotong di akhir dialog', () => {
  const r = rencanaJadwal({ tanggal: '2026-12-28', tahap: 1, hiwarId: 'h', totalBaris: 20, dari: 1, ukuran: 8, jumlahHari: 7 });
  assert.deepEqual(r, [
    { tanggal: '2026-12-28', tahap: 1, hiwarId: 'h', dari: 1, sampai: 8 },
    { tanggal: '2026-12-29', tahap: 1, hiwarId: 'h', dari: 9, sampai: 16 },
    { tanggal: '2026-12-30', tahap: 1, hiwarId: 'h', dari: 17, sampai: 20 },
  ]);
});

test('rencana hiwar: dari baris tengah dan ukuran 3 pasang (6 baris) hanya sampai batas dialog', () => {
  const r = rencanaJadwal({ tanggal: '2026-12-01', tahap: 1, hiwarId: 'h', totalBaris: 10, dari: 3, ukuran: 3, jumlahHari: 2 });
  assert.deepEqual(r.map((x) => [x.dari, x.sampai]), [[3, 5], [6, 8]]);
  assert.equal(r[1].tanggal, '2026-12-02');
  assert.throws(() => rencanaJadwal({ tanggal: '2026-12-01', tahap: 1, hiwarId: 'h', totalBaris: 10, dari: 11 }));
  assert.throws(() => rencanaJadwal({ tanggal: '2026-12-01', tahap: 1, hiwarId: 'h', totalBaris: 10, jumlahHari: 8 }));
});

test("rencana ta'bir: satu tema per baris, jumlah hari mengikuti jumlah tema", () => {
  const r = rencanaJadwal({ tanggal: '2026-12-31', tahap: 2, tema: ' Perkenalan \n\n Belanja\n', target: "fi'il madhi" });
  assert.deepEqual(r, [
    { tanggal: '2026-12-31', tahap: 2, tema: 'Perkenalan', target: "fi'il madhi" },
    { tanggal: '2027-01-01', tahap: 2, tema: 'Belanja', target: "fi'il madhi" },
  ]);
  assert.throws(() => rencanaJadwal({ tanggal: '2026-12-31', tahap: 2, tema: ' \n ' }));
  assert.throws(() => rencanaJadwal({ tanggal: '2026-12-31', tahap: 2, tema: Array(8).fill('x').join('\n') }));
});

test('ukuran potongan: default 8 baris, hanya admin yang mengubah, nilai tidak sah ditolak', async () => {
  const repo = buatRepo(dummy);
  assert.equal(await repo.bacaUkuran(), 8);
  await assert.rejects(repo.setUkuran('ust', 6), Ditolak);
  await assert.rejects(repo.setUkuran('i1', 6), Ditolak);
  for (const n of [0, -2, 2.5, 41, NaN]) await assert.rejects(repo.setUkuran('adm', n), Ditolak, String(n));
  await repo.setUkuran('adm', 6);
  assert.equal(await repo.bacaUkuran(), 6);
});

test('model bacaan: ustadz merekam untuk hari terjadwal, peserta mendengarnya, orang lain tidak bisa menyimpan', async () => {
  const repo = buatRepo(dummy);
  const waktu = new Date('2026-12-02T03:00:00Z'); // WIB 2 Des
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-02', hiwarId: 'h-dummy', dari: 1, sampai: 2 });
  await assert.rejects(repo.simpanModel('i1', '2026-12-02', 'model.m4a'), Ditolak);
  await assert.rejects(repo.simpanModel('ust', '2026-12-05', 'model.m4a'), Ditolak); // belum dijadwalkan
  await repo.simpanModel('ust', '2026-12-02', 'model.m4a');
  assert.equal((await repo.jadwalHari('i2', waktu)).jadwal.model, 'model.m4a');
  // Menjadwalkan ulang hari itu membuang model lama.
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-02', hiwarId: 'h-dummy', dari: 1, sampai: 2 });
  assert.equal((await repo.jadwalHari('i2', waktu)).jadwal.model, undefined);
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

// --- pustaka hiwar: muat, ubah, kunci setelah dijadwalkan ---
const pustaka = () => ({
  kode: 'aby2a',
  hiwar: [
    { unit: 1, urutan: 1, judul: 'Satu', halaman_buku: 2, baris: [
      { peran: 'حازم', teks: 'أَمَريضٌ أَنْتَ؟' },
      { peran: 'عامر', teks: 'نَعَمْ.', ragu: 'harakat belum jelas' },
      { peran: 'حازم', teks: 'هَلْ ذَهَبْتَ؟' },
      { peran: 'عامر', teks: 'لا.' },
    ] },
    { unit: 1, urutan: 2, judul: 'Dua', baris: [{ peran: 'أ', teks: 'سَلامٌ' }, { peran: 'ب', teks: 'وَعَلَيْكُمْ' }] },
  ],
});
const pakai = (b) => b.map((x, i) => ({ ...x, no: i + 1 })); // baris asli dengan nomornya, seperti yang dikirim form

test('muatPustaka: admin saja, hiwar baru "belum diperiksa", muat ulang tidak menimpa suntingan', async () => {
  const repo = buatRepo(dummy);
  await assert.rejects(repo.muatPustaka('ust', pustaka()), Ditolak);
  await assert.rejects(repo.muatPustaka('i1', pustaka()), Ditolak);
  assert.deepEqual(await repo.muatPustaka('adm', pustaka()), { ditambah: 2, dilewati: 0 });
  const h = (await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-1');
  assert.equal(h.status, 'belum diperiksa');
  assert.equal(h.halamanBuku, 2);
  assert.equal(h.baris[1].ragu, 'harakat belum jelas');
  assert.deepEqual(h.baris.map((b) => b.no), [1, 2, 3, 4]);

  await repo.ubahHiwar('ust', 'aby2a-u1-1', { judul: 'Satu (diperbaiki)', baris: pakai(h.baris) });
  assert.deepEqual(await repo.muatPustaka('adm', pustaka()), { ditambah: 0, dilewati: 2 });
  assert.equal((await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-1').judul, 'Satu (diperbaiki)');
});

test('muatPustaka: berkas rusak tidak memasukkan apa pun', async () => {
  const repo = buatRepo(dummy);
  const sebelum = (await repo.daftarHiwar()).length;
  const rusak = pustaka();
  rusak.hiwar[1].baris[0].teks = ' '; // hiwar kedua rusak, yang pertama sah
  await assert.rejects(repo.muatPustaka('adm', rusak), Ditolak);
  await assert.rejects(repo.muatPustaka('adm', { hiwar: [] }), Ditolak);
  await assert.rejects(repo.muatPustaka('adm', 'bukan berkas'), Ditolak);
  const kembar = pustaka();
  kembar.hiwar[1].urutan = 1;
  await assert.rejects(repo.muatPustaka('adm', kembar), Ditolak);
  assert.equal((await repo.daftarHiwar()).length, sebelum);
});

test('ubahHiwar sebelum dijadwalkan: tambah, hapus, dan pindah baris boleh; nomor dihitung ulang', async () => {
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', pustaka());
  const asli = (await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-1').baris;
  // hapus baris 2, tambah baris baru di akhir, lalu tukar dua baris pertama
  const susunan = [asli[2], asli[0], asli[3], { peran: 'حازم', teks: 'شُكْرًا' }];
  await repo.ubahHiwar('ust', 'aby2a-u1-1', { baris: susunan });
  const baru = (await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-1').baris;
  assert.deepEqual(baru.map((b) => [b.no, b.teks]), [[1, asli[2].teks], [2, asli[0].teks], [3, asli[3].teks], [4, 'شُكْرًا']]);
});

test('ubahHiwar setelah dijadwalkan: struktur terkunci, teks dan peran boleh diubah', async () => {
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', pustaka());
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-03', hiwarId: 'aby2a-u1-1', dari: 1, sampai: 2 });
  await repo.simpanModel('ust', '2026-12-03', 'audio/model.m4a');
  const asli = pakai((await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-1').baris);
  const jumlah = async () => (await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-1').baris.length;

  await assert.rejects(repo.ubahHiwar('ust', 'aby2a-u1-1', { baris: [...asli, { peran: 'x', teks: 'y' }] }), Ditolak); // tambah
  await assert.rejects(repo.ubahHiwar('ust', 'aby2a-u1-1', { baris: asli.slice(0, 3) }), Ditolak); // hapus
  await assert.rejects(repo.ubahHiwar('ust', 'aby2a-u1-1', { baris: [asli[1], asli[0], asli[2], asli[3]] }), Ditolak); // pindah
  await assert.rejects(repo.ubahHiwar('ust', 'aby2a-u1-1', { baris: [...asli.slice(0, 3), { peran: 'x', teks: 'y' }] }), Ditolak); // ganti satu baris dengan baris baru
  assert.equal(await jumlah(), 4);

  const diperbaiki = asli.map((b) => (b.no === 2 ? { ...b, teks: 'نَعَمْ، أَنا مَريضٌ.', peran: 'عامِر' } : b));
  await repo.ubahHiwar('ust', 'aby2a-u1-1', { baris: diperbaiki });
  const hari = await repo.jadwalHari('i1', new Date('2026-12-03T02:00:00Z'));
  assert.equal(hari.baris[1].teks, 'نَعَمْ، أَنا مَريضٌ.'); // perbaikan tampil di hari yang memakai baris itu
  assert.equal(hari.jadwal.model, 'audio/model.m4a'); // model bacaan tetap
});

test('ubahHiwar: hanya ustadz, hiwar harus ada, baris tidak boleh kosong', async () => {
  const repo = buatRepo(dummy);
  const baris = [{ peran: 'a', teks: 'b' }];
  await assert.rejects(repo.ubahHiwar('adm', 'h-dummy', { baris }), Ditolak);
  await assert.rejects(repo.ubahHiwar('i1', 'h-dummy', { baris }), Ditolak);
  await assert.rejects(repo.ubahHiwar('ust', 'tidak-ada', { baris }), Ditolak);
  await assert.rejects(repo.ubahHiwar('ust', 'h-dummy', { baris: [{ peran: 'a', teks: '' }] }), Ditolak);
  await assert.rejects(repo.ubahHiwar('ust', 'h-dummy', { baris: [] }), Ditolak);
  await assert.rejects(repo.ubahHiwar('ust', 'h-dummy', { judul: ' ', baris }), Ditolak);
});

test('status hiwar: "belum diperiksa" sampai jadwal tahap 1 pertama disimpan', async () => {
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', pustaka());
  const status = async () => (await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-2').status;
  assert.equal(await status(), 'belum diperiksa');
  await repo.ubahHiwar('ust', 'aby2a-u1-2', { baris: pakai((await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u1-2').baris) });
  assert.equal(await status(), 'belum diperiksa'); // menyunting saja belum menandai diperiksa
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-03', tahap: 2, tema: 'tema' });
  assert.equal(await status(), 'belum diperiksa'); // jadwal tahap 2 tidak menyentuh hiwar
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-04', hiwarId: 'aby2a-u1-2', dari: 1, sampai: 2 });
  assert.equal(await status(), 'diperiksa');
});

test('jadwalHari: memuat seluruh hiwar di samping potongan hari ini, tanpa data setoran orang lain', async () => {
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', pustaka());
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-03', hiwarId: 'aby2a-u1-1', dari: 3, sampai: 4 });
  const hari = await repo.jadwalHari('a1', new Date('2026-12-03T02:00:00Z'));
  assert.equal(hari.semua.length, 4);
  assert.deepEqual(hari.baris.map((b) => b.no), [3, 4]);
  assert.deepEqual([hari.jadwal.dari, hari.jadwal.sampai], [3, 4]);
  assert.deepEqual(Object.keys(hari).sort(), ['baris', 'jadwal', 'judul', 'semua', 'sisi', 'tanggal']);
  hari.semua[0].teks = 'diubah di luar'; // salinan: tidak mengubah isi repo
  assert.notEqual((await repo.jadwalHari('a1', new Date('2026-12-03T02:00:00Z'))).semua[0].teks, 'diubah di luar');
});

// --- sisi A/B untuk hiwar dengan lebih dari dua tokoh ---
const empatTokoh = () => ({ kode: 'aby2a', hiwar: [{ unit: 9, urutan: 1, judul: 'Rapat', baris: [
  { peran: 'المدير', teks: 'أ' }, { peran: 'المعلم', teks: 'ب' }, { peran: 'المدير', teks: 'ج' },
  { peran: 'الطالب', teks: 'د' }, { peran: 'الضيف', teks: 'هـ' }, { peran: 'المعلم', teks: 'و' },
] }] });

test('sisi: tokoh bergantian A, B, A, B menurut kemunculan pertama; satu sisi bisa memegang beberapa tokoh', async () => {
  assert.deepEqual(sisiHiwar(empatTokoh().hiwar[0].baris), { المدير: 'A', المعلم: 'B', الطالب: 'A', الضيف: 'B' });
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', empatTokoh());
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-03', hiwarId: 'aby2a-u9-1', dari: 1, sampai: 6 });
  const hari = await repo.jadwalHari('i1', new Date('2026-12-03T02:00:00Z'));
  assert.deepEqual(hari.sisi, { المدير: 'A', المعلم: 'B', الطالب: 'A', الضيف: 'B' });
});

test('sisi: penetapan ustadz dipakai, bertahan saat tokoh lain diganti nama, dan boleh diubah setelah dijadwalkan', async () => {
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', empatTokoh());
  await repo.jadwalSimpan('ust', { tanggal: '2026-12-03', hiwarId: 'aby2a-u9-1', dari: 1, sampai: 6 });
  const asli = async () => pakai((await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u9-1').baris);
  await repo.ubahHiwar('ust', 'aby2a-u9-1', { baris: await asli(), sisi: { الطالب: 'B' } }); // sudah dijadwalkan, tetap boleh
  const lihat = async () => (await repo.jadwalHari('i1', new Date('2026-12-03T02:00:00Z'))).sisi;
  assert.deepEqual(await lihat(), { المدير: 'A', المعلم: 'B', الطالب: 'B', الضيف: 'B' });
  // ganti nama tokoh lain tanpa mengirim sisi: penetapan الطالب tetap
  const ganti = (await asli()).map((b) => (b.peran === 'الضيف' ? { ...b, peran: 'الضيف الكريم' } : b));
  await repo.ubahHiwar('ust', 'aby2a-u9-1', { baris: ganti });
  assert.equal((await lihat())['الطالب'], 'B');
});

test('sisi: sisi tidak boleh kosong atau bernilai selain A/B; hiwar satu tokoh tetap boleh', async () => {
  const repo = buatRepo(dummy);
  await repo.muatPustaka('adm', empatTokoh());
  const asli = pakai((await repo.daftarHiwar()).find((x) => x.id === 'aby2a-u9-1').baris);
  const semuaA = { المدير: 'A', المعلم: 'A', الطالب: 'A', الضيف: 'A' };
  await assert.rejects(repo.ubahHiwar('ust', 'aby2a-u9-1', { baris: asli, sisi: semuaA }), Ditolak);
  await assert.rejects(repo.ubahHiwar('ust', 'aby2a-u9-1', { baris: asli, sisi: { المدير: 'C' } }), Ditolak);
  await assert.rejects(repo.ubahHiwar('i1', 'aby2a-u9-1', { baris: asli, sisi: { المدير: 'B' } }), Ditolak);
  await repo.ubahHiwar('ust', 'h-dummy', { baris: [{ peran: 'وحيد', teks: 'نَصٌّ' }] }); // satu tokoh: tidak ada sisi kosong yang dipersoalkan
});
