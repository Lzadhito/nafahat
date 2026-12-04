// Rencana jadwal satu minggu (1 sampai 7 hari) dari satu formulir ustadz.
// Hasilnya daftar entri untuk repo.jadwalSimpan, satu per hari.
import { tambahHari } from './akses.js';

export const HARI_MAKS = 7;

// Sisi (A/B) tiap tokoh hiwar: tokoh bergantian A, B, A, ... menurut kemunculan pertama, kecuali ada
// penetapan ustadz di `atur` ({ nama tokoh: 'A' | 'B' }). Satu sisi bisa memerankan beberapa tokoh.
export function sisiHiwar(baris, atur = {}) {
  const tokoh = [...new Set(baris.map((b) => b.peran))];
  return Object.fromEntries(tokoh.map((t, i) => [t, atur[t] ?? (i % 2 === 0 ? 'A' : 'B')]));
}

// tahap 1 (hiwar): tiap hari dapat potongan berikutnya, sepanjang `ukuran` baris, mulai dari baris `dari`.
//   Potongan berhenti saat dialog habis, jadi hari terakhir bisa lebih sedikit.
// tahap 2 (ta'bir): satu tema per baris pada `tema`; jumlah hari = jumlah tema.
export function rencanaJadwal({ tanggal, tahap, hiwarId, totalBaris = 0, dari = 1, ukuran = 8, jumlahHari = 1, tema = '', target = '' }) {
  if (tahap === 2) {
    const daftar = tema.split('\n').map((t) => t.trim()).filter(Boolean);
    if (!daftar.length) throw new Error("Isi tema ta'bir, satu baris per hari.");
    if (daftar.length > HARI_MAKS) throw new Error(`Maksimal ${HARI_MAKS} tema sekali simpan.`);
    return daftar.map((t, i) => ({ tanggal: tambahHari(tanggal, i), tahap, tema: t, target }));
  }
  if (!Number.isInteger(jumlahHari) || jumlahHari < 1 || jumlahHari > HARI_MAKS) throw new Error(`Jumlah hari harus 1 sampai ${HARI_MAKS}.`);
  if (!Number.isInteger(ukuran) || ukuran < 1) throw new Error('Jumlah baris per hari harus minimal 1.');
  if (!Number.isInteger(dari) || dari < 1 || dari > totalBaris) throw new Error('Baris awal tidak ada di dialog.');
  const entri = [];
  for (let i = 0; i < jumlahHari; i++) {
    const awal = dari + i * ukuran;
    if (awal > totalBaris) break;
    entri.push({ tanggal: tambahHari(tanggal, i), tahap, hiwarId, dari: awal, sampai: Math.min(awal + ukuran - 1, totalBaris) });
  }
  return entri;
}
