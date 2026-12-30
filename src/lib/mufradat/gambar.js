// Foto kata: benda atau pemandangan yang disebut sebuah kata inti. Hanya kata yang bendanya bisa dilihat, tanpa manusia dan hewan,
// dan tanpa perkara gaib: kata seperti surga, neraka, atau Arasy sengaja tidak bergambar. Yang ditampilkan adalah arti katanya, bukan peristiwa di ayatnya.
// Kunci = lema di data/mufradat/inti.json; kata searti boleh memakai foto yang sama. Sudah diisi untuk Al-Fatihah dan Juz 30.
// Semua foto berlisensi CC BY 2.0 (Flickr lewat Open Images), dipotong dan diperkecil; pemotretnya di foto.json dan di layar Sumber.
import FOTO from '../../../data/mufradat/foto.json' with { type: 'json' }
import { satuanKata } from './urai.js'

export const LISENSI_FOTO = 'CC BY 2.0'
const lemaDari = (kunci) => (kunci?.startsWith('inti|') ? kunci.slice(5) : null)
const foto = (lema) => FOTO[lema] && { ...FOTO[lema], src: `/kata/${FOTO[lema].berkas}.webp` }

/** Foto satu kata menurut kuncinya ("inti|lema"): {src, judul, oleh, url}, atau null bila katanya tidak bergambar. */
export const gambarKata = (kunci) => foto(lemaDari(kunci)) ?? null

/** Semua foto yang dipakai, sekali per berkas, untuk daftar atribusi. */
export const daftarFoto = () => [...new Map(Object.keys(FOTO).map((lema) => [FOTO[lema].berkas, foto(lema)])).values()]

// Pengecoh soal gambar tidak boleh ikut benar. Foto berpemandangan luas tidak ditanyakan, dan foto sekelompok tidak dipertemukan.
const LUAS = new Set(['bumi', 'langit', 'siang', 'ufuk', 'pagi', 'kota'])
const KELOMPOK = [
  ['matahari', 'fajar', 'pagi', 'senja', 'ufuk', 'langit', 'siang', 'awan-hujan'],
  ['malam', 'bulan', 'bintang', 'pelita', 'fajar', 'senja'],
  ['air', 'awan-hujan', 'laut', 'sungai', 'salju'],
  ['tumbuhan', 'kebun', 'anggur', 'biji', 'rumput', 'zaitun', 'kurma', 'buah', 'tin', 'sayur'],
  ['roti', 'buah', 'sayur', 'biji', 'tin', 'zaitun', 'anggur'],
  ['gunung', 'tanah', 'jalan', 'lembah', 'bumi', 'batu', 'kerikil', 'gurun'],
  ['tali', 'sabut', 'wol', 'pakaian'],
  ['kitab', 'lembaran'],
  ['rumah', 'kota', 'pintu'],
]

/** Kunci kata bergambar yang boleh menjadi pengecoh untuk `kunci`, satu per foto; kosong bila kata itu tidak cocok ditanyakan lewat gambar. */
export function calonPengecohGambar(kunci) {
  const berkas = FOTO[lemaDari(kunci)]?.berkas
  if (!berkas || LUAS.has(berkas)) return []
  const serupa = new Set([berkas, ...KELOMPOK.filter((k) => k.includes(berkas)).flat()])
  const satuPerFoto = new Map(Object.entries(FOTO).map(([lema, f]) => [f.berkas, lema]))
  return [...satuPerFoto].filter(([b]) => !LUAS.has(b) && !serupa.has(b)).map(([, lema]) => `inti|${lema}`)
}

/**
 * Susunan foto satu bagian, urut kemunculan katanya: tiap foto terbuka begitu salah satu katanya dikenal.
 * `statusKata` dari keadaanBagian. Kosong bila bagiannya tidak punya kata bergambar.
 */
export function fotoBagian(data, bagian, kata, statusKata) {
  const hasil = new Map()
  for (const ay of data.ayat) {
    if (ay.a < bagian.dari || ay.a > bagian.sampai) continue
    for (const k of ay.kata) for (const s of satuanKata(data.surah, ay.a, k)) {
      const f = gambarKata(s.kunci)
      if (!f) continue
      const kenal = s.kunci in kata || statusKata(ay.a, k) === 'selesai'
      hasil.set(f.berkas, { ...f, kenal: kenal || !!hasil.get(f.berkas)?.kenal })
    }
  }
  return [...hasil.values()]
}
