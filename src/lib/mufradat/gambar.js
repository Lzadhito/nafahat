// Foto kata: benda atau pemandangan yang disebut sebuah kata inti. Hanya kata yang bendanya bisa dilihat, tanpa manusia dan hewan,
// dan tanpa perkara gaib: kata seperti surga, neraka, atau Arasy sengaja tidak bergambar. Yang ditampilkan adalah arti katanya, bukan peristiwa di ayatnya.
// Kunci = lema di data/mufradat/inti.json. Semua foto berlisensi CC BY 2.0 (Flickr lewat Open Images), dipotong dan diperkecil; pemotretnya di foto.json.
import FOTO from '../../../data/mufradat/foto.json' with { type: 'json' }

const lemaDari = (kunci) => (kunci?.startsWith('inti|') ? kunci.slice(5) : null)
const foto = (lema) => FOTO[lema] && { ...FOTO[lema], src: `/kata/${FOTO[lema].berkas}.webp` }

/** Foto satu kata menurut kuncinya ("inti|lema"): {src, judul, oleh, url}, atau null bila katanya tidak bergambar. */
export const gambarKata = (kunci) => foto(lemaDari(kunci)) ?? null

// Pengecoh soal gambar tidak boleh ikut benar. Kata berpemandangan luas tidak ditanyakan lewat gambar, dan kata sekelompok tidak dipertemukan.
const LUAS = new Set(['أَرْض', 'سَماء', 'نَهار'])
const KELOMPOK = [['نَبات', 'حَدائِق', 'عِنَب', 'حَبّ'], ['مُعْصِرَة', 'ماء'], ['لَيْل', 'سِراج'], ['تُراب', 'جَبَل', 'صِراط']]

/** Kunci kata bergambar yang boleh menjadi pengecoh untuk `kunci`; kosong bila kata itu tidak cocok ditanyakan lewat gambar. */
export function calonPengecohGambar(kunci) {
  const lema = lemaDari(kunci)
  if (!FOTO[lema] || LUAS.has(lema)) return []
  const sekelompok = KELOMPOK.find((k) => k.includes(lema)) ?? [lema]
  return Object.keys(FOTO).filter((x) => !LUAS.has(x) && !sekelompok.includes(x)).map((x) => `inti|${x}`)
}

const SURAH = { 78: ['أَرْض', 'جَبَل', 'لَيْل', 'نَهار', 'سَماء', 'سِراج', 'مُعْصِرَة', 'ماء', 'حَبّ', 'نَبات'] }

/** Susunan foto surah: tiap foto terbuka begitu katanya dikenal. Null bila surahnya belum bergambar. */
export const fotoSurah = (surah, kata) => SURAH[surah]?.map((lema) => ({ ...foto(lema), kenal: `inti|${lema}` in kata })) ?? null
