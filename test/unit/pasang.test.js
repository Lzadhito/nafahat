import { describe, expect, it } from 'vitest'
import { iosSafari, sedangDitunda, TUNDA_MS, tundakan } from '../../src/lib/pasang.js'

const simpanan = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'

describe('pasang aplikasi', () => {
  it('mengenali Safari iOS saja', () => {
    expect(iosSafari(SAFARI)).toBe(true)
    expect(iosSafari(SAFARI.replace('Version/17.0', 'CriOS/120 ') )).toBe(false)
    expect(iosSafari('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605 Version/17 Safari/605', 5)).toBe(true)
    expect(iosSafari('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605 Version/17 Safari/605', 0)).toBe(false)
    expect(iosSafari('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537')).toBe(false)
  })
  it('menunda selama dua pekan setelah ditutup', () => {
    const s = simpanan()
    expect(sedangDitunda(s, 1000)).toBe(false)
    tundakan(s, 1000)
    expect(sedangDitunda(s, 1000 + TUNDA_MS - 1)).toBe(true)
    expect(sedangDitunda(s, 1000 + TUNDA_MS)).toBe(false)
  })
})
