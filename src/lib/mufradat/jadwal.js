// Penguasaan per kata dan target harian. Nilai [Asumsi] di satu tempat agar mudah diubah.
import { selisihHari, tambahHari } from '../waktu.js'
import { t } from '../../bahasa/index.js'

export const TINGKAT = [t('Baru'), t('Kenal'), t('Ingat'), t('Paham'), t('Mutqin')]
export const ATURAN_MUFRADAT = {
  jarakHari: [0, 1, 3, 7, 30], // jarak ulang menurut tingkat sesudah menjawab (indeks = tingkat)
  xpPelajaran: 10,
  xpSempurna: 5,               // bonus bila tanpa salah
  xpMurajaah: 10,
  target: { ringan: 10, rutin: 20, tekun: 30, intens: 50 },
  kataPerPelajaran: 4,
  soalContoh: 2,              // soal kata seakar di ayat lain per pelajaran [Asumsi]
  sisipan: { min: 4, maks: 6 }, // kata lama yang disisipkan di antara kata baru dalam satu sesi [Asumsi]
  maksMurajaah: 12,             // jatuh tempo sebanyak ini: sesi berisi kata lama saja, supaya tidak menumpuk [Asumsi]
  penempatan: { soal: 10, lulus: 8 }, // tes penempatan Al-Fatihah: lulus ≥ 8 dari 10 benar [Asumsi]
  xpPenempatan: 10,
}

/** Benar → naik satu tingkat (maks. Mutqin). Salah → turun satu (min. Kenal) dan diulang besok. */
export function tingkatSesudah(tingkat, benar) {
  return benar ? Math.min((tingkat ?? 0) + 1, TINGKAT.length - 1) : Math.max((tingkat ?? 0) - 1, 1)
}
export function jatuhTempo(tanggal, tingkatBaru, benar) {
  return tambahHari(tanggal, benar ? ATURAN_MUFRADAT.jarakHari[tingkatBaru] : 1)
}

/**
 * Tingkat dan jatuh tempo kata sesudah dijawab. Dipakai server dan perangkat agar hasilnya sama.
 * Benar sebelum jatuh tempo: tingkat dan jadwal tetap, supaya tingkat hanya naik bila kata diingat setelah jedanya.
 * Salah tetap menurunkan tingkat, kapan pun kata itu diulang.
 * @param {{t: number, j: string} | null} lama
 */
export function jadwalSesudah(lama, benar, tanggal) {
  if (lama && benar && lama.j > tanggal) return { t: lama.t, j: lama.j }
  const t = tingkatSesudah(lama?.t ?? 0, benar)
  return { t, j: jatuhTempo(tanggal, t, benar) }
}

/**
 * Kunci kata lama untuk satu sesi belajar: yang jatuh tempo dulu (terlama lewat), lalu yang paling lama tidak dijawab,
 * sehingga sesi berikutnya berganti kata. `kecuali` = kata yang sudah ada di pelajaran itu sendiri.
 */
export function pilihLama(kata, hariIni, maks, kecuali = []) {
  const banding = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
  const lewati = new Set(kecuali)
  const semua = Object.entries(kata).filter(([kunci]) => !lewati.has(kunci))
  const jatuh = semua.filter(([, v]) => v.j <= hariIni).sort((a, b) => banding(a[1].j, b[1].j))
  const belum = semua.filter(([, v]) => v.j > hariIni).sort((a, b) => banding(a[1].w ?? '', b[1].w ?? ''))
  return [...jatuh, ...belum].slice(0, maks).map(([kunci]) => kunci)
}

/** Berapa kata lama yang disisipkan di antara kata baru, menurut banyaknya kata yang jatuh tempo. */
export const jumlahSisipan = (jatuh) => Math.min(Math.max(jatuh, ATURAN_MUFRADAT.sisipan.min), ATURAN_MUFRADAT.sisipan.maks)

export function xpUntuk(jenis, adaSalah) {
  if (jenis === 'murajaah') return ATURAN_MUFRADAT.xpMurajaah
  if (jenis === 'penempatan') return ATURAN_MUFRADAT.xpPenempatan
  return ATURAN_MUFRADAT.xpPelajaran + (adaSalah ? 0 : ATURAN_MUFRADAT.xpSempurna)
}

/** Istiqamah: hari beruntun yang punya kegiatan, berakhir hari ini atau kemarin. */
export function istiqamah(tanggalKegiatan, hariIni) {
  const t = new Set(tanggalKegiatan)
  let mulai = t.has(hariIni) ? hariIni : tambahHari(hariIni, -1)
  let n = 0
  while (t.has(mulai)) { n++; mulai = tambahHari(mulai, -1) }
  return n
}

export const jatuhTempoHariIni = (kata, hariIni) => Object.values(kata).filter((k) => k.j && k.j <= hariIni)
export const hariSejak = selisihHari

/** Tes penempatan lulus? Dihitung per kata yang diuji (benar pada percobaan pertama). */
export function lulusPenempatan(kata) {
  const { soal, lulus } = ATURAN_MUFRADAT.penempatan
  return kata.length === soal && kata.filter((k) => k.benar).length >= lulus
}
