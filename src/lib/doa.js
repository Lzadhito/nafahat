import { t } from '../bahasa/index.js'

/**
 * Doa meminta ilmu; satu diambil acak setiap surat dibuka. Jangan diberi label "doa sebelum belajar".
 * Teks Qur'an persis dari public/tilawah/20.json dengan terjemahan Kemenag; hadisnya: Ibnu Majah 3843, Ibnu Hibban 82.
 * `lama`: berapa lama tampil sebelum pelajarannya terbuka sendiri.
 */
export const DOA = [
  { arab: 'رَّبِّ زِدۡنِي عِلۡمٗا', arti: () => t('“Ya Tuhanku, tambahkanlah ilmu kepadaku.”'), sumber: () => t('QS. Thaha: 114'), lama: 4000 },
  { arab: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَأَعُوذُ بِكَ مِنْ عِلْمٍ لَا يَنْفَعُ', arti: () => t('“Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, dan aku berlindung kepada-Mu dari ilmu yang tidak bermanfaat.”'), sumber: () => t('HR. Ibnu Majah no. 3843 dan Ibnu Hibban no. 82'), lama: 5500 },
  { arab: 'رَبِّ ٱشۡرَحۡ لِي صَدۡرِي وَيَسِّرۡ لِيٓ أَمۡرِي وَٱحۡلُلۡ عُقۡدَةٗ مِّن لِّسَانِي يَفۡقَهُواْ قَوۡلِي', arti: () => t('“Ya Tuhanku, lapangkanlah dadaku, dan mudahkanlah untukku urusanku, dan lepaskanlah kekakuan dari lidahku, agar mereka mengerti perkataanku.”'), sumber: () => t('QS. Thaha: 25–28'), lama: 6500 },
]
let terakhir = -1
/** Acak, tetapi tidak sama dengan yang baru saja tampil. */
export function doaAcak() {
  let i = Math.floor(Math.random() * (DOA.length - (terakhir < 0 ? 0 : 1)))
  if (terakhir >= 0 && i >= terakhir) i++
  terakhir = i
  return DOA[i]
}
