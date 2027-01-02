import { describe, expect, it } from 'vitest'
import { catatTamu, pratinjau, ringkasanTamu, TAMU_KOSONG } from '../../src/lib/tamu.js'

const kini = Date.parse('2026-12-29T03:00:00Z') // 10.00 WIB
const x = (lain) => ({ kunci: 'kunci-uji', waktu: new Date(kini).toISOString(), jenis: 'pelajaran', pelajaran: 's114a1-6~1', kata: [{ kunci: 'a|b', lokasi: '114:1:1', benar: true }], ...lain })
const tes = (benar) => x({ jenis: 'penempatan', pelajaran: null, kata: Array.from({ length: 10 }, (_, i) => ({ kunci: `k${i}|a`, lokasi: `1:1:${i + 1}`, benar: i < benar })) })

describe('Progres tanpa akun', () => {
  it('kosong: belum punya profil', () => {
    expect(ringkasanTamu(TAMU_KOSONG, kini)).toEqual({ hari_ini: '2026-12-29', profil: null, salat: null, xp_hari_ini: 0, istiqamah: 0, kata: {}, selesai: [], tuntas: [], pahami: {}, penempatan: null })
  })
  it('istiqamah menghitung hari beruntun dan putus bila sehari terlewat', () => {
    const hari = (n) => new Date(kini - n * 86400000).toISOString()
    const k = [3, 1, 0].reduce((s, n) => catatTamu(s, x({ waktu: hari(n) })), TAMU_KOSONG)
    const r = ringkasanTamu(k, kini)
    expect(r).toMatchObject({ istiqamah: 2, xp_hari_ini: 15, selesai: ['s114a1-6~1'] })
    expect(pratinjau({ ringkasan: r, sirah: ['hijrah-1'], tafsir: [], terakhir: hari(0) })).toEqual({ kata: 1, pelajaran: 1, tuntas: [], istiqamah: 2, sirah: 1, tafsir: 0, terakhir: hari(0) })
  })
  it('tes penempatan: hanya bila lulus Al-Fatihah tuntas dan katanya masuk jadwal', () => {
    expect(ringkasanTamu(catatTamu(TAMU_KOSONG, tes(7)), kini)).toMatchObject({ tuntas: [], kata: {}, penempatan: { benar: 7, jumlah: 10 } })
    const lulus = ringkasanTamu(catatTamu(TAMU_KOSONG, tes(8)), kini)
    expect(lulus.tuntas).toEqual(['s1a1-7'])
    expect(Object.keys(lulus.kata)).toHaveLength(10)
  })
})
