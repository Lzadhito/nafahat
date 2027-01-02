// Catatan quest di perangkat: yang dibawa, jadwal ingat lagi, dan surah pilihan untuk dua rakaat.
// Yang sudah dipahami disimpan bersama progres Tafsir ("p<surah>") dan Sirah ("m-<kisah>"), jadi ikut akun.
import { createSignal } from 'solid-js'
import { saya } from '../../api.js'
import { hariIni } from '../belajar.js'
import { jadwalSesudah } from '../mufradat/jadwal.js'

const kunci = () => `nafahat-quest-${saya()?.id ?? ''}`
const KOSONG = { bawa: {}, ulang: {}, rakaat: [112, 103] }
const baca = () => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(kunci()) || '{}') } } catch { return KOSONG } }

const [keadaan, setKeadaan] = createSignal(KOSONG)
export { keadaan }
/** Muat catatan perangkat. Isinya juga dikembalikan, karena sinyalnya baru terbaca sesudah diperbarui. */
export const muatQuest = () => { const k = baca(); setKeadaan(k); return k }
const simpan = (k) => { try { localStorage.setItem(kunci(), JSON.stringify(k)) } catch { /* penyimpanan penuh: tetap jalan */ } setKeadaan(k) }

/** Bawa satu hal hari ini. quest: 'tafsir' ({ s, a }) | 'sirah' ({ id }). */
export const bawa = (quest, isi) => { const k = baca(); simpan({ ...k, bawa: { ...k.bawa, [quest]: { ...isi, hari: hariIni() } } }) }
/** Dulu yang dibawa dari "Memahami shalatku" satu kata; kini ayat tempat katanya berada. `kata` = progres mufradat. */
export function pindahkanBawaKata(catatan, kata) {
  const { bawa: lama, tawar, ...sisa } = catatan
  if (!lama && tawar === undefined) return null
  const [s, a] = (kata[lama?.kunci]?.l ?? '').split(':').map(Number), k = baca()
  if ((s === 1 || s === 112) && !k.bawa.tafsir) simpan({ ...k, bawa: { ...k.bawa, tafsir: { s, a: a - 1, hari: lama.tanggal } } })
  return sisa
}
export const lepasBawa = (quest) => { const k = baca(), b = { ...k.bawa }; delete b[quest]; simpan({ ...k, bawa: b }) }
/** Jadwalkan lagi sesudah dipahami atau diingat. id: "p<surah>" atau "m-<kisah>". */
export function catatIngat(id, benar) {
  const k = baca()
  simpan({ ...k, ulang: { ...k.ulang, [id]: jadwalSesudah(k.ulang[id] ?? null, benar, hariIni()) } })
}
export const simpanRakaat = (rakaat) => simpan({ ...baca(), rakaat })

const KUNCI_TAMU = 'nafahat-quest-'
/** Sesudah progres tanpa akun dipindahkan (`dipakai`) atau dilepas. */
export function lepasQuestTamu(dipakai) {
  if (dipakai) {
    let tamu = null
    try { tamu = JSON.parse(localStorage.getItem(KUNCI_TAMU) || 'null') } catch { /* rusak: diabaikan */ }
    if (tamu) { const k = baca(); simpan({ ...k, bawa: { ...k.bawa, ...tamu.bawa }, ulang: { ...k.ulang, ...tamu.ulang }, rakaat: tamu.rakaat ?? k.rakaat }) }
  }
  localStorage.removeItem(KUNCI_TAMU)
}
