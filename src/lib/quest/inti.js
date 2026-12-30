// Aturan bersama dua quest ("Memahami surah salatku" dan "Sehari bersama sirah"). Tanpa skor; yang dibawa ditanyakan
// lagi pada hari berikutnya, dan yang sudah lama tidak diingat meredup sampai disegarkan (1, 3, 7, 30 hari).

/** Yang dibawa ditanyakan mulai hari sesudah dipilih. */
export const tanyaBawa = (bawa, hariIni) => Boolean(bawa && bawa.hari < hariIni)
/** Sudah jatuh tempo diingat lagi. Yang belum punya jadwal (perangkat baru) tidak diredupkan. */
export const meredup = (jadwal, hariIni) => Boolean(jadwal && jadwal.j <= hariIni)

/** Urutan acak (Fisher–Yates) tanpa mengubah aslinya. */
export function acak(daftar, r = Math.random) {
  const a = [...daftar]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** `benar` dan dua pengecoh dari `calon`, teracak. */
export const tigaPilihan = (benar, calon, r) => acak([benar, ...acak(calon.filter((x) => x !== benar), r).slice(0, 2)], r)
