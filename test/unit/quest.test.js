import { describe, expect, it } from 'vitest'
import MOMEN from '../../data/quest/momen.json'
import SALAT from '../../data/quest/salat.json'
import JUZ30 from '../../data/tafsir/juz30.json'
import ULANG from '../../data/sirah/ulang.json'
import { KAMUS_EN } from '../../scripts/cari-teks.mjs'
import { meredup, tanyaBawa, tigaPilihan } from '../../src/lib/quest/inti.js'
import { idSah } from '../../src/lib/tilawah/isi.js'
import { pratinjau } from '../../src/lib/tamu.js'
import { berikutnya, perjalanan } from '../../src/lib/sirah/isi.js'
import { perluTanya, pilihSoal } from '../../src/lib/sirah/ulang.js'
import { SELESAI_SAH } from '../../worker/sirah.js'

const SURAH = import.meta.glob('../../public/tilawah/*.json', { eager: true, import: 'default' })

describe('Sehari bersama sirah', () => {
  it('setiap momen menunjuk kisah, adegan, dan pelajaran bersumber yang ada', () => {
    const id = MOMEN.momen.map((m) => m.id)
    for (const m of MOMEN.momen) {
      const [p, no] = m.id.split('-'), surat = perjalanan(p).daftar[no - 1]
      expect(surat.id).toBe(m.id)
      for (const i of m.adegan) expect(surat.adegan[i]?.teks, `${m.id} adegan ${i}`).toBeTruthy()
      expect(Object.keys(surat.pelajaran).length).toBeGreaterThan(1)
      expect(m.lain).toHaveLength(2)
      for (const x of m.lain) { expect(id).toContain(x); expect(x).not.toBe(m.id) }
    }
  })
  it('semua teks momen punya terjemahan Inggris', () => {
    const kamus = KAMUS_EN()
    expect(MOMEN.momen.flatMap((m) => [m.waktu, m.momen, m.sit]).filter((x) => !(x in kamus))).toEqual([])
  })
  it('momen tersimpan sebagai "m-<kisah>" tanpa mengganggu peta, "Ingat lagi", dan pratinjau', () => {
    expect(SELESAI_SAH('m-akhlak-1')).toBe(true)
    expect(SELESAI_SAH('akhlak-1')).toBe(true)
    expect(SELESAI_SAH('m-badar-1')).toBe(false)
    expect(berikutnya(['muda-1', 'm-akhlak-1']).id).toBe('muda')
    const hari = '2027-01-02', zona = 'Asia/Jakarta'
    expect(perluTanya({ waktu: { 'm-akhlak-1': '2027-01-02T03:00:00Z' } }, hari, zona)).toBe(true)
    const soal = Object.keys(ULANG.soal)[0]
    expect(pilihSoal({ selesai: [`m-${soal}`], waktu: { [`m-${soal}`]: '2026-01-01T00:00:00Z' } }, hari, zona)).toBeNull()
    expect(pratinjau({ ringkasan: { kata: {}, selesai: [], tuntas: [] }, sirah: ['muda-1', 'm-akhlak-1'], tafsir: ['p112', '1:1'] })).toMatchObject({ sirah: 1, tafsir: 1 })
  })
})

describe('Memahami surah salatku', () => {
  it('setiap surah punya berkas ayat dan id progres yang sah', () => {
    for (const s of SALAT.surah) {
      expect(SURAH[`../../public/tilawah/${s}.json`].ayat.length).toBeGreaterThanOrEqual(3)
      expect(idSah(`p${s}`)).toBe(true)
    }
    expect(idSah('p2')).toBe(false)
  })
  it('kutipan pengantar disalin dari juz 30 dengan halamannya', () => {
    const teks = JSON.stringify(JUZ30)
    for (const k of Object.values(SALAT.pengantar)) expect(teks).toContain(k.kutip)
  })
})

describe('Aturan bersama', () => {
  it('yang dibawa ditanyakan mulai besoknya', () => {
    expect(tanyaBawa({ hari: '2027-01-01' }, '2027-01-01')).toBe(false)
    expect(tanyaBawa({ hari: '2027-01-01' }, '2027-01-02')).toBe(true)
    expect(tanyaBawa(undefined, '2027-01-02')).toBe(false)
  })
  it('meredup saat jatuh tempo; tanpa jadwal tidak meredup', () => {
    expect(meredup({ j: '2027-01-02' }, '2027-01-02')).toBe(true)
    expect(meredup({ j: '2027-01-03' }, '2027-01-02')).toBe(false)
    expect(meredup(undefined, '2027-01-02')).toBe(false)
  })
  it('tiga pilihan selalu memuat yang benar, tanpa kembar', () => {
    for (let i = 0; i < 30; i++) {
      const x = tigaPilihan(3, [0, 1, 2, 3, 4, 5, 6])
      expect(x).toContain(3)
      expect(new Set(x).size).toBe(3)
    }
  })
})

describe('Kata yang dulu dibawa ke salat', () => {
  it('menjadi ayat tempat katanya berada; tidak menimpa ayat yang sudah dibawa; sekali saja', async () => {
    const isi = new Map()
    globalThis.localStorage ??= { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => isi.set(k, v), removeItem: (k) => isi.delete(k) }
    const { lepasBawa, muatQuest, pindahkanBawaKata } = await import('../../src/lib/quest/toko.js')
    const kata = { 'inti|x': { l: '112:2:1' } }, lama = { baca: ['1:1'], tawar: null, bawa: { kunci: 'inti|x', tanggal: '2027-01-01' } }
    expect(pindahkanBawaKata(lama, kata)).toEqual({ baca: ['1:1'] })
    expect(muatQuest().bawa.tafsir).toEqual({ s: 112, a: 1, hari: '2027-01-01' })
    pindahkanBawaKata({ ...lama, bawa: { kunci: 'inti|x', tanggal: '2027-01-09' } }, kata)
    expect(muatQuest().bawa.tafsir.hari).toBe('2027-01-01')
    lepasBawa('tafsir')
    expect(pindahkanBawaKata({ baca: [] }, kata)).toBeNull()
  })
})
