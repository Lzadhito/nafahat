import { describe, expect, it } from 'vitest'
import { BAGIAN, PERJALANAN } from '../../src/lib/sirah/isi.js'
import { bagianDari, bagianSirah, kemajuan } from '../../src/lib/sirah/tujuan.js'

const semuaKisah = PERJALANAN.flatMap((p) => p.daftar.map((s) => s.id))
const bagianKisah = (i) => bagianSirah([])[i].kisah.map((k) => k.id)

describe('Tujuan Sirah', () => {
  it('177 kisah dalam enam bagian 12, 50, 53, 26, 27, 9', () => {
    expect(semuaKisah).toHaveLength(177)
    expect(bagianSirah([]).map((b) => b.total)).toEqual([12, 50, 53, 26, 27, 9])
    expect(kemajuan([]).total).toBe(177)
  })

  it('kisah m- dari "Sehari bersama sirah" tidak dihitung', () => {
    const k = kemajuan(['m-arab-1', 'm-muda-2', 'm-wahyu-1'])
    expect(k.dibaca).toBe(0)
    expect(k.kini.i).toBe(0)
    expect(k.kini.sisa).toBe(12)
  })

  it('mulai dari nol: bagian pertama sebagai tujuan, sisa 12', () => {
    const k = kemajuan([])
    expect(k.kini.i).toBe(0)
    expect(k.kini.sisa).toBe(12)
    expect(k.dibaca).toBe(0)
  })

  it('mulai dari Badr: tujuan Hudaibiyah, bagian sebelumnya tetap tanpa tanda usai', () => {
    const badr = PERJALANAN.find((p) => p.id === 'badar').daftar.map((s) => s.id)
    const k = kemajuan(badr)
    expect(k.kini.i).toBe(2)
    expect(k.kini.dibaca).toBe(badr.filter((id) => bagianKisah(2).includes(id)).length)
    expect(bagianSirah(badr)[0].usai).toBe(false)
  })

  it('kisah yang tidak berurutan tetap dihitung', () => {
    const satu = bagianKisah(0)[3]
    const k = kemajuan([satu])
    expect(k.bagian[0].dibaca).toBe(1)
    expect(k.kini.i).toBe(0)
  })

  it('bagian usai ketika semua kisahnya sudah disegel, lalu tujuan berpindah', () => {
    const k = kemajuan(bagianKisah(0))
    expect(k.bagian[0].usai).toBe(true)
    expect(k.kini.i).toBe(1)
    expect(k.kini.sisa).toBe(50)
  })

  it('semua kisah dibaca: tidak ada kartu tujuan', () => {
    const k = kemajuan(semuaKisah)
    expect(k.kini).toBeNull()
    expect(k.dibaca).toBe(177)
    expect(bagianSirah(semuaKisah).every((b) => b.usai)).toBe(true)
  })

  it('bagianDari menemukan bagian sebuah perjalanan', () => {
    expect(bagianDari('hijrah')).toBe(1)
    expect(bagianDari('arab')).toBe(0)
    expect(BAGIAN.length).toBe(6)
  })
})
