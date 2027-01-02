// Status sambungan ke aplikasi Istiqamah, yang hanya ditawarkan di Akun. Fungsi murni.
import { selisihHari } from './waktu.js'

export const ALAMAT_ISTIQAMAH = 'https://istiqamah.lzadhito.com'
/** Sinkron dalam sekian hari terakhir berarti masih terhubung. */
const MASIH_TERHUBUNG = 30

export const terhubung = (sinkron, hariIni) => !!sinkron && selisihHari(sinkron, hariIni) <= MASIH_TERHUBUNG
