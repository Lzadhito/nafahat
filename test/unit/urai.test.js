import { describe, expect, it } from 'vitest'
import INTI from '../../data/mufradat/inti.json'
import { AL_FATIHAH, jalurBawaan, jumlahAyat } from '../../src/lib/mufradat/jalur.js'
import { kerangka, kunciKata, maknaArti } from '../../src/lib/mufradat/kata.js'
import { cariDikenal, kataSurah, keadaanBagian, susunLatihan, susunMurajaah, susunPenempatan } from '../../src/lib/mufradat/pelajaran.js'
import { artiBerdekatan } from '../../src/lib/mufradat/pengecoh.js'
import { bagianKata, satuanSurah } from '../../src/lib/mufradat/urai.js'
import { tempelUrai, uraiKata, uraiSurah } from '../../worker/urai.js'
import tanzil from 'ar.tanzil.quran-simple.txt/content.json'

// Teks ayat dari Tanzil; arti kata utuh = penanda uji.
const mentah = { surah: 1, ayat: Array.from({ length: 7 }, (_, i) => ({ a: i + 1, terjemah: `terjemah ${i + 1}`, kata: tanzil[i].split(' ').map((ar, p) => ({ p: p + 1, ar, arti: `utuh ${i + 1}.${p + 1}` })) })) }
const data = tempelUrai(mentah)
const bagian = (lokasi, ar = 'كلمة') => { return bagianKata({ ar, u: uraiKata(...lokasi.split(':').map(Number)) }) }
const ringkas = (lokasi) => bagian(lokasi).map((b) => b.arti)

/** Data surah lain untuk uji: jumlah kata menurut uraian, teks kata dari potongannya. */
function surahUji(surah) {
  const ayat = uraiSurah(surah).map((kata, i) => ({ a: i + 1, terjemah: 'uji', kata: kata.map((u, j) => ({ p: j + 1, ar: u.map((b) => b.ar ?? b.dasar ?? 'الم').join(''), arti: `utuh ${surah}:${i + 1}:${j + 1}` })) }))
  return tempelUrai({ surah, ayat })
}
/** Jalani semua pelajaran satu bagian; `kata` = progres yang ikut bertambah. */
function jalani(d, b, kata = {}) {
  const pelajaran = []
  for (let k; (k = keadaanBagian(d, b, kata)).berikut;) {
    pelajaran.push(k.berikut)
    for (const x of k.berikut.kata) kata[x.kunci] = { t: 1, l: x.lokasi }
  }
  return pelajaran
}

describe('Uraian kata', () => {
  it('kata gabungan menjadi imbuhan dan kata inti menurut urutan baca', () => {
    expect(ringkas('2:285:14')).toEqual(['dan', INTI.kata['رَسُول'][0], 'dia, -nya']) // وَرُسُلِهِ
    expect(bagian('2:285:14')[1].ar).toBe('رُسُلِ')
    expect(ringkas('79:1:1').slice(0, 2)).toEqual(['demi', 'penanda kata tertentu'])
  })
  it('kata tunjuk, kata ganti, dan kata bermakna ganda dibedakan', () => {
    expect(ringkas('2:2:1')).toEqual(['itu']) // ذَٰلِكَ
    expect(ringkas('2:5:1')).toEqual(['mereka itu']) // أُولَٰئِكَ
    expect(ringkas('2:4:11')).toEqual(['mereka']) // هُمْ
    expect(ringkas('2:10:7')).toEqual(['dan', 'bagi', 'mereka']) // وَلَهُمْ
    expect(bagian('2:10:7')[2].imbuhan).toBe(true)
    expect(ringkas('2:8:9')[1]).toBe('tidak; bukan') // وَمَا هُم
    expect(ringkas('2:4:3')[1]).toBe('apa yang; apa') // بِمَا
  })
  it('kata kerja pasif ditandai, kecuali artinya sendiri sudah pasif', () => {
    expect(bagian('2:4:4')[0]).toMatchObject({ arti: 'menurunkan', pasif: true }) // أُنزِلَ
    expect(bagian('2:4:3')[1].pasif).toBe(false)
  })
  it('seluruh Al-Qur\'an terurai; semua kata selain huruf pembuka surah punya kata inti atau imbuhan yang berarti', () => {
    let jumlah = 0
    const tanpa = []
    for (let s = 1; s <= 114; s++) {
      const ayat = uraiSurah(s)
      expect(ayat).toHaveLength(jumlahAyat(s))
      ayat.forEach((kata, a) => kata.forEach((u, p) => { jumlah++; if (!u.some((b) => b.k || b.arti)) tanpa.push(`${s}:${a + 1}:${p + 1}`) }))
    }
    expect(jumlah).toBe(77429)
    expect(tanpa).toHaveLength(30)
    expect(tanpa.every((l) => /:1:1$|^42:2:1$/.test(l))).toBe(true)
    expect(uraiSurah(115)).toEqual([])
    expect(uraiKata(1, 8, 1)).toBeNull()
  })
  it('potongan kata dan bentuk kata inti tampil tanpa mim kecil', () => {
    for (let s = 1; s <= 114; s++) expect(uraiSurah(s).flat(2).some((b) => /[\u06E2\u06ED]/.test(`${b.ar ?? ''}${b.dasar ?? ''}`)), `surah ${s}`).toBe(false)
  })
  it('daftar arti: tidak kosong, rapi, dan punya makna', () => {
    for (const [lema, [arti, ar]] of Object.entries(INTI.kata)) {
      expect(lema.normalize('NFC'), lema).toBe(lema)
      expect(arti.trim(), lema).toBe(arti)
      expect(maknaArti(arti).length, lema).toBeGreaterThan(0)
      expect(/[\u0600-\u06FF]/.test(arti), lema).toBe(false)
      if (ar) expect(kerangka(ar).length, lema).toBeGreaterThan(0)
      else expect(/[:@+]/.test(lema), lema).toBe(false)
    }
  })
})

describe('Soal arti di antara kata yang mirip (E8)', () => {
  const soalSurah = (surah) => {
    const kolam = satuanSurah(surahUji(surah)), kata = [...new Map(kolam.filter((k) => !k.imbuhan && k.satuan).map((k) => [k.kunci, k])).values()]
    return susunMurajaah({ kata, kolam, status: Object.fromEntries(kata.map((k) => [k.kunci, 3])), benih: `uji-${surah}` }).filter((s) => s.jenis === 'E8')
  }
  it('arti yang bisa sama-sama benar dikenali', () => {
    for (const [a, b] of [['takut', 'yang sangat takut'], ['hati', 'jantung'], ['goncangan', 'tiupan pertama yang mengguncang'], ['mengingkari', 'kafir; ingkar']]) expect(artiBerdekatan(a, b), `${a} | ${b}`).toBe(true)
    for (const [a, b] of [['hati', 'gunung'], ['yang sangat takut', 'yang sangat besar'], ['mata', 'unta']]) expect(artiBerdekatan(a, b), `${a} | ${b}`).toBe(false)
  })
  it('kata yang dulu diketik kini empat pilihan, dan tak satu pun pengecohnya bisa ikut benar', () => {
    const soal = soalSurah(79)
    for (const arti of ['hati', 'tiupan pertama yang mengguncang', 'yang sangat takut']) expect(soal.some((s) => s.benar === arti), arti).toBe(true)
    for (const s of soal) {
      expect(new Set(s.pilihan.map((o) => o.arti)).size).toBe(4)
      expect(s.pilihan.map((o) => o.arti)).toContain(s.benar)
      for (const o of s.pilihan) if (o.arti !== s.benar) expect(artiBerdekatan(o.arti, s.benar), `${s.benar} | ${o.arti}`).toBe(false)
    }
  })
  it('surah pendek pun mendapat pengecoh', () => {
    for (let surah = 78; surah <= 114; surah++) for (const s of soalSurah(surah)) expect(s.pilihan.length, `${surah} ${s.benar}`).toBe(4)
  })
})

describe('Belajar per kata inti', () => {
  const pelajaran = jalani(data, AL_FATIHAH)
  it('satuan unik, tanpa kata gabungan; nomor id tidak bentrok dengan pelajaran kata utuh', () => {
    const satuan = pelajaran.flatMap((p) => p.kata)
    expect(new Set(satuan.map((k) => k.kunci)).size).toBe(satuan.length)
    expect(satuan.filter((k) => k.imbuhan).map((k) => k.arti)).toEqual(['dengan', 'penanda kata tertentu', 'bagi', 'dan', 'kami', 'engkau', 'mereka'])
    expect(satuan).toHaveLength(30)
    expect(pelajaran.map((p) => p.id)).toEqual([101, 105, 109, 113, 117, 121, 125, 129].map((n) => `s1a1-7~${n}`))
  })
  it('kunci tidak memuat arti, jadi koreksi arti tidak menghapus progres', () => {
    for (const k of pelajaran.flatMap((p) => p.kata)) expect(k.kunci).toMatch(/^(inti|imbuhan)\|/)
  })
  it('keadaan kata di mushaf mengikuti satuannya; satuan yang sudah dikenal dari surah lain tidak diulang', () => {
    const kata = {}
    const k0 = keadaanBagian(data, AL_FATIHAH, kata)
    expect(k0.statusKata(1, data.ayat[0].kata[0])).toBe('berikut')
    expect(k0.statusKata(7, data.ayat[6].kata.at(-1))).toBe('terkunci')
    for (const x of k0.berikut.kata) kata[x.kunci] = { t: 1 }
    const k1 = keadaanBagian(data, AL_FATIHAH, kata)
    expect(k1.statusKata(1, data.ayat[0].kata[0])).toBe('selesai')
    expect(k1.dikenal).toHaveLength(4)
    expect(k1.tuntasSesudah).toBe(false)
    const ikhlas = jalani(surahUji(112), { id: 's112a1-4', dari: 1, sampai: 4 }, Object.fromEntries(pelajaran.flatMap((p) => p.kata).map((x) => [x.kunci, { t: 1 }])))
    expect(ikhlas.flatMap((p) => p.kata).map((x) => x.kunci)).not.toContain('inti|اللَّه')
  })
  it('kata yang dulu dipelajari utuh tetap menyala dan kata intinya tidak dikenalkan lagi', () => {
    const lama = kataSurah(data).find((k) => k.lokasi === '1:5:3') // وَإِيَّاكَ
    const k = keadaanBagian(data, AL_FATIHAH, { [kunciKata(lama)]: { t: 2, l: lama.lokasi } })
    expect(k.statusKata(5, data.ayat[4].kata[2])).toBe('selesai')
    expect(k.statusKata(5, data.ayat[4].kata[0])).toBe('selesai') // إِيَّاكَ: kata inti yang sama
    expect(k.dikenal).toMatchObject([{ arti: 'hanya engkau; hanya kepada-Mu', kunci: lama.kunci }])
  })
  it('soal: arti bagian kata ada, soal dalam ayat dan soal dengar memakai kata utuh, imbuhan tidak masuk soal kata mirip', () => {
    for (const p of pelajaran) {
      const soal = susunLatihan({ pelajaran: p, data, dengar: true })
      for (const s of soal.filter((x) => x.jenis === 'E11')) expect(s.benar).toBe(s.kata.arti)
      expect(soal.filter((s) => s.jenis === 'E8').some((s) => s.kata.imbuhan)).toBe(false)
      for (const s of soal.filter((x) => x.jenis === 'E2')) { expect(new Set(s.pilihan).size).toBe(4); expect(s.pilihan).toContain(s.kata.arti) }
      const e4 = soal.find((s) => s.jenis === 'E4')
      expect(e4.benar).toMatch(/^utuh/)
      const e6 = soal.find((s) => s.jenis === 'E6')
      expect(e6.pilihan.find((o) => o.kunci === e6.benar).ar).toBe(e6.ayat.kata[e6.ayat.kosong])
      for (const s of [e4, e6]) expect(p.kata.map((k) => k.kunci)).toContain(s.kunci[0])
    }
    const [e11] = susunLatihan({ pelajaran: pelajaran[0], data }).filter((s) => s.jenis === 'E11')
    expect(e11).toMatchObject({ benar: 'dengan', kata: { bagian: 0 }, potongan: ['بِ', 'سْمِ'] })
    expect(e11.pilihan).toContain('nama') // arti bagian lain dari kata yang sama
  })
  it('uraikan kata hanya menanyakan yang sudah dikenalkan', () => {
    const kenal = new Set()
    for (const p of pelajaran) {
      for (const k of p.kata) kenal.add(k.kunci)
      for (const s of susunLatihan({ pelajaran: p, data }).filter((x) => x.jenis === 'E11')) expect(kenal.has(s.kata.kunci)).toBe(true)
    }
  })
  it('semua surah: seluruh jalur bisa dituntaskan, dan tiap soal pilihan punya satu jawaban benar', () => {
    const kata = {}, surah = new Map()
    for (const b of jalurBawaan()) {
      if (!surah.has(b.surah)) { const d = surahUji(b.surah); surah.set(b.surah, { d, kolam: satuanSurah(d) }) }
      const { d, kolam } = surah.get(b.surah)
      const daftar = jalani(d, b, kata)
      for (const p of [daftar[0], daftar.at(-1)]) for (const s of p ? susunLatihan({ pelajaran: p, data: d, kolam }) : []) {
        if (s.jenis === 'E2') expect(s.pilihan.filter((o) => maknaArti(o).some((m) => maknaArti(s.benar).includes(m))), `${p.id} ${s.kata.ar}`).toEqual([s.benar])
        if (s.jenis === 'E2' || s.jenis === 'E3') expect(s.pilihan.length, `${p.id} ${s.kata.ar}`).toBe(4)
        if (s.jenis === 'E11') {
          const rinci = `${p.id} ${s.kata.ar}`
          expect(s.kata.kunci, rinci).not.toBe('imbuhan|al')
          expect(s.pilihan, rinci).toHaveLength(4)
          expect(s.pilihan.filter((o) => maknaArti(o).some((m) => maknaArti(s.benar).includes(m))), rinci).toEqual([s.benar])
          expect(s.potongan[s.kata.bagian], rinci).toBeTruthy() // yang ditandai = yang ditanyakan
          expect(s.pilihan, rinci).not.toContain('penanda kata tertentu')
        }
      }
      expect(keadaanBagian(d, b, kata)).toMatchObject({ berikut: null })
    }
    expect(Object.keys(kata).filter((k) => k.startsWith('inti|'))).toHaveLength(Object.keys(INTI.kata).length)
    expect(Object.keys(kata).every((k) => k.length <= 200)).toBe(true) // batas server
  }, 60000)
  it('kata gabungan yang dulu dipelajari utuh kini ditanyakan kata intinya dengan kunci lama', () => {
    const lama = kataSurah(data).find((k) => k.lokasi === '1:5:3')
    expect(cariDikenal(data, lama.lokasi, lama.kunci)).toMatchObject({ kunci: lama.kunci, arti: 'hanya engkau; hanya kepada-Mu', imbuhan: false })
    const dan = pelajaran.flatMap((p) => p.kata).find((k) => k.arti === 'dan')
    expect(cariDikenal(data, dan.lokasi, dan.kunci)).toMatchObject({ arti: 'dan', imbuhan: true })
    expect(cariDikenal(data, '1:5:3', 'tidak ada')).toBeNull()
    expect(cariDikenal(mentah, lama.lokasi, lama.kunci)).toMatchObject({ arti: lama.arti })
    expect(susunMurajaah({ kata: [dan], kolam: satuanSurah(data), status: { [dan.kunci]: 4 } })[0].jenis).toBe('E3')
  })
  it('tes penempatan menanyakan kata inti', () => {
    const { target } = susunPenempatan({ data, bagian: AL_FATIHAH })
    expect(target).toHaveLength(10)
    expect(target.every((t) => t.satuan)).toBe(true)
  })
})
