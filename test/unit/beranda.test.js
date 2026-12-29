import { expect, it } from 'vitest'
import ISI from '../../data/beranda.json'
import FATIHAH from '../../public/tilawah/1.json'

it('contoh di halaman depan sama persis dengan isi aplikasi', () => {
  expect(FATIHAH.ayat[ISI.kata.a - 1][1]).toBe(ISI.kata.terjemah.id)
})
