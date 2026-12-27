import { describe, expect, it } from 'vitest'
import { AL_FATIHAH } from '../../src/lib/mufradat/jalur.js'
import { bagiPelajaran, bahanSurah, cariDikenal, kataSurah, susunLatihan, susunMurajaah, susunPenempatan } from '../../src/lib/mufradat/pelajaran.js'
import { bagianKata, perInti } from '../../src/lib/mufradat/urai.js'
import { tempelUrai, uraiSurah } from '../../worker/urai.js'
import tanzil from 'ar.tanzil.quran-simple.txt/content.json'

// Teks ayat dari Tanzil; arti kata utuh = penanda uji.
const teks = (i) => tanzil[i]
const mentah = { surah: 1, ayat: Array.from({ length: 7 }, (_, i) => ({ a: i + 1, terjemah: `terjemah ${i + 1}`, kata: teks(i).split(' ').map((ar, p) => ({ p: p + 1, ar, arti: `utuh ${i + 1}.${p + 1}` })) })) }
const data = tempelUrai(mentah)
const ringkas = (surah, lokasi) => bagianKata(surah, { u: uraiSurah(surah).get(lokasi) }).map((b) => [b.ar, b.arti])

describe('Uraian kata', () => {
  it('kata gabungan menjadi imbuhan dan kata inti menurut urutan baca', () => {
    const b = ringkas(2, '285:14') // وَرُسُلِهِ
    expect(b.map((x) => x[1])).toEqual(['dan', null, 'dia, -nya'])
    expect(b[1][0]).toBe('رُسُلِ')
    expect(ringkas(79, '1:1').map((x) => x[1])).toEqual(['demi', 'penanda kata tertentu', null])
  })
  it('surah lain hanya mencatat kata gabungan; kata tunjuk tidak dipecah', () => {
    expect(uraiSurah(110).get('1:1')).toBeUndefined()
    expect(uraiSurah(2).get('2:1')).toBeUndefined() // ذَٰلِكَ
    expect(uraiSurah(115).size).toBe(0)
  })
  it('semua kata Al-Fatihah terurai dan setiap bagiannya punya arti', () => {
    for (const ay of data.ayat) for (const k of ay.kata) {
      const b = bagianKata(1, k)
      expect(b.length, `${ay.a}:${k.p}`).toBeGreaterThan(0)
      expect(b.every((x) => x.arti), `${ay.a}:${k.p}`).toBe(true)
    }
  })
})

describe('Belajar per kata inti', () => {
  const pelajaran = bagiPelajaran(data, AL_FATIHAH)
  it('satuan unik, tanpa kata gabungan; nomor id tidak bentrok dengan pelajaran kata utuh', () => {
    const satuan = pelajaran.flatMap((p) => p.kata)
    expect(new Set(satuan.map((k) => k.kunci)).size).toBe(satuan.length)
    expect(satuan.filter((k) => k.imbuhan).map((k) => k.arti)).toEqual(['dengan', 'penanda kata tertentu', 'bagi', 'dan', 'kami', 'engkau', 'mereka'])
    expect(satuan).toHaveLength(30)
    expect(pelajaran[0]).toMatchObject({ id: 's1a1-7~101', no: 1 })
  })
  it('surah tanpa arti kata inti, atau tanpa uraian dari server, tetap per kata utuh', () => {
    expect(perInti(mentah)).toBe(false)
    expect(bahanSurah(mentah)).toEqual(kataSurah(mentah))
    expect(bagiPelajaran(mentah, AL_FATIHAH)[0].id).toBe('s1a1-7~1')
    expect(perInti(tempelUrai({ ...mentah, surah: 112 }))).toBe(false)
  })
  it('soal: uraikan kata ada, soal dalam ayat memakai bentuk ayat, imbuhan tidak diketik', () => {
    for (const p of pelajaran) {
      const soal = susunLatihan({ pelajaran: p, data, dengar: true })
      const e11 = soal.filter((s) => s.jenis === 'E11')
      for (const s of e11) expect(s.bagian[s.benar].arti).toBe(s.kata.arti)
      expect(soal.filter((s) => s.jenis === 'E8').some((s) => s.kata.imbuhan)).toBe(false)
      expect(soal.some((s) => s.jenis === 'E4')).toBe(false) // bacaan yang tersedia adalah kata utuh
      for (const s of soal.filter((x) => x.jenis === 'E2')) { expect(new Set(s.pilihan).size).toBe(4); expect(s.pilihan).toContain(s.kata.arti) }
      const e6 = soal.find((s) => s.jenis === 'E6')
      expect(e6.pilihan.find((o) => o.kunci === e6.benar).ar).toBe(e6.ayat.kata[e6.ayat.kosong])
      expect(p.kata.map((k) => k.kunci)).toContain(e6.benar)
    }
    expect(susunLatihan({ pelajaran: pelajaran[0], data }).filter((s) => s.jenis === 'E11')).toHaveLength(2)
  })
  it('uraikan kata hanya menanyakan yang sudah dikenalkan', () => {
    const kenal = new Set()
    for (const p of pelajaran) {
      for (const k of p.kata) kenal.add(k.kunci)
      for (const s of susunLatihan({ pelajaran: p, data }).filter((x) => x.jenis === 'E11')) expect(kenal.has(s.kata.kunci)).toBe(true)
    }
  })
  it('kata gabungan yang dulu dipelajari utuh kini ditanyakan kata intinya dengan kunci lama', () => {
    const lama = kataSurah(data).find((k) => k.lokasi === '1:5:3')
    expect(cariDikenal(data, lama.lokasi, lama.kunci)).toMatchObject({ kunci: lama.kunci, arti: 'hanya kepada-Mu', imbuhan: false })
    const dan = pelajaran.flatMap((p) => p.kata).find((k) => k.arti === 'dan')
    expect(cariDikenal(data, dan.lokasi, dan.kunci)).toMatchObject({ arti: 'dan', imbuhan: true })
    expect(cariDikenal(data, '1:5:3', 'tidak ada')).toBeNull()
    expect(cariDikenal(mentah, lama.lokasi, lama.kunci)).toMatchObject({ arti: lama.arti })
    expect(susunMurajaah({ kata: [dan], kolam: bahanSurah(data), status: { [dan.kunci]: 4 } })[0].jenis).toBe('E3')
  })
  it('tes penempatan menanyakan kata inti', () => {
    const { target } = susunPenempatan({ data, bagian: AL_FATIHAH })
    expect(target).toHaveLength(10)
    expect(target.every((t) => t.satuan)).toBe(true)
  })
})
