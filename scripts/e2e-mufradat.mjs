#!/usr/bin/env node
// Uji alur mufradat di Chromium headless (390 px) melawan `wrangler dev` lokal dengan basis data bersih.
// Cache surah diisi data UJI: teks ayat dari berkas Tanzil (bukan dari ingatan), arti per kata = "arti uji N"
// (penanda, bukan terjemahan). Data asli datang dari Quran Foundation bila kuncinya terpasang.
// Pemakaian: pnpm build && node scripts/e2e-mufradat.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { getSurahMeta } from 'quran-meta/hafs'
import { calonBonus, calonContoh, cariAkar } from '../src/lib/mufradat/akar.js'
import { AKAR } from '../worker/data/akar.js'
import PASANGAN from '../data/mufradat/pasangan.json' with { type: 'json' }
import PAHAMI from '../data/mufradat/pahami.json' with { type: 'json' }
import { bagianKata, satuanSurah } from '../src/lib/mufradat/urai.js'
import { tempelUrai } from '../worker/urai.js'
import { NADA } from '../src/lib/bunyi.js'
import FOTO from '../data/mufradat/foto.json' with { type: 'json' }
import { kerangka } from '../src/lib/mufradat/kata.js'
import { chromium } from './pw.mjs'
import { lewatiSurat } from './surat.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' } } })
const require = createRequire(import.meta.url)
const tanzil = require('ar.tanzil.quran-simple.txt/content.json')
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })

// Data uji per surah: kata dari Tanzil; arti penanda unik per kerangka kata.
const artiKe = new Map() // kerangka kata utuh → arti uji
// Pelajaran per kata inti: arti kata inti dan imbuhan memakai data sungguhan di repo.
const artiSatuan = new Map() // teks satuan → arti
const arSatuan = new Map()   // arti → teks satuan
function dataUji(surah) {
  const m = getSurahMeta(surah)
  const ayat = []
  for (let a = 1; a <= m.ayahCount; a++) {
    // Tanzil menulis basmalah di awal ayat 1; Quran Foundation tidak, jadi dilepas supaya nomor katanya sama.
    const teks = tanzil[m.firstAyahId + a - 2].split(' ').slice(a === 1 && ![1, 9].includes(surah) ? 4 : 0)
    const kata = teks.map((ar, i) => {
      const k = kerangka(ar)
      if (!artiKe.has(k)) artiKe.set(k, `arti uji ${artiKe.size + 1}`)
      return { p: i + 1, ar, arti: artiKe.get(k) }
    })
    ayat.push({ a, terjemah: `terjemah uji ayat ${a}`, kata })
  }
  return { surah, ayat, sumber: { kata: 'uji' } }
}

// Al-Fatihah dan surah salat bawaan utuh untuk pelajaran; surah lain hanya ayat yang menjadi contoh Kartu Kata atau wakil
// kata bonus pelajaran 1 (satu pernyataan SQL di D1 dibatasi 100 KB).
const KATA_PELAJARAN_1 = ['1:1:1', '1:1:2']
const ayatPerlu = new Map([...[1, 112, 103, 108, 113, 114].map((s) => [s, null]), [79, new Set([17])]])
for (const k of [...KATA_PELAJARAN_1.flatMap((l) => calonContoh(cariAkar(AKAR, l)).slice(0, 6)), ...calonBonus(AKAR, KATA_PELAJARAN_1, []).slice(0, 6)]) {
  if (ayatPerlu.get(k.s) === null) continue
  ayatPerlu.set(k.s, (ayatPerlu.get(k.s) ?? new Set()).add(k.a))
}
const catatSatuan = (d) => { for (const s of satuanSurah(tempelUrai(d))) if (s.satuan && !artiSatuan.has(s.ar)) { artiSatuan.set(s.ar, s.arti); arSatuan.set(s.arti, s.ar) } }
const isiSurah = (s) => { const d = dataUji(s), perlu = ayatPerlu.get(s); const isi = perlu ? { ...d, ayat: d.ayat.filter((x) => perlu.has(x.a)) } : d; catatSatuan(isi); return isi }

rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
const sql = [`INSERT INTO orang (id, nama) VALUES ('dito', 'Dito')`, `INSERT INTO sesi (sha256, orang_id) VALUES ('${sidik('sesi-dito')}', 'dito')`, `INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-dito')}', 'dito')`,
  `INSERT INTO orang (id, nama) VALUES ('budi', 'Budi')`, `INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-budi')}', 'budi')`,
  `INSERT INTO orang (id, nama) VALUES ('ani', 'Ani')`, `INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-ani')}', 'ani')`,
  `INSERT INTO teman_profil (orang_id, tahu) VALUES ('dito', 1), ('budi', 1), ('ani', 1)`]
for (const s of ayatPerlu.keys()) sql.push(`INSERT INTO mufradat_surah (surah, data) VALUES (${s}, '${JSON.stringify(isiSurah(s)).replace(/'/g, "''")}')`)
const berkasSql = join(mkdtempSync(join(tmpdir(), 'nafahat-')), 'isi.sql') // terlalu panjang untuk baris perintah
writeFileSync(berkasSql, sql.join(';\n') + ';')
wr('d1', 'execute', 'nafahat-utama', '--local', '--file', berkasSql)
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })
for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
await ctx.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
await ctx.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
// Catat frekuensi setiap nada yang dimainkan, supaya bunyi bisa diperiksa tanpa pengeras suara.
await ctx.addInitScript(() => {
  window.nada = []
  const mulai = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (...a) { window.nada.push(this.frequency.value); return mulai.apply(this, a) }
})
const halaman = await ctx.newPage()
const p = halaman
p.setDefaultTimeout(10000)
const galatHalaman = []
p.on('pageerror', (e) => { galatHalaman.push(e.message); console.log('  [pageerror]', e.message) })
const fotoLuar = async (nama) => { if (o.gambar) { await tidur(400); mkdirSync(o.gambar, { recursive: true }); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 80 }) } }

const foto = fotoLuar
// Urutan tampil kata dalam satu baris ayat harus kanan-ke-kiri: tiap kata (dan tanda kosong) berikutnya
// berada di kiri kata sebelumnya bila sebaris, atau di baris bawah.
const urutanRtl = (sel, p) => p.locator(sel).first().evaluate((el) => {
  const kotak = [...el.children].filter((c) => c.matches('.arab-quran, [data-kosong]')).map((c) => c.getBoundingClientRect())
  return kotak.length > 1 && kotak.every((b, i) => i === 0 || (Math.abs(b.bottom - kotak[i - 1].bottom) < 24 ? b.right <= kotak[i - 1].left + 1 : b.top > kotak[i - 1].top))
})
const cekRtl = new Set()
/** `surat`: pelajaran biasa didahului surat dan doa; tes penempatan tidak. */
async function jalaniPelajaran({ salahSekali = false, p = halaman, surat = true } = {}) {
  if (surat) await lewatiSurat(p)
  const foto = p === halaman ? fotoLuar : async () => {}
  const jenis = new Set()
  let sudahSalah = !salahSekali
  await p.locator('progress.progress-success').waitFor()
  for (let langkah = 0; langkah < 60; langkah++) {
    if (await p.getByText(/Pelajaran selesai|Murajaah selesai|^Al-Fatihah dilewati!$|^Kita mulai dari Al-Fatihah$/).isVisible()) return jenis
    const judul = (await p.locator('h2').first().innerText()).replace(/^Ulangi: /, '')
    jenis.add(judul)
    const arabBesar = async () => (await p.locator('.arab-quran.text-5xl').first().innerText()).trim()
    const artiUtuh = (ar) => artiKe.get(kerangka(ar))
    const artiDari = (ar) => artiSatuan.get(ar) ?? artiUtuh(ar)
    const pola = (arti) => new RegExp(`${arti.replace(/[()[\]?.*+]/g, '\\$&')}$`)
    if (judul === 'Kata baru' || judul === 'Kata seakar baru' || judul === 'Imbuhan baru') { if (judul === 'Imbuhan baru' && !cekRtl.has('foto')) { cekRtl.add('foto'); await foto('19-imbuhan-baru') } if (langkah === 0) await foto('2-kata-baru'); await p.getByRole('button', { name: 'Lanjut' }).click(); continue }
    if (judul === 'Pasangkan kata dengan artinya') {
      await foto('4-pasangkan')
      const kiri = p.locator('.grid.grid-cols-2 > .grid').first().locator('button:not([disabled])')
      while (await kiri.count()) {
        const b = kiri.first(); const ar = (await b.innerText()).trim(); await b.click()
        await p.locator('.grid.grid-cols-2 > .grid').nth(1).getByRole('button', { name: artiDari(ar), exact: true }).click()
      }
    } else if (judul === 'Di ayat lain, apa arti kata yang ditandai?') {
      const benar = artiUtuh((await p.locator('.rounded-box .arab-quran.rounded').innerText()).trim())
      await foto('15-soal-ayat-lain')
      await p.getByRole('radio').filter({ hasText: pola(benar) }).click()
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else if (judul === 'Apa arti bagian yang ditandai?') {
      const tanda = p.locator('[data-ditandai]')
      const teks = await tanda.innerText(), kataUtuh = await tanda.locator('..').innerText()
      const k = [1, 112, 79].flatMap((s) => tempelUrai(dataUji(s)).ayat).flatMap((ay) => ay.kata).find((x) => x.u?.length > 1 && x.u.map((b) => b.ar).join('') === kataUtuh)
      if (!k) throw new Error(`Kata bertanda tak dikenal: ${kataUtuh}`)
      const benar = bagianKata(k)[k.u.findIndex((b) => b.ar === teks)].arti
      if (!cekRtl.has('E11')) { cekRtl.add('E11'); catat(await tanda.count() === 1 && teks !== kataUtuh, 'arti bagian kata: hanya bagian yang ditanyakan ditandai di ayat', `${teks} di ${kataUtuh}`) }
      await p.getByRole('radio').filter({ hasText: pola(benar) }).click()
      await foto('20-uraikan-soal')
      await p.getByRole('button', { name: 'Periksa' }).click()
      await foto('20-uraikan')
    } else if (judul === 'Pilih arti kata ini') {
      const benar = artiDari(await arabBesar())
      if (!sudahSalah) { await p.getByRole('radio').filter({ hasNotText: pola(benar) }).first().click(); sudahSalah = true } else await p.getByRole('radio').filter({ hasText: pola(benar) }).click()
      if (jenis.size <= 2) await foto('3-pilih-arti')
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else if (judul === 'Pilih kata Arab untuk arti ini') {
      const arti = (await p.locator('p.text-2xl').first().innerText()).replace(/[“”]/g, '')
      const kk = kerangka(arSatuan.get(arti))
      const opsi = p.getByRole('radio'); const n = await opsi.count()
      for (let i = 0; i < n; i++) if (kerangka(await opsi.nth(i).innerText()) === kk) { await opsi.nth(i).click(); break }
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else if (judul === 'Lengkapi ayat ini') {
      await foto('5-lengkapi-ayat')
      if (!cekRtl.has('E6')) { cekRtl.add('E6'); catat(await urutanRtl('[data-ayat-e6]', p), 'lengkapi ayat: kata dan tanda kosong tersusun kanan-ke-kiri') }
      // Kata yang hilang: cari ayat uji dengan urutan kata yang tampil.
      const terlihat = (await p.locator('.rounded-box .arab-quran').allInnerTexts()).map((t) => t.trim())
      const teksKosong = await p.evaluate(() => { const d = document.querySelector('[data-ayat-e6]'); return [...d.childNodes].map((n) => (n.classList?.contains('border-dashed') ? '_' : n.textContent?.trim())).filter((x) => x && x !== '…') })
      const iKosong = teksKosong.indexOf('_')
      let jawab = null
      for (const s of [1, 112, 79]) for (const ay of dataUji(s).ayat) {
        const ar = ay.kata.map((k) => k.ar)
        for (let st = 0; st + teksKosong.length <= ar.length; st++) if (teksKosong.every((t, i) => t === '_' || t === ar[st + i])) jawab = ar[st + iKosong]
      }
      const opsi = p.getByRole('radio'); const n = await opsi.count()
      for (let i = 0; i < n; i++) if (kerangka(await opsi.nth(i).innerText()) === kerangka(jawab)) { await opsi.nth(i).click(); break }
      void terlihat
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else if (judul === 'Susun arti potongan ayat ini') {
      await foto('6-susun-arti')
      if (!cekRtl.has('E7')) { cekRtl.add('E7'); catat(await urutanRtl('p.text-center[dir=rtl]', p), 'susun arti: potongan ayat tersusun kanan-ke-kiri') }
      for (const ar of (await p.locator('p.text-center .arab-quran').allInnerTexts()).map((t) => t.trim())) await p.locator('.flex-wrap.justify-center').getByRole('button', { name: artiUtuh(ar), exact: true }).click()
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else if (judul === 'Jangan tertukar: apa arti kata ini?') {
      const benar = artiDari(await arabBesar())
      if (!cekRtl.has('E8')) { cekRtl.add('E8'); catat(await p.getByRole('radio').count() === 4 && await p.getByRole('textbox').count() === 0 && await p.getByRole('radio').locator('.arab-quran').count() === 0, 'arti kata: empat pilihan, tanpa isian ketik; kata Arab pilihan baru tampil sesudah diperiksa') }
      await p.getByRole('radio').filter({ hasText: pola(benar) }).click()
      await foto('7-jangan-tertukar')
      await p.getByRole('button', { name: 'Periksa' }).click()
      await foto('7-jangan-tertukar-benar')
    } else if (judul === 'Pilih gambar untuk kata ini') {
      const ar = await arabBesar()
      const kunci = [1, 112, 79].flatMap((s) => satuanSurah(tempelUrai(dataUji(s)))).find((x) => x.ar === ar && FOTO[x.kunci.slice(5)]).kunci
      await p.getByRole('radio').filter({ has: p.locator(`[data-gambar-kata="${kunci}"]`) }).click()
      if (!cekRtl.has('E12')) { cekRtl.add('E12'); catat(await p.getByRole('radio').locator('img').evaluateAll((g) => g.length === 4 && new Set(g.map((x) => x.src)).size === 4 && g.every((x) => x.complete && x.naturalWidth > 0)), 'soal gambar: empat foto berbeda, semuanya termuat') }
      await foto('21-pilih-gambar')
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else if (judul === 'Kenali bedanya') { await foto('16-kenali-beda'); await p.getByRole('button', { name: 'Lanjut' }).click(); continue
    } else if (judul === 'Kata mana yang dimaksud tafsir ini?') {
      const kutipan = (await p.locator('[data-kutipan-e9]').innerText()).replace(/[“”]/g, '')
      const benar = PASANGAN.pasangan.flat().find((k) => k.kutipan === kutipan)
      await p.getByRole('radio').filter({ hasText: benar.ar }).click()
      await foto('17-soal-mirip')
      await p.getByRole('button', { name: 'Periksa' }).click()
      await p.locator('[data-kata-mirip]').waitFor()
      await foto('18-soal-mirip-benar')
    } else if (await p.locator('[data-soal-pahami]').count()) {
      const id = await p.locator('[data-soal-pahami]').getAttribute('data-soal-pahami')
      const s = PAHAMI.surah.flatMap((x) => x.langkah.map((l) => l.soal)).find((x) => x.id === id)
      await p.getByRole('radio').filter({ hasText: s.pilihan[s.benar] }).click()
      await p.getByRole('button', { name: 'Periksa' }).click()
    } else throw new Error(`Soal tak dikenal: ${judul}`)
    const umpan = await p.getByRole('status').innerText()
    if (/Belum tepat/.test(umpan)) await foto('8-belum-tepat')
    await p.getByRole('button', { name: 'Lanjut' }).click()
    await tidur(30)
  }
  throw new Error('Pelajaran tidak selesai')
}

try {
  await p.goto(`${ALAMAT}/#t=tautan-dito`)
  await p.getByRole('button', { name: /Bahasa Arab/ }).click()
  await p.getByText("Pahami bacaan Al-Qur'an, kata demi kata.").waitFor()
  await foto('0-mulai')
  // Perkenalan: contoh ayat, contoh mushaf, target, lalu titik mulai. Kembali tidak menghilangkan pilihan target.
  await p.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await p.getByRole('heading', { name: 'Kata yang kamu pahami menyala' }).waitFor()
  await foto('0-mulai-2')
  await p.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await p.getByRole('button', { name: /Ringan/ }).click()
  await foto('0-mulai-3')
  await p.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await p.getByRole('heading', { name: 'Mau mulai dari mana?' }).waitFor()
  await p.getByRole('button', { name: 'Kembali' }).click()
  catat(await p.getByRole('button', { name: /Ringan/ }).getAttribute('aria-pressed') === 'true', 'perkenalan: pilihan target tetap ada sesudah Kembali')
  await p.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await foto('0-mulai-4')
  await p.getByRole('button', { name: /^.*Dari awal/ }).click()
  await p.locator('[data-surat-belajar=surat]').getByRole('heading', { name: 'Al-Fatihah' }).waitFor()
  await foto('0-surat')
  await lewatiSurat(p)
  await p.locator('progress.progress-success').waitFor()
  await p.goto(`${ALAMAT}/#/kata`)
  catat(await p.locator('[data-kenalan]').count() === 0, 'perkenalan: "Dari awal" membuka pelajaran pertama, lalu tidak tampil lagi')
  await p.getByRole('heading', { name: /Al-Fatihah/ }).waitFor()
  // Peta "Mushaf bercahaya": ayat Al-Fatihah; hanya kata pelajaran 1 berbingkai, lainnya redup.
  await p.locator('.mushaf .mkata').first().waitFor()
  const jumlahDi = (kelas) => p.locator(`.mushaf ${kelas}`).count()
  const paham = async () => (await p.getByText(/kata sudah kamu pahami/).innerText()).split(' kata')[0]
  catat(await jumlahDi('.mkata-berikut') === 3 && await jumlahDi('.mkata-selesai') === 0 && await paham() === '0 dari 30' && await p.locator('.mushaf .mkata-terkunci').count() > 0 && await p.locator('.mushaf button.mkata-terkunci').count() === 0,
    'peta dimulai dari Al-Fatihah; hanya pelajaran pertama terbuka', `${await p.locator('.mushaf .mkata').count()} kata`)
  catat(await p.locator('.nomor-ayat').count() === 7, 'tujuh ayat Al-Fatihah tampil')
  catat(await p.getByRole('button', { name: 'Ikut tes penempatan' }).isVisible(), 'tawaran tes penempatan Al-Fatihah tampil di awal')
  await foto('1-jalur')
  await p.locator('.mushaf .mkata-berikut').first().click()
  const jenis = await jalaniPelajaran({ salahSekali: true })
  catat(jenis.size >= 6, 'pelajaran 1 memuat beragam soal tanpa latihan bicara', [...jenis].join(', '))
  catat(jenis.has('Kenali bedanya') && jenis.has('Kata mana yang dimaksud tafsir ini?'), 'pelajaran 1: beda rabb dan ilāh (kata seakar) dikenalkan lalu diujikan')
  catat(jenis.has('Imbuhan baru') && jenis.has('Apa arti bagian yang ditandai?'), 'pelajaran 1: imbuhan dikenalkan tersendiri, lalu arti bagian kata di ayat ditanyakan')
  catat(jenis.has('Di ayat lain, apa arti kata yang ditandai?') && jenis.has('Kata seakar baru'), 'pelajaran menanyakan contoh di ayat lain dan kata seakar baru')
  catat(await p.getByText('kata seakar baru', { exact: true }).count() === 2, 'hasil: 2 kata seakar ikut dipelajari')
  const nada = await p.evaluate(() => window.nada.splice(0).map(Math.round))
  const kali = (jenis) => { const f = NADA[jenis].map((n) => Math.round(n.f)); return nada.filter((_, i) => f.every((x, j) => nada[i + j] === x)).length }
  catat(kali('benar') >= 5 && kali('salah') === 1 && kali('cocok') >= 1 && kali('selesai') === 1, 'bunyi: benar, salah, cocok, dan selesai terdengar', ['benar', 'salah', 'cocok', 'selesai'].map((j) => `${j} ${kali(j)}×`).join(', '))
  await foto('9-selesai')
  await p.getByRole('button', { name: /^Buka kartu kata/ }).first().click()
  await p.getByRole('dialog').getByText(/^Akar/).waitFor()
  catat(true, 'Kartu Kata terbuka dari hasil pelajaran')
  await p.getByRole('button', { name: 'Tutup kartu kata' }).click()
  await p.getByRole('dialog').waitFor({ state: 'detached' })
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('.mushaf .mkata-selesai').first().waitFor()
  catat(await paham() === '4 dari 30' && await jumlahDi('.mkata-selesai') === 2 && await jumlahDi('.mkata-berikut') > 0, 'kata pelajaran 1 menyala; pelajaran 2 berbingkai')
  // Kartu Kata dari mushaf: kata kedua (akar ʾ-l-h) punya contoh di ayat lain.
  await p.locator('.mushaf button.mkata-selesai').nth(1).click()
  const dialog = p.getByRole('dialog')
  await dialog.getByRole('heading', { name: 'Contoh di ayat lain' }).waitFor()
  catat(await dialog.locator('[data-arti-contoh]').count() === 3 && await dialog.getByText('terjemah uji').count() === 4, 'Kartu Kata: ayat asal + 3 contoh dengan terjemahan')
  catat(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth) && await urutanRtl('dialog p[dir=rtl]', p), 'Kartu Kata pas di layar HP; ayat kanan-ke-kiri')
  await foto('14-kartu-kata')
  await dialog.getByRole('button', { name: 'Tutup kartu kata' }).click()
  await dialog.waitFor({ state: 'detached' })
  catat(!(await p.getByRole('button', { name: 'Ikut tes penempatan' }).isVisible()), 'tawaran tes hilang setelah pelajaran Al-Fatihah dimulai')
  catat(await p.getByText(/XP/).count() === 0, 'tidak ada XP')
  const letak = await p.evaluate(() => {
    const kotak = (el) => el.getBoundingClientRect()
    const cari = (sel, teks) => [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(teks))
    const m = document.querySelector('.mushaf'), judul = cari('h2', 'Al-Fatihah')
    const kenal = cari('button', 'Kata yang kukenal'), isi = document.querySelector('.mufradat')
    return {
      bergulir: getComputedStyle(m).overflowY === 'auto' && m.clientHeight <= innerHeight * 0.46,
      bawah: isi.lastElementChild.matches('[data-pilih-belajar]') && isi.lastElementChild.previousElementSibling === kenal && kotak(kenal).top > kotak(m).bottom,
      lebar: document.documentElement.scrollWidth <= innerWidth,
    }
  })
  catat(Object.values(letak).every(Boolean), 'kotak ayat bergulir sendiri; Kata yang kukenal lalu tombol belajar paling bawah', JSON.stringify(letak))
  await p.getByRole('button', { name: 'Pengaturan belajar' }).click()
  const sakelar = p.getByRole('checkbox', { name: /Bunyi saat belajar/ })
  const bawaan = await sakelar.isChecked()
  await sakelar.click()
  await foto('19-pengaturan-bunyi')
  await p.getByRole('button', { name: 'Tutup' }).click()
  await p.locator('[data-mulai=baru]').click()
  await jalaniPelajaran()
  catat(bawaan && await p.evaluate(() => window.nada.length) === 0, 'bunyi menyala secara bawaan; setelah dimatikan pelajaran 2 tanpa nada')
  catat(await p.locator('ul > li .arab-quran').count() === 4 && await p.locator('[data-murajaah-berikut]').innerText() === 'Murajaah berikutnya besok, 10 kata.', 'Belajar kata baru: 4 kata baru saja; hasilnya menyebut murajaah berikutnya', await p.locator('[data-murajaah-berikut]').innerText())
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('.mushaf .mkata-selesai').first().waitFor()
  catat(await paham() === '8 dari 30', 'dua pelajaran menyala di mushaf')
  await foto('1b-jalur-menyala')
  // Murajaah terpisah: disarankan saat ada yang jatuh tempo, tanpa menghalangi kata baru.
  const majukan = (n = 999) => wr('d1', 'execute', 'nafahat-utama', '--local', '--command', `UPDATE mufradat_kata SET jatuh_tempo = '2099-01-01' WHERE orang_id = 'dito'; UPDATE mufradat_kata SET jatuh_tempo = '2020-01-01' WHERE rowid IN (SELECT rowid FROM mufradat_kata WHERE orang_id = 'dito' ORDER BY lokasi LIMIT ${n})`)
  const pilihan = p.locator('[data-pilih-belajar]')
  const utama = () => p.locator('[data-mulai].btn-primary').evaluateAll((e) => e.map((x) => x.dataset.mulai).join())
  const jumlahHasil = () => p.locator('ul > li .arab-quran').count()
  const muatUlang = async () => { await p.reload(); await p.locator('.mushaf .mkata').first().waitFor() }
  await foto('10-semua-segar')
  catat(await utama() === 'baru' && await pilihan.getByText('Semua katamu masih segar').isVisible() && await jumlahDi('.mkata-redup') === 0 && await p.locator('[data-ajakan-murajaah]').count() === 0, 'tidak ada yang jatuh tempo: kata baru disarankan')
  majukan(7)
  await muatUlang()
  await foto('10-mulai-pudar')
  catat(await utama() === 'murajaah' && await pilihan.getByText('7 kata mulai pudar').isVisible() && await jumlahDi('.mkata-redup') > 0 && await p.locator('[data-ajakan-murajaah]').innerText() === 'Murajaah 7 kata', '7 kata jatuh tempo: murajaah disarankan, katanya memudar di mushaf')
  await p.locator('[data-mulai=baru]').click()
  const jenisBaru = await jalaniPelajaran()
  catat(jenisBaru.has('Kata baru') && await jumlahHasil() === 4 && await p.locator('[data-tawar-murajaah]').getByText('7 kata mulai pudar').isVisible(), 'kata baru tetap bisa dipilih, tanpa kata lama; sesudahnya murajaah ditawarkan')
  await p.locator('[data-tawar-murajaah]').scrollIntoViewIfNeeded()
  await foto('10-tawaran-sesudah')
  await p.getByRole('button', { name: 'Murajaah sekarang' }).click()
  const jenisLama = await jalaniPelajaran()
  catat(!jenisLama.has('Kata baru') && await jumlahHasil() === 7 && await p.getByText('Murajaah selesai').isVisible() && await p.locator('[data-tawar-murajaah]').count() === 0, 'murajaah: 7 kata yang jatuh tempo saja')
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('.mushaf .mkata').first().waitFor()
  catat(await utama() === 'baru' && await paham() === '12 dari 30', 'sesudah murajaah kata baru disarankan lagi')
  // Beda kata yang mirip: rabb (1:2:3) dipasangkan dengan ilāh, dengan kutipan tafsir.
  const menyala = p.locator('.mushaf button.mkata-selesai')
  await menyala.nth((await menyala.allInnerTexts()).findIndex((t) => kerangka(t) === 'رب')).click()
  const mirip = p.locator('[data-kata-mirip]')
  await mirip.waitFor()
  catat(await mirip.getByText('“Tuhan yang telah menciptakanmu dan memeliharamu”').count() === 1 && await mirip.getByText('“sesembahan mereka yang hak”').count() === 1 && await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth), 'Kartu Kata: kata yang mirip berdampingan dengan kutipan tafsir')
  await mirip.scrollIntoViewIfNeeded()
  await foto('15-kata-mirip')
  await dialog.getByRole('button', { name: 'Tutup kartu kata' }).click()
  await dialog.waitFor({ state: 'detached' })
  // Menumpuk: pengingat sekali sehari sebelum kata baru, dan murajaah bisa disambung.
  majukan()
  await muatUlang()
  await p.locator('[data-mulai=baru]').click()
  const ingat = p.locator('[data-saran-murajaah]')
  await ingat.waitFor()
  await foto('10-pengingat')
  await ingat.getByRole('button', { name: 'Tetap belajar kata baru' }).click()
  await p.locator('[data-surat-belajar=surat]').getByRole('heading', { name: 'Al-Fatihah' }).waitFor()
  await p.getByRole('button', { name: 'Ke menu' }).click()
  await p.locator('[data-mulai=baru]').click()
  await p.locator('[data-surat-belajar=surat]').waitFor()
  catat(await ingat.count() === 0, 'kata lama menumpuk: pengingat tampil sekali, kata baru tidak dihalangi')
  await p.getByRole('button', { name: 'Ke menu' }).click()
  await p.locator('[data-mulai=murajaah]').click()
  await jalaniPelajaran()
  const sesiSatu = await jumlahHasil()
  await p.getByRole('button', { name: 'Murajaah lagi' }).click()
  await p.locator('progress.progress-success').waitFor()
  await jalaniPelajaran({ surat: false })
  catat(sesiSatu === 12 && await jumlahHasil() === 4 && await p.locator('[data-tawar-murajaah]').count() === 0, 'murajaah 12 kata, lalu disambung sampai habis', `${sesiSatu} + ${await jumlahHasil()}`)
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('.mushaf .mkata').first().waitFor()

  // Kata yang kukenal: daftar menurut tingkat.
  await p.getByRole('button', { name: /Kata yang kukenal/ }).click()
  await p.locator('[data-kata] .arab-quran').first().waitFor()
  const tingkat = (await p.getByRole('tab').allInnerTexts()).map((t) => parseInt(t, 10))
  catat(tingkat.length === 4 && tingkat.reduce((a, b) => a + b, 0) === 14, 'kata yang kukenal tersusun menurut tingkat', tingkat.join(' | '))
  await foto('14-kata-kukenal')
  // Quiz murajaah dari halaman ini: kata lama saja, lalu kembali ke daftarnya.
  await p.getByRole('button', { name: 'Quiz murajaah' }).click()
  const jenisQuiz = await jalaniPelajaran()
  catat(!jenisQuiz.has('Kata baru') && await p.getByText('Murajaah selesai').isVisible() && await p.locator('ul > li .arab-quran').count() === 12, 'quiz murajaah: 12 kata lama, tanpa kata baru')
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('[data-kata] .arab-quran').first().waitFor()
  catat(await p.getByRole('button', { name: 'Quiz murajaah' }).isVisible(), 'sesudah quiz kembali ke Kata yang kukenal')
  await p.getByRole('button', { name: 'Tutup' }).click()

  // Pilih surah lain, lalu surah tanpa data (tanpa kunci QF: pesan jelas).
  await p.getByRole('button', { name: 'Ganti' }).click()
  await foto('11-pilih')
  await p.getByRole('button', { name: /Al-Ikhlas/ }).click()
  await p.getByRole('heading', { name: /Al-Ikhlas/ }).waitFor()
  catat(await p.getByText(/pilihanmu/).isVisible(), 'pilihan surah menggantikan bagian aktif')
  // Surah selain Al-Fatihah juga per kata inti; اللَّه dan ال yang sudah dikenal tidak dikenalkan lagi.
  await p.locator('.mushaf .mkata-berikut').first().waitFor()
  const awal112 = await paham()
  await p.locator('[data-mulai=baru]').click()
  const jenis112 = await jalaniPelajaran()
  const baru112 = (await p.locator('ul > li').allInnerTexts()).slice(0, 4).join(' ')
  catat(jenis112.has('Kata baru') && /berkata/.test(baru112) && !/Allah|arti uji/.test(baru112), 'Al-Ikhlas: pelajaran per kata inti, tanpa mengulang yang sudah dikenal', awal112)
  await foto('21-al-ikhlas')
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('.mushaf .mkata-selesai').first().waitFor()
  await p.getByRole('button', { name: 'Ganti' }).click()
  await p.getByRole('button', { name: /Al-Masad/ }).click()
  await p.getByText(/kunci Quran Foundation belum dipasang/).waitFor()
  catat(true, 'tanpa kunci: pesan data belum tersedia')
  await p.getByRole('button', { name: 'Ganti' }).click()
  await p.getByRole('button', { name: 'Kembali ke jalur bawaan' }).click()
  await p.getByRole('heading', { name: /Al-Fatihah/ }).waitFor()
  await p.locator('.mushaf .mkata').first().waitFor()
  catat(await paham() === '12 dari 30', 'kembali ke jalur bawaan; progres tetap')

  // Tes penempatan (pengguna baru): jawab semua benar → Al-Fatihah dilewati.
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
  await ctx2.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
  await ctx2.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
  const p2 = await ctx2.newPage()
  p2.setDefaultTimeout(10000)
  p2.on('pageerror', (e) => { galatHalaman.push(e.message); console.log('  [pageerror]', e.message, e.stack?.split('\n').slice(0, 4).join(' / ')) })
  await p2.goto(`${ALAMAT}/#t=tautan-ani`)
  await p2.getByRole('button', { name: /Bahasa Arab/ }).click()
  await p2.getByRole('button', { name: 'Lewati' }).click()
  await p2.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await p2.getByRole('button', { name: /Aku sudah paham arti Al-Fatihah/ }).click()
  if (o.gambar) await p2.screenshot({ path: `${o.gambar}/12-tes-penempatan.jpg`, type: 'jpeg', quality: 80 })
  const jenisTes = await jalaniPelajaran({ p: p2, surat: false })
  catat(await p2.getByText('🎯 10/10').isVisible() && await p2.getByRole('heading', { name: 'Al-Fatihah dilewati!' }).isVisible(), 'tes penempatan 10/10: Al-Fatihah dilewati', [...jenisTes].join(', '))
  if (o.gambar) await p2.screenshot({ path: `${o.gambar}/13-hasil-penempatan.jpg`, type: 'jpeg', quality: 80 })
  await p2.getByRole('button', { name: 'Lanjut' }).click()
  await p2.getByRole('heading', { name: /Al-Ikhlas/ }).waitFor()
  catat(await p2.getByText(/surah salatmu/).count() === 1, 'sesudah lulus tes: jalur mulai dari surah salat pertama (Al-Ikhlas)')
  // Al-Fatihah yang sudah tuntas tetap bisa dipelajari per kata inti lewat Ganti.
  await p2.getByRole('button', { name: 'Ganti' }).click()
  await p2.getByRole('button', { name: /Al-Fatihah.*Pelajari lagi per kata inti/ }).click()
  await lewatiSurat(p2)
  await p2.getByRole('heading', { name: 'Apa arti bagian yang ditandai?' }).or(p2.getByRole('heading', { name: /Imbuhan baru|Kata baru|Pilih arti kata ini/ })).first().waitFor()
  catat(true, 'Al-Fatihah yang sudah tuntas bisa dipelajari lagi per kata inti')
  await ctx2.close()

  // Salatku: surah pilihan, belajar dari sana, ayat tanpa terjemahan, ayat yang dibawa, surat surah, dan bekal.
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
  await ctx3.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
  await ctx3.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
  const p3 = await ctx3.newPage()
  p3.setDefaultTimeout(10000)
  p3.on('pageerror', (e) => { galatHalaman.push(e.message); console.log('  [pageerror]', e.message) })
  const fotoShalat = async (nama) => { if (o.gambar) { await tidur(500); await p3.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 80 }) } }
  const pas3 = () => p3.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  const bagianSalat = (x) => p3.locator(`[data-surah="${x}"]`)
  const hitungSalat = () => p3.locator('[data-hitung]').getAttribute('data-hitung')
  await p3.goto(`${ALAMAT}/#t=tautan-budi`)
  await p3.getByRole('button', { name: /Bahasa Arab/ }).waitFor()
  await p3.goto(`${ALAMAT}/#/kata/shalat`)
  await bagianSalat(1).locator('.mkata').first().waitFor()
  catat(await p3.locator('[data-surah]').count() === 6 && await hitungSalat() === '0/28' && await p3.getByRole('button', { name: /tanpa terjemahan/ }).count() === 0, 'Salatku: Al-Fatihah dan lima surah bawaan, belum ada ayat yang dipahami')
  await bagianSalat(1).getByRole('button', { name: 'Arti ayat 2' }).click()
  await bagianSalat(1).getByText('terjemah uji ayat 2').waitFor()
  await bagianSalat(1).locator('[data-arti] p[lang=id]').waitFor()
  catat(await pas3(), 'arti dan makna ayat terbuka dengan ketukan; layar pas di HP')
  await fotoShalat('30-salatku')
  const belajarShalat = async () => {
    await bagianSalat(1).getByRole('button', { name: /Pelajari \d+ kata berikutnya/ }).click()
    await jalaniPelajaran({ p: p3 })
    const ayat = await p3.locator('[data-sesudah-salat]').waitFor({ timeout: 3000 }).then(() => true, () => false)
    return { ayat, lanjut: async () => { await p3.getByRole('button', { name: 'Lanjut' }).click(); await bagianSalat(1).locator('.mkata-selesai').first().waitFor() } }
  }
  const pertama = await belajarShalat()
  catat(pertama.ayat && await p3.locator('[data-sesudah-salat] .salat-baru').count() > 0 && await pas3(), 'pelajaran berakhir di ayat salat, kata barunya menyala')
  await p3.locator('[data-sesudah-salat]').scrollIntoViewIfNeeded()
  await fotoShalat('31-sesudah-pelajaran')
  await pertama.lanjut()
  for (let i = 0; i < 12 && !(await p3.getByRole('button', { name: /tanpa terjemahan/ }).count()); i++) await (await belajarShalat()).lanjut()
  const tombolTantang = p3.getByRole('button', { name: /Baca ayat 1 tanpa terjemahan/ })
  catat(await tombolTantang.count() === 1 && !(await hitungSalat()).startsWith('0/'), 'ayat yang semua katanya menyala terhitung dan bisa dibaca tanpa terjemahan', await hitungSalat())
  await tombolTantang.click()
  const tantang = p3.locator('[data-tantangan]')
  await tantang.waitFor()
  catat(await tantang.getByText('terjemah uji ayat 1').count() === 0, 'terjemahan disembunyikan selama menebak')
  await fotoShalat('32-baca-ayat')
  const arti = dataUji(1).ayat[0].kata.map((k) => k.arti)
  const susun = async (urut) => { for (const a of urut) await tantang.locator('[data-ubin] button:not([disabled])', { hasText: new RegExp(`^${a}$`) }).first().click() }
  await susun([...arti].reverse())
  await tantang.getByRole('button', { name: 'Periksa' }).click()
  catat(await tantang.getByText('Belum tepat.').isVisible(), 'urutan salah ditandai belum tepat')
  while (await tantang.locator('.jawaban-susun button').count()) await tantang.locator('.jawaban-susun button').first().click()
  await susun(arti)
  await tantang.getByRole('button', { name: 'Periksa' }).click()
  await tantang.getByText('terjemah uji ayat 1').waitFor()
  catat(true, 'urutan benar membuka terjemahan')
  await fotoShalat('33-ayat-dipahami')
  await tantang.locator('[data-bawa-ayat]').click()
  await bagianSalat(1).locator('.mkata-selesai').first().waitFor()
  catat(await p3.getByRole('button', { name: /Baca ayat 1 tanpa terjemahan/ }).count() === 0 && await p3.locator('[data-tanya]').count() === 0, 'ayat yang sudah dibaca tidak ditawarkan lagi; yang dibawa belum ditanyakan hari ini')
  // Besok: ayat yang dibawa ditanyakan sekali.
  await p3.evaluate(() => { const k = 'nafahat-quest-budi', x = JSON.parse(localStorage.getItem(k)); x.bawa.tafsir.hari = '2020-01-01'; localStorage.setItem(k, JSON.stringify(x)) })
  await p3.reload()
  const tanya = p3.locator('[data-tanya]')
  await tanya.waitFor()
  await fotoShalat('34-tanya-ayat')
  await tanya.getByRole('button', { name: /terjemah uji ayat 1$/ }).click()
  catat(await tanya.getByText('Kamu masih ingat.').isVisible(), 'ayat yang dibawa ditanyakan keesokan harinya')
  await tanya.getByRole('button', { name: 'Lanjut' }).click()
  await p3.reload()
  await bagianSalat(1).locator('.mkata').first().waitFor()
  catat(await tanya.count() === 0, 'pertanyaannya hanya sekali')
  // Surat Al-Ikhlas: semua katanya dikenal kecuali satu; satu pelajaran menuntaskannya.
  const semua112 = satuanSurah(tempelUrai(dataUji(112))).map((x) => x.kunci), kunci112 = semua112.slice(0, -1)
  wr('d1', 'execute', 'nafahat-utama', '--local', '--command', kunci112.map((k) => `INSERT OR REPLACE INTO mufradat_kata (orang_id, kunci, lokasi, tingkat, jatuh_tempo, terakhir) VALUES ('budi', '${k.replace(/'/g, "''")}', '112:1:1', 1, '2099-01-01', '2026-01-01T00:00:00Z')`).join(';') + `;DELETE FROM mufradat_kata WHERE orang_id = 'budi' AND kunci = '${semua112.at(-1).replace(/'/g, "''")}'`)
  await p3.reload()
  await p3.locator('[data-buka="112"]').click()
  await bagianSalat(112).getByRole('button', { name: /Pelajari \d+ kata berikutnya/ }).click()
  await jalaniPelajaran({ p: p3 })
  await p3.locator('[data-buka-surat]').waitFor()
  catat(await p3.getByText('Kamu memahami seluruh Al-Ikhlas').isVisible(), 'pelajaran terakhir satu surah menawarkan suratnya')
  await fotoShalat('35-surah-tuntas')
  await p3.locator('[data-buka-surat]').click()
  await p3.locator('[data-surat-surah=surat]').waitFor()
  await fotoShalat('36-surat')
  await p3.getByRole('button', { name: 'Buka suratnya' }).click()
  await p3.locator('[data-surat-surah]').waitFor({ state: 'detached' })
  const isiSurat = p3.locator('[data-tamat-shalat]')
  const sembunyi = await isiSurat.getByText('terjemah uji').count() === 0 && await isiSurat.locator('button[aria-expanded]').count() === 4
  await isiSurat.locator('button[aria-expanded]').first().click()
  catat(sembunyi && await isiSurat.getByText('terjemah uji ayat 1').isVisible() && await pas3(), 'suratnya memuat seluruh surah tanpa terjemahan; ketukan membuka artinya')
  await fotoShalat('37-isi-surat')
  await isiSurat.getByRole('button', { name: 'Kembali ke Salatku' }).click()
  await p3.locator('[data-buka="112"]').click()
  await p3.locator('[data-surat="112"]').click()
  await isiSurat.waitFor()
  catat(await p3.locator('[data-surat-surah]').count() === 0, 'suratnya hanya dibuka sekali; sesudahnya langsung ke isinya')
  await p3.goBack()
  // Ganti surah salat.
  await p3.locator('[data-ubah-surah]').click()
  await p3.locator('[data-salat="111"]').check()
  await p3.locator('[data-salat="108"]').uncheck()
  await fotoShalat('38-pilih-surah')
  await p3.locator('[data-simpan-salat]').click()
  await bagianSalat(111).waitFor()
  await p3.reload()
  await bagianSalat(111).waitFor()
  catat(await p3.locator('[data-surah]').evaluateAll((e) => e.map((x) => x.dataset.surah).join()) === '1,112,103,113,114,111', 'pilihan surah salat tersimpan di akun, yang baru dicentang di belakang')
  await bagianSalat(111).locator('[data-buka]').click()
  await bagianSalat(111).getByRole('button', { name: 'Arti ayat 1' }).waitFor()
  catat(await p3.locator('[data-hitung]').count() === 0 && await pas3(), 'surah tanpa data kata tetap bisa dibaca; jumlah ayat tidak ditebak')
  await p3.locator('[data-bekal]').click()
  await p3.locator('[data-rakaat="1-114"]').click()
  await fotoShalat('39-bekal-pilih')
  await p3.locator('[data-lanjut]').click()
  await p3.locator('[data-bacaan="114"] .mkata').first().waitFor()
  catat(await p3.locator('[data-bacaan]').evaluateAll((e) => e.map((x) => x.dataset.bacaan).join()) === '1,112,114' && await p3.getByText('Letakkan HP-mu. Selamat salat.').count() === 1 && await pas3(), 'bekal memuat Al-Fatihah dan surah dua rakaat')
  await fotoShalat('40-bekal')
  await p3.goto(`${ALAMAT}/#/tilawah/salat`)
  await bagianSalat(1).waitFor()
  catat(p3.url().endsWith('/kata/shalat'), 'halaman surah salat yang lama mengarah ke Salatku')
  await ctx3.close()
  // Pahami Surah: mufradat An-Nazi'at tuntas → tombol kata baru membuka bacaan dan soal makna; soal yang salah muncul lagi.
  const SOAL_PAHAMI = PAHAMI.surah.flatMap((s) => s.langkah.map((l) => l.soal))
  const jawabPahami = async (benar) => {
    const s = SOAL_PAHAMI.find((x) => x.id === soalId)
    const teks = s.pilihan[benar ? s.benar : (s.benar + 1) % 3]
    await p.getByRole('radio').filter({ hasText: teks }).click()
    await p.getByRole('button', { name: 'Periksa' }).click()
  }
  let soalId
  wr('d1', 'execute', 'nafahat-utama', '--local', '--command', "UPDATE mufradat_profil SET pilihan = 's79a1-46' WHERE orang_id = 'dito'; UPDATE mufradat_kata SET jatuh_tempo = '2099-01-01' WHERE orang_id = 'dito'")
  await p.reload()
  await p.getByRole('heading', { name: /An-Nazi/ }).waitFor()
  for (let i = 0; i < 6; i++) { // ayat uji hanya sebagian, jadi pelajarannya sedikit
    await p.locator('[data-mulai=baru]').click()
    await jalaniPelajaran()
    if (await p.getByRole('button', { name: "Pahami pesan An-Nazi'at" }).isVisible()) break
    await p.getByRole('button', { name: 'Lanjut' }).click()
  }
  await p.getByRole('button', { name: "Pahami pesan An-Nazi'at" }).click()
  await p.locator('[data-kutipan-pahami]').waitFor()
  catat(true, 'sesudah pelajaran terakhir: hasil menawarkan Pahami Surah')
  await p.getByRole('button', { name: 'Tutup' }).click()
  await p.locator('[data-mulai=baru]').click()
  await p.locator('[data-surat-belajar=surat]').getByRole('heading', { name: "Pahami pesan An-Nazi'at" }).waitFor()
  await lewatiSurat(p)
  let pas = true, bacaan = 0
  for (let i = 0; i < 7; i++) {
    const kutipan = p.locator('[data-kutipan-pahami]')
    await kutipan.or(p.locator('[data-soal-pahami]')).first().waitFor()
    pas &&= await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
    if (await kutipan.isVisible()) { bacaan++; await foto(`20-pahami-bacaan-${bacaan}`) } else {
      soalId = await p.locator('[data-soal-pahami]').getAttribute('data-soal-pahami')
      await jawabPahami(i !== 1)
      await foto(`21-pahami-soal-${i}`)
    }
    await p.getByRole('button', { name: 'Lanjut' }).click()
    await tidur(50)
  }
  await p.getByRole('heading', { name: "Pesan An-Nazi'at" }).waitFor()
  await foto('22-pahami-pesan')
  catat(bacaan === 3 && pas && await p.getByText('1 soal belum tepat').isVisible(), 'Pahami Surah: 3 bacaan, 3 soal, soal yang salah diulang lalu dijadwalkan')
  await p.getByRole('button', { name: 'Lanjut' }).click()
  await p.locator('[data-mulai=baru]').waitFor()
  await tidur(500)
  wr('d1', 'execute', 'nafahat-utama', '--local', '--command', "UPDATE mufradat_pahami SET jatuh_tempo = '2020-01-01'")
  await p.reload()
  await p.locator('[data-mulai=murajaah]').click()
  const jenisUlang = await jalaniPelajaran()
  catat(SOAL_PAHAMI.filter((x) => x.id.startsWith('79-')).every((x) => jenisUlang.has(x.tanya)), 'semua soal makna, benar atau salah, muncul lagi otomatis saat jatuh tempo')
  catat(galatHalaman.length === 0, 'tanpa galat halaman')
} catch (e) {
  catat(false, 'alur terhenti', e.message.split('\n')[0])
  await foto('galat')
  for (const c of browser.contexts()) for (const pg of c.pages()) if (pg !== halaman && o.gambar) await pg.screenshot({ path: `${o.gambar}/galat-2.jpg` }).catch(() => {})
} finally {
  await browser.close()
  server.kill()
}
const gagal = hasil.filter((x) => !x).length
console.log(`\n${hasil.length - gagal}/${hasil.length} pemeriksaan lolos`)
process.exit(gagal ? 1 : 0)
