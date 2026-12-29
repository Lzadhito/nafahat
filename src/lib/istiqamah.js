// Aturan tampilan istiqamah dan ajakan ke aplikasi Istiqamah. Fungsi murni.
import { selisihHari, tambahHari } from './waktu.js'

export const ALAMAT_ISTIQAMAH = 'https://istiqamah.lzadhito.com'
/** Kartu ajakan baru tampil sejak tanggal ini, supaya pengguna Istiqamah yang lama sempat tersambung dulu. */
export const MULAI_KARTU = '2027-01-05'
/** Sinkron dalam sekian hari terakhir berarti masih terhubung. */
const MASIH_TERHUBUNG = 30
/** Kartu di akhir pelajaran baru tampil sejak hari belajar ke-sekian. */
export const HARI_KARTU_PELAJARAN = 3

export const terhubung = (sinkron, hariIni) => !!sinkron && selisihHari(sinkron, hariIni) <= MASIH_TERHUBUNG

/** Senin sampai Minggu pada pekan `hariIni`. */
export function pekan(hariIni) {
  const sejakSenin = (new Date(`${hariIni}T00:00:00Z`).getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => tambahHari(hariIni, i - sejakSenin))
}

/** Kartu ajakan: tidak untuk yang pernah tersambung atau sudah memilih "Nanti saja". */
export const bolehKartu = ({ hariIni, sinkron, ditutup, jumlahHari }, minHari = 0) =>
  hariIni >= MULAI_KARTU && !sinkron && !ditutup && jumlahHari >= minHari
