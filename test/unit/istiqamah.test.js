import { describe, expect, it } from 'vitest'
import { terhubung } from '../../src/lib/istiqamah.js'

describe('Istiqamah di Nafahat', () => {
  it('terhubung selama 30 hari sejak sinkron terakhir', () => {
    expect([terhubung(null, '2027-01-31'), terhubung('2027-01-01', '2027-01-31'), terhubung('2027-01-01', '2027-02-01')]).toEqual([false, true, false])
  })
})
