import { describe, expect, it } from 'vitest'
import { getSurahMeta } from 'quran-meta/hafs'
import { susunLatihan } from '../../src/lib/mufradat/pelajaran.js'
import { calonBonus, calonContoh, cariAkar } from '../../src/lib/mufradat/akar.js'
import { AKAR } from '../../worker/data/akar.js'
import { kartuKata, kataBonus } from '../../worker/kartuKata.js'

// Data uji: teks dan arti penanda per lokasi, bukan teks atau terjemahan Al-Qur'an.
const HURUF = 'ابتثجحخدذر'
const teks = (n) => [...String(n)].map((d) => HURUF[d]).join('')
const muat = async (s) => ({ surah: s, ayat: Array.from({ length: getSurahMeta(s).ayahCount }, (_, i) => ({ a: i + 1, terjemah: `terjemah ${s}:${i + 1}`,
  kata: Array.from({ length: 130 }, (_, j) => ({ p: j + 1, ar: teks(s * 1e6 + (i + 1) * 1000 + j + 1), arti: `arti ${s} ${i + 1} ${j + 1}` })) })) })

describe('Indeks akar', () => {
  it('menemukan akar menurut lokasi kata; lokasi mirip tidak tertukar', () => {
    const b = cariAkar(AKAR, '79:1:1')
    expect(b.akar).toBe('نزع')
    expect(b.ini.lokasi).toBe('79:1:1')
    expect(b.kata.map((k) => k.lokasi)).toContain('3:26:9')
    expect(cariAkar(AKAR, '1:1:4').akar).toBe('رحم')
    expect(cariAkar(AKAR, '1:7:2')).toBeNull() // kata sambung: tanpa akar
    expect(cariAkar(AKAR, '1:99:1')).toBeNull()
  })
  it('akar pertama dan terakhir di berkas terbaca utuh', () => {
    const baris = AKAR.trim().split('\n')
    for (const x of [baris[0], baris.at(-1)]) {
      const lokasi = x.split('\t')[2].trim().split(' ')[0].split(':').slice(0, 3).join(':')
      expect(cariAkar(AKAR, lokasi).akar).toBe(x.split('\t')[0])
    }
  })
  it('contoh: di luar ayat asal, satu kata per ayat, kata dasar sama didahulukan', () => {
    const b = cariAkar(AKAR, '1:2:1') // ḥamd
    const c = calonContoh(b)
    const ayat = c.map((k) => `${k.s}:${k.a}`)
    expect(ayat).not.toContain('1:2')
    expect(new Set(ayat).size).toBe(ayat.length)
    expect(c.slice(0, 3).every((k) => k.l === b.ini.l)).toBe(true)
    expect(new Set(c.slice(0, 3).map((k) => k.s)).size).toBe(3)
  })
  it('bonus: seakar, kata dasar lain, tidak termasuk yang sudah dikenal, yang sering didahulukan', () => {
    const c = calonBonus(AKAR, ['79:1:1'], [])
    const b = cariAkar(AKAR, '79:1:1')
    expect(c.length).toBeGreaterThan(1)
    expect(c.every((k) => k.akar === 'نزع' && k.l !== b.ini.l)).toBe(true)
    expect(c.map((k) => k.jumlah)).toEqual(c.map((k) => k.jumlah).sort((x, y) => y - x))
    // Lokasi lain dari kata dasar yang sama juga dihitung sebagai "sudah dikenal".
    const lain = b.kata.find((k) => k.l === c[0].l && k.lokasi !== c[0].lokasi)
    expect(calonBonus(AKAR, ['79:1:1'], [lain.lokasi]).some((k) => k.l === c[0].l)).toBe(false)
    expect(calonBonus(AKAR, ['1:7:2'], [])).toEqual([])
  })
})

describe('Kartu Kata', () => {
  it('memuat ayat asal, akar, dan 3 contoh dari data surah', async () => {
    const k = await kartuKata(muat, '79:1:1')
    expect(k).toMatchObject({ lokasi: '79:1:1', akar: 'نزع', lema: cariAkar(AKAR, '79:1:1').lema[cariAkar(AKAR, '79:1:1').ini.l], jumlah: 20, kurang: false, terjemah: 'terjemah 79:1' })
    expect(k.contoh).toHaveLength(3)
    for (const c of k.contoh) {
      expect(c.arti).toBe(`arti ${c.surah} ${c.a} ${c.p}`)
      expect(c.terjemah).toBe(`terjemah ${c.surah}:${c.a}`)
      expect(cariAkar(AKAR, c.lokasi).akar).toBe('نزع')
    }
  })
  it('tanpa akar atau akar hanya di satu ayat: tanpa contoh; lokasi tidak ada: null', async () => {
    expect(await kartuKata(muat, '1:7:2')).toMatchObject({ akar: null, contoh: [] })
    expect(await kartuKata(muat, '79:2:1')).toMatchObject({ akar: 'نشط', contoh: [], kurang: false })
    expect(await kartuKata(muat, '1:8:1')).toBeNull()
  })
  it('sumber gagal di tengah: contoh yang ada tetap tampil dan ditandai kurang', async () => {
    let n = 0
    const k = await kartuKata(async (s) => { if (n++ >= 2) throw new Error('gagal uji'); return muat(s) }, '79:1:1')
    expect(k.kurang).toBe(true)
    expect(k.contoh).toHaveLength(1)
  })
  it('ayat yang teksnya berulang persis hanya dipakai sekali', async () => {
    const sama = async (s) => { const d = await muat(s); for (const a of d.ayat) for (const [i, k] of a.kata.entries()) k.ar = teks(i + 1); return d }
    expect((await kartuKata(sama, '79:1:1')).contoh).toHaveLength(0)
  })
})

describe('Kata bonus', () => {
  it('dua kata dengan arti dari sumber; kata yang dikenal tidak ditawarkan', async () => {
    const b = await kataBonus(muat, ['79:1:1'], [])
    expect(b).toHaveLength(2)
    expect(b[0]).toMatchObject({ akar: 'نزع', dari: '79:1:1' })
    expect(b[0]).toMatchObject({ satuan: true, imbuhan: false, arti: expect.any(String) }) // kata intinya, bukan kata utuh
    expect(b[0].kunci).toMatch(/^inti\|/)
    const lagi = await kataBonus(muat, ['79:1:1'], [b[0]])
    expect(lagi.map((x) => x.kunci)).not.toContain(b[0].kunci)
  })
})

describe('Soal dari contoh dan kata seakar', () => {
  const kata = (i, arti) => ({ p: i, a: 1, ar: teks(i * 111), arti, kunci: `k${i}`, lokasi: `1:1:${i}` })
  const data = { surah: 1, ayat: [{ a: 1, terjemah: 't', kata: [1, 2, 3, 4, 5, 6].map((i) => kata(i, `arti ${i}`)) }] }
  const pelajaran = { id: 's1a1-7~1', kata: data.ayat[0].kata.slice(0, 4) }
  const seakar = [kata(7, 'arti tujuh')]
  const contoh = [8, 9, 10].map((i) => ({ kata: { ar: teks(i * 111), arti: `arti ${i}` }, ayat: { a: 1, surah: 2 } }))
  const soal = susunLatihan({ pelajaran, data, seakar, contoh })
  it('contoh ditanyakan paling banyak 2 dan tidak menilai kata asal', () => {
    const e9 = soal.filter((s) => s.jenis === 'E10')
    expect(e9).toHaveLength(2)
    for (const s of e9) { expect(s.tanpaNilai).toBe(true); expect(s.pilihan).toContain(s.benar); expect(s.pilihan).toHaveLength(4) }
  })
  it('kata seakar diperkenalkan lalu diuji dua arah', () => {
    expect(soal.filter((s) => s.kata?.kunci === 'k7').map((s) => s.jenis)).toEqual(['E1', 'E2', 'E3'])
  })
})
