import { beforeAll, describe, expect, it } from 'vitest'

let rute
beforeAll(async () => {
  // Router membaca location dan mendengar hashchange saat dimuat; cukup tiruan kecil di Node.
  globalThis.location = { hash: '#/', pathname: '/', search: '' }
  globalThis.history = { replaceState: () => {} }
  globalThis.window = { addEventListener: () => {}, scrollTo: () => {} }
  rute = await import('../../src/rute.js')
})

describe('Router: sedikit layar untuk HP', () => {
  it('jalur lama dari pesan pengingat diarahkan ke jalur baru', () => {
    expect(rute.arahkan('/buku')).toBe('/koreksi')
    expect(rute.arahkan('/ustadz/antrean')).toBe('/')
    expect(rute.arahkan('/admin/pesan')).toBe('/')
    expect(rute.arahkan('/ustadz/penugasan')).toBe('/kelas/pekan')
    expect(rute.arahkan('/admin/peserta')).toBe('/kelas/orang')
    expect(rute.arahkan('/admin/matn')).toBe('/kelas/matn')
    expect(rute.arahkan('/admin/matn/h1')).toBe('/kelas/matn/h1')
    expect(rute.arahkan('/pengaturan')).toBe('/akun')
    for (const tetap of ['/setor', '/latihan', '/koreksi/k1', '/ustadz/koreksi/k1', '/']) expect(rute.arahkan(tetap)).toBe(tetap)
  })
  it('kerja fokus dibuka sebagai lembar layar penuh dengan induk yang benar', () => {
    expect(rute.lembar('/setor').induk).toBe('/')
    expect(rute.lembar('/latihan').induk).toBe('/')
    expect(rute.lembar('/koreksi/k1').induk).toBe('/koreksi')
    expect(rute.lembar('/ustadz/koreksi/k1').induk).toBe('/')
    expect(rute.lembar('/kelas/matn/h1').induk).toBe('/kelas/matn')
    expect(rute.lembar('/kata/belajar/s1a1-7~1').induk).toBe('/kata')
    expect(rute.lembar('/kata/belajar/murajaah').judul).toBe('Murajaah')
    expect(rute.lembar('/kata/pilih').induk).toBe('/kata')
    for (const tab of ['/', '/koreksi', '/kelas', '/kelas/matn', '/kata']) expect(rute.lembar(tab)).toBeNull()
  })
  it('tab bawah paling banyak empat, menurut peran; Mufradat untuk semua', () => {
    const t = (peran) => rute.tabUntuk(peran).map((x) => x.t)
    expect(t(['peserta'])).toEqual(['Hari ini', 'Mufradat', 'Koreksi'])
    expect(t(['ustadz'])).toEqual(['Hari ini', 'Mufradat', 'Kelas'])
    expect(t(['peserta', 'admin'])).toEqual(['Hari ini', 'Mufradat', 'Koreksi', 'Kelas'])
    expect(t(['peserta', 'ustadz', 'admin'])).toHaveLength(4)
    expect(rute.segmenKelas(['ustadz']).map((s) => s.k)).toEqual(['pekan', 'matn'])
    expect(rute.segmenKelas(['admin']).map((s) => s.k)).toEqual(['pekan', 'orang', 'matn', 'laporan'])
  })
  it('tab aktif mengikuti awalan jalur', () => {
    expect(rute.tabAktif('/kelas/orang', '/kelas')).toBe(true)
    expect(rute.tabAktif('/koreksi', '/')).toBe(false)
  })
})
