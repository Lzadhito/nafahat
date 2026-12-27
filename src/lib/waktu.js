// Tanggal dan jam menurut zona waktu orang. Dipakai Worker dan tampilan.
import { lokal } from '../bahasa/index.js'

const bagian = (tanggal, zona) => {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  return Object.fromEntries(f.formatToParts(tanggal).map((p) => [p.type, p.value]))
}

/** 'YYYY-MM-DD' pada zona itu. */
export function tanggalLokal(waktu, zona) {
  const p = bagian(new Date(waktu), zona)
  return `${p.year}-${p.month}-${p.day}`
}
/** 'HH:MM' pada zona itu. */
export function jamLokal(waktu, zona) {
  const p = bagian(new Date(waktu), zona)
  return `${p.hour}:${p.minute}`
}
/** Tambah n hari pada tanggal 'YYYY-MM-DD' (kalender, tanpa zona). */
export function tambahHari(tanggal, n) {
  const d = new Date(`${tanggal}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** Selisih hari (b - a) antara dua tanggal 'YYYY-MM-DD'. */
export const selisihHari = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)

/** Kamis awal pekan (tanggal kalender) yang memuat tanggal itu. Pekan berjalan Kamis sampai Rabu. */
export function kamisPekan(tanggal) {
  const hari = new Date(`${tanggal}T00:00:00Z`).getUTCDay() // 0=Min .. 4=Kam
  return tambahHari(tanggal, -((hari - 4 + 7) % 7))
}

/** Instan UTC (ISO) untuk tanggal + jam lokal pada zona tetap tanpa DST (dipakai WIB UTC+7). */
export function instanDariLokal(tanggal, jam, offsetJam) {
  const [h, m] = jam.split(':').map(Number)
  return new Date(Date.parse(`${tanggal}T00:00:00Z`) + ((h - offsetJam) * 60 + m) * 60000).toISOString()
}

/** Batas setor bawaan [Asumsi]: Jumat 23.59 WIB sesudah Kamis pekan itu. */
export const batasBawaan = (kamis) => instanDariLokal(tambahHari(kamis, 1), '23:59', 7)

export const ZONA_WIB = 'Asia/Jakarta'

/** Tampilan instan dalam jam lokal zona itu, mis. "Sab, 19 Des, 01.59 (KST)". */
export function tampilLokal(waktu, zona) {
  const f = new Intl.DateTimeFormat(lokal, { timeZone: zona, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short', hourCycle: 'h23' })
  return f.format(new Date(waktu))
}
