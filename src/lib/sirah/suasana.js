// Waktu yang disebut adegannya sendiri, untuk mewarnai gambar dan peta. Hanya ungkapan yang jelas menunjuk saat
// kejadiannya ("malam itu"), bukan hitungan hari ("lima belas malam"). Teksnya bisa Indonesia atau Inggris.
const WAKTU = [
  ['fajar', /\b(saat|waktu|menjelang) (subuh|fajar)\b|\bat (dawn|daybreak)\b/i],
  ['malam', /\b(pada|suatu) malam\b|\bmalam (itu|hari)\b|\b(at|that|one) night\b|\bby night\b/i],
  ['senja', /\b(sampai|saat|waktu|menjelang) (sore|senja|magrib)\b|\b(at dusk|in the evening|that evening)\b/i],
]
export const waktuAdegan = (teks) => WAKTU.find(([, pola]) => pola.test(teks ?? ''))?.[0] ?? null
