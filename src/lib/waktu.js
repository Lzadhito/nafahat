// Tanggal menurut zona waktu orang. Dipakai Worker dan tampilan.

const bagian = (tanggal, zona) => {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' })
  return Object.fromEntries(f.formatToParts(tanggal).map((p) => [p.type, p.value]))
}

/** 'YYYY-MM-DD' pada zona itu. */
export function tanggalLokal(waktu, zona) {
  const p = bagian(new Date(waktu), zona)
  return `${p.year}-${p.month}-${p.day}`
}
/** Tambah n hari pada tanggal 'YYYY-MM-DD' (kalender, tanpa zona). */
export function tambahHari(tanggal, n) {
  const d = new Date(`${tanggal}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** Selisih hari (b - a) antara dua tanggal 'YYYY-MM-DD'. */
export const selisihHari = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)
/** Senin pada pekan `tanggal`. */
export const senin = (tanggal) => tambahHari(tanggal, -((new Date(`${tanggal}T00:00:00Z`).getUTCDay() + 6) % 7))
/** Senin sampai Minggu pada pekan `tanggal`. */
export const pekan = (tanggal) => Array.from({ length: 7 }, (_, i) => tambahHari(senin(tanggal), i))
