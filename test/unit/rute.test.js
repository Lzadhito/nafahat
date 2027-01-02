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
  it('jalur lama diarahkan ke jalur baru; layar awal adalah Sirah', () => {
    expect(rute.jalur()).toBe('/sirah')
    expect(rute.arahkan('/')).toBe('/sirah')
    expect(rute.arahkan('/pengaturan')).toBe('/akun')
    expect(rute.arahkan('/uji')).toBe('/akun')
  })
  it('tautan kelas matn yang lama diteruskan ke BIP dengan jalur yang sama; tautan lain tidak', () => {
    for (const j of ['/setor', '/latihan', '/cek/p1', '/buku', '/koreksi', '/koreksi/k1', '/kelas/matn/h1', '/ustadz/antrean', '/admin/peserta']) expect(rute.tautanKelas(j)).toBe(`https://bip.lzadhito.com/#${j}`)
    for (const j of ['/', '/kata', '/kata/kenal', '/sirah/hijrah', '/tilawah', '/akun', '/koreksian']) expect(rute.tautanKelas(j)).toBeNull()
  })
  it('kerja fokus dibuka sebagai lembar layar penuh dengan induk yang benar', () => {
    expect(rute.lembar('/kata/belajar/s1a1-7~1').induk).toBe('/kata')
    expect(rute.lembar('/kata/belajar/lanjut')).toEqual({ judul: 'Kata baru', induk: '/kata' })
    expect(rute.lembar('/kata/belajar/murajaah')).toEqual({ judul: 'Murajaah', induk: '/kata' })
    expect(rute.lembar('/kata/kenal')).toEqual({ judul: 'Kata yang kukenal', induk: '/kata' })
    expect(rute.lembar('/kata/pilih').induk).toBe('/kata')
    expect(rute.lembar('/kata/shalat')).toEqual({ judul: 'Salatku', induk: '/kata' })
    expect(rute.lembar('/kata/shalat/112')).toEqual({ judul: 'Al-Ikhlas', induk: '/kata/shalat' })
    expect(rute.lembar('/kata/shalat/112/4')).toEqual({ judul: 'Al-Ikhlas ayat 4', induk: '/kata/shalat' })
    for (const j of ['/kata/shalat/115', '/kata/shalat/112/5', '/kata/shalat/x', '/tilawah/salat', '/tilawah/salat/2']) expect(rute.arahkan(j)).toBe('/kata/shalat')
    expect(rute.arahkan('/tilawah/salat/bekal')).toBe('/kata/shalat/bekal')
    expect(rute.lembar('/tilawah/salat/112').induk).toBe('/kata/shalat')
    expect(rute.lembar('/sirah/hijrah')).toEqual({ judul: 'Hijrah', induk: '/sirah' })
    expect(rute.lembar('/sirah/hijrah/3').induk).toBe('/sirah/hijrah')
    expect(rute.arahkan('/sirah/belumada')).toBe('/sirah')
    expect(rute.arahkan('/sirah/sumber')).toBe('/sirah/sumber')
    expect(rute.lembar('/tilawah/2/6-10')).toEqual({ judul: 'Al-Baqarah 6–10', induk: '/tilawah/pilih' })
    expect(rute.lembar('/tilawah/2/6-10/8').induk).toBe('/tilawah/2/6-10')
    for (const salah of ['/tilawah/115/1-2', '/tilawah/1/1-8', '/tilawah/2/9-3', '/tilawah/2']) expect(rute.arahkan(salah)).toBe('/tilawah/pilih')
    for (const salah of ['/tilawah/juz', '/tilawah/juz/31', '/tilawah/juz/1/11', '/tilawah/juz/31/1']) expect(rute.arahkan(salah)).toBe('/tilawah')
    expect(rute.lembar('/tilawah/juz/1')).toEqual({ judul: 'Juz 1', induk: '/tilawah' })
    expect(rute.lembar('/tilawah/juz/1/3')).toEqual({ judul: 'Singgahan 3 dari 10', induk: '/tilawah/juz/1' })
    for (const tetap of ['/tilawah', '/tilawah/sumber', '/tilawah/pilih', '/tilawah/ulang', '/tilawah/juz/1', '/tilawah/juz/1/10', '/tilawah/2/6-10/8']) expect(rute.arahkan(tetap)).toBe(tetap)
    for (const tab of ['/kata', '/sirah', '/tilawah']) expect(rute.lembar(tab)).toBeNull()
  })
  it('tab bawah hanya fitur utama', () => {
    expect(rute.tabUntuk().map((x) => [x.j, x.t])).toEqual([['/sirah', 'Sirah'], ['/kata', 'Bahasa Arab'], ['/tilawah', 'Tafsir']])
  })
  it('hanya akun yang perlu masuk; semua fitur terbuka tanpa akun', () => {
    for (const j of ['/kata', '/kata/belajar/lanjut', '/sirah/hijrah/2', '/tilawah/2/6-10']) expect(rute.perluMasuk(j)).toBe(false)
    for (const j of ['/masuk', '/akun']) expect(rute.perluMasuk(j)).toBe(true)
  })
  it('halaman depan hanya untuk pengunjung baru di browser', () => {
    const coba = (isi, terpasang = false) => {
      globalThis.localStorage = isi
      globalThis.window.matchMedia = () => ({ matches: terpasang })
      try { return rute.pengunjungBaru() } finally { delete globalThis.localStorage }
    }
    expect(coba({})).toBe(true)
    expect(coba({ 'nafahat-bahasa': 'id' })).toBe(true)
    expect(coba({}, true)).toBe(false)
    for (const k of ['nafahat-sesi', 'nafahat-sirah-', 'nafahat-mufradat-tamu', 'nafahat-pernah-buka']) expect(coba({ [k]: '1' })).toBe(false)
  })
  it('tab aktif mengikuti awalan jalur', () => {
    expect(rute.tabAktif('/kata', '/kata')).toBe(true)
    expect(rute.tabAktif('/kata/kenal', '/kata')).toBe(true)
    expect(rute.tabAktif('/kata', '/sirah')).toBe(false)
  })
})
