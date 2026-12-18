import { describe, expect, it } from 'vitest'
import { batasBawaan, jamLokal, kamisPekan, selisihHari, tambahHari, tanggalLokal } from '../../src/lib/waktu.js'

describe('waktu per zona', () => {
  it('instan yang sama jatuh di tanggal berbeda untuk WIB dan Korea', () => {
    const t = '2026-12-17T16:30:00Z' // 23.30 WIB, 01.30 KST hari berikutnya
    expect(tanggalLokal(t, 'Asia/Jakarta')).toBe('2026-12-17')
    expect(tanggalLokal(t, 'Asia/Seoul')).toBe('2026-12-18')
    expect(jamLokal(t, 'Asia/Jakarta')).toBe('23:30')
    expect(jamLokal(t, 'Asia/Seoul')).toBe('01:30')
  })
  it('tengah malam lokal bukan 24:00', () => {
    expect(jamLokal('2026-12-16T17:00:00Z', 'Asia/Jakarta')).toBe('00:00')
  })
  it('hari dan pekan', () => {
    expect(tambahHari('2026-12-31', 1)).toBe('2027-01-01')
    expect(selisihHari('2026-12-10', '2026-12-17')).toBe(7)
    expect(kamisPekan('2026-12-17')).toBe('2026-12-17') // Kamis
    expect(kamisPekan('2026-12-23')).toBe('2026-12-17') // Rabu
    expect(kamisPekan('2026-12-24')).toBe('2026-12-24')
    expect(kamisPekan('2026-12-20')).toBe('2026-12-17') // Minggu
  })
  it('batas bawaan Jumat 23.59 WIB', () => {
    expect(batasBawaan('2026-12-17')).toBe('2026-12-18T16:59:00.000Z')
    expect(jamLokal(batasBawaan('2026-12-17'), 'Asia/Seoul')).toBe('01:59') // Sabtu dini hari, jam Korea
    expect(tanggalLokal(batasBawaan('2026-12-17'), 'Asia/Seoul')).toBe('2026-12-19')
  })
})
