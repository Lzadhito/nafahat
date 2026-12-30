import { describe, expect, it } from 'vitest'
import { waktuAdegan } from '../../src/lib/sirah/suasana.js'

describe('Waktu adegan', () => {
  it('mengenali waktu kejadian dalam dua bahasa', () => {
    expect([waktuAdegan('Pada malam 27 Safar beliau tiba'), waktuAdegan('They left that night'), waktuAdegan('Saat subuh mereka turun'), waktuAdegan('She cried in the evening')]).toEqual(['malam', 'malam', 'fajar', 'senja'])
  })
  it('hitungan malam bukan suasana', () => {
    expect([waktuAdegan('Beliau mengepung lima belas malam'), waktuAdegan('for fifteen nights'), waktuAdegan(undefined)]).toEqual([null, null, null])
  })
})
