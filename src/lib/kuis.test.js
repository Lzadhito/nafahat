// vitest — kuis harian: pembuatan (murni, deterministik) dan penyimpanan penyelesaian pertama di repo.
import assert from 'node:assert/strict';
import { describe, test } from 'vitest';
import { bolehLihatKuis } from './akses.js';
import { buatKuis, JUMLAH_SOAL } from './kuis.js';
import { muatPola, muatSurah } from './quran.js';
import { buatRepo, Ditolak } from './repo-lokal.js';
import { dummy } from './seed.js';
import { cariPola, cocok } from './tata-bahasa.js';

const repoQuran = () => buatRepo(dummy, muatSurah, muatPola);
const SEMUA = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [2, 2], [2, 3], [2, 4], [2, 5], [18, 1], [18, 2], [18, 3], [18, 4], [55, 1], [55, 2], [55, 3], [55, 4], [55, 5], [55, 6]];
const bacaSemua = (repo, daftar) => Promise.all(daftar.map(([s, a]) => repo.bacaAyat('ust', s, a)));
const periksaSemua = async (repo, daftar) => { for (const [s, a] of daftar) await repo.periksaAyat('ust', s, a); };
const kataSoal = (verses, s) => verses.find((v) => v.surah === s.surah && v.ayat === s.ayat).kata.find((k) => k.no === s.target);

async function dataKuis(daftar = SEMUA) {
  const repo = repoQuran();
  await periksaSemua(repo, daftar);
  return { repo, semua: await bacaSemua(repo, daftar) };
}

describe('buatKuis (murni)', () => {
  test('tanggal sama memberi kuis sama; tanggal lain memberi kuis lain', async () => {
    const { semua } = await dataKuis();
    const a = buatKuis('2026-12-08', { semua });
    assert.deepEqual(buatKuis('2026-12-08', { semua }), a);
    assert.notDeepEqual(buatKuis('2026-12-09', { semua }), a);
  });

  test('lima soal, minimal satu soal pola; jawaban benar sesuai data dan ada di pilihan', async () => {
    const { semua } = await dataKuis();
    for (const tanggal of ['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09']) {
      const kuis = buatKuis(tanggal, { semua });
      assert.equal(kuis.length, JUMLAH_SOAL);
      assert.ok(kuis.some((s) => s.jenis === 'pola'), tanggal);
      for (const s of kuis) {
        const k = kataSoal(semua, s);
        const ids = s.opsi.map((o) => o.id);
        assert.equal(new Set(ids).size, ids.length, 'pilihan tidak kembar');
        assert.ok(ids.length >= 2 && ids.length <= 4);
        assert.ok(ids.includes(s.benar));
        if (s.jenis === 'arti') assert.equal(s.benar, k.arti.trim());
        else assert.equal(s.benar, k.morf[cariPola(s.pola).fitur]);
        assert.deepEqual(s.kata.map((x) => x.no), semua.find((v) => v.surah === s.surah && v.ayat === s.ayat).kata.map((x) => x.no)); // seluruh ayat dibawa
      }
      // satu kata tidak ditanyakan dua kali
      const kunci = kuis.map((s) => `${s.surah}:${s.ayat}:${s.target}`);
      assert.equal(new Set(kunci).size, kunci.length);
    }
  });

  test('soal pola bentuk fi\'il paling banyak empat pilihan dan tetap memuat jawabannya', async () => {
    const { semua } = await dataKuis();
    const kuis = buatKuis('2026-12-08', { semua, pola: 'bentuk:I' });
    const s = kuis.find((x) => x.jenis === 'pola');
    assert.equal(s.pola, 'bentuk:I');
    assert.equal(s.benar, 'I');
    assert.equal(s.opsi.length, 4);
  });

  test('soal mood memberi tiga pilihan; soal jenis kata hanya menawarkan jenis dari kelompok yang sama', async () => {
    const { semua } = await dataKuis();
    const tanyaPola = (pola, tanggal) => buatKuis(tanggal, { semua, pola }).find((x) => x.jenis === 'pola');
    const mood = tanyaPola('mood:JUS', '2026-12-08');
    assert.equal(mood.pola, 'mood:JUS');
    assert.deepEqual(mood.opsi.map((o) => o.id), ['IND', 'SUBJ', 'JUS']);
    assert.equal(mood.benar, 'JUS');
    for (const tanggal of ['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09']) {
      for (const [pola, grup] of [['jenis:NEG', 'Huruf'], ['jenis:P', 'Huruf'], ['jenis:PRON', 'Jenis isim']]) {
        const s = tanyaPola(pola, tanggal);
        assert.equal(s.pola, pola);
        assert.equal(s.benar, cariPola(pola).nilai);
        assert.ok(s.opsi.length >= 2 && s.opsi.length <= 4);
        assert.ok(s.opsi.every((o) => cariPola(`jenis:${o.id}`)?.grup === grup), `${pola} ${tanggal}: ${s.opsi.map((o) => o.id)}`);
      }
    }
  });

  test('urutan sumber: pola minggu ini mengalahkan pola minggu lalu; tanpa keduanya, ayat pilihan didahulukan', async () => {
    const { semua } = await dataKuis();
    const ini = buatKuis('2026-12-08', { semua, pola: 'kasus:ACC', polaLalu: 'aspek:PERF' });
    assert.ok(ini.filter((s) => s.jenis === 'pola').every((s) => s.pola === 'kasus:ACC' && cocok(kataSoal(semua, s), cariPola('kasus:ACC'))));

    // Tidak ada pola minggu ini: pola minggu lalu dipakai, dan ayat tanpa kata berpola itu tidak muncul.
    const lalu = buatKuis('2026-12-08', { semua, polaLalu: 'aspek:PERF' });
    assert.ok(lalu.filter((s) => s.jenis === 'pola').every((s) => s.pola === 'aspek:PERF' && s.benar === 'PERF'));
    const adaMadhi = new Set(semua.filter((v) => v.kata.some((k) => k.morf.aspek === 'PERF')).map((v) => `${v.surah}:${v.ayat}`));
    assert.ok(semua.length > adaMadhi.size, 'ada ayat tanpa fi\'il madhi di kolam');
    assert.ok(lalu.every((s) => adaMadhi.has(`${s.surah}:${s.ayat}`)), 'hanya ayat ber-fi\'il madhi');

    // Ayat pilihan ustadz didahulukan: kata-kata 55:5 yang punya arti (3 kata) ditanyakan lebih dulu, entah sebagai soal arti atau soal pola.
    const pilihan = [semua.find((v) => v.surah === 55 && v.ayat === 5)];
    const hari = buatKuis('2026-12-08', { semua, pilihan });
    assert.ok(hari.filter((s) => s.surah === 55 && s.ayat === 5).length >= 3);
  });

  test('arti suntingan pada data yang diberikan dipakai apa adanya, termasuk di pilihan', async () => {
    const { semua } = await dataKuis();
    const sunting = semua.map((v) => ({ ...v, kata: v.kata.map((k) => ({ ...k, arti: k.arti ? `${k.arti}*` : '' })) }));
    const kuis = buatKuis('2026-12-08', { semua: sunting });
    for (const s of kuis.filter((x) => x.jenis === 'arti')) assert.ok(s.opsi.every((o) => o.id.endsWith('*')));
  });

  test('kolam kosong atau terlalu kecil memberi null ("belum siap")', async () => {
    assert.equal(buatKuis('2026-12-08', { semua: [] }), null);
    const { semua } = await dataKuis([[1, 3]]); // dua kata saja
    assert.equal(buatKuis('2026-12-08', { semua }), null);
  });
});

describe('kuis di repo', () => {
  test('belum siap tanpa ayat diperiksa; ustadz tidak mengerjakan kuis', async () => {
    const repo = repoQuran();
    const k = await repo.bacaKuis('i1');
    assert.equal(k.pertanyaan, null);
    assert.equal(k.selesai, null);
    await assert.rejects(repo.selesaiKuis('i1', []), Ditolak);
    await assert.rejects(repo.bacaKuis('ust'), Ditolak);
    await assert.rejects(repo.selesaiKuis('ust', []), Ditolak);
  });

  test('hanya ayat diperiksa yang muncul (soal, pengecoh); arti ustadz dipakai; ayat pilihan didahulukan', async () => {
    const repo = repoQuran();
    const cek = [[1, 1], [55, 1], [55, 2], [55, 3], [55, 4], [55, 5], [55, 6], [18, 1], [18, 3]];
    await periksaSemua(repo, cek.slice(1));
    await repo.periksaAyat('ust', 1, 1, { 1: 'sunting-A', 2: 'sunting-B', 3: 'sunting-C', 4: 'sunting-D' });
    await repo.setAyatPekan('ust', [{ surah: 1, ayat: 1 }]);
    const { pertanyaan } = await repo.bacaKuis('i1');
    assert.equal(pertanyaan.length, JUMLAH_SOAL);
    const sah = new Set(cek.map(([s, a]) => `${s}:${a}`));
    for (const s of pertanyaan) assert.ok(sah.has(`${s.surah}:${s.ayat}`), `${s.surah}:${s.ayat}`);
    // Pengecoh hanya dari arti kata di ayat yang diperiksa (arti efektif); arti awal 1:1 yang disunting tidak muncul.
    const arti = new Set((await bacaSemua(repo, cek)).flatMap((v) => v.kata.map((k) => k.arti.trim())));
    for (const s of pertanyaan.filter((x) => x.jenis === 'arti')) for (const o of s.opsi) assert.ok(arti.has(o.id), o.id);
    const semuaOpsi = pertanyaan.flatMap((s) => s.opsi.map((o) => o.id));
    // Arti awal 1:1 yang sudah disunting tidak boleh bocor, kecuali kata yang sama memang berarti itu di ayat lain yang diperiksa.
    const lain = new Set((await bacaSemua(repo, cek.filter(([s]) => s !== 1))).flatMap((v) => v.kata.map((k) => k.arti.trim())));
    const awalSatu = (await muatSurah(1)).find((v) => v.ayat === 1).kata.map((k) => k.arti.trim()).filter((t) => t && !lain.has(t));
    assert.ok(awalSatu.length > 0, 'ada arti awal 1:1 yang khas');
    for (const awal of awalSatu) assert.ok(!semuaOpsi.includes(awal), awal);
    assert.ok(pertanyaan.some((s) => s.jenis === 'arti' && s.surah === 1 && /^sunting-/.test(s.benar)));
  });

  test('kuis sama untuk dua peserta di tanggal lokal yang sama, beda bila tanggal lokalnya beda (WIB dan KST)', async () => {
    const repo = repoQuran();
    await periksaSemua(repo, SEMUA);
    const saat = new Date('2026-12-08T10:00:00Z'); // WIB 17:00 dan KST 19:00, tanggal sama
    assert.deepEqual((await repo.bacaKuis('i1', saat)).pertanyaan, (await repo.bacaKuis('i5', saat)).pertanyaan);
    const malam = new Date('2026-12-08T16:30:00Z'); // WIB masih 8 Des, KST sudah 9 Des
    const [wib, kst] = [await repo.bacaKuis('i1', malam), await repo.bacaKuis('i5', malam)];
    assert.deepEqual([wib.tanggal, kst.tanggal], ['2026-12-08', '2026-12-09']);
    assert.notDeepEqual(wib.pertanyaan, kst.pertanyaan);
  });

  test('penyelesaian pertama disimpan dan dihitung di repo; ulangan tidak mengubahnya; kuis tanggal lain terpisah', async () => {
    const repo = repoQuran();
    await periksaSemua(repo, SEMUA);
    const hari = new Date('2026-12-08T01:00:00Z');
    const { pertanyaan } = await repo.bacaKuis('i1', hari);
    const benar = pertanyaan.map((s) => s.benar);
    const salah = pertanyaan.map((s) => s.opsi.find((o) => o.id !== s.benar).id);

    // Jawaban kurang, kosong, atau di luar pilihan ditolak dan tidak menyimpan apa pun.
    for (const buruk of [[], benar.slice(1), [...benar.slice(1), 'bukan-pilihan'], 'x', null]) await assert.rejects(repo.selesaiKuis('i1', buruk, hari), Ditolak);
    assert.equal((await repo.bacaKuis('i1', hari)).selesai, null);

    // Pertama: 2 benar dari 5 (nilai dihitung repo, bukan dikirim layar).
    const campur = [benar[0], benar[1], salah[2], salah[3], salah[4]];
    const pertama = await repo.selesaiKuis('i1', campur, hari);
    assert.equal(pertama.benar, 2);
    assert.equal(pertama.tanggal, '2026-12-08');
    // Ulangan dengan jawaban semua benar tidak mengubah catatan.
    const ulang = await repo.selesaiKuis('i1', benar, new Date('2026-12-08T09:00:00Z'));
    assert.deepEqual(ulang, pertama);
    assert.deepEqual((await repo.bacaKuis('i1', hari)).selesai, pertama);
    assert.deepEqual(await repo.bacaHasilKuis('i1', 'i1', '2026-12-08'), pertama);
    // Mengubah hasil kembalian tidak mengubah catatan.
    ulang.benar = 5;
    assert.equal((await repo.bacaHasilKuis('i1', 'i1', '2026-12-08')).benar, 2);

    // Hari berikutnya: kuis baru, catatan baru; hari lama tidak berubah. Peserta lain tidak terpengaruh.
    const besok = new Date('2026-12-09T01:00:00Z');
    assert.equal((await repo.bacaKuis('i1', besok)).selesai, null);
    const kedua = await repo.selesaiKuis('i1', (await repo.bacaKuis('i1', besok)).pertanyaan.map((s) => s.benar), besok);
    assert.equal(kedua.benar, 5);
    assert.equal((await repo.bacaHasilKuis('i1', 'i1', '2026-12-08')).benar, 2);
    assert.equal((await repo.bacaKuis('i2', hari)).selesai, null);
  });

  test('hasil kuis hanya bisa dibaca pemiliknya: ustadz, admin, dan peserta lain ditolak', async () => {
    const repo = repoQuran();
    await periksaSemua(repo, SEMUA);
    const hari = new Date('2026-12-08T01:00:00Z');
    await repo.selesaiKuis('i1', (await repo.bacaKuis('i1', hari)).pertanyaan.map((s) => s.benar), hari);
    await repo.selesaiKuis('adm', (await repo.bacaKuis('adm', hari)).pertanyaan.map((s) => s.benar), hari);
    for (const id of ['ust', 'adm', 'i2', 'a1']) await assert.rejects(repo.bacaHasilKuis(id, 'i1', '2026-12-08'), Ditolak, id);
    await assert.rejects(repo.bacaHasilKuis('i2', 'tidak-ada', '2026-12-08'), Ditolak); // pesan sama dengan "tidak boleh"
    assert.equal((await repo.bacaHasilKuis('i1', 'i1', '2026-12-08')).benar, 5);
    assert.equal((await repo.bacaHasilKuis('adm', 'adm', '2026-12-08')).benar, 5); // admin yang juga peserta: hanya miliknya sendiri
    assert.equal(await repo.bacaHasilKuis('i1', 'i1', '2026-12-07'), null);
    assert.equal(bolehLihatKuis({ id: 'x', peran: ['ustadz'] }, { id: 'y' }), false);
  });
});
