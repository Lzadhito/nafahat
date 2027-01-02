import { describe, expect, it } from 'vitest'
import { DOA_TEMAN, giliran, namaLingkar } from '../../src/lib/teman.js'
import { pekan, senin } from '../../src/lib/waktu.js'
import { jalurDariHash } from '../../src/lib/analitik.js'

const SURAH = import.meta.glob('../../public/tilawah/{2,3,18}.json', { eager: true, import: 'default' })
const polos = (s) => s.replace(/[“”‘’"]/g, '').replace(/\.$/, '')

describe('Teman', () => {
  it('pekan Senin sampai Minggu', () => {
    expect([senin('2027-01-10'), pekan('2027-01-04')[6]]).toEqual(['2027-01-04', '2027-01-10'])
  })
  it('giliran: tidak pernah diri sendiri, tiap orang mendapat satu, dan berganti tiap pekan', () => {
    const ids = ['a', 'b', 'c', 'd']
    for (const s of ['2027-01-04', '2027-01-11']) {
      const g = ids.map((x) => giliran(ids, x, s))
      expect(g.every((x, i) => x !== ids[i])).toBe(true)
      expect(new Set(g).size).toBe(4)
    }
    expect(giliran(ids, 'a', '2027-01-04')).not.toBe(giliran(ids, 'a', '2027-01-11'))
    expect(giliran(['a'], 'a', '2027-01-04')).toBeNull()
  })
  it('nama depan; yang kembar memakai nama lengkap', () => {
    expect(namaLingkar(['Ahmad Fauzi', 'ahmad Yani', 'Bilal Saputra'])).toEqual(['Ahmad Fauzi', 'ahmad Yani', 'Bilal'])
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
