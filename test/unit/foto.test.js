import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import DATA from '../../data/foto-sirah.json' with { type: 'json' }
import EN from '../../src/bahasa/en/antarmuka.json' with { type: 'json' }
import { pemandangan } from '../../src/lib/sirah/gambar.js'
import { PERJALANAN } from '../../src/lib/sirah/isi.js'

describe('foto tempat di Sirah', () => {
  it('tiap foto punya berkas, asal, lisensi bebas, dan keterangan dua bahasa', () => {
    for (const [k, f] of Object.entries(DATA.foto)) {
      expect(existsSync(`public/sirah-foto/${k}.webp`), k).toBe(true)
      expect(f.oleh, k).toBeTruthy()
      expect(['PD', 'CC0'], k).toContain(f.lisensi)
      expect(f.url, k).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      expect(EN[f.tempat], f.tempat).toBeTruthy()
    }
    expect(readdirSync('public/sirah-foto').length).toBe(Object.keys(DATA.foto).length)
  })
  it('pasangannya menunjuk kisah dan foto yang ada, dan semua foto terpakai', () => {
    const id = new Set(PERJALANAN.flatMap((p) => p.daftar.map((s) => s.id)))
    expect(Object.keys(DATA.kisah).filter((k) => !id.has(k))).toEqual([])
    expect(new Set(Object.values(DATA.kisah))).toEqual(new Set(Object.keys(DATA.foto)))
  })
  it('kisah berfoto menampilkan fotonya, kisah lain tetap bergambar', () => {
    expect(pemandangan('uhud', 3)).toContain('/sirah-foto/uhud.webp')
    expect(pemandangan('fath', 4, 'kabah')).toContain('sirah-gambar')
  })
})
