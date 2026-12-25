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

const JUDUL_BUKA = '\u2E2A' // penanda internal awal judul

/**
 * Ubah isi artikel menjadi baris: {jenis:'judul'|'teks', teks}.
 * Judul di turath tertulis "[…]:" dan bisa memuat ganti baris, span bersarang, atau ekor di luar span-nya,
 * jadi batasnya kurung siku penutup, bukan </span>.
 */
export function barisArtikel(isi) {
  const bersih = isi
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<div class="page-no">[\s\S]*?<\/div>/g, '')
    .replace(/<span class=ayah-tag>([\s\S]*?)<\/span>/g, `${RUJUKAN_BUKA}$1${RUJUKAN_TUTUP}`)
    .replace(/<span data-type=title[^>]*>/g, JUDUL_BUKA)
    .replace(new RegExp(`${JUDUL_BUKA}\\[[^\\]${JUDUL_BUKA}]*\\]`, 'g'), (j) => j.replace(/<br\s*\/?>/g, ' '))
  return bersih
    .split(/<br\s*\/?>/)
    .map((b) => ({
      jenis: b.includes(JUDUL_BUKA) ? 'judul' : 'teks',
      teks: nfc(lepasEntitas(b.replace(JUDUL_BUKA, '').replace(/<[^>]+>/g, ''))).replace(/\s+/g, ' ').trim(),
    }))
    .filter((b) => b.teks && !/^[*\s]+$/.test(b.teks))
}

/**
 * Gabungkan beberapa halaman berurutan menjadi butir: judul dan nomor.
 * Baris tanpa nomor tidak pernah dibuang:
 *  - sesudah sebuah nomor: sambungan nomor itu (termasuk rincian "- …" dan kutipan yang terpotong pergantian halaman);
 *  - sesudah judul di tengah sebuah nomor: butir baru dengan nomor yang sama;
 *  - diawali "•", atau belum ada nomor: butir tanpa nomor (nomor null).
 * @param {{isi:string, halamanCetak:number|null, halamanWeb:number}[]} halaman
 * @param {{nomorSebelum?: number|null}} [opsi] nomor terakhir halaman sebelumnya; dipakai bila halaman ini
 *   dibuka dengan rincian "- …" yang melanjutkan nomor itu
 */
export function bacaHalaman(halaman, { nomorSebelum = null } = {}) {
  const butir = []
  const peringatan = []
  let nomorKini = null
  for (const h of halaman) {
    barisArtikel(h.isi).forEach((b) => {
      if (b.jenis === 'judul') {
        butir.push({ jenis: 'judul', teks: b.teks.replace(/^\[|\]:?$/g, '').trim(), halamanCetak: h.halamanCetak })
        return
      }
      const nomor = b.teks.match(/^([٠-٩]+)-:?\s*/)
      if (nomor) {
        nomorKini = keAngka(nomor[1])
        butir.push({ jenis: 'nomor', nomor: nomorKini, teks: b.teks.slice(nomor[0].length), halamanCetak: [h.halamanCetak] })
        return
      }
      if (b.teks.startsWith('•')) {
        nomorKini = null
        butir.push({ jenis: 'nomor', nomor: null, teks: b.teks.slice(1).trim(), halamanCetak: [h.halamanCetak] })
        return
      }
      const akhir = butir.at(-1)
      if (akhir?.jenis === 'nomor' && akhir.nomor != null) {
        akhir.teks += ' ' + b.teks
        if (akhir.halamanCetak.at(-1) !== h.halamanCetak) akhir.halamanCetak.push(h.halamanCetak)
        return
      }
      if (!butir.length && b.teks.startsWith('-')) nomorKini = nomorSebelum
      butir.push({ jenis: 'nomor', nomor: nomorKini, teks: b.teks, halamanCetak: [h.halamanCetak] })
    })
  }
  return { butir: butir.map(pecahBagian), peringatan }
}

/** Halaman berikutnya memotong kalimat/kutipan halaman ini (baris terakhir tidak berakhir tanda baca penutup). */
export function terpotong(isi, isiBerikut) {
  const akhir = barisArtikel(isi).at(-1), awal = barisArtikel(isiBerikut)[0]
  return akhir?.jenis === 'teks' && awal?.jenis === 'teks' && !/^([٠-٩]+-|[-•[])/.test(awal.teks) && !/[.:؟!»\]⸩]\s*$/.test(akhir.teks)
}

// Rujukan [surah: ayat] di luar kutipan adalah catatan penyunting, bukan teks yang dibaca.
const tanpaRujukan = (t) => t.replace(new RegExp(`${RUJUKAN_BUKA}[^${RUJUKAN_TUTUP}]*${RUJUKAN_TUTUP}`, 'g'), ' ').replace(/\s+/g, ' ').trim()
const adaIsi = (t) => t !== '' && !/^[.\s،؛:-]+$/.test(t)

/** Pecah teks satu nomor menjadi bagian kalimat dan kutipan ﴿…﴾ beserta rujukannya. */
export function pecahBagian(b) {
  if (b.jenis !== 'nomor') return b
  const bagian = []
  const re = new RegExp(`﴿([^﴾]*)﴾\\s*(?:${RUJUKAN_BUKA}([^${RUJUKAN_TUTUP}]*)${RUJUKAN_TUTUP})?`, 'g')
  let awal = 0
  for (const m of b.teks.matchAll(re)) {
    const kalimat = tanpaRujukan(b.teks.slice(awal, m.index))
    if (adaIsi(kalimat)) bagian.push({ jenis: 'kalimat', teks: kalimat })
    bagian.push({ jenis: 'kutipan', teks: m[1].trim(), rujukanTeks: m[2]?.trim() ?? null })
    awal = m.index + m[0].length
  }
  const sisa = tanpaRujukan(b.teks.slice(awal))
  if (adaIsi(sisa)) bagian.push({ jenis: 'kalimat', teks: sisa })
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
