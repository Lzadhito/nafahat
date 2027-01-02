// Tujuan Sirah: satu tujuan dekat per bagian dan jarak ke sana. Dihitung dari kisah yang sudah disegel; tidak ada data baru.
import { t } from '../../bahasa/index.js'
import { BAGIAN, berikutnya, perjalanan } from './isi.js'

/** Tujuan di akhir tiap bagian, urut buku. Bahasa Indonesia adalah kuncinya; t() dipanggil saat dipakai, bukan saat modul dimuat. */
export const TUJUAN = [
  () => t('Sampai ke ambang kenabian'),
  () => t('Sampai ke Hijrah'),
  () => t('Sampai ke Hudaibiyah'),
  () => t('Sampai ke pembukaan Makkah'),
  () => t('Sampai ke hari-hari terakhir Nabi ﷺ'),
  () => t('Mengenal rumah tangga dan akhlak beliau'),
]

/** Kalimat hasil di surat terakhir tiap bagian. Bagian kelima sengaja tanpa perayaan. */
const HASIL = [
  () => t('Kamu sudah sampai ke ambang kenabian'),
  () => t('Kamu sudah sampai ke Hijrah'),
  () => t('Kamu sudah sampai ke Hudaibiyah'),
  () => t('Kamu sudah sampai ke pembukaan Makkah'),
  () => t('Bagian ini sudah selesai'),
  () => t('Kamu sudah mengenal rumah tangga dan akhlak beliau'),
]

export const tujuanBagian = (i) => TUJUAN[i]()
export const hasilBagian = (i) => HASIL[i]()

/** Kisah yang ada di sebuah bagian (perjalanan yang sudah berisi saja). */
const kisahBagian = (b) => b.perjalanan.filter((x) => x.id).flatMap((x) => perjalanan(x.id).daftar)

/** Ringkasan tiap bagian. Hanya id kisah yang dihitung; id `m-` dari "Sehari bersama sirah" diabaikan. */
export function bagianSirah(selesai) {
  const sudah = new Set(selesai)
  return BAGIAN.map((b, i) => {
    const kisah = kisahBagian(b)
    const dibaca = kisah.filter((k) => sudah.has(k.id)).length
    return { i, judul: b.judul, tujuan: tujuanBagian(i), perjalanan: b.perjalanan, kisah, total: kisah.length, dibaca, sisa: kisah.length - dibaca, usai: kisah.length > 0 && dibaca === kisah.length }
  })
}

/** Bagian tempat perjalanan `id` berada, atau -1. */
export const bagianDari = (id) => BAGIAN.findIndex((b) => b.perjalanan.some((x) => x.id === id))

/**
 * Posisi belajar sekarang: bagian yang memuat perjalanan berikutnya, jumlah kisah seluruh sirah yang sudah dibaca,
 * dan `kini` = null bila semua kisah sudah dibaca.
 */
export function kemajuan(selesai) {
  const bagian = bagianSirah(selesai)
  const berikut = berikutnya(selesai)
  const kini = berikut ? bagian[bagianDari(berikut.id)] ?? null : null
  return {
    bagian,
    kini,
    total: bagian.reduce((n, b) => n + b.total, 0),
    dibaca: bagian.reduce((n, b) => n + b.dibaca, 0),
  }
}

/** Bagian tempat perjalanan `perjalananId` jika kisah yang baru disegel melengkapinya; -1 bila tidak. */
export function bagianBaruTamat(perjalananId, sebelum, sesudah) {
  const i = bagianDari(perjalananId)
  if (i < 0) return -1
  return !bagianSirah(sebelum)[i].usai && bagianSirah(sesudah)[i].usai ? i : -1
}
