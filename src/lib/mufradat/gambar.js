// Gambar kata: benda sehari-hari yang disebut sebuah kata inti, dengan gaya pemandangan Sirah dan Tafsir (perakitnya ../tilawah/adegan.js).
// Hanya kata yang bendanya bisa dilihat. Tanpa makhluk bernyawa, dan tanpa perkara gaib: kata seperti surga, neraka, atau Arasy sengaja tidak bergambar.
// Yang digambar adalah arti katanya, bukan peristiwa di ayatnya. Kunci = lema di data/mufradat/inti.json.
import { rakit } from '../tilawah/adegan.js'

const GAMBAR = {
  'صِراط': 'datarpagi | 0:matahari@200,1,70 ; 0:jalanjauh@200,1.05,186',
  'أَرْض': 'datarsiang | 0:gunung@110,0.5,140 ; 0:desa@256,0.75,154 ; 0:kurma@160,0.8,166 ; 0:semak@222,0.9,180',
  'جَبَل': 'datarsiang | 0:gunung@200,1.15,158 ; 0:batu@120,0.8 ; 0:batu@290,0.6,178',
  'أَوْتاد': 'datarpagi | 0:tenda@200,1.5,148 ; 0:pasak@146,1.35,176 ; 0:pasak@254,1.35,176',
  'لَيْل': 'datarmalam | 0:bulan@200,1.5,56 ; 0:rumah@200,1,162',
  'لِباس': 'dalam | 0:baju@200,1.35,168',
  'نَهار': 'datarsiang | 0:matahari@200,1.25,60 ; 0:rumah@200,1,162',
  'سَماء': 'datarsiang | 0:awan@200,1.6,66 ; 0:awan@90,1,96 ; 0:awan@310,1,104',
  'سِراج': 'datarmalam | 0:pelita@200,1.9,166',
  'مُعْصِرَة': 'datarsiang | 0:mendung@200,1.2,62 ; 0:hujan@200,1.2,92',
  'ماء': 'datarhijau | 0:tetes@200,1.25,168',
  'حَبّ': 'datarpagi | 0:biji@200,1.6,172',
  'نَبات': 'datarhijau | 0:tunas@150,1.7,170 ; 0:tunas@200,2.6,178 ; 0:tunas@252,1.7,170',
  'حَدائِق': 'datarhijau | 0:buahpohon@120,1.1,166 ; 0:pohon@200,1.35,172 ; 0:buahpohon@280,1.1,166 ; 0:semak@160 ; 0:semak@242',
  'عِنَب': 'datarhijau | 0:anggur@200,1.7,176',
  'كِتاب': 'dalam | 0:buku@200,1.35,166',
  'تُراب': 'datarpagi | 0:gundukan@200,1.6,172',
  'باب': 'dalam | 0:pintu@200,1.7,168',
}

// Pengecoh soal gambar tidak boleh ikut benar. Kata berpemandangan luas tidak ditanyakan lewat gambar, dan kata sekelompok tidak dipertemukan.
const LUAS = new Set(['أَرْض', 'سَماء', 'نَهار'])
const KELOMPOK = [['نَبات', 'حَدائِق', 'عِنَب'], ['مُعْصِرَة', 'ماء'], ['لَيْل', 'سِراج'], ['تُراب', 'جَبَل', 'حَبّ']]

/** Pemandangan surah: bendanya muncul satu per satu begitu katanya dikenal. */
const SURAH = {
  78: { latar: 'datarsiang', isi: [
    ['جَبَل', 'gunung@88,0.85,144'], ['سِراج', 'matahari@340,0.85,46'], ['مُعْصِرَة', 'mendung@206,0.75,34 ; 0:hujan@206,0.75,52'], ['أَرْض', 'desa@322,0.8,150'],
    ['ماء', 'tetes@206,0.5,150'], ['نَبات', 'ladang@92,0.7,180'], ['حَدائِق', 'buahpohon@262,0.8,164'], ['عِنَب', 'anggur@346,0.65,184'],
  ] },
}

const svg = (spek) => `<svg class="sirah-warna" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rakit(spek)}</svg>`
const lemaDari = (kunci) => (kunci?.startsWith('inti|') ? kunci.slice(5) : null)

/** SVG satu kata menurut kuncinya ("inti|lema"), atau null bila katanya tidak bergambar. */
export const gambarKata = (kunci) => { const s = GAMBAR[lemaDari(kunci)]; return s ? svg(s) : null }
export const KATA_BERGAMBAR = Object.keys(GAMBAR).map((lema) => `inti|${lema}`)

/** Kunci kata bergambar yang boleh menjadi pengecoh untuk `kunci`; kosong bila kata itu tidak cocok ditanyakan lewat gambar. */
export function calonPengecohGambar(kunci) {
  const lema = lemaDari(kunci)
  if (!GAMBAR[lema] || LUAS.has(lema)) return []
  const sekelompok = KELOMPOK.find((k) => k.includes(lema)) ?? [lema]
  return Object.keys(GAMBAR).filter((x) => !LUAS.has(x) && !sekelompok.includes(x)).map((x) => `inti|${x}`)
}

/** Pemandangan surah menurut kata yang sudah dikenal: {svg, tampil, jumlah}, atau null bila surahnya belum bergambar. */
export function gambarSurah(surah, kata) {
  const s = SURAH[surah]
  if (!s) return null
  const kenal = s.isi.filter(([lema]) => `inti|${lema}` in kata)
  return { svg: svg(`${s.latar} | ${kenal.map(([, b]) => `0:${b}`).join(' ; ')}`), tampil: kenal.length, jumlah: s.isi.length }
}
