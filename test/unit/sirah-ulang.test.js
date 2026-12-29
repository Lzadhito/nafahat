import { describe, expect, it } from 'vitest'
import { PERJALANAN, rujukan } from '../../src/lib/sirah/isi.js'
import { catatanBaru, perluTanya, pilihSoal, SOAL } from '../../src/lib/sirah/ulang.js'

const ZONA = 'Asia/Jakarta'
const semua = PERJALANAN.flatMap((p) => p.daftar.map((s) => s.id))
const segel = (tanggal) => `${tanggal}T03:00:00.000Z`
const jawab = (j, w) => ({ t: 2, j, w: segel(w) })

describe('Ingat lagi', () => {
  it('semuanya untuk kisah yang ada, berjawaban, dan bersumber dari adegan yang tidak dipersoalkan', () => {
    // 46 kisah Makkah, dan setiap kisah Madinah kecuali jeda-2 (seluruh adegannya dipersoalkan).
    const madinah = PERJALANAN.filter((p) => p.no >= 11).flatMap((p) => p.daftar.map((s) => s.id))
    expect(madinah.filter((id) => !SOAL[id])).toEqual(['jeda-2'])
    expect(Object.keys(SOAL)).toHaveLength(46 + madinah.length - 1)
    for (const [id, s] of Object.entries(SOAL)) {
      expect(semua, id).toContain(id)
      expect(s.pilihan[s.benar], id).toBeTruthy()
      expect(s.jawab, id).toBeTruthy()
      expect(s.sumber.jenis, id).not.toBe('d')
      expect(rujukan(s.sumber).length, id).toBeGreaterThan(0)
      expect(Boolean(s.sumber.sanad || s.sumber.hadis || s.sumber.muslim || s.sumber.sunan || s.sumber.ayat || s.sumber.hlm), id).toBe(true)
      for (const r of rujukan(s.sumber)) expect(r.u + r.t, id).not.toMatch(/undefined|\{/)
    }
  })
  it('kisah ditanyakan mulai sehari sesudah disegel', () => {
    const k = { selesai: ['arab-2'], waktu: { 'arab-2': segel('2026-01-01') }, ulang: {} }
    expect(pilihSoal(k, '2026-01-01', ZONA)).toBeNull()
    expect(pilihSoal(k, '2026-01-02', ZONA)).toBe('arab-2')
  })
  it('kisah tanpa pertanyaan atau tanpa waktu segel dilewati', () => {
    expect(pilihSoal({ selesai: ['arab-1', 'arab-2'], waktu: { 'arab-1': segel('2026-01-01') } }, '2026-02-01', ZONA)).toBeNull()
  })
  it('yang belum pernah ditanya lebih dulu, lalu yang paling lama lewat', () => {
    const waktu = Object.fromEntries(['arab-2', 'arab-3', 'arab-4'].map((id) => [id, segel('2026-01-01')]))
    const k = { selesai: Object.keys(waktu), waktu, ulang: { 'arab-2': jawab('2026-01-10', '2026-01-03'), 'arab-3': jawab('2026-01-05', '2026-01-02') } }
    expect(pilihSoal(k, '2026-02-01', ZONA)).toBe('arab-4')
    expect(pilihSoal({ ...k, selesai: ['arab-2', 'arab-3'] }, '2026-02-01', ZONA)).toBe('arab-3')
  })
  it('wajib hanya sebelum kisah baru pertama, dan paling banyak tiga sehari', () => {
    const lama = segel('2026-01-01'), hari = '2026-01-05'
    expect(perluTanya({ waktu: { 'arab-2': lama }, ulang: {} }, hari, ZONA)).toBe(true)
    expect(perluTanya({ waktu: { 'arab-2': lama, 'arab-3': segel(hari) }, ulang: {} }, hari, ZONA)).toBe(false)
    expect(perluTanya({ waktu: {}, ulang: { 'arab-2': jawab('2026-01-08', hari) } }, hari, ZONA)).toBe(false)
    const tiga = Object.fromEntries(['arab-2', 'arab-3', 'arab-4'].map((id) => [id, jawab('2026-01-08', hari)]))
    expect(pilihSoal({ selesai: ['muda-1'], waktu: { 'muda-1': lama }, ulang: tiga }, hari, ZONA)).toBeNull()
  })
  it('jarak 3, 7, 30 hari; salah atau lupa diulang besok setingkat lebih rendah', () => {
    const a = catatanBaru(undefined, true, '2026-01-01')
    expect([a.t, a.j]).toEqual([2, '2026-01-04'])
    const b = catatanBaru(a, true, '2026-01-04')
    expect([b.t, b.j]).toEqual([3, '2026-01-11'])
    const c = catatanBaru(b, true, '2026-01-11')
    expect([c.t, c.j]).toEqual([4, '2026-02-10'])
    const d = catatanBaru(c, false, '2026-02-10')
    expect([d.t, d.j]).toEqual([3, '2026-02-11'])
    expect(catatanBaru(undefined, false, '2026-01-01')).toMatchObject({ t: 1, j: '2026-01-02' })
  })
})
