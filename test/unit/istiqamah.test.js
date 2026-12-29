import { describe, expect, it } from 'vitest'
import { bolehKartu, MULAI_KARTU, pekan, terhubung } from '../../src/lib/istiqamah.js'

describe('Istiqamah di Nafahat', () => {
  it('pekan Senin sampai Minggu', () => {
    expect([pekan('2027-01-04')[0], pekan('2027-01-10')[0], pekan('2027-01-10')[6]]).toEqual(['2027-01-04', '2027-01-04', '2027-01-10'])
  })
  it('terhubung selama 30 hari sejak sinkron terakhir', () => {
    expect([terhubung(null, '2027-01-31'), terhubung('2027-01-01', '2027-01-31'), terhubung('2027-01-01', '2027-02-01')]).toEqual([false, true, false])
  })
  it('kartu: sesudah tanggal mulai, belum pernah tersambung, belum ditutup, cukup hari', () => {
    const k = { hariIni: MULAI_KARTU, sinkron: null, ditutup: false, jumlahHari: 3 }
    expect(bolehKartu(k, 3)).toBe(true)
    expect([{ hariIni: '2027-01-04' }, { sinkron: '2026-01-01' }, { ditutup: true }, { jumlahHari: 2 }].map((x) => bolehKartu({ ...k, ...x }, 3))).toEqual([false, false, false, false])
  })
})
