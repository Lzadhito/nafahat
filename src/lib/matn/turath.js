// Membaca isi halaman turath.io (elemen <article class="paper">) menjadi butir matn.
// Teks tidak pernah diubah selain normalisasi NFC; yang dibuang hanya markup,
// nomor halaman cetak, dan pemisah "* * * *".

import { nfc } from './kunci.js'

const ANGKA_ARAB = '٠١٢٣٤٥٦٧٨٩'
export const keAngka = (s) => Number([...s.trim()].map((c) => (ANGKA_ARAB.includes(c) ? ANGKA_ARAB.indexOf(c) : c)).join(''))

const RUJUKAN_BUKA = '\u2E28' // ⸨ penanda internal untuk span ayah-tag
const RUJUKAN_TUTUP = '\u2E29' // ⸩

const entitas = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }
const lepasEntitas = (s) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => entitas[e])

/** Ambil isi <article class="paper"> dari HTML satu halaman turath.io. */
export function ambilArtikel(html) {
  const m = html.match(/<article class="paper">([\s\S]*?)<\/article>/)
  if (!m) throw new Error('Elemen <article class="paper"> tidak ditemukan; format turath.io mungkin berubah.')
  const cetak = html.match(/<div class="page-no">([^<]*)<\/div>/)
  return { isi: m[1], halamanCetak: cetak ? keAngka(cetak[1]) : null }
}

/** Ubah isi artikel menjadi baris: {jenis:'judul'|'teks', teks}. */
export function barisArtikel(isi) {
  const bersih = isi
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<div class="page-no">[\s\S]*?<\/div>/g, '')
    .replace(/<span class=ayah-tag>([\s\S]*?)<\/span>/g, `${RUJUKAN_BUKA}$1${RUJUKAN_TUTUP}`)
  return bersih
    .split(/<br\s*\/?>/)
    .map((b) => {
      const judul = b.match(/<span data-type=title[^>]*>([\s\S]*?)<\/span>/)
      const teks = nfc(lepasEntitas((judul ? judul[1] : b).replace(/<[^>]+>/g, ''))).replace(/\s+/g, ' ').trim()
      return { jenis: judul ? 'judul' : 'teks', teks }
    })
    .filter((b) => b.teks && !/^[*\s]+$/.test(b.teks))
}

/**
 * Gabungkan beberapa halaman berurutan menjadi butir: judul dan nomor.
 * Baris pertama sebuah halaman yang tidak diawali nomor dianggap sambungan
 * nomor terakhir halaman sebelumnya (kutipan yang terpotong pergantian halaman).
 * @param {{isi:string, halamanCetak:number|null, halamanWeb:number}[]} halaman
 */
export function bacaHalaman(halaman) {
  const butir = []
  const peringatan = []
  for (const h of halaman) {
    barisArtikel(h.isi).forEach((b, i) => {
      if (b.jenis === 'judul') {
        butir.push({ jenis: 'judul', teks: b.teks.replace(/^\[|\]:?$/g, '').trim(), halamanCetak: h.halamanCetak })
        return
      }
      const nomor = b.teks.match(/^([٠-٩]+)-:?\s*/)
      if (nomor) {
        butir.push({ jenis: 'nomor', nomor: keAngka(nomor[1]), teks: b.teks.slice(nomor[0].length), halamanCetak: [h.halamanCetak] })
        return
      }
      const akhir = butir.at(-1)
      if (i === 0 && akhir?.jenis === 'nomor') {
        akhir.teks += ' ' + b.teks
        akhir.halamanCetak.push(h.halamanCetak)
        return
      }
      peringatan.push(`Baris tanpa nomor di halaman web ${h.halamanWeb} dilewati: ${b.teks.slice(0, 40)}…`)
    })
  }
  return { butir: butir.map(pecahBagian), peringatan }
}

/** Pecah teks satu nomor menjadi bagian kalimat dan kutipan ﴿…﴾ beserta rujukannya. */
export function pecahBagian(b) {
  if (b.jenis !== 'nomor') return b
  const bagian = []
  const re = new RegExp(`﴿([^﴾]*)﴾\\s*(?:${RUJUKAN_BUKA}([^${RUJUKAN_TUTUP}]*)${RUJUKAN_TUTUP})?`, 'g')
  let awal = 0
  for (const m of b.teks.matchAll(re)) {
    const kalimat = b.teks.slice(awal, m.index).trim()
    if (kalimat) bagian.push({ jenis: 'kalimat', teks: kalimat })
    bagian.push({ jenis: 'kutipan', teks: m[1].trim(), rujukanTeks: m[2]?.trim() ?? null })
    awal = m.index + m[0].length
  }
  const sisa = b.teks.slice(awal).replace(new RegExp(`[${RUJUKAN_BUKA}${RUJUKAN_TUTUP}]`, 'g'), '').trim()
  if (sisa && !/^[.\s،؛:]+$/.test(sisa)) bagian.push({ jenis: 'kalimat', teks: sisa })
  return { ...b, bagian }
}

/**
 * Uraikan teks rujukan seperti "[الأنعام: ٥٩]" atau "[البقرة: ٢٥٥-٢٥٦]".
 * @returns {{surah:number, dari:number, sampai:number}|{galat:string}}
 */
export function uraiRujukan(teks, namaSurah) {
  const m = teks?.match(/^\[?\s*([^:\]]+?)\s*:\s*([٠-٩0-9]+)(?:\s*[-–]\s*([٠-٩0-9]+))?\s*\]?$/)
  if (!m) return { galat: `Rujukan tidak terbaca: ${teks ?? '(tidak ada)'}` }
  const surah = namaSurah[m[1]]
  if (!surah) return { galat: `Nama surah tidak dikenal: ${m[1]}` }
  const dari = keAngka(m[2])
  return { surah, dari, sampai: m[3] ? keAngka(m[3]) : dari }
}
