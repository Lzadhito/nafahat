import { describe, expect, it } from 'vitest'
import { AL_FATIHAH, bagianAktif, bagianJuz, bagianSesudah, bersihSalat, SALAT_BAWAAN, surahSalat, jalurBawaan, uraiBagian } from '../../src/lib/mufradat/jalur.js'
import { ejaanMufradat, kerangka, kunciKata } from '../../src/lib/mufradat/kata.js'
import { istiqamah, jadwalSesudah, jatuhTempo, lulusPenempatan, pilihLama, tingkatSesudah, xpUntuk } from '../../src/lib/mufradat/jadwal.js'
import { isiMurajaah, keadaanMurajaah } from '../../src/lib/mufradat/murajaah.js'
import { hasilPerKata, kataSurah, keadaanBagian, susunLatihan, susunMurajaah, susunPenempatan } from '../../src/lib/mufradat/pelajaran.js'

// Data uji: huruf polos dan arti buatan, bukan teks atau terjemahan Al-Qur'an.
const HURUF = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'
const kataUji = (n) => HURUF[n % HURUF.length] + HURUF[(n * 7 + 3) % HURUF.length] + HURUF[(n * 3 + 1) % HURUF.length]
function dataUji(surah = 200, ayat = [5, 6, 4], ulang = true) {
  let n = 0
  return {
    surah,
    ayat: ayat.map((jml, i) => ({ a: i + 1, terjemah: `terjemah uji ${i + 1}`, kata: Array.from({ length: jml }, (_, p) => {
      const id = ulang && p === 0 ? 0 : ++n // kata pertama tiap ayat sama → hanya dihitung sekali
      return { p: p + 1, ar: kataUji(id), arti: `arti ${id}` }
    }) })),
  }
}

describe('Jalur', () => {
  it('Al-Fatihah dulu, lalu Juz 30 mulai An-Naba, lalu Juz 29', () => {
    const j = jalurBawaan()
    expect(j[0]).toMatchObject({ id: 's1a1-7', surah: 1 })
    expect(j[1]).toMatchObject({ surah: 78, juz: 30, dari: 1 })
    expect(j.find((b) => b.juz === 29)).toMatchObject({ surah: 67, dari: 1 })
    expect(j.filter((b) => b.surah === 1)).toHaveLength(1)
    expect(j.at(-1)).toMatchObject({ juz: 1, surah: 2 })
  })
  it('surah panjang dipotong per juz', () => {
    const j2 = bagianJuz(2)
    expect(j2).toHaveLength(1)
    expect(j2[0].surah).toBe(2)
    expect(j2[0].dari).toBeGreaterThan(1)
    expect(j2[0].rentang).toMatch(/^ayat /)
    expect(uraiBagian(j2[0].id)).toMatchObject({ surah: 2, dari: j2[0].dari })
  })
  it('bagian aktif mengikuti pilihan bila belum tuntas', () => {
    expect(bagianAktif([], null)).toBe(AL_FATIHAH)
    expect(bagianAktif(['s1a1-7'], null).surah).toBe(78)
    expect(bagianAktif([], 's112a1-4').surah).toBe(112)
    expect(bagianAktif(['s112a1-4'], 's112a1-4')).toBe(AL_FATIHAH)
    expect(bagianSesudah('s1a1-7', ['s78a1-40']).surah).toBe(79)
  })
  it('surah salat didahulukan sesudah Al-Fatihah, lalu jalur biasa; pilihan lewat Ganti tetap menang', () => {
    const salat = [112, 103]
    expect(bagianAktif([], null, salat)).toBe(AL_FATIHAH)
    expect(bagianAktif(['s1a1-7'], null, salat).surah).toBe(112)
    expect(bagianAktif(['s1a1-7', 's112a1-4'], null, salat).surah).toBe(103)
    expect(bagianAktif(['s1a1-7', 's112a1-4', 's103a1-3'], null, salat).surah).toBe(78)
    expect(bagianAktif(['s1a1-7'], 's80a1-42', salat).surah).toBe(80)
    expect(bagianSesudah('s112a1-4', [], salat).surah).toBe(103)
    expect(bagianSesudah('s103a1-3', [], salat).surah).toBe(78)
  })
  it('daftar surah salat: bawaan bila belum memilih, kosong boleh, isi rusak ditolak', () => {
    expect(surahSalat(null)).toBe(SALAT_BAWAAN)
    expect(surahSalat({ salat: [] })).toEqual([])
    expect(bersihSalat([1, 112, 112, 67])).toEqual([112, 67])
    for (const x of [null, 'x', [0], [115], ['112'], Array(41).fill(112)]) expect(bersihSalat(x)).toBeNull()
  })
})

describe('Kata', () => {
  it('kerangka mengabaikan harakat dan bentuk alif', () => {
    expect(kerangka('ٱلْحَمْدُ')).toBe(kerangka('الحمد'))
    expect(kunciKata({ ar: 'بِسۡمِ', arti: 'Dengan nama' })).toBe(kunciKata({ ar: 'بسم', arti: 'dengan  nama!' }))
  })
})

describe('Jadwal', () => {
  it('benar naik, salah turun dan besok', () => {
    expect(tingkatSesudah(0, true)).toBe(1)
    expect(tingkatSesudah(4, true)).toBe(4)
    expect(tingkatSesudah(3, false)).toBe(2)
    expect(tingkatSesudah(1, false)).toBe(1)
    expect(jatuhTempo('2027-01-01', 2, true)).toBe('2027-01-04')
    expect(jatuhTempo('2027-01-01', 2, false)).toBe('2027-01-02')
    expect(xpUntuk('pelajaran', false)).toBe(15)
    expect(xpUntuk('pelajaran', true)).toBe(10)
  })
  it('benar sebelum jatuh tempo tidak menaikkan tingkat dan tidak menggeser jadwal; salah tetap turun', () => {
    const lama = { t: 2, j: '2027-01-04' }
    expect(jadwalSesudah(lama, true, '2027-01-03')).toEqual(lama)
    expect(jadwalSesudah(lama, false, '2027-01-03')).toEqual({ t: 1, j: '2027-01-04' })
    expect(jadwalSesudah(lama, true, '2027-01-04')).toEqual({ t: 3, j: '2027-01-11' })
    expect(jadwalSesudah(null, true, '2027-01-03')).toEqual({ t: 1, j: '2027-01-04' })
  })
  it('kata lama: jatuh tempo dulu, lalu yang paling lama tidak dijawab', () => {
    const kata = { a: { j: '2027-01-09', w: '2027-01-02' }, b: { j: '2027-01-03', w: '2027-01-01' }, c: { j: '2027-01-05', w: '2027-01-03' }, d: { j: '2027-01-01', w: '2026-12-31' } }
    expect(pilihLama(kata, '2027-01-03', 12)).toEqual(['d', 'b', 'a', 'c'])
    expect(pilihLama(kata, '2027-01-03', 2)).toEqual(['d', 'b'])
    expect(pilihLama({}, '2027-01-03', 4)).toEqual([])
  })
  it('murajaah disarankan begitu ada yang jatuh tempo, dan menyebut jadwal berikutnya bila belum ada', () => {
    const r = (j, pahami = {}) => ({ hari_ini: '2027-01-03', kata: Object.fromEntries(j.map((x, i) => [`k${i}`, { t: 1, j: x }])), pahami })
    expect(keadaanMurajaah(r([]))).toMatchObject({ ada: false, perlu: false, berikut: null })
    expect(keadaanMurajaah(r(['2027-01-04', '2027-01-06', '2027-01-04']))).toMatchObject({ ada: true, perlu: false, berikut: { n: 2, hari: 1 } })
    expect(keadaanMurajaah(r(['2027-01-03', '2027-01-04']))).toMatchObject({ jatuh: 1, perlu: true, menumpuk: false, berikut: null })
    expect(keadaanMurajaah(r(Array(12).fill('2027-01-01'))).menumpuk).toBe(true)
    expect(keadaanMurajaah(r(['2027-01-09'], { '78-1': { t: 1, j: '2027-01-03' }, lain: { t: 1, j: '2027-01-01' } }))).toMatchObject({ jatuh: 0, pesan: true, perlu: true })
    expect([0, 2, 7, 30].map((jatuh) => isiMurajaah({ jatuh, perlu: jatuh > 0 }))).toEqual([12, 4, 7, 12])
  })
  it('istiqamah berakhir hari ini atau kemarin', () => {
    expect(istiqamah(['2027-01-01', '2027-01-02', '2027-01-03'], '2027-01-03')).toBe(3)
    expect(istiqamah(['2027-01-01', '2027-01-02'], '2027-01-03')).toBe(2)
    expect(istiqamah(['2027-01-01'], '2027-01-03')).toBe(0)
  })
})

describe('Pelajaran (kata tanpa uraian: dipelajari utuh)', () => {
  const data = dataUji()
  const bagian = { id: 's200a1-3', surah: 200, dari: 1, sampai: 3 }
  it('kata berulang hanya diperkenalkan sekali; maks 4 kata per pelajaran', () => {
    const p = [], kata = {}
    for (let k; (k = keadaanBagian(data, bagian, kata)).berikut;) { p.push(k.berikut); for (const x of k.berikut.kata) kata[x.kunci] = { t: 1 } }
    const semua = p.flatMap((x) => x.kata.map((k) => k.kunci))
    expect(new Set(semua).size).toBe(semua.length)
    expect(semua.length).toBe(13) // 15 kata, kata pertama ayat 2 dan 3 sama dengan ayat 1
    expect(p.map((x) => x.kata.length)).toEqual([4, 4, 4, 1])
    expect(p[0].id).toBe('s200a1-3~101')
  })
  it('kata baru mendapat kartu perkenalan; soal deterministik; tanpa latihan bicara', () => {
    const p = keadaanBagian(data, bagian).berikut
    const a = susunLatihan({ pelajaran: p, data })
    const b = susunLatihan({ pelajaran: p, data })
    expect(a).toEqual(b)
    expect(a.filter((s) => s.jenis === 'E1')).toHaveLength(4)
    expect(new Set(a.map((s) => s.jenis))).toEqual(new Set(['E1', 'E2', 'E3', 'E5', 'E6', 'E7', 'E8']))
    for (const s of a.filter((x) => x.jenis === 'E2')) {
      expect(s.pilihan).toHaveLength(4)
      expect(s.pilihan).toContain(s.benar)
      expect(new Set(s.pilihan).size).toBe(4)
    }
    const e7 = a.find((s) => s.jenis === 'E7')
    expect(e7.ubin.length).toBe(e7.benar.length + 1)
    const sudahKenal = Object.fromEntries(p.kata.map((k) => [k.kunci, 2]))
    expect(susunLatihan({ pelajaran: p, data, status: sudahKenal }).some((s) => s.jenis === 'E1')).toBe(false)
    expect(susunLatihan({ pelajaran: p, data, dengar: true }).some((s) => s.jenis === 'E4')).toBe(true)
  })
  it('murajaah dan hasil per kata', () => {
    const kata = kataSurah(data).slice(1, 6)
    const m = susunMurajaah({ kata, kolam: kataSurah(data), status: { [kata[0].kunci]: 3 } })
    expect(m.some((s) => s.jenis === 'E8' && s.kata.kunci === kata[0].kunci)).toBe(true)
    expect(hasilPerKata([{ kunci: ['a', 'b'], benar: false, salahKunci: ['b'] }, { kunci: ['a'], benar: true }])).toEqual({ a: true, b: false })
  })
})

describe('Tes penempatan', () => {
  it('10 soal dari kata unik bagian itu, merata, bergantian pilih arti / pilih Arab, deterministik', () => {
    const d = dataUji(1, [8, 8, 8, 8])
    const bagian = { id: 's1a1-4', dari: 1, sampai: 4 }
    const { target, soal } = susunPenempatan({ data: d, bagian })
    expect(target).toHaveLength(10)
    expect(new Set(target.map((k) => k.kunci)).size).toBe(10)
    expect(target[0].a).toBe(1)
    expect(target.at(-1).a).toBe(4)
    expect(soal.map((x) => x.jenis)).toEqual(['E2', 'E3', 'E2', 'E3', 'E2', 'E3', 'E2', 'E3', 'E2', 'E3'])
    for (const x of soal) expect(x.jenis === 'E2' ? x.pilihan : x.pilihan.map((p) => p.kunci)).toContain(x.benar)
    expect(susunPenempatan({ data: d, bagian })).toEqual({ target, soal })
  })
  it('lulus bila ≥ 8 dari tepat 10 benar', () => {
    const k = (n, m = 10) => Array.from({ length: m }, (_, i) => ({ benar: i < n }))
    expect(lulusPenempatan(k(8))).toBe(true)
    expect(lulusPenempatan(k(7))).toBe(false)
    expect(lulusPenempatan(k(8, 8))).toBe(false)
    expect(xpUntuk('penempatan', true)).toBe(10)
  })
})

describe('Ejaan Mufradat tanpa mim kecil', () => {
  const kasus = [
    ['\u064B\u06ED', '\u0657'], ['\u064C\u06ED', '\u065E'], ['\u064D\u06E2', '\u0656'], // tanwin berurutan
    ['\u064B\u06E2', '\u064B'], ['\u064C\u06E2', '\u064C'], ['\u064D\u06ED', '\u064D'], // iqlab: tanwin biasa
    ['\u064C\u0651\u06ED', '\u065E\u0651'], ['\u064C\u0651\u06E2', '\u064C\u0651'], // tasydid di antaranya
    ['\u064C', '\u064C'], ['\u0646\u06E2', '\u0646'], // tanwin biasa tetap; nun iqlab tanpa mim
  ]
  it.each(kasus)('%j → %j', (qf, font) => {
    expect(ejaanMufradat(`ب${qf}`)).toBe(`ب${font}`)
    expect(kerangka(`ب${font}`)).toBe(kerangka(`ب${qf}`)) // kunci progres murid tidak berubah
  })
})
