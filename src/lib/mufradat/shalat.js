// "Salatku": surah yang dibaca orangnya saat salat, dan ayat mana yang sudah dipahaminya. Katanya memakai progres mufradat
// yang sudah ada; yang disimpan di sini hanya ayat yang sudah dibaca tanpa terjemahan dan surat surah yang sudah dibuka.
// Tidak pernah menanyakan atau mencatat salatnya. Murni kecuali simpanannya.
import { bagianSurah } from './jalur.js'
import { kocok, acakBerbenih, keadaanBagian } from './pelajaran.js'
import { satuanKata } from './urai.js'

/** Kunci ayat untuk catatan "sudah dibaca tanpa terjemahan". */
export const idAyat = (surah, a) => `${surah}:${a}`

/** Ayat dipahami bila semua katanya yang punya arti sudah menyala. */
const dipahami = (keadaan, ay) => ay.kata.some((k) => k.arti) && ay.kata.every((k) => !k.arti || keadaan.statusKata(ay.a, k) === 'selesai')

/** Keadaan satu surah utuh: kata yang menyala, nomor ayat yang dipahami, dan pelajaran berikutnya (null bila tidak ada). */
export function keadaanSurah(data, kata) {
  const { surah } = data
  const keadaan = keadaanBagian(data, { id: `s${surah}`, surah, dari: 1, sampai: Infinity }, kata)
  const paham = new Set(data.ayat.filter((ay) => dipahami(keadaan, ay)).map((ay) => ay.a))
  let berikut = null
  for (const b of bagianSurah(surah)) if ((berikut = keadaanBagian(data, b, kata).berikut)) break
  return { surah, data, paham, jumlah: data.ayat.length, tuntas: paham.size === data.ayat.length, berikut, statusKata: keadaan.statusKata }
}

/** Ayat pertama yang dipahami dan belum dibaca tanpa terjemahan; null bila belum ada. */
export const ayatSiap = (s, baca) => s.data.ayat.find((ay) => s.paham.has(ay.a) && !baca.includes(idAyat(s.surah, ay.a))) ?? null

/**
 * Yang berubah di surah salat sesudah satu pelajaran. `baru` = kunci kata yang baru dikenal. Ayat yang baru saja dipahami
 * seluruhnya lebih dulu, lalu ayat yang kata intinya baru dipelajari; paling banyak dua ayat.
 * `tuntas` = surah yang dengan pelajaran ini dipahami seluruhnya.
 */
export function sesudahPelajaran(daftar, kata, baru) {
  const kunci = new Set(baru)
  const dulu = Object.fromEntries(Object.entries(kata).filter(([k]) => !kunci.has(k)))
  const ayat = [], tuntas = []
  for (const data of kunci.size ? daftar : []) {
    const kini = keadaanSurah(data, kata), lama = keadaanSurah(data, dulu)
    if (kini.tuntas && !lama.tuntas) tuntas.push(data.surah)
    for (const ay of data.ayat) {
      const baruPaham = kini.paham.has(ay.a) && !lama.paham.has(ay.a)
      // Imbuhan (ال, وَ) ada di mana-mana, jadi tidak cukup untuk menampilkan ayatnya.
      const kena = ay.kata.filter((k) => satuanKata(data.surah, ay.a, k).some((s) => kunci.has(s.kunci) && !s.imbuhan)).map((k) => k.p)
      if (!baruPaham && !kena.length) continue
      const menyala = ay.kata.filter((k) => kini.statusKata(ay.a, k) === 'selesai').length / ay.kata.length
      ayat.push({ surah: data.surah, ay, paham: baruPaham, baru: new Set(kena), menyala, statusKata: kini.statusKata })
    }
  }
  return { tuntas, ayat: ayat.sort((a, b) => b.paham - a.paham || b.menyala - a.menyala).slice(0, 2) }
}

/** Ayat yang lebih panjang dari ini tidak disusun artinya kata demi kata, cukup dibaca lalu dicocokkan. */
export const MAKS_SUSUN = 12

/** Ubin arti (kata demi kata) untuk satu ayat: urutan benar dan urutan acak. */
export function susunArti(ayat, benih) {
  const benar = ayat.kata.filter((k) => k.arti).map((k) => k.arti)
  let ubin = kocok(benar, acakBerbenih(benih))
  // Acakan yang sudah urut tidak menguji apa pun.
  if (ubin.length > 1 && ubin.every((x, i) => x === benar[i])) ubin = [...ubin.slice(1), ubin[0]]
  return { benar, ubin }
}

/** Kunci satuan yang sudah dikenal dan jatuh tempo, di antara kata satu surah. */
export function jatuhTempoKata(data, kata, hariIni) {
  const jatuh = new Set()
  for (const ay of data.ayat) for (const k of ay.kata) for (const s of satuanKata(data.surah, ay.a, k)) if (kata[s.kunci]?.j <= hariIni) jatuh.add(s.kunci)
  return jatuh
}

/** Kata masih redup sampai diingat lagi bila salah satu bagiannya jatuh tempo. */
export const perluDiingat = (surah, a, k, jatuh) => satuanKata(surah, a, k).some((s) => jatuh.has(s.kunci))

/** Pilihan arti untuk ayat ke-`i` (mulai dari 0): yang benar dan dua arti ayat lain surah itu yang bunyinya berbeda. */
export function pilihanAyat(data, i, benih) {
  const acak = acakBerbenih(benih), benar = data.ayat[i].terjemah
  const lain = [...new Set(data.ayat.map((ay) => ay.terjemah))].filter((x) => x && x !== benar)
  return kocok([benar, ...kocok(lain, acak).slice(0, 2)], acak)
}

const KOSONG = { baca: [], surat: [] }
export const bacaShalat = (id) => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(`nafahat-shalat-${id}`) || '{}') } } catch { return KOSONG } }
export const simpanShalat = (id, k) => { try { localStorage.setItem(`nafahat-shalat-${id}`, JSON.stringify(k)) } catch { /* penyimpanan ditutup: hanya selama layar terbuka */ } }

/** Sesudah progres tanpa akun dipindahkan ke akun `id` (`dipakai`) atau dilepas. */
export function lepasShalatTamu(id, dipakai) {
  if (dipakai) {
    const tamu = bacaShalat(''), k = bacaShalat(id), gabung = (n) => [...new Set([...k[n], ...tamu[n]])]
    simpanShalat(id, { ...k, baca: gabung('baca'), surat: gabung('surat') })
  }
  try { localStorage.removeItem('nafahat-shalat-') } catch { /* tidak ada yang tersimpan */ }
}

// Pelajaran yang dimulai dari Salatku kembali ke sana. Dipakai sekali.
let dariShalat = false
export const tandaiDariShalat = () => { dariShalat = true }
export const asalShalat = () => dariShalat
export const lupakanDariShalat = () => { dariShalat = false }
