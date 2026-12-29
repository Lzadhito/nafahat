import { expect, it } from 'vitest'
import ISI from '../../data/beranda.json'
import FATIHAH from '../../public/tilawah/1.json'
import SYARH from '../../public/tilawah/94.json'

it('contoh di halaman depan sama persis dengan isi aplikasi', () => {
  expect(FATIHAH.ayat[ISI.kata.a - 1][1]).toBe(ISI.kata.terjemah.id)
  const [ar, arti, tafsir] = SYARH.ayat[ISI.tafsir.a - 1]
  expect([ar, arti]).toEqual([ISI.tafsir.ar, ISI.tafsir.terjemah.id])
  expect(tafsir.startsWith(ISI.tafsir.kutip)).toBe(true)
})
