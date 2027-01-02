import { describe, expect, it } from 'vitest'
import { ayatSiap, jatuhTempoKata, keadaanSurah, pilihanAyat, sesudahPelajaran, susunArti } from '../../src/lib/mufradat/shalat.js'
import { satuanSurah } from '../../src/lib/mufradat/urai.js'

// Huruf polos dan arti buatan, bukan teks Al-Qur'an. Surah tanpa uraian: satuannya kata utuh.
const HURUF = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'
const ayat = (a, ...arti) => ({ a, terjemah: `terjemah ${a}`, kata: arti.map((x, i) => ({ p: i + 1, ar: HURUF.slice(a * 4 + i * 3, a * 4 + i * 3 + 3), arti: x })) })
const data = { surah: 112, ayat: [ayat(1, 'satu', 'dua', 'tiga'), ayat(2, 'empat', 'lima')] }
const kunci = satuanSurah(data).map((s) => s.kunci)
const kenal = (...daftar) => Object.fromEntries(daftar.map((k) => [k, { t: 1, j: '2027-01-05' }]))

describe('Salatku', () => {
  it('ayat dipahami bila semua katanya dikenal; surah tuntas bila semua ayatnya dipahami', () => {
    expect(kunci).toHaveLength(5)
    const a = keadaanSurah(data, kenal(...kunci.slice(0, 4)))
    expect([...a.paham]).toEqual([1])
    expect(a).toMatchObject({ jumlah: 2, tuntas: false })
    expect(a.berikut).not.toBeNull()
    expect(keadaanSurah(data, kenal(...kunci))).toMatchObject({ tuntas: true, berikut: null })
  })
  it('ayat siap dibaca: dipahami dan belum pernah dibaca tanpa terjemahan', () => {
    const k = keadaanSurah(data, kenal(...kunci))
    expect(ayatSiap(keadaanSurah(data, {}), [])).toBe(null)
    expect(ayatSiap(k, []).a).toBe(1)
    expect(ayatSiap(k, ['112:1']).a).toBe(2)
    expect(ayatSiap(k, ['112:1', '112:2'])).toBe(null)
  })
  it('sesudah pelajaran: ayat yang baru dipahami lebih dulu, lalu ayat yang katanya baru; surah tuntas disebut sekali', () => {
    const r = sesudahPelajaran([data], kenal(...kunci.slice(0, 4)), kunci.slice(2, 4))
    expect(r.tuntas).toEqual([])
    expect(r.ayat.map((x) => [x.ay.a, x.paham, [...x.baru]])).toEqual([[1, true, [3]], [2, false, [1]]])
    expect(sesudahPelajaran([data], kenal(...kunci), kunci.slice(4)).tuntas).toEqual([112])
    expect(sesudahPelajaran([data], kenal(...kunci), ['lain|lain'])).toEqual({ tuntas: [], ayat: [] })
    expect(sesudahPelajaran([data], kenal(...kunci), [])).toEqual({ tuntas: [], ayat: [] })
  })
  it('kata yang jatuh tempo', () => {
    expect(jatuhTempoKata(data, kenal(kunci[0]), '2027-01-04').size).toBe(0)
    expect([...jatuhTempoKata(data, kenal(kunci[0]), '2027-01-05')]).toEqual([kunci[0]])
  })
  it('ubin arti memuat semua arti dan tidak pernah sudah urut', () => {
    for (let i = 0; i < 30; i++) {
      const { benar, ubin } = susunArti(data.ayat[0], `benih-${i}`)
      expect([...ubin].sort()).toEqual([...benar].sort())
      expect(ubin).not.toEqual(benar)
    }
  })
  it('pertanyaan ayat yang dibawa: terjemahannya dan dua terjemahan lain yang berbeda', () => {
    const d = { surah: 112, ayat: [...data.ayat, { a: 3, terjemah: 'terjemah 2', kata: [] }, { a: 4, terjemah: 'terjemah 4', kata: [] }] }
    const p = pilihanAyat(d, 0, 'x')
    expect(p).toContain('terjemah 1')
    expect(new Set(p).size).toBe(3)
  })
})
