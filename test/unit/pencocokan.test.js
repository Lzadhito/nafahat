// Uji pencocokan ayat. Semua teks Arab di sini diambil dari berkas Tanzil simple saat uji
// berjalan, atau dari kunci uji rencana bagian 9; tidak ada yang ditulis dari ingatan.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { gundul, kunciKetat, kunciLonggar, nfc, pecahKata } from '../../src/lib/matn/kunci.js'
import { buatMushaf } from '../../src/lib/matn/mushaf.js'
import { sejajarkan } from '../../src/lib/matn/sejajar.js'
import { cocokkanButir, semuaKata } from '../../src/lib/matn/cocokkan.js'
import { pecahBagian } from '../../src/lib/matn/turath.js'

const require = createRequire(import.meta.url)
const mushaf = buatMushaf(require('ar.tanzil.quran-simple.txt/content.json'), JSON.parse(readFileSync('data/quran/jumlah-ayat.json', 'utf8')).jumlahAyat)
const kunciUji = JSON.parse(readFileSync('data/matn/kunci-uji-62-63.json', 'utf8'))
const namaSurah = JSON.parse(readFileSync('data/matn/nama-surah.json', 'utf8'))
const nama = Object.fromEntries(Object.entries(namaSurah).map(([k, v]) => [v, k]))
const ayat = (s, a) => mushaf.ayat(s, a)
const R1 = '\u2E28', R2 = '\u2E29'

describe('Kunci dan normalisasi', () => {
  it('حَبَّةٍ dengan dua urutan shadda/kasratain dianggap sama', () => {
    const bentuk = kunciUji.kartu.find((k) => k.kata[0] === 'حبة').bentukBenar[0]
    // Tukar urutan shadda dan harakat sesudah/sebelumnya
    const tukar = bentuk.replace(/(\u0651)([\u064B-\u0650])|([\u064B-\u0650])(\u0651)/, (_, s1, h1, h2, s2) => (s1 ? h1 + s1 : s2 + h2))
    expect(tukar).not.toBe(bentuk)
    expect(nfc(tukar)).toBe(nfc(bentuk))
    expect(kunciKetat(tukar)).toBe(kunciKetat(bentuk))
    expect(kunciKetat(tukar)).toBe(kunciKetat('حبة'))
  })
  it('tanda waqaf dan ۞ terbuang dari daftar kata', () => {
    // Cari ayat Tanzil yang memuat tanda waqaf (U+06D6–U+06DC) dan ۞
    const semua = require('ar.tanzil.quran-simple.txt/content.json')
    const denganWaqaf = semua.find((t) => /\s[\u06D6-\u06DC]\s/.test(t))
    const denganHizb = semua.find((t) => t.includes('۞'))
    for (const t of [denganWaqaf, denganHizb]) {
      const token = t.split(/\s+/)
      const kata = pecahKata(t)
      expect(kata.length).toBeLessThan(token.length)
      expect(kata.every((k) => !/^[\u06D6-\u06ED۞]+$/.test(k))).toBe(true)
    }
  })
  it('alif kecil dibuang: kata ar-rahman dari 1:1 menjadi الرحمن', () => {
    const k = pecahKata(ayat(1, 1))[2]
    expect(k).toContain('\u0670')
    expect(kunciKetat(k)).toBe('الرحمن')
  })
  it('varian hamzah pada alif hanya cocok di kunci longgar', () => {
    const k = pecahKata(ayat(57, 3))[1] // الْأَوَّلُ
    const tanpaHamzah = k.replace('أ', 'ا')
    expect(kunciKetat(tanpaHamzah)).not.toBe(kunciKetat(k))
    expect(kunciLonggar(tanpaHamzah)).toBe(kunciLonggar(k))
  })
  it('gundul membuang harakat tetapi tidak huruf', () => {
    expect(gundul(ayat(1, 2))).toBe(gundul(ayat(1, 2)).replace(/[\u064B-\u0652\u0670]/g, ''))
    expect(kunciKetat(gundul(ayat(1, 2)))).toBe(kunciKetat(ayat(1, 2)))
  })
})

describe('Penyejajaran kutipan', () => {
  const kataAyat = (s, a, b) => mushaf.kata(s, a, b)
  it('kutipan sebagian dari tengah ayat dipasangkan ke posisi yang benar', () => {
    const k = kataAyat(6, 59)
    const kutipan = k.slice(10, 18).map((x) => gundul(x.teks))
    const h = sejajarkan(kutipan, k)
    expect(h.map((x) => x.status)).toEqual(new Array(8).fill('cocok'))
    expect(h.map((x) => x.j)).toEqual([10, 11, 12, 13, 14, 15, 16, 17])
  })
  it('kutipan lintas ayat', () => {
    const k = kataAyat(1, 2, 4)
    const kutipan = k.slice(2, 7).map((x) => x.teks)
    const h = sejajarkan(kutipan, k)
    expect(h.every((x) => x.status === 'cocok')).toBe(true)
    expect(k[h[0].j].ayat).toBe(2)
    expect(k[h.at(-1).j].ayat).toBe(4)
  })
  it('kutipan yang melompati bagian ayat tetap terpasang', () => {
    const k = kataAyat(4, 58)
    const kutipan = [...k.slice(0, 3), ...k.slice(-6)].map((x) => x.teks)
    const h = sejajarkan(kutipan, k)
    expect(h.every((x) => x.status === 'cocok')).toBe(true)
  })
  it('kata yang tidak ada di ayat ditandai tidak cocok dengan pembanding', () => {
    const k = kataAyat(57, 3)
    const kutipan = k.slice(0, 4).map((x) => x.teks)
    kutipan[2] = kataAyat(1, 2)[1].teks // ganti dengan kata dari ayat lain
    const h = sejajarkan(kutipan, k)
    expect(h.map((x) => x.status)).toEqual(['cocok', 'cocok', 'tidak-cocok', 'cocok'])
    expect(h[2].pembanding).toEqual([2])
  })
})

describe('Pengisian lapis berharakat', () => {
  const butirKutipan = (nomor, kata, rujukan) => pecahBagian({ jenis: 'nomor', nomor, teks: `﴿${kata.join(' ')}﴾ ${R1}${rujukan}${R2}`, halamanCetak: [1] })
  it('hanya status "cocok" yang terisi, dengan asal mushaf dan bentuk washl', () => {
    const k = mushaf.kata(6, 59)
    const kutipan = k.slice(0, 5).map((x) => gundul(x.teks))
    kutipan[1] = kutipan[1].replace('ف', 'ق') // rusak satu kata
    kutipan[3] = gundul(k[3].teks).replace('ا', 'إ') // beda hamzah -> longgar? (hanya bila kata memuat alif)
    const hasil = cocokkanButir([butirKutipan(1, kutipan, `[${nama[6]}: ٥٩]`)], mushaf, namaSurah)
    for (const x of semuaKata(hasil)) {
      if (x.status === 'cocok') { expect(x.berharakat).toBeTruthy(); expect(x.asal).toBe('mushaf') }
      else { expect(x.berharakat).toBeNull(); expect(x.asal).toBeNull() }
    }
    const kata = semuaKata(hasil)
    expect(kata[1].status).toBe('tidak-cocok')
    // kata terakhir kutipan memakai harakat akhir mushaf (washl), bukan bentuk waqaf
    expect(kata[4].berharakat).toBe(k[4].teks)
  })
  it('kalimat penulis dan judul ditandai kosong: bukan ayat', () => {
    const b = pecahBagian({ jenis: 'nomor', nomor: 2, teks: 'وقوله', halamanCetak: [1] })
    const hasil = cocokkanButir([{ jenis: 'judul', teks: 'صفة' }, b], mushaf, namaSurah)
    expect(semuaKata(hasil).map((x) => x.status)).toEqual(['kosong-bukan-ayat', 'kosong-bukan-ayat'])
  })
  it('nama surah tidak dikenal: semua kata kosong dengan tanda rujukan', () => {
    const hasil = cocokkanButir([butirKutipan(3, ['abc'.replace(/./g, 'ب')], '[سورة-tidak-ada: ١]')], mushaf, namaSurah)
    expect(semuaKata(hasil)[0].status).toBe('kosong-rujukan')
    expect(hasil[0].bagian[0].galat).toMatch(/tidak dikenal/)
  })
})
