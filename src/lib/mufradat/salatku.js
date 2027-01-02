// Memuat surah salat orangnya: data kata tiap surah, atau ayatnya saja bila data katanya sedang tidak bisa diambil.
import { bahasa } from '../../bahasa/index.js'
import { muatSurah as muatTafsir } from '../tilawah/toko.js'
import { AL_FATIHAH, surahSalat } from './jalur.js'
import { muatSurah, ringkasan } from './toko.js'

export const daftarSalat = () => [AL_FATIHAH.surah, ...surahSalat(ringkasan())]

/** Ayat tanpa arti per kata, supaya bacaan dan artinya tetap tampil. `polos`: pemahamannya tidak bisa dihitung. */
const tanpaKata = async (s) => ({ surah: s, polos: true, ayat: (await muatTafsir(s)).ayat.map(([ar, terjemah], i) => ({ a: i + 1, terjemah, kata: [{ p: 1, ar }] })) })

/** Data satu surah; null bila sama sekali tidak bisa dimuat. */
export const muatSurahSalat = (s) => muatSurah(s).catch(() => tanpaKata(s)).catch(() => null)
/** Semua surah salat menurut urutannya: [{ s, data }]. */
export const muatSalat = (daftar = daftarSalat()) => Promise.all(daftar.map(async (s) => ({ s, data: await muatSurahSalat(s) })))

/** Makna satu ayat menurut Al-Mukhtashar; kosong bila tidak bisa dimuat. Hanya ada dalam bahasa Indonesia. */
export const maknaAyat = (s, a) => muatTafsir(s).then((d) => d.ayat[a - 1]?.[2] ?? '', () => '')
export const maknaIndonesia = bahasa !== 'id'
