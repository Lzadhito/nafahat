// Uji pembaca halaman dan penyiapan kitab. Teks Arab diambil dari berkas Tanzil saat uji berjalan
// atau berupa huruf pengganti yang diulang; tidak ada teks matn di sini.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { imporArtikel } from '../../src/lib/matn/impor.js'
import { kelompokkan, siapkanKitab } from '../../src/lib/matn/kitab.js'
import { gundul, kunciKetat, pecahKalimat } from '../../src/lib/matn/kunci.js'
import { labelLetak } from '../../src/lib/matn/letak.js'
import { buatMushaf } from '../../src/lib/matn/mushaf.js'
import { bacaHalaman, barisArtikel } from '../../src/lib/matn/turath.js'

const { jumlahAyat } = JSON.parse(readFileSync('data/quran/jumlah-ayat.json', 'utf8'))
const mushaf = buatMushaf(createRequire(import.meta.url)('ar.tanzil.quran-simple.txt/content.json'), jumlahAyat)
const namaSurah = JSON.parse(readFileSync('data/matn/nama-surah.json', 'utf8'))
const nama = Object.fromEntries(Object.entries(namaSurah).map(([k, v]) => [v, k]))
const angka = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])
const [A, B, C, D] = ['ببب', 'تتت', 'ثثث', 'ججج']
const hal = (web, ...baris) => ({ halamanWeb: web, halamanCetak: web + 50, isi: baris.join('<br><span class=indent></span>') })
const judul = (t) => `<span data-type=title id=toc-1>[${t}]:</span>`
const ref = (s, a) => `<span class=ayah-tag>[${nama[s]}: ${angka(a)}]</span>`
const ringkas = (butir) => butir.map((b) => [b.jenis, b.nomor, b.teks])

describe('Baris halaman turath', () => {
  it('judul berganti baris, berspan bersarang, dan berekor di luar span dibaca utuh', () => {
    const isi = `<span data-type=title id=toc-1>[${A}:<br><span class=indent></span>${B}]</span><br>`
      + `<span data-type=title id=toc-2>[${A} <span h="x"><span>${B}</span></span> ${C}]:</span><br>`
      + `<span data-type=title id=toc-3>[${A} ${B}</span>${C}]:<br>${angka(1)}- ${D}`
    expect(barisArtikel(isi)).toEqual([
      { jenis: 'judul', teks: `[${A}: ${B}]` }, { jenis: 'judul', teks: `[${A} ${B} ${C}]:` },
      { jenis: 'judul', teks: `[${A} ${B}${C}]:` }, { jenis: 'teks', teks: `${angka(1)}- ${D}` },
    ])
  })
  it('baris tanpa nomor tidak dibuang', () => {
    const { butir, peringatan } = bacaHalaman([hal(1, A, judul(B), `• ${C}:`, `${angka(7)}- ${A}`, `- ${B}`, judul(D), `- ${C}`)])
    expect(ringkas(butir)).toEqual([
      ['nomor', null, A], ['judul', undefined, B], ['nomor', null, `${C}:`],
      ['nomor', 7, `${A} - ${B}`], ['judul', undefined, D], ['nomor', 7, `- ${C}`],
    ])
    expect(peringatan).toEqual([])
  })
  it('rujukan di luar kutipan tidak menjadi kata matn', () => {
    const { baris } = imporArtikel([hal(1, `${angka(1)}- ﴿${A}﴾ ${B}: ${ref(6, 1)} ${ref(25, 2)} .`)], mushaf, namaSurah)
    expect(baris.map((k) => k.gundul)).toEqual([A, `${B}:`])
  })
  it('ﷺ ikut kata sebelumnya; hurufnya tetap sama saat dibandingkan', () => {
    expect(pecahKalimat(`${A} ﷺ: - ${B}`)).toEqual([`${A}\u00A0ﷺ:`, B])
    expect(kunciKetat(`${A}\u00A0ﷺ`)).toBe(A)
  })
  it('letak tanpa nomor punya label sendiri', () => {
    const { baris } = imporArtikel([hal(1, A, `${angka(3)}- ${B}`)], mushaf, namaSurah)
    expect(baris.map((k) => labelLetak(k.letak))).toEqual(['Tanpa nomor', 'Nomor 3'])
  })
})

describe('Penyiapan seluruh kitab', () => {
  it('satu halaman setoran per halaman cetak; yang terpotong digabung; yang hanya judul dilewati', () => {
    const { grup, dilewati } = kelompokkan([
      { ...hal(1, A), halamanCetak: null },
      hal(2, `${angka(1)}- ${A}.`), hal(3, `${angka(2)}- ${A} ${B}`), hal(4, `${C}.`, `${angka(3)}- ${D}:`), hal(5, `- ${A}.`),
      hal(6, `<span data-type=title id=toc-9>[${A}:<br>${B}</span><br><br>${C}<br>${D}.]`),
    ])
    expect(grup.map((g) => g.artikel.map((a) => a.halamanWeb))).toEqual([[2], [3, 4], [5]])
    expect(dilewati.map((a) => a.halamanWeb)).toEqual([6])
    expect(grup[2].nomorSebelum).toBe(3)
  })
  const satu = (...baris) => siapkanKitab([hal(1, ...baris)], mushaf, jumlahAyat, namaSurah).halaman[0].baris.filter((k) => k.jenis === 'kutipan')
  const ayat = (s, a) => mushaf.kata(s, a).map((k) => gundul(k.teks))

  it('kutipan tanpa rujukan terisi bila tempatnya satu', () => {
    const k = satu(`${angka(1)}- ﴿${ayat(112, 1).join(' ')}﴾.`)
    expect(k.map((x) => x.berharakat)).toEqual(mushaf.kata(112, 1).map((x) => x.teks))
    expect(k[0]).toMatchObject({ rujukan: '112:1', posisi_mushaf: '112:1:1', status: 'cocok', galat: null })
  })
  it('muncul di beberapa tempat: harakat sama dipakai tanpa memilih rujukan; harakat berbeda dibiarkan kosong', () => {
    const sama = satu(`${angka(1)}- ﴿${ayat(55, 13).join(' ')}﴾.`) // ayat yang berulang di surah 55
    expect(sama.every((x) => x.berharakat && x.rujukan === null && x.posisi_mushaf === null)).toBe(true)
    const beda = satu(`${angka(1)}- ﴿${ayat(1, 2)[2]}﴾.`)
    expect(beda.every((x) => x.berharakat === null && x.status === 'kosong-rujukan')).toBe(true)
  })
  it('ayat yang disela penjelasan memakai rujukan potongan berikutnya, dan hanya kata yang cocok yang terisi', () => {
    const k = ayat(2, 255)
    const awal = [...k.slice(0, 20)]; awal[3] = A
    const hasil = satu(`${angka(1)}- ﴿${awal.join(' ')}﴾ - ${B} - ﴿${k.slice(20, 26).join(' ')}﴾ ${ref(2, 255)}.`)
    expect(hasil.filter((x) => x.status !== 'cocok').map((x) => [x.gundul, x.berharakat])).toEqual([[A, null]])
    expect(hasil.every((x) => x.rujukan === '2:255')).toBe(true)
  })
  it('rujukan yang tertulis tetapi salah tidak diganti diam-diam', () => {
    const k = satu(`${angka(1)}- ﴿${ayat(112, 1).join(' ')}﴾ ${ref(6, 1)}.`)
    expect(k.some((x) => x.status === 'tidak-cocok')).toBe(true)
    expect(k.every((x) => x.rujukan === '6:1')).toBe(true)
  })
})
