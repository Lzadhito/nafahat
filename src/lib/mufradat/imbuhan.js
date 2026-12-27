// Imbuhan (bagian yang menempel pada kata inti) dan artinya. Kode dibuat oleh scripts/buat-urai.mjs.
// Arti disusun dengan bantuan AI; daftarnya tertutup, jadi cukup diperiksa sekali.
import { t } from '../../bahasa/index.js'
import { kerangka } from './kata.js'

const AWALAN = {
  al: ['ال', 'penanda kata tertentu'],
  wa: ['وَ', 'dan'], wahal: ['وَ', 'sedangkan'], wasumpah: ['وَ', 'demi'],
  fa: ['فَ', 'maka'], bi: ['بِ', 'dengan'], li: ['لِ', 'bagi'], liagar: ['لِ', 'agar'], liperintah: ['لِ', 'hendaklah'],
  la: ['لَ', 'sungguh'], ka: ['كَ', 'seperti'], ta: ['تَ', 'demi'], a: ['أَ', 'apakah'], sa: ['سَ', 'akan'], ya: ['يَا', 'wahai'],
}
const AKHIRAN = {
  '1S': 'aku, -ku', '1P': 'kami', '2MS': 'engkau, -mu', '2FS': 'engkau, -mu (perempuan)', '2D': 'kalian berdua', '2MP': 'kalian', '2FP': 'kalian (perempuan)',
  '3MS': 'dia, -nya', '3FS': 'dia, -nya (perempuan)', '3D': 'mereka berdua', '3MP': 'mereka', '3FP': 'mereka (perempuan)', nun: 'sungguh',
}
export const KODE_IMBUHAN = [...Object.keys(AWALAN), ...Object.keys(AKHIRAN)]

/** Pelaku yang terkandung dalam bentuk kata kerja (tidak berupa huruf yang bisa dipisah). */
export const PELAKU = { '1S': 'aku', '1P': 'kami', '2MS': 'engkau', '2MP': 'kalian', '3MS': 'dia', '3FS': 'dia (perempuan)', '3MP': 'mereka', '3FP': 'mereka (perempuan)' }

/** Satu imbuhan → {ar, arti, kode}: `ar` bentuk belajar (akhiran diawali garis sambung). Akhiran ـتَ hanya pelaku, jadi tanpa "-mu". */
export function imbuhan(kode, ar) {
  if (AWALAN[kode]) return { kode, ar: AWALAN[kode][0], arti: t(AWALAN[kode][1]) }
  const huruf = kerangka(ar)
  const arti = huruf.startsWith('ت') ? AKHIRAN[kode].replace(/, -\S+/, '') : AKHIRAN[kode]
  return { kode: `${kode}:${huruf}`, ar: `ـ${ar}`, arti: t(arti) }
}
