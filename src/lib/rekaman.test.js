// vitest — rekaman mingguan: satu per minggu kelas, ayat rekaman, penutupan saat kelas berikutnya, akses, koreksi.
import assert from 'node:assert/strict';
import { describe, test } from 'vitest';
import { tanpaHarakat } from './arab.js';
import { muatPola, muatSurah } from './quran.js';
import { buatRepo, Ditolak } from './repo-lokal.js';
import { dummy } from './seed.js';

// Kelas Selasa 05:15 WIB. Minggu A: 8 Des 05:15 WIB sampai 15 Des 05:15 WIB (Sabtu 12 Des).
const A = '2026-12-07T22:15:00.000Z';
const B = '2026-12-14T22:15:00.000Z';
const wib = (tanggalJam) => new Date(`2026-12-${tanggalJam}:00+07:00`);
const SENIN_A = wib('08T05:20'); // 5 menit sesudah kelas dimulai

async function repoSiap(periksa = [[1, 3], [55, 2]]) {
  const repo = buatRepo(dummy, muatSurah, muatPola);
  for (const [s, a] of periksa) await repo.periksaAyat('ust', s, a);
  return repo;
}
const bacaTugas = (repo, id, waktu = SENIN_A) => repo.bacaTugas(id, waktu);
const adaTanda = (teks) => [...teks].some((c) => { const k = c.codePointAt(0); return (k >= 0x64B && k <= 0x65F) || k === 0x670 || (k >= 0x6D6 && k <= 0x6ED) || k === 0x640; });

describe('ayat rekaman', () => {
  test('bawaan: ayat pertama sumber kuis; pilihan ustadz didahulukan; ayat rekaman pilihan ustadz menang', async () => {
    const repo = await repoSiap();
    const ayat = async () => { const t = await bacaTugas(repo, 'i1'); return `${t.ayat.surah}:${t.ayat.ayat}`; };
    assert.equal(await ayat(), '1:3'); // tanpa pilihan: ayat diperiksa pertama menurut mushaf
    await repo.setAyatPekan('ust', [{ surah: 55, ayat: 2 }], SENIN_A);
    assert.equal(await ayat(), '55:2'); // ayat pilihan pertama
    await repo.setAyatBacaan('ust', { surah: 1, ayat: 3 }, SENIN_A);
    assert.equal(await ayat(), '1:3'); // ayat rekaman yang ditetapkan
    // minggu berikutnya kosong lagi, kembali ke bawaan
    const t = await bacaTugas(repo, 'i1', wib('15T06:00'));
    assert.equal(`${t.ayat.surah}:${t.ayat.ayat}`, '1:3');
  });

  test('belum ada ayat diperiksa: tugas belum siap dan kiriman ditolak', async () => {
    const repo = await repoSiap([]);
    assert.equal((await bacaTugas(repo, 'i1')).ayat, null);
    await assert.rejects(repo.kirimRekaman('i1', { audio: 'x', waktu: SENIN_A }), Ditolak);
  });

  test('peserta melihat ayat tanpa harakat; teks berharakat baru muncul setelah ada koreksi', async () => {
    const repo = await repoSiap();
    let t = await bacaTugas(repo, 'i1');
    assert.equal(t.pekan, A);
    assert.equal(t.sabtu, '2026-12-12');
    assert.equal(t.ditutup, B);
    assert.deepEqual(t.ayat.kata.map((k) => k.teks), ['ٱلرحمن', 'ٱلرحيم']); // 1:3 tanpa harakat
    assert.ok(!t.ayat.kata.some((k) => adaTanda(k.teks)));
    assert.ok(t.ayat.kata.every((k) => !('arti' in k) && !('morf' in k)), 'tanpa arti dan morfologi');
    assert.equal(t.berharakat, null);

    const r = await repo.kirimRekaman('i1', { audio: 'blob:a', pekan: A, waktu: SENIN_A });
    t = await bacaTugas(repo, 'i1');
    assert.equal(t.rekaman.id, r.id);
    assert.equal(t.rekaman.audio, 'blob:a');
    assert.equal(t.berharakat, null, 'belum dikoreksi: tetap tanpa harakat');

    await repo.tambahKoreksi('ust', r.id, { isi: 'Harakat kata kedua' });
    t = await bacaTugas(repo, 'i1');
    assert.equal(t.koreksi.length, 1);
    assert.equal(t.koreksi[0].isi, 'Harakat kata kedua');
    assert.deepEqual(t.berharakat.map((k) => tanpaHarakat(k.teks)), ['ٱلرحمن', 'ٱلرحيم']);
    assert.ok(t.berharakat.some((k) => adaTanda(k.teks)), 'teks berharakat sesuai data');
    assert.equal(t.koreksi[0].dari, undefined);
  });
});

describe('satu rekaman per minggu kelas', () => {
  test('kiriman kedua di minggu yang sama ditolak (hari lain, juga sesudah Sabtu); minggu baru boleh lagi', async () => {
    const repo = await repoSiap();
    await repo.kirimRekaman('i2', { audio: 'a', waktu: wib('09T08:00') }); // Rabu
    for (const w of ['09T09:00', '11T08:00', '13T20:00', '15T05:14']) await assert.rejects(repo.kirimRekaman('i2', { audio: 'b', waktu: wib(w) }), Ditolak, w);
    assert.equal((await repo.daftarRekaman('i2')).filter((r) => r.pemilik === 'i2').length, 1);
    // yang pertama tetap yang tersimpan
    const id = (await bacaTugas(repo, 'i2', wib('10T08:00'))).rekaman.id;
    assert.equal((await repo.bacaRekaman('i2', id)).audio, 'a');
    await repo.kirimRekaman('i2', { audio: 'c', waktu: wib('15T05:15') }); // kelas berikutnya sudah mulai
    assert.equal((await repo.daftarRekaman('i2')).filter((r) => r.pemilik === 'i2').length, 2);
  });

  test('sesudah Sabtu masih diterima, sampai kelas berikutnya mulai', async () => {
    const repo = await repoSiap();
    const sabtu = (await bacaTugas(repo, 'i3')).sabtu;
    assert.equal(sabtu, '2026-12-12');
    const r = await repo.kirimRekaman('i3', { audio: 'x', pekan: A, waktu: wib('14T23:59') }); // Senin malam, lewat Sabtu
    assert.equal(r.pekan, A);
    assert.equal(r.waktu, wib('14T23:59').toISOString());
  });

  test('kiriman untuk minggu lalu ditolak begitu kelas berikutnya mulai (05:15 WIB), diterima semenit sebelumnya', async () => {
    const repo = await repoSiap();
    await assert.rejects(repo.kirimRekaman('i4', { audio: 'x', pekan: A, waktu: wib('15T05:15') }), Ditolak);
    await assert.rejects(repo.kirimRekaman('i4', { audio: 'x', pekan: A, waktu: wib('16T10:00') }), Ditolak);
    assert.equal((await repo.daftarRekaman('i4')).filter((r) => r.pemilik === 'i4').length, 0, 'penolakan tidak menyimpan apa pun');
    await repo.kirimRekaman('i4', { audio: 'x', pekan: A, waktu: wib('15T05:14') });
    // peserta KST: kelas berikutnya mulai pada saat yang sama (07:15 KST), bukan 05:15 KST
    await assert.rejects(repo.kirimRekaman('i5', { audio: 'x', pekan: A, waktu: wib('15T05:15') }), Ditolak);
    await repo.kirimRekaman('i5', { audio: 'x', pekan: A, waktu: wib('15T05:14') });
    // minggu sebelum Selasa 05:15 masih minggu lalu: kiriman Selasa 05:00 WIB jatuh ke minggu 1 Des, bukan minggu A
    const lalu = await repo.kirimRekaman('i2', { audio: 'x', waktu: wib('08T05:00') });
    assert.equal(lalu.pekan, '2026-11-30T22:15:00.000Z');
  });

  test('rekaman kosong, ustadz, dan orang tak dikenal ditolak', async () => {
    const repo = await repoSiap();
    for (const audio of ['', null, undefined, 5]) await assert.rejects(repo.kirimRekaman('i1', { audio, waktu: SENIN_A }), Ditolak, String(audio));
    for (const id of ['ust', 'tidak-ada']) await assert.rejects(repo.kirimRekaman(id, { audio: 'x', waktu: SENIN_A }), Ditolak, id);
    await assert.rejects(repo.bacaTugas('ust', SENIN_A), Ditolak);
  });
});

describe('akses rekaman', () => {
  test('hanya pemilik dan ustadz yang membaca rekaman dan koreksinya; admin dan peserta lain ditolak, juga untuk akhwat', async () => {
    const repo = await repoSiap();
    const ikhwan = await repo.kirimRekaman('i1', { audio: 'suara-i1', waktu: SENIN_A });
    const akhwat = await repo.kirimRekaman('a1', { audio: 'suara-a1', waktu: SENIN_A });
    for (const r of [ikhwan, akhwat]) await repo.tambahKoreksi('ust', r.id, { isi: 'catatan' });

    for (const [rek, pemilik] of [[ikhwan, 'i1'], [akhwat, 'a1']]) {
      for (const id of [pemilik, 'ust']) {
        assert.equal((await repo.bacaRekaman(id, rek.id)).audio, `suara-${pemilik}`, id);
        assert.equal((await repo.daftarKoreksi(id, rek.id)).length, 1, id);
      }
      for (const id of ['adm', 'i2', 'i5', 'a1', 'i1'].filter((x) => x !== pemilik)) {
        await assert.rejects(repo.bacaRekaman(id, rek.id), Ditolak, `${id} baca ${pemilik}`);
        await assert.rejects(repo.daftarKoreksi(id, rek.id), Ditolak, `${id} koreksi ${pemilik}`);
      }
    }
    // daftar hanya memuat baris yang boleh dilihat, tanpa audio; pesan sama untuk "tidak ada"
    const daftarAdmin = (await repo.daftarRekaman('adm')).map((r) => r.pemilik);
    assert.ok(!daftarAdmin.includes('a1') && !daftarAdmin.includes('i1'));
    assert.ok((await repo.daftarRekaman('a1')).every((r) => r.pemilik === 'a1' && r.audio === undefined));
    await assert.rejects(repo.bacaRekaman('a1', 'tidak-ada'), Ditolak);
    // antrean ustadz tertutup untuk selain ustadz (admin tidak punya pemutar)
    for (const id of ['adm', 'i1', 'a1']) await assert.rejects(repo.antreanUstadz(id, SENIN_A), Ditolak, id);
  });
});

describe('antrean dan koreksi ustadz', () => {
  test('antrean hanya rekaman minggu kelas ini, dengan teks berharakat dan status koreksi', async () => {
    const repo = await repoSiap();
    // minggu 1 Des (rekaman seed) bukan bagian minggu A
    assert.deepEqual(await repo.antreanUstadz('ust', SENIN_A), []);
    const r1 = await repo.kirimRekaman('i1', { audio: 'u1', waktu: SENIN_A });
    await repo.kirimRekaman('a1', { audio: 'u2', waktu: wib('13T10:00') });
    let antre = await repo.antreanUstadz('ust', wib('14T08:00'));
    assert.deepEqual(antre.map((x) => [x.pemilik, x.sudahDikoreksi]).sort(), [['a1', false], ['i1', false]]);
    const x = antre.find((y) => y.pemilik === 'i1');
    assert.deepEqual([x.audio, x.nama, x.pekan, x.ayat], ['u1', 'Peserta 1', A, { surah: 1, ayat: 3 }]);
    assert.ok(x.kata.some((k) => adaTanda(k.teks)), 'teks berharakat untuk ustadz');
    await repo.tambahKoreksi('ust', r1.id, { isi: 'bagus' });
    antre = await repo.antreanUstadz('ust', wib('14T08:00'));
    assert.deepEqual(antre.map((y) => [y.pemilik, y.sudahDikoreksi]).sort(), [['a1', false], ['i1', true]]);
    // minggu berikutnya antrean kosong lagi
    assert.deepEqual(await repo.antreanUstadz('ust', wib('15T05:15')), []);
  });

  test('koreksi teks atau suara; kosong dan selain ustadz ditolak; pemilik melihatnya langsung', async () => {
    const repo = await repoSiap();
    const r = await repo.kirimRekaman('i1', { audio: 'u1', waktu: SENIN_A });
    for (const id of ['i1', 'a1', 'adm']) await assert.rejects(repo.tambahKoreksi(id, r.id, { isi: 'x' }), Ditolak, id);
    for (const salah of [{}, { isi: '   ' }, { isi: '', audio: null }]) await assert.rejects(repo.tambahKoreksi('ust', r.id, salah), Ditolak, JSON.stringify(salah));
    await assert.rejects(repo.tambahKoreksi('ust', 'tidak-ada', { isi: 'x' }), Ditolak);
    assert.equal((await bacaTugas(repo, 'i1')).koreksi.length, 0);

    const suara = await repo.tambahKoreksi('ust', r.id, { audio: 'blob:suara' });
    assert.deepEqual([suara.isi, suara.audio], ['', 'blob:suara']);
    await repo.tambahKoreksi('ust', r.id, { isi: '  Perhatikan i\'rab kata kedua  ' });
    const t = await bacaTugas(repo, 'i1');
    assert.deepEqual(t.koreksi.map((k) => [k.isi, k.audio]), [['', 'blob:suara'], ["Perhatikan i'rab kata kedua", null]]);
    assert.ok(t.berharakat);
  });
});
