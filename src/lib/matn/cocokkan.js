// Mengisi lapis berharakat kata ayat dari mushaf dan menandai sisanya.
// Aturan: hanya status "cocok" yang mengisi lapis berharakat. Tidak ada tebakan.
import { gundul, pecahKalimat, pecahKata } from './kunci.js'
import { sejajarkan } from './sejajar.js'
import { uraiRujukan } from './turath.js'

/**
 * @typedef {'cocok'|'cocok-longgar'|'tidak-cocok'|'kosong-bukan-ayat'|'kosong-rujukan'} Status
 * @typedef {{gundul:string, sumber:string, berharakat:string|null, asal:'mushaf'|null, status:Status,
 *   usulan?:string|null, pembanding?:string|null, posisiMushaf?:string|null}} Kata
 */

/**
 * @param {ReturnType<import('./turath.js').bacaHalaman>['butir']} butir
 * @param {ReturnType<import('./mushaf.js').buatMushaf>} mushaf
 * @param {Record<string, number>} namaSurah
 */
export function cocokkanButir(butir, mushaf, namaSurah) {
  return butir.map((b) => {
    if (b.jenis === 'judul') {
      return { ...b, kata: pecahKalimat(b.teks).map((t) => kosong(t, 'kosong-bukan-ayat')) }
    }
    const bagian = b.bagian.map((bg) => {
      if (bg.jenis === 'kalimat') return { ...bg, kata: pecahKalimat(bg.teks).map((t) => kosong(t, 'kosong-bukan-ayat')) }
      const rujukan = uraiRujukan(bg.rujukanTeks, namaSurah)
      const { kata, galat } = cocokkanKutipan(pecahKata(bg.teks), rujukan, mushaf)
      return { ...bg, rujukan, ...(galat ? { galat } : {}), kata }
    })
    return { ...b, bagian }
  })
}

/**
 * Pasangkan kata-kata satu kutipan dengan ayat rujukan. Hanya status "cocok" yang mengisi lapis berharakat.
 * @param {string[]} kataMatn
 * @param {{surah:number, dari:number, sampai:number}|{galat:string}} rujukan
 * @returns {{kata: Kata[], galat?: string}}
 */
export function cocokkanKutipan(kataMatn, rujukan, mushaf) {
  const kataAyat = rujukan.galat ? null : mushaf.kata(rujukan.surah, rujukan.dari, rujukan.sampai)
  if (!kataAyat) {
    const galat = rujukan.galat ?? `Ayat ${rujukan.surah}:${rujukan.dari}-${rujukan.sampai} tidak ada di mushaf`
    return { galat, kata: kataMatn.map((t) => kosong(t, 'kosong-rujukan')) }
  }
  const hasil = sejajarkan(kataMatn, kataAyat)
  const kata = kataMatn.map((t, i) => {
    const h = hasil[i]
    const a = h.j != null ? kataAyat[h.j] : null
    const posisi = a ? `${a.surah}:${a.ayat}:${a.kata}` : null
    if (h.status === 'cocok') return { gundul: gundul(t), sumber: t, berharakat: a.teks, asal: 'mushaf', status: 'cocok', posisiMushaf: posisi }
    if (h.status === 'cocok-longgar') return { ...kosong(t, 'cocok-longgar'), usulan: a.teks, posisiMushaf: posisi }
    return { ...kosong(t, 'tidak-cocok'), pembanding: h.pembanding.map((j) => kataAyat[j].teks).join(' ') || null }
  })
  return { kata }
}

const kosong = (t, status) => ({ gundul: gundul(t), sumber: t, berharakat: null, asal: null, status })

/** Semua kata dalam urutan baca, dengan nomor/judulnya. */
export function semuaKata(hasil) {
  const daftar = []
  for (const b of hasil) {
    const letak = b.jenis === 'judul' ? 'Judul' : String(b.nomor)
    const kata = b.jenis === 'judul' ? b.kata : b.bagian.flatMap((bg) => bg.kata)
    kata.forEach((k) => daftar.push({ letak, ...k }))
  }
  return daftar
}

export function hitung(hasil) {
  const n = {}
  for (const k of semuaKata(hasil)) n[k.status] = (n[k.status] ?? 0) + 1
  return n
}
