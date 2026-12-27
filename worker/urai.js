// Menempelkan uraian kata (imbuhan + kata inti) ke data surah saat dikirim; cache D1 tetap berisi data sumber apa adanya.
import { URAI } from './data/urai.js'

/** Uraian satu surah: Map "ayat:kata" → [{k, ar}] untuk imbuhan, [{ar, pelaku?, lema?}] untuk kata inti. */
export function uraiSurah(surah) {
  const i = URAI.indexOf(`\n${surah}\t`)
  if (i < 0) return new Map()
  const [, ...daftar] = URAI.slice(i + 1, URAI.indexOf('\n', i + 1)).split('\t')
  return new Map(daftar.map((x) => {
    const [lokasi, isi] = x.split(' ')
    return [lokasi, isi.split('/').map((b) => {
      const [kode, ar, lema] = b.split('=')
      return kode.startsWith('*') ? { ar, ...(kode.length > 1 && { pelaku: kode.slice(1) }), ...(lema && { lema }) } : { k: kode, ar }
    })]
  }))
}

export function tempelUrai(data) {
  const urai = uraiSurah(data.surah)
  return { ...data, ayat: data.ayat.map((ay) => ({ ...ay, kata: ay.kata.map((k) => { const u = urai.get(`${ay.a}:${k.p}`); return u ? { ...k, u } : k }) })) }
}
