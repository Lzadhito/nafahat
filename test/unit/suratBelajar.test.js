import { expect, it } from 'vitest'
import THAHA from '../../public/tilawah/20.json'
import SUMBER from '../../src/komponen/SuratBelajar.jsx?raw'

const [arab, terjemah] = THAHA.ayat[113]
const polos = (s) => s.replace(/[“”‘’"]/g, '')

it('doa di surat belajar persis bagian akhir Thaha: 114', () => {
  expect(arab.endsWith(SUMBER.match(/DOA = '([^']+)'/)[1])).toBe(true)
})

it('terjemahannya persis terjemahan Kemenag', () => {
  const teks = SUMBER.match(/t\('“… (.+?)’”'\)/)[1]
  expect(polos(terjemah).endsWith(polos(teks))).toBe(true)
})
