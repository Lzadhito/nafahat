// Teman: aturan dan kalimat yang dipakai Worker dan tampilan. Fungsi murni.
import { t } from '../bahasa/index.js'

export const MAKS_IKUTI = 100
export const MAKS_LAPOR = 3

/** Panjang paling banyak surat dengan tulisan sendiri. */
export const PANJANG_SURAT = 200

/** Kalimat siap pakai; yang disimpan kuncinya. */
export const BARIS_SURAT = {
  mudah: () => t('Semoga Allah mudahkan ilmu untukmu.'),
  ingat: () => t('Aku teringat kamu hari ini. Lanjut, yuk?'),
  sedikit: () => t('Sedikit saja cukup hari ini. Yang penting kembali.'),
  senang: () => t('Aku senang kita belajar bersama.'),
  waktu: () => t('Semoga Allah berkahi waktumu.'),
  paham: () => t('Semoga Allah beri kamu pemahaman yang baik.'),
  pelan: () => t('Pelan-pelan tidak apa-apa. Aku juga masih belajar.'),
  urusan: () => t('Semoga urusanmu pekan ini dimudahkan.'),
  barakallah: () => t('Baarakallaahu fiik. Terima kasih sudah menemaniku belajar.'),
  mulai: () => t('Tidak perlu mengejar yang terlewat. Mulai lagi dari hari ini.'),
  jaga: () => t('Semoga Allah jaga kamu dan keluargamu.'),
  doakan: () => t('Doakan aku juga, ya.'),
}

/** Doa dari Al-Qur'an yang memakai "kami", jadi temannya ikut di dalamnya. Persis dari public/tilawah dengan terjemahan Kemenag. */
export const DOA_TEMAN = [
  { arab: 'رَبَّنَا لَا تُزِغۡ قُلُوبَنَا بَعۡدَ إِذۡ هَدَيۡتَنَا وَهَبۡ لَنَا مِن لَّدُنكَ رَحۡمَةًۚ إِنَّكَ أَنتَ ٱلۡوَهَّابُ', arti: () => t('“Ya Tuhan kami, janganlah Engkau condongkan hati kami kepada kesesatan setelah Engkau berikan petunjuk kepada kami, dan karuniakanlah kepada kami rahmat dari sisi-Mu, sesungguhnya Engkau Maha Pemberi.”'), sumber: () => t('QS. Ali ‘Imran: 8'), surah: 3, ayat: 8 },
  { arab: 'رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحۡمَةٗ وَهَيِّئۡ لَنَا مِنۡ أَمۡرِنَا رَشَدٗا', arti: () => t('“Ya Tuhan kami. Berikanlah rahmat kepada kami dari sisi-Mu dan sempurnakanlah petunjuk yang lurus bagi kami dalam urusan kami.”'), sumber: () => t('QS. Al-Kahf: 10'), surah: 18, ayat: 10 },
  { arab: 'رَبَّنَآ ءَاتِنَا فِي ٱلدُّنۡيَا حَسَنَةٗ وَفِي ٱلۡأٓخِرَةِ حَسَنَةٗ وَقِنَا عَذَابَ ٱلنَّارِ', arti: () => t('“Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.”'), sumber: () => t('QS. Al-Baqarah: 201'), surah: 2, ayat: 201 },
]

export const namaDepan = (nama) => nama.trim().split(/\s+/)[0] ?? ''
