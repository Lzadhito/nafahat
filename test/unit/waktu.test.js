import { describe, expect, it } from 'vitest'
import { selisihHari, tambahHari, tanggalLokal } from '../../src/lib/waktu.js'

describe('waktu per zona', () => {
  it('instan yang sama jatuh di tanggal berbeda untuk WIB dan Korea', () => {
    const t = '2026-12-17T16:30:00Z' // 23.30 WIB, 01.30 KST hari berikutnya
    expect(tanggalLokal(t, 'Asia/Jakarta')).toBe('2026-12-17')
    expect(tanggalLokal(t, 'Asia/Seoul')).toBe('2026-12-18')
  })
  it('tambah dan selisih hari', () => {
    expect(tambahHari('2026-12-31', 1)).toBe('2027-01-01')
    expect(selisihHari('2026-12-10', '2026-12-17')).toBe(7)
  })
})
