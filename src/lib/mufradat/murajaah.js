// Murajaah terpisah dari kata baru. Di sini ditentukan kapan murajaah disarankan dan berapa kata isinya; tidak pernah memaksa.
import { selisihHari } from '../waktu.js'
import { ATURAN_MUFRADAT } from './jadwal.js'
import { soalPahamiAda } from './pahami.js'

/**
 * @param r ringkasan progres (kata, pahami, hari_ini)
 * @returns {{ada: boolean, jatuh: number, pesan: boolean, perlu: boolean, menumpuk: boolean, berikut: {n: number, hari: number} | null}}
 *   ada = sudah punya kata; jatuh = kata yang waktunya diulang; pesan = ada soal makna surah yang waktunya diulang;
 *   menumpuk = lebih dari satu sesi penuh kata menunggu; berikut = murajaah terdekat bila tidak ada yang perlu sekarang.
 */
export function keadaanMurajaah(r) {
  const hariIni = r.hari_ini, semua = Object.values(r.kata).map((v) => v.j)
  const jatuh = semua.filter((j) => j <= hariIni).length
  const pesan = Object.entries(r.pahami ?? {}).some(([id, v]) => v.j <= hariIni && soalPahamiAda(id))
  const perlu = jatuh > 0 || pesan
  const nanti = semua.filter((j) => j > hariIni).sort()
  return {
    ada: semua.length > 0, jatuh, pesan, perlu, menumpuk: jatuh >= ATURAN_MUFRADAT.maksMurajaah,
    berikut: !perlu && nanti.length ? { n: nanti.filter((j) => j === nanti[0]).length, hari: selisihHari(hariIni, nanti[0]) } : null,
  }
}

/** Banyaknya kata satu sesi: yang jatuh tempo saja (dilengkapi sampai `minMurajaah`); bila tidak ada, latihan bebas satu sesi penuh. */
export const isiMurajaah = ({ jatuh, perlu }) => (perlu ? Math.min(Math.max(jatuh, ATURAN_MUFRADAT.minMurajaah), ATURAN_MUFRADAT.maksMurajaah) : ATURAN_MUFRADAT.maksMurajaah)
