import { describe, expect, it } from 'vitest'
import { isiPesan, perluPengingatBatas, perluPengingatLatihan, perluPengingatUstadz } from '../../src/lib/pengingat.js'

const U = (iso) => Date.parse(iso)
const dasar = { jamIngat: '18:00', ingatAktif: true, jumlahKartu: 3, sudahBerlatihHariIni: false }

describe('Pengingat latihan menurut jam lokal', () => {
  const t = U('2031-01-10T10:30:00Z') // WIB 17.30, Korea 19.30
  it('WIB belum waktunya, Korea sudah', () => {
    expect(perluPengingatLatihan({ ...dasar, sekarang: t, zona: 'Asia/Jakarta' })).toBe(false)
    expect(perluPengingatLatihan({ ...dasar, sekarang: t, zona: 'Asia/Seoul' })).toBe(true)
  })
  it('dilewati bila sudah berlatih, dimatikan, atau tidak ada kartu', () => {
    const k = { ...dasar, sekarang: t, zona: 'Asia/Seoul' }
    expect(perluPengingatLatihan({ ...k, sudahBerlatihHariIni: true })).toBe(false)
    expect(perluPengingatLatihan({ ...k, ingatAktif: false })).toBe(false)
    expect(perluPengingatLatihan({ ...k, jumlahKartu: 0 })).toBe(false)
  })
})

describe('Pengingat batas setor', () => {
  const batas = '2031-01-11T16:59:00Z'
  it('hanya dalam 24 jam sebelum batas dan bila belum setor', () => {
    expect(perluPengingatBatas({ sekarang: U('2031-01-10T10:00:00Z'), batas, sudahSetor: false })).toBe(false) // 31 jam lagi
    expect(perluPengingatBatas({ sekarang: U('2031-01-10T18:00:00Z'), batas, sudahSetor: false })).toBe(true)
    expect(perluPengingatBatas({ sekarang: U('2031-01-10T18:00:00Z'), batas, sudahSetor: true })).toBe(false)
    expect(perluPengingatBatas({ sekarang: U('2031-01-12T00:00:00Z'), batas, sudahSetor: false })).toBe(false) // lewat batas
  })
})

describe('Pengingat ustadz', () => {
  it('hanya bila ada yang menunggu dan sudah jam ingatnya', () => {
    const k = { jamIngat: '18:00', ingatAktif: true, zona: 'Asia/Jakarta', menunggu: 2 }
    expect(perluPengingatUstadz({ ...k, sekarang: U('2031-01-10T10:30:00Z') })).toBe(false)
    expect(perluPengingatUstadz({ ...k, sekarang: U('2031-01-10T11:30:00Z') })).toBe(true)
    expect(perluPengingatUstadz({ ...k, sekarang: U('2031-01-10T11:30:00Z'), menunggu: 0 })).toBe(false)
  })
})

describe('Isi pesan', () => {
  it('pesan koreksi tidak memuat rincian apa pun selain ajakan membuka', () => {
    const isi = isiPesan.koreksi({ nama: 'Dito' })
    expect(isi).toBe("Assalamu'alaikum Dito. Koreksi bacaanmu sudah siap dibuka.")
    expect(isi).not.toMatch(/kata|kategori|salah|i'rab/i)
  })
})
