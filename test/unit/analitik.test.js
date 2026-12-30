import { describe, expect, it } from 'vitest'
import { boleh, idSah, jalurDariHash, terapkanPilihan } from '../../src/lib/analitik.js'

const ID = 'phc_AbC123xyz789'
const simpanan = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) } }

describe('analitik', () => {
  it('hanya menerima kunci proyek PostHog', () => {
    expect(idSah(ID)).toBe(true)
    expect(idSah('')).toBe(false)
    expect(idSah(undefined)).toBe(false)
    expect(idSah('G-ABC123XYZ9')).toBe(false)
    expect(idSah('123e4567-e89b-12d3-a456-426614174000')).toBe(false)
  })
  it('mati tanpa ID, di luar produksi, atau dengan Do Not Track', () => {
    const simpan = simpanan()
    expect(boleh({ id: ID, prod: true, simpan, dnt: null })).toBe(true)
    expect(boleh({ id: undefined, prod: true, simpan, dnt: null })).toBe(false)
    expect(boleh({ id: ID, prod: false, simpan, dnt: null })).toBe(false)
    expect(boleh({ id: ID, prod: true, simpan, dnt: '1' })).toBe(false)
  })
  it('pemilik bisa mematikan dan menghidupkan di perangkatnya', () => {
    const simpan = simpanan()
    const kondisi = { id: ID, prod: true, simpan, dnt: null }
    terapkanPilihan('?analitik=mati', simpan)
    expect(boleh(kondisi)).toBe(false)
    terapkanPilihan('', simpan)
    expect(boleh(kondisi)).toBe(false)
    terapkanPilihan('?analitik=hidup', simpan)
    expect(boleh(kondisi)).toBe(true)
  })
  it('jalur layar tanpa query', () => {
    expect(jalurDariHash('#/sirah/x?a=1')).toBe('/sirah/x')
    expect(jalurDariHash('')).toBe('/')
  })
})
