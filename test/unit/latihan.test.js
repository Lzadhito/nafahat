import { describe, expect, it } from 'vitest'
import { ATURAN, jatuhTempoBaru, susunSesi, tingkatBerikut } from '../../src/lib/latihan.js'

const kartu = (id, tempo, i = 0) => ({ id, tingkat: tempo ? 1 : null, jatuh_tempo: tempo, dibuat: `2026-12-0${i}T00:00:00Z` })

describe('Jarak ulang 1, 3, 7, 14, 30 hari', () => {
  it('"Ingat" naik satu tingkat sampai batas; "Lupa" kembali ke 1 hari', () => {
    expect(ATURAN.jarakHari).toEqual([1, 3, 7, 14, 30])
    let t = 0
    const jalan = []
    for (let i = 0; i < 6; i++) { t = tingkatBerikut(t, 'ingat'); jalan.push(t) }
    expect(jalan).toEqual([1, 2, 3, 4, 5, 5])
    expect(tingkatBerikut(4, 'lupa')).toBe(1)
    expect(tingkatBerikut(0, 'lupa')).toBe(1)
  })
  it('jatuh tempo dihitung dari tanggal lokal menjawab', () => {
    expect(jatuhTempoBaru('2026-12-17', 1)).toBe('2026-12-18')
    expect(jatuhTempoBaru('2026-12-17', 3)).toBe('2026-12-24')
    expect(jatuhTempoBaru('2026-12-31', 5)).toBe('2027-01-30')
  })
})

describe('Menyusun sesi', () => {
  it('maksimal 10 kartu, paling banyak 5 baru', () => {
    const semua = [...Array.from({ length: 12 }, (_, i) => kartu(`b${i}`, null, 1)), ...Array.from({ length: 3 }, (_, i) => kartu(`j${i}`, '2026-12-16', 1))]
    const sesi = susunSesi(semua, '2026-12-17')
    expect(sesi.length).toBe(8) // 3 jatuh tempo + 5 baru
    expect(sesi.filter((k) => k.baru).length).toBe(5)
    expect(susunSesi(Array.from({ length: 20 }, (_, i) => kartu(`j${i}`, '2026-12-17', 1)), '2026-12-17').length).toBe(10)
  })
  it('yang paling lama tertunda didahulukan; hari terlewat bukan utang', () => {
    const semua = [kartu('baru-tempo', '2026-12-16'), kartu('lama', '2026-12-01'), kartu('sedang', '2026-12-10'), kartu('besok', '2026-12-18')]
    expect(susunSesi(semua, '2026-12-17').map((k) => k.id)).toEqual(['lama', 'sedang', 'baru-tempo'])
    const banyak = Array.from({ length: 30 }, (_, i) => kartu(`k${String(i).padStart(2, '0')}`, `2026-11-${String(i + 1).padStart(2, '0')}`))
    expect(susunSesi(banyak, '2026-12-17').map((k) => k.id)).toEqual(banyak.slice(0, 10).map((k) => k.id)) // batas sesi tetap 10
  })
  it('kuota hari ini memperhitungkan yang sudah dijawab', () => {
    const semua = Array.from({ length: 12 }, (_, i) => kartu(`b${i}`, null, 1))
    expect(susunSesi(semua, '2026-12-17', { total: 3, baru: 3 }).length).toBe(2)
    expect(susunSesi(semua, '2026-12-17', { total: 10, baru: 0 })).toEqual([])
  })
  it('tidak ada kartu jatuh tempo: sesi kosong', () => {
    expect(susunSesi([kartu('besok', '2026-12-18')], '2026-12-17')).toEqual([])
  })
})
