import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let bunyi, dimulai, isi
beforeEach(async () => {
  dimulai = []; isi = new Map()
  vi.resetModules()
  vi.stubGlobal('localStorage', { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => isi.set(k, v), removeItem: (k) => isi.delete(k) })
  vi.stubGlobal('AudioContext', class {
    state = 'suspended'; currentTime = 5; destination = {}
    async resume() { this.state = 'running' }
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x } }
    createOscillator() { const o = { frequency: {}, connect: (x) => x, start: (t) => dimulai.push([o.frequency.value, t]), stop() {} }; return o }
  })
  bunyi = await import('../../src/lib/bunyi.js')
})
afterEach(() => vi.unstubAllGlobals())

describe('bunyi belajar', () => {
  it('menyala secara bawaan dan memainkan semua nada pada waktunya', async () => {
    expect(bunyi.bunyiNyala()).toBe(true)
    await bunyi.bunyikan('benar')
    expect(dimulai).toEqual(bunyi.NADA.benar.map((n) => [n.f, 5 + n.t]))
  })
  it('diam setelah dimatikan, berbunyi lagi setelah dinyalakan', async () => {
    bunyi.setBunyi(false)
    await bunyi.bunyikan('salah')
    expect(dimulai).toEqual([])
    bunyi.setBunyi(true)
    await bunyi.bunyikan('salah')
    expect(dimulai).toHaveLength(bunyi.NADA.salah.length)
  })
  it('perangkat tanpa Web Audio tidak menimbulkan galat', async () => {
    vi.stubGlobal('AudioContext', undefined)
    await expect(bunyi.bunyikan('selesai')).resolves.toBeUndefined()
  })
})
