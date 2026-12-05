// Pemuat data Qur'an per surah. Memakai import.meta.glob (Vite dan Vitest), jadi tiap surah menjadi
// berkas terpisah yang baru diunduh saat dibuka. Tidak dipakai skrip Node biasa; repo menerimanya sebagai argumen.
const berkas = import.meta.glob('../../data/quran/surah/*.json', { import: 'default' });

export function muatSurah(nomor) {
  const muat = berkas[`../../data/quran/surah/${String(nomor).padStart(3, '0')}.json`];
  if (!muat) throw new Error(`Surah ${nomor} tidak ada`);
  return muat();
}
