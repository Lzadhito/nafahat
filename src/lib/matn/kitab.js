// Menyiapkan seluruh kitab dari halaman-halaman turath.io, di luar Worker (skrip isi-matn).
// Aturan sama dengan impor lewat layar admin: harakat hanya dari mushaf, tidak ada tebakan.
import { cocokkanKutipan } from './cocokkan.js'
import { kunciKetat } from './kunci.js'
import { bacaRujukanTulis, imporArtikel } from './impor.js'
import { bacaHalaman, terpotong } from './turath.js'

/**
 * Kelompokkan halaman web menjadi halaman setoran: satu per halaman cetak, kecuali kalimat/kutipan yang
 * terpotong pergantian halaman, yang digabung. Halaman yang hanya berisi judul (daftar isi bab dari
 * muhaqqiq) dilewati.
 * @param {{isi:string, halamanCetak:number|null, halamanWeb:number}[]} artikel berurutan
 */
export function kelompokkan(artikel) {
  const grup = [], dilewati = []
  let kini = [], nomorSebelum = null, nomorAkhir = null
  artikel.forEach((a, i) => {
    if (a.halamanCetak == null) return
    if (!kini.length) nomorSebelum = nomorAkhir
    kini.push(a)
    const berikut = artikel[i + 1]
    if (berikut && terpotong(a.isi, berikut.isi)) return
    const { butir } = bacaHalaman(kini, { nomorSebelum })
    if (butir.every((b) => b.jenis === 'judul')) dilewati.push(...kini)
    else grup.push({ artikel: kini, nomorSebelum })
    nomorAkhir = butir.findLast((b) => b.nomor != null)?.nomor ?? nomorAkhir
    kini = []
  })
  return { grup, dilewati }
}

/**
 * Kutipan yang tidak diberi rujukan oleh penyunting dicari utuh (kunci ketat, berurutan, dalam satu surah).
 * Harakat hanya dipakai bila SEMUA tempat kemunculannya berharakat sama; rujukan hanya bila tempatnya satu.
 */
export function buatPencari(mushaf, jumlahAyat) {
  const surah = jumlahAyat.map((n, i) => mushaf.kata(i + 1, 1, n))
  const kunci = surah.map((k) => k.map((x) => kunciKetat(x.teks)))
  return (kataMatn) => {
    const cari = kataMatn.map(kunciKetat)
    const tempat = []
    kunci.forEach((k, s) => {
      for (let i = 0; i + cari.length <= k.length; i++) if (cari.every((c, n) => c === k[i + n])) tempat.push(surah[s].slice(i, i + cari.length))
    })
    if (!tempat.length || new Set(tempat.map((t) => t.map((x) => x.teks).join(' '))).size > 1) return null
    return { kata: tempat[0], tunggal: tempat.length === 1 }
  }
}

const AMBANG_SELA = 0.9

/** Isi kutipan tanpa rujukan: dari pencarian utuh, atau dari rujukan kutipan berikutnya di nomor yang sama. */
function isiTanpaRujukan(baris, cari, mushaf) {
  const grup = [...Map.groupBy(baris.filter((k) => k.jenis === 'kutipan'), (k) => `${k.butir}-${k.bagian}`).values()]
  grup.forEach((kata, i) => {
    if (kata[0].rujukan_teks) return
    const h = cari(kata.map((k) => k.gundul))
    if (h) {
      const awal = h.kata[0], akhir = h.kata.at(-1)
      kata.forEach((k, n) => {
        const a = h.kata[n]
        Object.assign(k, { berharakat: a.teks, asal: 'mushaf', status: 'cocok', disetujui: 1, galat: null })
        if (h.tunggal) Object.assign(k, { posisi_mushaf: `${a.surah}:${a.ayat}:${a.kata}`, rujukan: `${awal.surah}:${awal.ayat}${akhir.ayat !== awal.ayat ? `-${akhir.ayat}` : ''}` })
      })
      return
    }
    // Satu ayat yang disela penjelasan penulis ("﴿…﴾ - أي: … - ﴿…﴾ [rujukan]"): rujukannya ada di potongan berikut.
    const berikut = grup[i + 1]?.[0]
    if (berikut?.butir !== kata[0].butir || !berikut.rujukan) return
    const hasil = cocokkanKutipan(kata.map((k) => k.gundul), bacaRujukanTulis(berikut.rujukan), mushaf).kata
    if (hasil.filter((x) => x.status === 'cocok').length < AMBANG_SELA * kata.length) return
    kata.forEach((k, n) => {
      const x = hasil[n]
      Object.assign(k, { berharakat: x.berharakat, asal: x.asal, status: x.status, usulan: x.usulan ?? null, pembanding: x.pembanding ?? null, posisi_mushaf: x.posisiMushaf ?? null, disetujui: x.asal === 'mushaf' ? 1 : 0, galat: null, rujukan: berikut.rujukan })
    })
  })
}

/** @returns {{halaman: {web:number[], cetak:number[], teks:string, baris:object[]}[], dilewati:number[]}} */
export function siapkanKitab(artikel, mushaf, jumlahAyat, namaSurah) {
  const { grup, dilewati } = kelompokkan(artikel)
  const cari = buatPencari(mushaf, jumlahAyat)
  const halaman = grup.map(({ artikel: a, nomorSebelum }) => {
    const { baris } = imporArtikel(a, mushaf, namaSurah, { nomorSebelum })
    isiTanpaRujukan(baris, cari, mushaf)
    // Teks untuk sidik: persis yang akan disimpan (huruf, letak, harakat mushaf).
    const teks = baris.map((k) => [k.letak, k.jenis, k.rujukan ?? '', k.gundul, k.berharakat ?? ''].join('|')).join('\n')
    return { web: a.map((x) => x.halamanWeb), cetak: a.map((x) => x.halamanCetak), teks, baris }
  })
  return { halaman, dilewati: dilewati.map((a) => a.halamanCetak) }
}
