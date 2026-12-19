// Penguasaan per kata dan target harian. Nilai [Asumsi] di satu tempat agar mudah diubah.
import { selisihHari, tambahHari } from '../waktu.js'

export const TINGKAT = ['Baru', 'Kenal', 'Ingat', 'Paham', 'Mutqin']
export const ATURAN_MUFRADAT = {
  jarakHari: [0, 1, 3, 7, 30], // jarak ulang menurut tingkat sesudah menjawab (indeks = tingkat)
  xpPelajaran: 10,
  xpSempurna: 5,               // bonus bila tanpa salah
  xpMurajaah: 10,
  target: { ringan: 10, rutin: 20, tekun: 30, intens: 50 },
  kataPerPelajaran: 4,
  maksMurajaah: 12,
}

/** Benar → naik satu tingkat (maks. Mutqin). Salah → turun satu (min. Kenal) dan diulang besok. */
export function tingkatSesudah(tingkat, benar) {
  return benar ? Math.min((tingkat ?? 0) + 1, TINGKAT.length - 1) : Math.max((tingkat ?? 0) - 1, 1)
}
export function jatuhTempo(tanggal, tingkatBaru, benar) {
  return tambahHari(tanggal, benar ? ATURAN_MUFRADAT.jarakHari[tingkatBaru] : 1)
}

export function xpUntuk(jenis, adaSalah) {
  if (jenis === 'murajaah') return ATURAN_MUFRADAT.xpMurajaah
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
