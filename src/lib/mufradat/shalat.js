// "Memahami shalatku": Al-Fatihah lalu Al-Ikhlas sebagai satu jalan. Katanya memakai progres mufradat yang sudah ada;
// yang disimpan di sini hanya ayat yang sudah dibaca tanpa terjemahan dan kata yang dibawa ke shalat. Murni kecuali simpanannya.
import { AL_FATIHAH, cariBagian } from './jalur.js'
import { kocok, acakBerbenih } from './pelajaran.js'
import { rapiArti } from './kata.js'
import { satuanKata } from './urai.js'

export const BAGIAN_SHALAT = [AL_FATIHAH, cariBagian('s112a1-4')]

/** Kunci ayat untuk catatan "sudah dibaca tanpa terjemahan". */
export const idAyat = (surah, a) => `${surah}:${a}`

/** Ayat pertama yang semua katanya sudah menyala dan belum dibaca tanpa terjemahan; null bila belum ada. */
export function ayatSiap(data, keadaan, baca) {
  return data.ayat.find((ay) => !baca.includes(idAyat(data.surah, ay.a)) && ay.kata.some((k) => k.arti) && ay.kata.every((k) => !k.arti || keadaan.statusKata(ay.a, k) === 'selesai')) ?? null
}

/** Ubin arti (kata demi kata) untuk satu ayat: urutan benar dan urutan acak. */
export function susunArti(ayat, benih) {
  const benar = ayat.kata.filter((k) => k.arti).map((k) => k.arti)
  let ubin = kocok(benar, acakBerbenih(benih))
  // Acakan yang sudah urut tidak menguji apa pun.
  if (ubin.length > 1 && ubin.every((x, i) => x === benar[i])) ubin = [...ubin.slice(1), ubin[0]]
  return { benar, ubin }
}

/** Kunci satuan yang sudah dikenal dan jatuh tempo, di antara kata satu ayat-ayat bagian. */
export function jatuhTempoKata(data, surah, kata, hariIni) {
  const jatuh = new Set()
  for (const ay of data.ayat) for (const k of ay.kata) for (const s of satuanKata(surah, ay.a, k)) if (kata[s.kunci]?.j <= hariIni) jatuh.add(s.kunci)
  return jatuh
}

/** Kata masih redup sampai diingat lagi bila salah satu bagiannya jatuh tempo. */
export const perluDiingat = (surah, a, k, jatuh) => satuanKata(surah, a, k).some((s) => jatuh.has(s.kunci))

/** Pilihan jawaban untuk kata bawaan: arti yang benar dan dua arti lain yang berbeda, acak menurut benih. */
export function pilihanBawaan(bawa, artiLain, benih) {
  const acak = acakBerbenih(benih)
  const lain = [...new Map(artiLain.filter((a) => rapiArti(a) !== rapiArti(bawa.arti)).map((a) => [rapiArti(a), a])).values()]
  return kocok([bawa.arti, ...kocok(lain, acak).slice(0, 2)], acak)
}

const KOSONG = { baca: [], bawa: null, tawar: null }
export const bacaShalat = (id) => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(`nafahat-shalat-${id}`) || '{}') } } catch { return KOSONG } }
export const simpanShalat = (id, k) => { try { localStorage.setItem(`nafahat-shalat-${id}`, JSON.stringify(k)) } catch { /* penyimpanan ditutup: hanya selama layar terbuka */ } }

/** Sesudah progres tanpa akun dipindahkan ke akun `id` (`dipakai`) atau dilepas. */
export function lepasShalatTamu(id, dipakai) {
  if (dipakai) {
    const tamu = bacaShalat(''), k = bacaShalat(id)
    simpanShalat(id, { baca: [...new Set([...k.baca, ...tamu.baca])], bawa: tamu.bawa ?? k.bawa, tawar: null })
  }
  try { localStorage.removeItem('nafahat-shalat-') } catch { /* tidak ada yang tersimpan */ }
}

// Pelajaran yang dimulai dari jalan shalat kembali ke sana. Dipakai sekali.
let dariShalat = false
export const tandaiDariShalat = () => { dariShalat = true }
export const asalShalat = () => dariShalat
export const lupakanDariShalat = () => { dariShalat = false }
