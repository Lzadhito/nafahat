// Minggu kelas dari satu pengaturan admin: kelas = { hari: 0-6 (0 = Minggu), jam: 'HH:MM', zona }.
// Minggu kelas berjalan dari awal kelas nahwu sampai kelas berikutnya; kuncinya adalah saat awalnya (string ISO).
// Fungsi murni; semua perhitungan zona memakai Intl, tanpa pustaka tambahan.
import { hariLokal, tambahHari } from './akses.js';

export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const KELAS_AWAL = { hari: 2, jam: '05:15', zona: 'Asia/Jakarta' }; // Selasa 05:15 WIB

// Hari dalam seminggu (0 = Minggu) dari tanggal kalender 'YYYY-MM-DD'.
const hariDari = (tanggal) => new Date(`${tanggal}T00:00:00Z`).getUTCDay();

// Selisih zona terhadap UTC (ms) pada saat `ms`.
function selisihZona(zona, ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(ms).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
}

// Saat (ms) ketika jam dinding `jam` pada `tanggal` terjadi di `zona`. Dua putaran menangani pergantian waktu musim panas.
function saatDinding(zona, tanggal, jam) {
  const [y, m, d] = tanggal.split('-').map(Number);
  const [h, mnt] = jam.split(':').map(Number);
  const dinding = Date.UTC(y, m - 1, d, h, mnt);
  return dinding - selisihZona(zona, dinding - selisihZona(zona, dinding));
}

// Awal minggu kelas yang sedang berjalan pada `waktu`: kelas terakhir yang mulai pada atau sebelum `waktu`.
export function awalPekan(kelas, waktu) {
  const sekarang = hariLokal(kelas.zona, waktu);
  let tanggal = tambahHari(sekarang, -((hariDari(sekarang) - kelas.hari + 7) % 7));
  if (saatDinding(kelas.zona, tanggal, kelas.jam) > +waktu) tanggal = tambahHari(tanggal, -7); // hari kelas, tapi belum mulai
  return new Date(saatDinding(kelas.zona, tanggal, kelas.jam)).toISOString();
}

// Kelas berikutnya: yang pertama mulai sesudah `waktu`.
export function kelasBerikutnya(kelas, waktu) {
  const tanggalAwal = hariLokal(kelas.zona, new Date(awalPekan(kelas, waktu)));
  return new Date(saatDinding(kelas.zona, tambahHari(tanggalAwal, 7), kelas.jam)).toISOString();
}

// Hari Sabtu yang disarankan untuk menyelesaikan tugas minggu itu, menurut kalender zona orang itu:
// Sabtu pertama pada atau sesudah tanggal lokal awal minggu (selalu di dalam minggu itu).
export function sabtuPekan(awal, zona) {
  const tanggal = hariLokal(zona, new Date(awal));
  return tambahHari(tanggal, (6 - hariDari(tanggal) + 7) % 7);
}

// Satu saat (ISO) dilihat dari zona tertentu: tanggal, hari (0 = Minggu), dan jam 'HH:MM'.
export function waktuLokal(saat, zona) {
  const tanggal = hariLokal(zona, new Date(saat));
  const jam = new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(saat));
  return { tanggal, hari: hariDari(tanggal), jam };
}

// Untuk layar: 'Selasa, 8 Desember, 07:15' di zona orang itu.
export function tampilWaktu(saat, zona) {
  const hariTanggal = new Intl.DateTimeFormat('id-ID', { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(saat));
  return `${hariTanggal}, ${waktuLokal(saat, zona).jam}`;
}
