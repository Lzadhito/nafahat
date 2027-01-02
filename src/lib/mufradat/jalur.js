// Jalur belajar mufradat: Al-Fatihah dulu, lalu Juz 30, 29, … 1 (bawaan). Metadata juz dan nama surah dari quran-meta (MIT).
import { getJuzMeta, getSurahMeta } from 'quran-meta/hafs'
import { getSurahName, surahNamesAr, surahNamesEn, surahNamesId } from 'quran-meta/i18n'
import { bahasa, t } from '../../bahasa/index.js'

const NAMA = bahasa === 'en' ? surahNamesEn : surahNamesId

export const namaSurah = (n) => getSurahName(n, NAMA)[0]
/** Nama surah dalam huruf Arab tanpa harakat. */
export const namaSurahArab = (n) => getSurahName(n, surahNamesAr)[1]
export const artiNamaSurah = (n) => getSurahName(n, NAMA)[1]
export const jumlahAyat = (n) => getSurahMeta(n).ayahCount

export const idBagian = (surah, dari, sampai) => `s${surah}a${dari}-${sampai}`
export function uraiBagian(id) {
  const m = /^s(\d{1,3})a(\d{1,3})-(\d{1,3})$/.exec(id ?? '')
  return m ? { surah: +m[1], dari: +m[2], sampai: +m[3] } : null
}

function bagian(surah, dari, sampai, juz) {
  const penuh = dari === 1 && sampai === jumlahAyat(surah)
  return { id: idBagian(surah, dari, sampai), surah, dari, sampai, juz, judul: namaSurah(surah), rentang: penuh ? null : t('ayat {dari}–{sampai}', { dari, sampai }) }
}

/** Bagian-bagian (surah atau potongan surah) di dalam satu juz, urut mushaf. */
export function bagianJuz(juz) {
  const { first: [s1, a1], last: [s2, a2] } = getJuzMeta(juz)
  const hasil = []
  for (let s = s1; s <= s2; s++) hasil.push(bagian(s, s === s1 ? a1 : 1, s === s2 ? a2 : jumlahAyat(s), juz))
  return hasil
}

export const AL_FATIHAH = bagian(1, 1, 7, 1)
export const URUTAN_JUZ = Array.from({ length: 30 }, (_, i) => 30 - i)

/** Jalur bawaan: Al-Fatihah, lalu juz 30 → 1 (Al-Fatihah tidak diulang di juz 1). */
export function jalurBawaan() {
  return [AL_FATIHAH, ...URUTAN_JUZ.flatMap((j) => bagianJuz(j).filter((b) => b.id !== AL_FATIHAH.id))]
}

let _jalur
const jalur = () => (_jalur ??= jalurBawaan())
export const cariBagian = (id) => jalur().find((b) => b.id === id) ?? null

/** Surah yang dibaca saat salat selain Al-Fatihah, selama orangnya belum memilih sendiri. */
export const SALAT_BAWAAN = [112, 103, 108, 113, 114]
const MAKS_SALAT = 40
/** Daftar surah salat yang sah (tanpa Al-Fatihah dan tanpa kembar), atau null bila isinya bukan daftar surah. */
export function bersihSalat(x) {
  if (!Array.isArray(x) || x.length > MAKS_SALAT || !x.every((n) => Number.isInteger(n) && n >= 1 && n <= 114)) return null
  return [...new Set(x)].filter((n) => n !== AL_FATIHAH.surah)
}
/** Surah salat menurut ringkasan progres. */
export const surahSalat = (r) => r?.salat ?? SALAT_BAWAAN
/** Bagian-bagian satu surah, urut ayat (surah panjang terbagi menurut juz). */
export const bagianSurah = (s) => jalur().filter((b) => b.surah === s).sort((a, b) => a.dari - b.dari)
/** Jalur satu orang: Al-Fatihah, surah salatnya, lalu sisa jalur bawaan. */
function jalurOrang(salat) {
  const dulu = [AL_FATIHAH, ...salat.flatMap(bagianSurah)]
  const ada = new Set(dulu.map((b) => b.id))
  return [...dulu, ...jalur().filter((b) => !ada.has(b.id))]
}

/** Bagian aktif: pilihan pengguna bila belum tuntas, selain itu bagian pertama di jalurnya yang belum tuntas. */
export function bagianAktif(tuntas, pilihan, salat = []) {
  const t = new Set(tuntas)
  if (pilihan && cariBagian(pilihan) && !t.has(pilihan)) return cariBagian(pilihan)
  return jalurOrang(salat).find((b) => !t.has(b.id)) ?? null
}

/** Bagian berikutnya sesudah `id` di jalurnya yang belum tuntas. */
export function bagianSesudah(id, tuntas, salat = []) {
  const t = new Set(tuntas)
  const j = jalurOrang(salat)
  const i = j.findIndex((b) => b.id === id)
  return j.slice(i + 1).find((b) => !t.has(b.id)) ?? null
}
