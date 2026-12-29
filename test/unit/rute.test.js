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
    expect(rute.arahkan('/uji')).toBe('/akun')
    for (const tetap of ['/setor', '/latihan', '/koreksi/k1', '/ustadz/koreksi/k1', '/']) expect(rute.arahkan(tetap)).toBe(tetap)
  })
  it('kerja fokus dibuka sebagai lembar layar penuh dengan induk yang benar', () => {
    expect(rute.lembar('/setor').induk).toBe('/')
    expect(rute.lembar('/latihan').induk).toBe('/')
    expect(rute.lembar('/koreksi/k1').induk).toBe('/koreksi')
    expect(rute.lembar('/ustadz/koreksi/k1').induk).toBe('/')
    expect(rute.lembar('/kelas/matn/h1').induk).toBe('/kelas/matn')
    expect(rute.lembar('/kata/belajar/s1a1-7~1').induk).toBe('/kata')
    expect(rute.lembar('/kata/belajar/lanjut')).toEqual({ judul: 'Belajar', induk: '/kata' })
    expect(rute.arahkan('/kata/belajar/murajaah')).toBe('/kata/belajar/lanjut')
    expect(rute.lembar('/kata/kenal')).toEqual({ judul: 'Kata yang kukenal', induk: '/kata' })
    expect(rute.lembar('/kata/pilih').induk).toBe('/kata')
    expect(rute.lembar('/koreksi')).toEqual({ judul: 'Buku koreksi', induk: '/' })
    for (const k of ['/kelas', '/kelas/pekan', '/kelas/orang', '/kelas/matn', '/kelas/laporan']) expect(rute.lembar(k)).toEqual({ judul: 'Kelola kelas', induk: '/' })
    expect(rute.lembar('/sirah/hijrah')).toEqual({ judul: 'Hijrah', induk: '/sirah' })
    expect(rute.lembar('/sirah/hijrah/3').induk).toBe('/sirah/hijrah')
    expect(rute.arahkan('/sirah/badar')).toBe('/sirah')
    expect(rute.arahkan('/sirah/sumber')).toBe('/sirah/sumber')
    expect(rute.lembar('/tilawah/2/6-10')).toEqual({ judul: 'Al-Baqarah 6–10', induk: '/tilawah' })
    expect(rute.lembar('/tilawah/2/6-10/8').induk).toBe('/tilawah/2/6-10')
    for (const salah of ['/tilawah/115/1-2', '/tilawah/1/1-8', '/tilawah/2/9-3', '/tilawah/2']) expect(rute.arahkan(salah)).toBe('/tilawah')
    for (const tetap of ['/tilawah', '/tilawah/sumber', '/tilawah/2/6-10/8']) expect(rute.arahkan(tetap)).toBe(tetap)
    for (const tab of ['/', '/kata', '/sirah', '/tilawah']) expect(rute.lembar(tab)).toBeNull()
  })
  it('tab bawah hanya fitur utama; Tilawah baru untuk ustadz dan admin', () => {
    expect(rute.tabUntuk(['peserta']).map((x) => [x.j, x.t])).toEqual([['/', 'Matn'], ['/kata', 'Mufradat'], ['/sirah', 'Sirah']])
    for (const p of [['ustadz'], ['peserta', 'admin']]) expect(rute.tabUntuk(p).map((x) => x.t)).toEqual(['Matn', 'Mufradat', 'Sirah', 'Tilawah'])
    expect(rute.segmenKelas(['ustadz']).map((s) => s.k)).toEqual(['pekan', 'matn'])
    expect(rute.segmenKelas(['admin']).map((s) => s.k)).toEqual(['pekan', 'orang', 'matn', 'laporan'])
  })
  it('tanpa akun: Mufradat dan Sirah terbuka, kelas dan akun perlu masuk', () => {
    expect(rute.tabUntuk(null).map((x) => x.j)).toEqual(['/kata', '/sirah'])
    for (const j of ['/', '/kata', '/kata/belajar/lanjut', '/sirah/hijrah/2', '/tilawah/2/6-10']) expect(rute.perluMasuk(j)).toBe(false)
    for (const j of ['/masuk', '/akun', '/setor', '/latihan', '/koreksi/k1', '/kelas/pekan', '/ustadz/koreksi/k1', '/katalain']) expect(rute.perluMasuk(j)).toBe(true)
  })
  it('tab aktif mengikuti awalan jalur', () => {
    expect(rute.tabAktif('/kata', '/kata')).toBe(true)
    expect(rute.tabAktif('/kata', '/')).toBe(false)
  })
})
