import { describe, expect, it } from 'vitest'
import { KAMUS_EN } from '../../scripts/cari-teks.mjs'
import { terjemahkan } from '../../src/bahasa/index.js'
import { PERJALANAN, rujukan } from '../../src/lib/sirah/isi.js'
import { kartu, ORANG, tandai, waktu } from '../../src/lib/sirah/orang.js'

const KISAH = PERJALANAN.flatMap((p) => p.daftar)
const kisah = (id) => KISAH.find((s) => s.id === id)
const sebutan = (potongan) => potongan.filter((x) => typeof x !== 'string')

describe('Kartu nama', () => {
  it('setiap orang punya kartu bersumber', () => {
    expect(new Set(ORANG.map((o) => o.id)).size).toBe(ORANG.length)
    for (const o of ORANG) {
      expect([o.nama, o.ar, o.siapa].every(Boolean), o.id).toBe(true)
      expect(o.sumber.length, o.id).toBeGreaterThan(0)
      for (const s of o.sumber) expect(s.tautan).toMatch(/^https:\/\/(turath\.io|sunnah\.com)\//)
    }
  })
  it('setiap adegan yang didaftarkan menyebut namanya, dalam kedua bahasa', () => {
    const kamus = KAMUS_EN(), en = (s) => kamus[s] ?? s
    const hilang = []
    for (const o of ORANG) for (const [id, daftar] of Object.entries(o.di)) for (const no of daftar) {
      const teks = kisah(id).adegan[no - 1].teks
      if (!sebutan(tandai(teks, id, no)).some((x) => x.orang.id === o.id)) hilang.push(`id ${o.id} ${id}/${no}`)
      const nama = o.cari.flatMap((c) => terjemahkan(c, en).split('|'))
      if (!nama.some((n) => new RegExp(`(?<![\\p{L}’])${n}(?!\\p{L})`, 'u').test(en(teks)))) hilang.push(`en ${o.id} ${id}/${no}: ${en(teks)}`)
    }
    expect(hilang).toEqual([])
  })
  it('menandai sebutan pertama saja, dan teksnya tetap utuh', () => {
    for (const s of KISAH) s.adegan.forEach((a, i) => {
      const p = tandai(a.teks, s.id, i + 1)
      expect(p.map((x) => (typeof x === 'string' ? x : x.teks)).join('')).toBe(a.teks)
      expect(new Set(sebutan(p).map((x) => x.orang.id)).size).toBe(sebutan(p).length)
    })
  })
  it('tidak membocorkan kisah yang belum dibuka', () => {
    const bilal = ORANG.find((o) => o.id === 'bilal')
    const awal = kartu(bilal, ['diam-2'], 'terang-5')
    expect(awal.kisah.map((k) => [k.id, k.dibaca, k.jalur])).toEqual([['diam-2', false, '/sirah/diam/2'], ['terang-5', true, '/sirah/terang/5']])
    expect([awal.sisa, awal.kelak]).toEqual([1, undefined])
    const tamat = kartu(bilal, Object.keys(bilal.di), 'hijrah-9')
    expect([tamat.sisa, tamat.kelak]).toEqual([0, bilal.kelak])
  })
})

describe('Baris tahun', () => {
  it('setiap kisah masa Makkah punya keterangan waktu, dan adegan tertentu boleh berbeda', () => {
    // Perjalanan sesudahnya boleh belum punya baris tahun: layarnya cukup tidak menampilkannya.
    for (const s of PERJALANAN.filter((p) => p.no <= 10).flatMap((p) => p.daftar)) s.adegan.forEach((_, i) => {
      const w = waktu(s.id, i + 1)
      expect(w?.teks, s.id).toBeTruthy()
      for (const r of rujukan(w)) expect(r.u).toMatch(/^https:/)
    })
    expect(waktu('muda-5', 1).teks).not.toBe(waktu('muda-5', 6).teks)
  })
})
