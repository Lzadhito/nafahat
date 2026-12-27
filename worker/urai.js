// Menempelkan uraian kata (imbuhan + kata inti dan artinya) ke data surah saat dikirim; cache D1 tetap berisi data sumber apa adanya.
import INTI from '../data/mufradat/inti.json' with { type: 'json' }
import INTI_EN from '../data/mufradat/inti-en.json' with { type: 'json' }
import { LEMA, URAI } from './data/urai.js'

/** Teks uraian satu surah per ayat; kosong bila surah tidak ada. */
function ayatUrai(surah) {
  const i = URAI.indexOf(`\n${surah}\t`)
  return i < 0 ? [] : URAI.slice(i + 1, URAI.indexOf('\n', i + 1)).split('\t').slice(1)
}

/** Satu kata → [{k, ar}] untuk imbuhan, [{ar?, pelaku?, pasif?, lema?, dasar?, arti?, asal?}] untuk kata inti (tanpa `ar` = sama dengan katanya; `dasar` = bentuk yang dipelajari). */
const bacaKata = (isi, b) => isi.split('/').map((x) => {
  const [kode, ar, no] = x.split('=')
  if (kode[0] !== '*') return { k: kode, ar }
  const hasil = {}
  if (ar) hasil.ar = ar
  const pasif = kode.endsWith('!'), pelaku = kode.slice(1, pasif ? -1 : undefined)
  if (pelaku) hasil.pelaku = pelaku
  if (pasif) hasil.pasif = true
  if (no) {
    const lema = LEMA[parseInt(no, 36)], [arti, dasar = lema] = INTI.kata[lema]
    hasil.lema = lema; hasil.dasar = dasar; hasil.arti = arti
    if (b === 'en' && INTI_EN.kata[lema]) { hasil.arti = INTI_EN.kata[lema]; hasil.asal = arti }
  }
  return hasil
})

/** Uraian satu surah: [ayat][kata], keduanya mulai dari 0. Kata yang sama hanya dibaca sekali (hemat waktu CPU Worker di surah panjang). */
export function uraiSurah(surah, b) {
  const ada = new Map()
  const baca = (isi) => { let u = ada.get(isi); if (!u) ada.set(isi, u = bacaKata(isi, b)); return u }
  return ayatUrai(surah).map((x) => x.split(' ').map(baca))
}

/** Uraian satu kata; null bila tidak ada. */
export function uraiKata(surah, a, p, b) {
  const isi = ayatUrai(surah)[a - 1]?.split(' ')[p - 1]
  return isi ? bacaKata(isi, b) : null
}

/** Data surah dengan uraian `u` di tiap kata. */
export function tempelUrai(data, b) {
  const urai = uraiSurah(data.surah, b)
  return { ...data, ayat: data.ayat.map((ay) => ({ ...ay, kata: ay.kata.map((k) => { const u = urai[ay.a - 1]?.[k.p - 1]; return u ? { ...k, u } : k }) })) }
}
