// vitest — minggu kelas dari jadwal kelas, per zona waktu.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { KELAS_AWAL, awalPekan, kelasBerikutnya, sabtuPekan, tampilWaktu, waktuLokal } from './pekan.js';

const k = KELAS_AWAL; // Selasa 05:15 WIB
const awal = (iso) => awalPekan(k, new Date(iso));

test('default: Selasa 05:15 Asia/Jakarta', () => {
  assert.deepEqual(k, { hari: 2, jam: '05:15', zona: 'Asia/Jakarta' });
});

test('Selasa 05:14 WIB masih minggu sebelumnya, 05:15 sudah minggu baru', () => {
  // Selasa 1 Des 2026 05:15 WIB = 30 Nov 22:15Z
  assert.equal(awal('2026-11-30T22:14:00Z'), '2026-11-23T22:15:00.000Z');
  assert.equal(awal('2026-11-30T22:15:00Z'), '2026-11-30T22:15:00.000Z');
  assert.equal(awal('2026-12-05T10:00:00Z'), '2026-11-30T22:15:00.000Z'); // Sabtu masih minggu itu
  assert.equal(awal('2026-12-07T22:14:00Z'), '2026-11-30T22:15:00.000Z'); // Selasa depan 05:14 WIB
  assert.equal(awal('2026-12-07T22:15:00Z'), '2026-12-07T22:15:00.000Z');
});

test('minggu mengikuti zona kelas, termasuk saat waktu musim panas berganti', () => {
  const london = { hari: 2, jam: '05:15', zona: 'Europe/London' };
  // Selasa 20 Okt masih BST (UTC+1); Selasa 27 Okt sudah GMT (DST berakhir Minggu 25 Okt).
  assert.equal(awalPekan(london, new Date('2026-10-26T12:00:00Z')), '2026-10-20T04:15:00.000Z');
  assert.equal(awalPekan(london, new Date('2026-10-27T05:14:00Z')), '2026-10-20T04:15:00.000Z');
  assert.equal(awalPekan(london, new Date('2026-10-27T05:15:00Z')), '2026-10-27T05:15:00.000Z');
  assert.equal(kelasBerikutnya(london, new Date('2026-10-26T12:00:00Z')), '2026-10-27T05:15:00.000Z');
});

test('kelas berikutnya: yang pertama mulai sesudah sekarang', () => {
  assert.equal(kelasBerikutnya(k, new Date('2026-11-30T22:14:00Z')), '2026-11-30T22:15:00.000Z'); // satu menit lagi
  assert.equal(kelasBerikutnya(k, new Date('2026-11-30T22:15:00Z')), '2026-12-07T22:15:00.000Z'); // tepat mulai: yang berikutnya minggu depan
  assert.equal(kelasBerikutnya(k, new Date('2026-12-05T10:00:00Z')), '2026-12-07T22:15:00.000Z');
});

test('satu saat kelas, dua jam dinding: peserta di Seoul melihat Selasa 07:15', () => {
  const saat = '2026-11-30T22:15:00.000Z';
  assert.deepEqual(waktuLokal(saat, 'Asia/Jakarta'), { tanggal: '2026-12-01', hari: 2, jam: '05:15' });
  assert.deepEqual(waktuLokal(saat, 'Asia/Seoul'), { tanggal: '2026-12-01', hari: 2, jam: '07:15' });
  assert.equal(tampilWaktu(saat, 'Asia/Seoul'), 'Selasa, 1 Desember, 07:15');
});

test('Sabtu yang disarankan: Sabtu lokal masing-masing orang', () => {
  assert.equal(sabtuPekan('2026-11-30T22:15:00.000Z', 'Asia/Jakarta'), '2026-12-05');
  assert.equal(sabtuPekan('2026-11-30T22:15:00.000Z', 'Asia/Seoul'), '2026-12-05');
  // Kelas Sabtu 23:00 WIB (5 Des 16:00Z): di Jakarta masih Sabtu 5 Des, di Auckland sudah Minggu 6 Des, jadi Sabtu berikutnya.
  assert.equal(sabtuPekan('2026-12-05T16:00:00.000Z', 'Asia/Jakarta'), '2026-12-05');
  assert.equal(sabtuPekan('2026-12-05T16:00:00.000Z', 'Pacific/Auckland'), '2026-12-12');
  // Kelas Jumat 23:00 WIB (4 Des 16:00Z): di Auckland sudah Sabtu 5 Des, jadi hari itu juga.
  assert.equal(sabtuPekan('2026-12-04T16:00:00.000Z', 'Asia/Jakarta'), '2026-12-05');
  assert.equal(sabtuPekan('2026-12-04T16:00:00.000Z', 'Pacific/Auckland'), '2026-12-05');
});
