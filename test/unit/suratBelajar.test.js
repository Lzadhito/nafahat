import { expect, it } from 'vitest'
import THAHA from '../../public/tilawah/20.json'
import { DOA } from '../../src/lib/doa.js'

const polos = (s) => s.replace(/[“”‘’"]/g, '')
const ayat = (a, b) => THAHA.ayat.slice(a - 1, b)

it.each([['QS. Thaha: 114', 114, 114], ['QS. Thaha: 25–28', 25, 28]])('%s: teks dan terjemahannya persis dari mushaf dan Kemenag', (sumber, a, b) => {
  const doa = DOA.find((d) => d.sumber() === sumber)
  const arab = ayat(a, b).map((x) => x[0]).join(' ').replace('قَالَ ', '')
  const terjemah = polos(ayat(a, b).map((x) => x[1]).join(' '))
  expect(arab.endsWith(doa.arab)).toBe(true)
  expect(terjemah).toContain(polos(doa.arti()).replace(/\.$/, ''))
})
