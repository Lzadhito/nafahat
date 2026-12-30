// "Pahami Surah": sesudah mufradat satu surah tuntas, murid membaca kutipan tafsir ringkas dan menjawab soal makna.
// Dipakai perangkat dan server. Sumber dan batas izin kutipan ada di data/mufradat/pahami.json.
import { terjemahkan } from '../../bahasa/index.js'
import DATA from '../../../data/mufradat/pahami.json' with { type: 'json' }
import { acakBerbenih, kocok } from './pelajaran.js'

export const MAKS_PAHAMI = 3 // soal makna jatuh tempo yang disisipkan dalam satu sesi mufradat [Asumsi]

export const PAHAMI = terjemahkan(DATA.surah)
const SOAL = new Map(PAHAMI.flatMap((s) => s.langkah.map((l) => [l.soal.id, l.soal])))
const NAMA = new Map(PAHAMI.flatMap((s) => s.langkah.map((l) => [l.soal.id, s.nama])))
const AYAT = new Map(PAHAMI.flatMap((s) => s.langkah.map((l) => { const a = l.ayat.find((x) => x.a === l.soal.ayat); return [l.soal.id, a && { ...a, nama: s.nama }] })))
export const soalPahamiAda = (id) => SOAL.has(id)
export const pahamiUntuk = (bagian) => PAHAMI.find((s) => s.bagian === bagian) ?? null

/** Surah pertama yang mufradatnya tuntas tetapi soal maknanya belum semua dijawab. */
export function pahamiBerikut(tuntas, pahami = {}) {
  return PAHAMI.find((s) => tuntas.includes(s.bagian) && s.langkah.some((l) => !(l.soal.id in pahami))) ?? null
}

/** `artiPilihan`: terjemahan tiap pilihan yang berupa ayat. `ayat`: ayat yang ditanyakan; terjemahannya memuat jawaban, jadi baru tampil sesudah diperiksa. */
function soalP2(soal, benih) {
  const pilihan = kocok([...soal.pilihan], acakBerbenih(`${benih}-${soal.id}`))
  return { jenis: 'P2', id: soal.id, judul: soal.tanya, arab: !!soal.arab, artiPilihan: soal.arti && Object.fromEntries(soal.pilihan.map((x, i) => [x, soal.arti[i]])), qsPilihan: soal.nomor && Object.fromEntries(soal.pilihan.map((x, i) => [x, { surah: NAMA.get(soal.id), a: soal.nomor[i] }])), ayat: AYAT.get(soal.id), pilihan, benar: soal.pilihan[soal.benar], alasan: soal.alasan, kunci: [] }
}

/** Satu sesi: tiap bacaan (P1) langsung diikuti soalnya (P2). */
export const susunPahami = (s, benih = '') => s.langkah.flatMap((l) => [{ jenis: 'P1', judul: l.judul, bacaan: l, nama: s.nama, kunci: [] }, soalP2(l.soal, benih)])

/** Soal makna yang jatuh tempo (terlama lewat dulu), untuk disisipkan di antara soal mufradat. Jadwalnya `jadwalSesudah`, sama dengan kata. */
export const pahamiJatuhTempo = (pahami = {}, hariIni, benih = '') =>
  Object.entries(pahami).filter(([id, v]) => v.j <= hariIni && SOAL.has(id)).sort((a, b) => (a[1].j < b[1].j ? -1 : a[1].j > b[1].j ? 1 : 0)).slice(0, MAKS_PAHAMI).map(([id]) => soalP2(SOAL.get(id), benih))
