#!/usr/bin/env node
// Uji alur belajar tanpa akun lalu masuk, di Chromium headless (390 px) melawan `wrangler dev` lokal dengan basis data bersih.
// Skrip Google diganti tiruan; sesinya sungguhan (dibuka lewat tautan pribadi).
// Pemakaian: pnpm build && node scripts/e2e-tamu.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { PERJALANAN } from '../src/lib/sirah/isi.js'
import { chromium } from './pw.mjs'
import { lewatiSurat } from './surat.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' } } })
const tanzil = createRequire(import.meta.url)('ar.tanzil.quran-simple.txt/content.json')
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(!!lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env })

// Al-Fatihah: teks dari Tanzil, artinya penanda uji (bukan terjemahan).
const surah1 = { surah: 1, sumber: { kata: 'uji' }, ayat: tanzil.slice(0, 7).map((teks, i) => ({ a: i + 1, terjemah: `terjemah uji ${i + 1}`, kata: teks.split(' ').map((ar, n) => ({ p: n + 1, ar, arti: `arti uji ${i + 1}-${n + 1}` })) })) }
rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
const sql = [`INSERT INTO mufradat_surah (surah, data) VALUES (1, '${JSON.stringify(surah1).replace(/'/g, "''")}')`]
for (const id of ['baru', 'lama', 'daftar']) sql.push(`INSERT INTO orang (id, nama, email) VALUES ('${id}', 'Orang ${id}', '${id}@contoh.id')`, `INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-' + id)}', '${id}')`)
const berkasSql = join(mkdtempSync(join(tmpdir(), 'nafahat-')), 'isi.sql')
writeFileSync(berkasSql, sql.join(';\n') + ';')
wr('d1', 'execute', 'nafahat-utama', '--local', '--file', berkasSql)

const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
const kirim = (sesi, path, body) => fetch(ALAMAT + path, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${sesi}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json())
const bukaSesi = (id) => fetch(`${ALAMAT}/api/masuk`, { method: 'POST', body: JSON.stringify({ token: `tautan-${id}` }) }).then((r) => r.json())
const galat = []
let foto

/** Perangkat baru dengan tombol Google tiruan; `siapa` = akun yang dipilih di Google, `daftar` = akunnya baru dibuat saat pertama masuk. */
async function perangkat(siapa, { pembuka = false, daftar = false } = {}) {
  let baru = daftar
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1, reducedMotion: 'reduce' })
  if (!pembuka) await ctx.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
  await ctx.addInitScript(() => localStorage.getItem('nafahat-bahasa') ?? localStorage.setItem('nafahat-bahasa', 'id'))
  const p = await ctx.newPage()
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
  await p.route('**/api/konfig', (r) => r.fulfill({ json: { google_client_id: 'klien-uji' } }))
  await p.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.google = { accounts: { id: { initialize(o) { window.__g = o }, prompt() {},
    renderButton(el) { const b = document.createElement('button'); b.innerHTML = '<svg viewBox="0 0 48 48" width="20"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.400 38 47 31.800 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600A14.500 14.500 0 0 1 9.800 24c0-1.600.300-3.100.800-4.600l-8-6.200A24 24 0 0 0 0 24c0 3.900.900 7.500 2.600 10.800l7.900-6.200z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg> Masuk dengan Google'; b.className = 'btn w-full'; b.onclick = () => window.__g.callback({ credential: 'x' }); el.append(b) } } } }` }))
  await p.route('**/api/masuk-google', async (r) => { const json = { ...await bukaSesi(siapa), ...(baru && { baru }) }; baru = false; return r.fulfill({ json }) })
  foto = async (nama) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(500); await p.screenshot({ path: `${o.gambar}/${nama}.png` }) }
  const tombol = (n, x = {}) => p.getByRole('button', { name: n, ...x })
  const masuk = async () => { await p.goto(`${ALAMAT}/#/masuk`); await tombol('Masuk dengan Google').click() }
  return { ctx, p, tombol, masuk, simpanan: () => p.evaluate(() => Object.keys(localStorage).filter((k) => ['nafahat-mufradat-tamu', 'nafahat-sirah-', 'nafahat-tilawah-'].includes(k))) }
}
/** Belajar tanpa akun lewat layar: pilih target, ikut tes penempatan, segel surat pertama Hijrah, lalu buka surat tafsir Al-Fatihah. */
async function belajar({ p, tombol }) {
  await p.goto(`${ALAMAT}/#/kata`)
  await tombol('Lewati').click()
  await tombol('Lanjut', { exact: true }).click()
  await tombol(/Aku sudah paham arti Al-Fatihah/).click()
  for (let i = 0; i < 10; i++) {
    await p.getByRole('radio').first().click()
    await tombol('Periksa').click()
    await tombol('Lanjut', { exact: true }).click()
  }
  await p.getByText(/^Kita mulai dari Al-Fatihah$|^Al-Fatihah dilewati!$/).waitFor()
  await tombol('Lanjut', { exact: true }).click()
  const surat = PERJALANAN.find((x) => x.id === 'hijrah').daftar[0]
  await p.goto(`${ALAMAT}/#/sirah/hijrah/1`)
  await lewatiSurat(p)
  for (const a of surat.adegan.slice(0, -1)) { await p.getByText(a.teks, { exact: true }).waitFor(); await tombol('Lanjut', { exact: true }).click() }
  if (surat.tebak) { await tombol('Tebak kelanjutannya').click(); await tombol(surat.tebak.pilihan[0]).click() }
  await tombol('Segel kisah ini').click()
  await p.getByText(surat.pelajaran.teks, { exact: true }).waitFor()
  // Ajakan daftar: hanya untuk yang belum masuk, dan sekali ditutup tidak muncul lagi.
  const ajak = p.locator('[data-ajak-daftar]')
  await ajak.waitFor()
  await foto('ajak-daftar')
  await ajak.getByRole('button', { name: 'Nanti saja' }).click()
  catat(await ajak.count() === 0 && await p.evaluate(() => localStorage.getItem('nafahat-ajak-daftar')) === '1', 'ajakan daftar tampil sesudah kisah disegel dan bisa dilewati')
  await tombol('+ Apa yang ingin kamu amalkan?').click()
  await p.getByRole('textbox').fill(`Catatan ${surat.id}`)
  await tombol('Kembali ke peta').click()
  await tombol(/^Menuju|^Buka kisah|^Lanjut membaca/).first().waitFor()
  await p.goto(`${ALAMAT}/#/tilawah/1/1-7/1`)
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('nafahat-tilawah-') ?? '{}').buka?.length)
  await p.goto(`${ALAMAT}/#/sirah`)
  await p.locator('[data-kemajuan-sirah]').or(p.getByText('Seluruh sirah')).first().waitFor()
}

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }

  // Layar pembuka: hadisnya tampil, ketukan melanjutkannya, tampil lagi saat dimuat ulang dan saat kembali, dan dilewati sesudah bahasa diganti.
  {
    const { ctx, p } = await perangkat('baru', { pembuka: true }), layar = p.locator('#pembuka')
    await p.goto(`${ALAMAT}/#/kata`)
    await layar.getByText('Rasulullah ﷺ bersabda:').waitFor()
    const ketuk = async () => { await layar.click(); await layar.waitFor({ state: 'detached', timeout: 4000 }) }
    await ketuk()
    await p.reload()
    await layar.getByText('Rasulullah ﷺ bersabda:').waitFor()
    await ketuk()
    // Ke latar belakang lalu kembali: sebentar tidak menampilkannya, dua menit menampilkannya.
    const pergi = (ms) => p.evaluate((ms) => {
      const kini = Date.now, lihat = (v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }
      lihat('hidden'); Date.now = () => kini() + ms; lihat('visible'); Date.now = kini
      return !!document.getElementById('pembuka')
    }, ms)
    const kembali = [await pergi(5000), await pergi(120000)]
    await ketuk()
    const tertutup = kembali.join() === 'false,true'
    await p.evaluate(() => sessionStorage.setItem('nafahat-lewati-pembuka', '1')) // seperti gantiBahasa()
    await p.reload()
    await p.locator('.dock').waitFor()
    catat(tertutup && await layar.count() === 0, 'layar pembuka: hadis tampil setiap dibuka dan saat kembali, berlanjut saat diketuk, dilewati sesudah ganti bahasa')
    await ctx.close()
  }

  // Bahasa: Inggris bawaan; tombol pertama dari halaman depan bertanya sekali, lalu pilihannya disimpan.
  {
    const hasil = []
    for (const [nama, kode] of [['Indonesian', 'id'], ['English', 'en']]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1, reducedMotion: 'reduce' })
      await ctx.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
      const p = await ctx.newPage(), tanya = p.locator('[data-tanya-bahasa]')
      p.setDefaultTimeout(10000)
      p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
      await p.goto(ALAMAT)
      const simpan = () => p.evaluate(() => localStorage.getItem('nafahat-bahasa'))
      const awal = await p.evaluate(() => document.documentElement.lang) === 'en'
      if (o.gambar) { mkdirSync(o.gambar, { recursive: true }); await p.screenshot({ path: `${o.gambar}/bahasa-halaman-depan.png` }) }
      await p.getByRole('link', { name: 'Start with the Sirah' }).first().click()
      await tanya.waitFor()
      if (o.gambar) await p.screenshot({ path: `${o.gambar}/bahasa-tanya.png` })
      await p.keyboard.press('Escape')
      await tanya.waitFor({ state: 'detached' })
      const batal = await simpan() === null && await p.locator('[data-beranda]').count() === 1
      await p.getByRole('link', { name: 'Start with the Sirah' }).first().click()
      await tanya.getByRole('button', { name: nama }).click()
      await p.waitForURL(/#\/sirah$/)
      await p.locator('.dock').waitFor()
      hasil.push(awal && batal && await simpan() === kode && await p.evaluate(() => document.documentElement.lang) === kode)
      await p.goto(`${ALAMAT}/#/tentang`)
      await p.locator('[data-beranda] a[href="#/sirah"]').first().click()
      await p.locator('.dock').waitFor()
      hasil.push(await tanya.count() === 0)
      await ctx.close()
    }
    catat(hasil.every(Boolean), 'halaman depan: bahasa ditanyakan sekali saat mulai, bisa dibatalkan, dan pilihannya disimpan')
  }

  // Mendaftar: perkenalan Sirah tampil sekali, bertahan saat dimuat ulang, lalu membuka perjalanan pertama.
  {
    const d = await perangkat('daftar', { daftar: true }), { p, tombol } = d, kenalan = p.locator('[data-kenalan=sirah]')
    await d.masuk()
    await p.getByRole('heading', { name: 'Kenali Nabi ﷺ, satu kisah setiap kali' }).waitFor()
    await foto('6-kenalan-1')
    await p.reload()
    await kenalan.waitFor()
    await p.setViewportSize({ width: 320, height: 640 })
    let muat = true
    const cekMuat = async () => { muat &&= await p.evaluate(() => document.documentElement.scrollWidth <= 320) }
    await cekMuat()
    await tombol('Lanjut', { exact: true }).click(); await cekMuat()
    await tombol('Lanjut', { exact: true }).click(); await cekMuat()
    await p.setViewportSize({ width: 390, height: 844 })
    await foto('6-kenalan-3')
    await tombol('Kembali').click()
    await foto('6-kenalan-2')
    await tombol('Lanjut', { exact: true }).click()
    await tombol(/^Mulai dari awal/).click()
    await p.waitForURL(/#\/sirah\/arab$/)
    await p.goto(`${ALAMAT}/#/sirah`)
    await p.getByText('Seluruh sirah').waitFor()
    await p.goto(`${ALAMAT}/#/akun`)
    await tombol('Logout').click()
    await d.masuk()
    await p.getByText('Seluruh sirah').waitFor()
    catat(muat && await kenalan.count() === 0, 'mendaftar: perkenalan Sirah tampil sekali, muat di 320 px, tidak tampil saat masuk lagi')
    await d.ctx.close()
  }

  // 1. Tanpa akun, lalu masuk ke akun kosong.
  {
    const d = await perangkat('baru', { daftar: true }), { p, tombol } = d
    const ditolak = []
    p.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 400) ditolak.push(`${r.status()} ${new URL(r.url()).pathname}`) })
    await p.goto(`${ALAMAT}/`)
    await p.locator('[data-beranda]').waitFor()
    await foto('0-beranda')
    // Setiap tombol berlatar warna yang jelas berbeda dari latar di belakangnya (jarak RGB), sebelum dan sesudah soal dijawab.
    const samar = () => p.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const rgba = (el) => { c.clearRect(0, 0, 1, 1); c.fillStyle = getComputedStyle(el).backgroundColor; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data] }
      const latar = (el) => { for (let x = el.parentElement; x; x = x.parentElement) { const w = rgba(x); if (w[3] > 250) return w } return [255, 255, 255, 255] }
      return [...document.querySelectorAll('[data-beranda] :is(.btn, a.card)')].flatMap((el) => { const w = rgba(el), l = latar(el), j = Math.hypot(w[0] - l[0], w[1] - l[1], w[2] - l[2]); return w[3] > 250 && j >= 20 ? [] : [`${el.innerText.slice(0, 30)} (${w} di atas ${l})`] })
    })
    const samarAwal = await samar()
    await p.locator('[data-contoh-soal] .pilihan').nth(1).click()
    await p.getByText('Benar! Kamu baru saja').waitFor()
    await tidur(400) // warna tombol berganti dengan transisi
    const samarSemua = [...samarAwal, ...await samar()]
    catat(!samarSemua.length, 'halaman depan: latar semua tombol berbeda dari latar halaman', samarSemua.join(', '))
    catat(await p.locator('footer').innerText().then((x) => x.includes('Lzadhito™')), 'pengunjung baru: halaman depan, contoh soal bisa dijawab, kaki halaman Lzadhito™')
    await p.setViewportSize({ width: 320, height: 640 })
    catat(await p.evaluate(() => Math.max(...[...document.querySelectorAll('[data-beranda] :is(a, button, p, h1, h2)')].map((e) => e.getBoundingClientRect().right)) <= 320), 'halaman depan muat di 320 px')
    await p.setViewportSize({ width: 390, height: 844 })
    await p.getByRole('link', { name: 'Belajar bahasa Arab' }).click()
    await p.getByText("Pahami bacaan Al-Qur'an, kata demi kata.").waitFor()
    await p.evaluate(() => history.replaceState(null, '', '/'))
    await p.reload()
    await p.getByText('Seluruh sirah').waitFor()
    catat(await p.locator('.dock-label').allInnerTexts().then((x) => x.join() === 'Sirah,Bahasa Arab,Tafsir'), 'pernah membuka aplikasi: alamat polos langsung ke Sirah, dengan tab Sirah, Bahasa Arab, dan Tafsir')
    await foto('1-tanpa-akun')
    await belajar(d)
    await p.reload()
    await tombol(/^Hijrah/).waitFor()
    catat((await tombol(/^Hijrah/).innerText()).includes('1/'), 'tanpa akun: surat sirah tetap tercatat sesudah dimuat ulang')
    await p.goto(`${ALAMAT}/#/kata`)
    await p.locator('[data-istiqamah]').waitFor()
    catat((await p.locator('[data-istiqamah]').innerText()).includes('1'), 'tanpa akun: istiqamah dan bagian aktif tersimpan')
    await p.locator('.mushaf').waitFor()
    await foto('2-belajar-tanpa-akun')
    const bonus = p.waitForResponse((r) => r.url().includes('/bonus') && r.request().method() === 'POST')
    await tombol('Belajar', { exact: true }).click()
    await bonus
    await lewatiSurat(p)
    await p.locator('progress.progress-success').waitFor()
    catat(true, 'tanpa akun: pelajaran terbuka')
    await p.goto(`${ALAMAT}/#/akun`)
    await tombol('Masuk dengan Google').waitFor()
    catat(true, 'halaman akun tanpa akun: diminta masuk')
    await tombol('Lanjut tanpa akun').click()
    await p.getByText('Seluruh sirah').waitFor()
    // Kata tanpa kunci Quran Foundation di uji ini menjawab 502/503; yang tidak boleh ada: 401.
    catat(!ditolak.some((x) => x.startsWith('401')), 'tanpa akun: tidak ada permintaan yang ditolak karena belum masuk', ditolak.join(', '))
    await tombol('Masuk').first().click()
    await tombol('Masuk dengan Google').waitFor()
    await foto('3-masuk')
    // Jaringan gagal saat pindahan: progres tetap ada dan bisa dicoba lagi.
    await p.route('**/api/pindah', (r) => r.abort())
    await tombol('Masuk dengan Google').click()
    await tombol('Coba lagi').waitFor()
    catat((await d.simpanan()).length === 3, 'pindahan gagal: progres masih di perangkat')
    await p.unroute('**/api/pindah')
    await tombol('Coba lagi').click()
    await p.locator('.dock').waitFor()
    catat(await p.getByText('Seluruh sirah').isVisible() && await p.locator('[data-kenalan]').count() === 0, 'mendaftar sesudah membaca sirah tanpa akun: perkenalan dilewati')
    const { sesi } = await bukaSesi('baru')
    const [m, s, f] = [await kirim(sesi, '/api/mufradat/saya'), await kirim(sesi, '/api/sirah'), await kirim(sesi, '/api/tilawah')]
    catat(f.buka.join() === '1:1' && m.penempatan?.jumlah === 10 && m.profil && m.istiqamah === 1 && s.selesai.join() === 'hijrah-1', 'akun kosong: progres pindah ke database tanpa ditanya')
    catat((await d.simpanan()).length === 0, 'sesudah pindah: catatan tanpa akun dihapus dari perangkat')
    catat(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('nafahat-sirah-') && JSON.parse(localStorage.getItem(k)).catatan?.['hijrah-1'] === 'Catatan hijrah-1')), 'sesudah pindah: catatan amalan ikut ke akun')
    await p.goto(`${ALAMAT}/#/akun`)
    await tombol('Logout').click()
    await p.getByText('Seluruh sirah').waitFor()
    catat(true, 'Logout: kembali ke tampilan tanpa akun, progres akun tidak tampil')
    await d.masuk()
    await p.locator('.dock').waitFor()
    catat(true, 'masuk lagi tanpa progres perangkat: tidak ditanya')
    await d.ctx.close()
  }

  // 2. Akun sudah berisi: memilih progres akun, lalu di perangkat lain memilih progres perangkat.
  const { sesi } = await bukaSesi('lama')
  await kirim(sesi, '/api/sirah', { selesai: ['terang-1', 'terang-2', 'terang-3'] })
  await kirim(sesi, '/api/mufradat/selesai', { kunci: 'uji-akun-lama-1', jenis: 'pelajaran', pelajaran: 's1a1-7~1', waktu: new Date(Date.now() - 2 * 86400000).toISOString(), bagian_tuntas: 's1a1-7', kata: Array.from({ length: 24 }, (_, i) => ({ kunci: `k${i}|arti`, lokasi: '1:1:1', benar: true })) })
  await kirim(sesi, '/api/mufradat/selesai', { kunci: 'uji-akun-lama-2', jenis: 'murajaah', bagian_tuntas: 's114a1-6', kata: [] })
  const akunAwal = JSON.stringify([await kirim(sesi, '/api/mufradat/saya'), await kirim(sesi, '/api/sirah')])
  const lainnya = await perangkat('lama') // perangkat yang sudah menyimpan salinan progres akun
  await lainnya.masuk()
  await lainnya.p.goto(`${ALAMAT}/#/sirah`)
  await lainnya.tombol(/^Dakwah|3\//).first().waitFor()
  {
    const d = await perangkat('lama'), { p, tombol } = d
    await belajar(d)
    await d.masuk()
    await p.getByRole('heading', { name: 'Progres mana yang mau dipakai?' }).waitFor()
    await foto('4-pilih-progres')
    const teks = async (k) => (await p.locator(`[data-pilihan=${k}]`).innerText()).replace(/\s+/g, ' ')
    const [akun, sini] = [await teks('akun'), await teks('perangkat')]
    catat(/yang kukenal 24 .*Kisah sirah selesai 3 .*Al-Fatihah/.test(akun) && /Kisah sirah selesai 1 Surat tafsir dibuka 1/.test(sini), 'akun berisi: dua pratinjau tampil', `${akun} | ${sini}`)
    catat(await tombol('Pilih salah satu').isDisabled(), 'tidak ada pilihan bawaan')
    await p.reload()
    await p.locator('[data-pilihan=akun]').click()
    await p.getByText('Progres di perangkat ini akan dihapus').waitFor()
    await tombol('Pakai progres akun').click()
    await p.locator('.dock').waitFor()
    catat((await d.simpanan()).length === 0 && JSON.stringify([await kirim(sesi, '/api/mufradat/saya'), await kirim(sesi, '/api/sirah')]) === akunAwal, 'pilih akun: database tidak berubah, catatan perangkat dihapus')
    await d.ctx.close()
  }
  {
    const d = await perangkat('lama'), { p, tombol } = d
    await belajar(d)
    await d.masuk()
    await p.setViewportSize({ width: 320, height: 640 })
    await p.locator('[data-pilihan=perangkat]').click()
    catat(await p.evaluate(() => document.documentElement.scrollWidth <= 320), 'layar pilihan muat di 320 px')
    await p.setViewportSize({ width: 390, height: 844 })
    await foto('5-pilih-perangkat')
    await tombol('Pakai progres perangkat ini').click()
    await p.locator('.dock').waitFor()
    const [m, s] = [await kirim(sesi, '/api/mufradat/saya'), await kirim(sesi, '/api/sirah')]
    catat(m.penempatan?.jumlah === 10 && !m.kata['k0|arti'] && s.selesai.join() === 'hijrah-1', 'pilih perangkat: progres akun diganti')
    await d.ctx.close()
    await lainnya.p.reload()
    await lainnya.tombol(/^Hijrah.*1\//).waitFor()
    await tidur(500)
    catat((await kirim(sesi, '/api/sirah')).selesai.join() === 'hijrah-1', 'perangkat lain tidak mengirim balik progres yang sudah diganti')
  }
  catat(!galat.length, 'tanpa galat halaman')
} catch (e) {
  catat(false, 'alur terhenti', e.message.split('\n').slice(0, 4).join(' '))
  await foto?.('galat').catch(() => {})
} finally {
  await browser.close()
  process.kill(-server.pid)
}
console.log(`${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
