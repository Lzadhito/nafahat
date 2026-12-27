// Isi Sirah: kerangka 30 perjalanan dan surat-surat Hijrah, dengan rujukannya.
import HIJRAH from '../../../data/sirah/hijrah.json' with { type: 'json' }
import KERANGKA from '../../../data/sirah/perjalanan.json' with { type: 'json' }

export const BUKU = KERANGKA.buku
export const BAGIAN = KERANGKA.bagian
export const SURAT = HIJRAH.surat

export const JENIS = { q: 'Al-Quran', s: 'Hadis sahih', k: 'Kitab sirah', d: 'Diperselisihkan' }

/** Rujukan satu adegan sebagai tautan: ayat, hadis, lalu halaman buku. */
export function rujukan(a) {
  const r = []
  if (a.ayat) r.push({ t: `${a.ayat.potongan ? 'Potongan ' : ''}${a.ayat.nama} ayat ${a.ayat.ayat}`, u: `https://quran.com/${a.ayat.surah}/${a.ayat.ayat}` })
  if (a.hadis) r.push({ t: `al-Bukhari ${a.hadis}`, u: `https://sunnah.com/bukhari:${a.hadis}` })
  if (a.hlm) r.push({ t: `Ar-Rahiq hlm. ${a.hlm}${a.sampai ? `–${a.sampai}` : ''}`, u: `${BUKU.tautan}?page=${a.hlm - HIJRAH.geser_halaman}` })
  return r
}

/** Banyaknya surat yang selesai berurutan dari awal; surat berikutnya itulah yang terbuka. */
export const jumlahUrut = (selesai) => { let n = 0; while (n < SURAT.length && selesai.includes(SURAT[n].id)) n++; return n }
