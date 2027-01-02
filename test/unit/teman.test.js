import { describe, expect, it } from 'vitest'
import { DOA_TEMAN, namaDepan } from '../../src/lib/teman.js'
import { pekan, senin } from '../../src/lib/waktu.js'
import { jalurDariHash } from '../../src/lib/analitik.js'

const SURAH = import.meta.glob('../../public/tilawah/{2,3,18}.json', { eager: true, import: 'default' })
const polos = (s) => s.replace(/[“”‘’"]/g, '').replace(/\.$/, '')

describe('Teman', () => {
  it('pekan Senin sampai Minggu', () => {
    expect([senin('2027-01-10'), pekan('2027-01-04')[6]]).toEqual(['2027-01-04', '2027-01-10'])
  })
  it('hanya nama depan', () => {
    expect(namaDepan('  Ahmad Fauzi ')).toBe('Ahmad')
  })
  it('doa: teks dan terjemahannya persis dari mushaf dan Kemenag', () => {
    for (const d of DOA_TEMAN) {
      const [arab, terjemah] = SURAH[`../../public/tilawah/${d.surah}.json`].ayat[d.ayat - 1]
      expect(arab.endsWith(d.arab)).toBe(true)
      expect(polos(terjemah)).toContain(polos(d.arti()))
    }
  })
  it('kode undangan dan id teman tidak ikut ke statistik', () => {
    expect([jalurDariHash('#/teman/gabung/ABCDEFGHJKMN'), jalurDariHash('#/teman/tulis/o123'), jalurDariHash('#/teman')]).toEqual(['/teman/gabung', '/teman/tulis', '/teman'])
  })
})
