// "Pahami Surah": sesudah mufradat satu surah tuntas, murid membaca kutipan tafsir ringkas dan menjawab soal makna.
// Dipakai perangkat dan server. Sumber dan batas izin kutipan ada di data/mufradat/pahami.json.
import DATA from '../../../data/mufradat/pahami.json' with { type: 'json' }
import { acakBerbenih, kocok } from './pelajaran.js'
import { tambahHari } from '../waktu.js'

export const JARAK_ULANG_PAHAMI = 3 // soal makna yang salah muncul lagi sesudah sekian hari [Asumsi]

export const PAHAMI = DATA.surah
const SOAL = new Map(PAHAMI.flatMap((s) => s.langkah.map((l) => [l.soal.id, l.soal])))
export const soalPahamiAda = (id) => SOAL.has(id)
export const pahamiUntuk = (bagian) => PAHAMI.find((s) => s.bagian === bagian) ?? null

/** Tanggal soal muncul lagi, atau null bila sudah dijawab benar. */
export const ulangPahami = (benar, tanggal) => (benar ? null : tambahHari(tanggal, JARAK_ULANG_PAHAMI))

/** Surah pertama yang mufradatnya tuntas tetapi soal maknanya belum semua dijawab. */
export function pahamiBerikut(tuntas, pahami = {}) {
  return PAHAMI.find((s) => tuntas.includes(s.bagian) && s.langkah.some((l) => !(l.soal.id in pahami))) ?? null
}

function soalP2(soal, benih) {
  const pilihan = kocok([...soal.pilihan], acakBerbenih(`${benih}-${soal.id}`))
  return { jenis: 'P2', id: soal.id, judul: soal.tanya, arab: !!soal.arab, pilihan, benar: soal.pilihan[soal.benar], alasan: soal.alasan, kunci: [] }
}

/** Satu sesi: tiap bacaan (P1) langsung diikuti soalnya (P2). */
export const susunPahami = (s, benih = '') => s.langkah.flatMap((l) => [{ jenis: 'P1', judul: l.judul, bacaan: l, nama: s.nama, kunci: [] }, soalP2(l.soal, benih)])

/** Soal makna yang dulu salah dan sudah waktunya muncul lagi, untuk disisipkan di antara soal mufradat. */
export const pahamiJatuhTempo = (pahami = {}, hariIni, benih = '') =>
  Object.entries(pahami).filter(([id, j]) => j && j <= hariIni && SOAL.has(id)).map(([id]) => soalP2(SOAL.get(id), benih))
