// Teks Arab. Teks berharakat dari data/quran/ dipakai apa adanya; bentuk tanpa harakat dibuat di sini.

// Tanda yang dibuang: harakat dan syaddah (U+064B–U+065F), alif khanjariyah (U+0670), tanda baca Qur'an
// (U+06D6–U+06ED), dan tatwil (U+0640, hanya pembawa tanda, bukan huruf). Huruf tidak diubah.
const TANDA = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export const tanpaHarakat = (teks) => teks.replace(TANDA, '');
