// Dari halaman turath.io ke baris kata untuk database. Pembaca turath dan pencocokan dipakai ulang dari fase 0.
// Dari teks turath hanya bentuk GUNDUL yang disimpan. Harakat edisi turath untuk teks bukan ayat sengaja tidak
// dipakai (menunggu persetujuan ustadz); lapis berharakat hanya terisi dari mushaf (status "cocok") atau manusia.
import { TANPA_NOMOR } from './letak.js'
import { cocokkanButir } from './cocokkan.js'
import { ambilArtikel, bacaHalaman } from './turath.js'

/** Rujukan terurai -> 'surah:dari-sampai' */
export const tulisRujukan = (r) => (r && !r.galat ? `${r.surah}:${r.dari}${r.sampai !== r.dari ? `-${r.sampai}` : ''}` : null)
export function bacaRujukanTulis(t) {
  const m = String(t ?? '').match(/^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/)
  if (!m) return null
  const dari = Number(m[2]), sampai = m[3] ? Number(m[3]) : dari
  return { surah: Number(m[1]), dari, sampai }
}

/**
 * @param {{html:string, halamanWeb:number}[]} halamanHtml
 * @returns {{baris: object[], peringatan: string[], cetak: number[]}}
 */
export function imporHalaman(halamanHtml, mushaf, namaSurah) {
  return imporArtikel(halamanHtml.map((h) => ({ ...ambilArtikel(h.html), halamanWeb: h.halamanWeb })), mushaf, namaSurah)
}

/** Sama dengan imporHalaman, dari artikel yang sudah diambil. `opsi` diteruskan ke bacaHalaman. */
export function imporArtikel(halaman, mushaf, namaSurah, opsi) {
  const { butir, peringatan } = bacaHalaman(halaman, opsi)
  const hasil = cocokkanButir(butir, mushaf, namaSurah)
  const baris = []
  let urut = 0
  hasil.forEach((b, bi) => {
    const letak = b.jenis === 'judul' ? 'Judul' : String(b.nomor ?? TANPA_NOMOR)
    const bagian = b.jenis === 'judul' ? [{ jenis: 'judul', kata: b.kata }] : b.bagian
    bagian.forEach((bg, gi) => bg.kata.forEach((k) => {
      baris.push({
        urut: urut++, butir: bi, letak, jenis: bg.jenis, bagian: gi,
        rujukan_teks: bg.rujukanTeks ?? null, rujukan: tulisRujukan(bg.rujukan), galat: bg.galat ?? null,
        gundul: k.gundul, berharakat: k.berharakat, asal: k.asal, status: k.status,
        usulan: k.usulan ?? null, pembanding: k.pembanding ?? null, posisi_mushaf: k.posisiMushaf ?? null,
        disetujui: k.asal === 'mushaf' ? 1 : 0,
      })
    }))
  })
  return { baris, peringatan, cetak: halaman.map((h) => h.halamanCetak) }
}

export function hitungStatus(baris) {
  const n = { total: baris.length, terisi: 0, usulan: 0, tidakCocok: 0, kosong: 0, menunggu: 0 }
  for (const k of baris) {
    if (k.berharakat) { n.terisi++; if (!k.disetujui) n.menunggu++ }
    else if (k.status === 'cocok-longgar') n.usulan++
    else if (k.status === 'tidak-cocok' || k.status === 'kosong-rujukan') n.tidakCocok++
    else n.kosong++
  }
  return n
}
