import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import DATA from '../../data/lukisan.json' with { type: 'json' }
import EN from '../../src/bahasa/en/antarmuka.json' with { type: 'json' }
import { pemandangan } from '../../src/lib/sirah/gambar.js'
import { PERJALANAN } from '../../src/lib/sirah/isi.js'
import { lukisanKisah } from '../../src/lib/sirah/lukisan.js'

describe('lukisan kisah', () => {
  it('tiap lukisan punya berkas, asal, dan keterangan dua bahasa', () => {
    for (const [k, l] of Object.entries(DATA.lukisan)) {
      expect(existsSync(`public/lukisan/${k}.webp`), k).toBe(true)
      expect(l.judul && l.oleh, k).toBeTruthy()
      expect(l.url, k).toMatch(/^https:\/\/(collection\.cooperhewitt\.org|americanart\.si\.edu|www\.metmuseum\.org)\//)
      expect(EN[l.tempat], l.tempat).toBeTruthy()
    }
    expect(readdirSync('public/lukisan').length).toBe(Object.keys(DATA.lukisan).length)
  })
  it('pasangannya menunjuk kisah dan lukisan yang ada, dan semua lukisan terpakai', () => {
    const id = new Set(PERJALANAN.flatMap((p) => p.daftar.map((s) => s.id)))
    expect(Object.keys(DATA.kisah).filter((k) => !id.has(k))).toEqual([])
    expect(new Set(Object.values(DATA.kisah).map((x) => x.split(':')[0]))).toEqual(new Set(Object.keys(DATA.lukisan)))
    expect(Object.values(DATA.kisah).filter((x) => !/^[a-z-]+(:malam)?$/.test(x))).toEqual([])
  })
  it('dua kisah berurutan tidak memakai lukisan yang sama', () => {
    for (const p of PERJALANAN) p.daftar.forEach((_, i) => {
      const [a, b] = [lukisanKisah(p.id, i + 1), lukisanKisah(p.id, i + 2)]
      if (a && b) expect(a.src, `${p.id}-${i + 1}`).not.toBe(b.src)
    })
  })
  it('kisah tanpa lukisan tetap bergambar', () => {
    expect(pemandangan('hijrah', 6)).toContain('/lukisan/tebing-petra.webp')
    expect(pemandangan('fath', 4, 'kabah')).toContain('sirah-gambar')
  })
})
