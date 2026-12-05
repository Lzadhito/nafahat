// vitest — roster divalidasi sebelum menulis; hanya hash token yang disimpan; seed tidak jalan dua kali. Nama di sini karangan.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { hashToken, jalankan, periksaRoster, SeedDitolak } from './seed-produksi.js';

const roster = () => [
  { nama: 'Ustadz Contoh', peran: ['ustadz'], zona: 'Asia/Jakarta' },
  { nama: 'Admin Contoh', peran: ['peserta', 'admin'], gender: 'ikhwan', zona: 'Asia/Jakarta' },
  { nama: 'Akhwat Contoh', peran: ['peserta'], gender: 'akhwat', zona: 'Asia/Jakarta' },
  { nama: 'Peserta 3', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' },
  { nama: 'Peserta 4', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' },
  { nama: 'Peserta 5', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' },
  { nama: 'Peserta 6', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Jakarta' },
  { nama: 'Peserta KST', peran: ['peserta'], gender: 'ikhwan', zona: 'Asia/Seoul' },
];

// Klien palsu: mencatat query; `sudahAda` = isi tabel orang saat dicek.
const klienPalsu = (sudahAda = 0) => {
  const log = [];
  return { log, query: async (sql, p) => { log.push({ sql, p }); return { rows: [{ n: sudahAda }] }; } };
};

test('roster sah lolos', () => {
  assert.equal(periksaRoster(roster()).length, 8);
});

test('roster tidak sah ditolak', () => {
  const ubah = (f) => { const r = roster(); f(r); return r; };
  const kasus = {
    'bukan 8 orang': ubah((r) => r.pop()),
    'ustadz merangkap peserta': ubah((r) => { r[0].peran = ['ustadz', 'peserta']; r[0].gender = 'ikhwan'; }),
    'ustadz punya gender': ubah((r) => { r[0].gender = 'ikhwan'; }),
    'admin bukan peserta': ubah((r) => { r[1].peran = ['admin']; }),
    'dua admin': ubah((r) => { r[2].peran = ['peserta', 'admin']; }),
    'peserta tanpa gender': ubah((r) => { delete r[3].gender; }),
    'zona tidak valid': ubah((r) => { r[4].zona = 'Asia/Bandung'; }),
    'nama ganda': ubah((r) => { r[5].nama = r[4].nama; }),
    'tidak ada ustadz': ubah((r) => { r[0].peran = ['peserta']; r[0].gender = 'ikhwan'; }),
  };
  for (const [nama, r] of Object.entries(kasus)) assert.throws(() => periksaRoster(r), SeedDitolak, nama);
});

test('seed menyimpan hash token, bukan token mentah, dan jam 05:00 hanya untuk peserta', async () => {
  const klien = klienPalsu();
  const tautan = await jalankan(roster(), klien, 'https://contoh.test');
  const sisip = klien.log.filter((q) => q.sql.startsWith('insert into orang'));
  assert.equal(sisip.length, 8);
  assert.equal(klien.log.at(-1).sql, 'commit');
  tautan.forEach((t, i) => {
    const token = new URL(t.tautan).searchParams.get('t');
    assert.equal(token.length, 32);
    assert.equal(sisip[i].p[5], hashToken(token));
    assert.ok(!JSON.stringify(klien.log).includes(token), 'token mentah tidak boleh dikirim ke database');
  });
  assert.deepEqual(sisip.map((q) => q.p[4]), [null, ...Array(7).fill('05:00')]);
  assert.deepEqual(klien.log.find((q) => q.sql.startsWith('insert into pengaturan')).p, [8]);
  assert.equal(new Set(tautan.map((t) => t.tautan)).size, 8);
});

test('seed menolak database yang sudah berisi orang dan tidak menulis apa pun', async () => {
  const klien = klienPalsu(3);
  await assert.rejects(jalankan(roster(), klien, 'https://contoh.test'), SeedDitolak);
  assert.ok(!klien.log.some((q) => q.sql.startsWith('insert')));
  assert.equal(klien.log.at(-1).sql, 'rollback');
});
