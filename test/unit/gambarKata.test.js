import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import FOTO from '../../data/mufradat/foto.json' with { type: 'json' }
import INTI from '../../data/mufradat/inti.json' with { type: 'json' }
import { calonPengecohGambar, daftarFoto, gambarKata } from '../../src/lib/mufradat/gambar.js'

describe('foto kata', () => {
  it('tiap foto punya lema, berkas, pemotret, dan tautan sumbernya', () => {
    for (const [lema, f] of Object.entries(FOTO)) {
      expect(INTI.kata[lema], lema).toBeTruthy()
      expect(existsSync(`public/kata/${f.berkas}.webp`), f.berkas).toBe(true)
      expect(f.oleh, lema).toBeTruthy()
      expect(f.url, lema).toMatch(/^https:\/\/www\.flickr\.com\/photos\//)
    }
    expect(daftarFoto().length).toBe(new Set(Object.values(FOTO).map((f) => f.berkas)).size)
  })
  it('pengecoh tidak pernah berbagi foto dengan jawabannya atau dengan sesamanya', () => {
    for (const lema of Object.keys(FOTO)) {
      const calon = calonPengecohGambar(`inti|${lema}`).map((k) => gambarKata(k).src)
      expect(calon).not.toContain(gambarKata(`inti|${lema}`).src)
      expect(new Set(calon).size).toBe(calon.length)
      if (calon.length) expect(calon.length).toBeGreaterThanOrEqual(3)
    }
    expect(calonPengecohGambar('inti|سَماء')).toEqual([])
    expect(calonPengecohGambar('imbuhan|al')).toEqual([])
  })
})
