#!/usr/bin/env node
// Uji alur ujung-ke-ujung di Chromium headless (layar 390 px) melawan `wrangler dev` lokal:
// admin menyiapkan halaman -> ustadz menugaskan -> peserta setor -> ustadz mengoreksi dengan ketuk kata
// -> peserta membuka koreksi, menyusun bentuk benar -> ustadz menyetujui -> latihan harian.
// Pemakaian: pnpm build && node scripts/e2e-alur.mjs [--alamat http://localhost:8787]
// Teks Arab di halaman uji disusun dari berkas Tanzil (bukan dari ingatan).
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from './pw.mjs'

const { values: o } = parseArgs({ options: { alamat: { type: 'string' }, simpan: { type: 'boolean', default: false } } })
const require = createRequire(import.meta.url)
import { readFileSync } from 'node:fs'
import { buatMushaf } from '../src/lib/matn/mushaf.js'
const tanzil = require('ar.tanzil.quran-simple.txt/content.json')
const mushaf = buatMushaf(tanzil, JSON.parse(readFileSync(new URL('../data/quran/jumlah-ayat.json', import.meta.url), 'utf8')).jumlahAyat)
const tmp = mkdtempSync(join(tmpdir(), 'nafahat-alur-'))
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push({ lolos, nama }); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const angka = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])

const wav = join(tmp, 'suara.wav')
execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000,volume=0.5', '-t', '60', '-ac', '1', wav])

const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })
let server
let ALAMAT = o.alamat
if (!ALAMAT) {
  rmSync('.wrangler/state', { recursive: true, force: true }) // mulai dari basis data bersih
  wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local'); wr('d1', 'migrations', 'apply', 'nafahat-audio', '--local')
  const orang = [['dito', 'Dito', 'peserta,admin'], ['ustadz', 'Ustadz', 'ustadz'], ['lain', 'Lain', 'peserta']]
  wr('d1', 'execute', 'nafahat-utama', '--local', '--command', orang.map(([id, nama, peran]) => `INSERT OR IGNORE INTO orang (id, nama, peran) VALUES ('${id}', '${nama}', '${peran}'); INSERT OR IGNORE INTO sesi (sha256, orang_id) VALUES ('${sidik('sesi-' + id)}', '${id}'); INSERT OR IGNORE INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-' + id)}', '${id}');`).join(' '))
  ALAMAT = 'http://localhost:8787'
  server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
}
const api = (siapa) => async (path, init = {}) => {
  const r = await fetch(ALAMAT + path, { ...init, headers: { 'content-type': 'application/json', authorization: `Bearer sesi-${siapa}`, ...init.headers }, body: init.body && JSON.stringify(init.body) })
  const t = await r.text()
  let j; try { j = JSON.parse(t) } catch { j = t }
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${r.status} ${t}`)
  return j
}
const admin = api('dito'), ustadz = api('ustadz'), dito = api('dito')

const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'] })
async function halaman(siapa, jalur = '/') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] })
  await ctx.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('  [pageerror]', e.message))
  p.on('console', (m) => { if (m.type() === 'error') console.log('  [console.error]', m.text().slice(0, 200)) })
  await p.goto(`${ALAMAT}/#t=tautan-${siapa}`)
  await p.getByText(/Assalamu/).first().waitFor()
  if (jalur !== '/') await p.evaluate((j) => { location.hash = '#' + j }, jalur)
  return { ctx, p }
}
const berlatar = (l) => l.first().evaluate((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)')
const klik = (p, nama, opsi = {}) => p.getByRole('button', { name: nama, ...opsi })

try {
  // 0. Layar masuk: tanpa Client ID tampil petunjuk; dengan Client ID tombol Google memasukkan
  //    (skrip Google diganti tiruan karena accounts.google.com tidak terjangkau saat uji).
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await ctx.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
    const p = await ctx.newPage()
    await p.goto(ALAMAT + '/#/masuk')
    await p.getByText('belum disiapkan').waitFor({ timeout: 5000 }).catch(() => {})
    catat(await p.getByText('belum disiapkan').isVisible(), 'Masuk: tanpa Client ID Google, layar memberi petunjuk')
    await ctx.close()
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await ctx2.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
    const p2 = await ctx2.newPage()
    let diprompt = false
    await p2.exposeFunction('catatPrompt', () => { diprompt = true })
    await p2.route('**/api/konfig', (r) => r.fulfill({ json: { google_client_id: 'klien-uji.apps.googleusercontent.com' } }))
    await p2.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.google = { accounts: { id: {
      initialize(o) { window.__g = o },
      renderButton(el) { const b = document.createElement('button'); b.textContent = 'Masuk dengan Google'; b.onclick = () => window.__g.callback({ credential: 'token-tiruan' }); el.append(b) },
      prompt() { window.catatPrompt() } } } }` }))
    let dikirim = null
    await p2.route('**/api/masuk-google', async (r) => { dikirim = r.request().postDataJSON(); r.fulfill({ json: { sesi: 'sesi-lain', orang: await (await fetch(ALAMAT + '/api/saya', { headers: { authorization: 'Bearer sesi-lain' } })).json() } }) })
    await p2.goto(ALAMAT + '/#/masuk')
    await p2.getByRole('button', { name: 'Masuk dengan Google' }).waitFor()
    await p2.screenshot({ path: join(tmp, '00-masuk.png') })
    catat(diprompt, 'Masuk: masuk otomatis Google ditawarkan saat layar Masuk dibuka')
    await p2.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await p2.getByText(/Assalamu/).first().waitFor({ timeout: 5000 }).catch(() => {})
    catat(dikirim?.credential === 'token-tiruan' && await p2.getByRole('button', { name: 'Masuk dengan Google' }).count() === 0, 'Masuk: tombol Google mengirim token dan membuka aplikasi')
    await ctx2.close()
  }
  // 1. Admin menyiapkan halaman dari HTML ala turath (disusun dari Tanzil)
  const ayat = mushaf.ayat(6, 1) // bahan teks uji
  const kalimat = tanzil[1].split(' ').slice(0, 3).join(' ')
  const html = `<article class="paper"><div class="page-no">${angka(62)}</div><span data-type=title>[${tanzil[2].split(' ').slice(0, 2).join(' ')}]</span><br>`
    + `${angka(1)}- ${kalimat} ﴿${ayat}﴾ <span class=ayah-tag>[الأنعام: ${angka(1)}]</span><br>${angka(2)}- ${tanzil[3].split(' ').slice(0, 5).join(' ')}.<br></article>`
  const { id: kitab } = await admin('/api/matn/kitab', { method: 'POST', body: { judul: 'Kitab Alur', muhaqqiq: 'Penguji' } })
  const imp = await admin('/api/matn/halaman', { method: 'POST', body: { kitab_id: kitab, halaman_web: [9], html: [html], cetak_awal: 62, cetak_akhir: 62 } })
  await admin(`/api/matn/halaman/${imp.id}/siap`, { method: 'POST' })
  catat(imp.ringkas.terisi > 0, 'Admin: halaman diimpor, kata ayat terisi dari mushaf', `${imp.ringkas.terisi} terisi, ${imp.ringkas.kosong} kosong`)
  {
    const { ctx, p } = await halaman('dito', `/admin/matn/${imp.id}`)
    await p.getByText(/Perlu diperiksa/).waitFor()
    catat(await p.getByText('Terisi').count() > 0, 'Admin: layar pemeriksaan tampil')
    await ctx.close()
  }

  // 2. Ustadz menugaskan lewat layar
  {
    const { ctx, p } = await halaman('ustadz', '/ustadz/penugasan')
    await p.getByText('Dito').first().waitFor()
    const sel = p.locator('select').nth(1)
    await sel.selectOption({ index: 1 })
    await klik(p, 'Simpan penugasan').click()
    await p.getByText(/Tersimpan/).waitFor()
    catat(true, 'Ustadz: halaman ditetapkan untuk peserta lewat satu layar')
    await ctx.close()
  }

  // 3. Peserta setor (rekam 8 detik, kirim)
  {
    const { ctx, p } = await halaman('dito', '/setor')
    await p.getByText(/Batas setor/).waitFor()
    await p.locator('.arab').first().waitFor()
    catat(await p.locator('.arab').count() > 0, 'Peserta: teks gundul halaman tampil')
    catat(!/[\u064B-\u0652]/.test(await p.locator('main').innerText()), 'Peserta: tidak ada harakat di layar setor')
    await p.locator('button.kata').nth(1).click()
    await p.getByText(/1 ditandai/).waitFor()
    catat(await p.locator('.kata-ragu').count() === 1 && await berlatar(p.locator('.kata-ragu')) && await p.locator('[data-uji=buka-cek]').count() === 0, 'Peserta: kata ragu ditandai; harakat belum bisa dibuka sebelum setor')
    await p.locator('[data-uji=mulai-rekam]').click()
    await p.getByText('● Merekam').waitFor()
    await tidur(8000)
    await p.locator('[data-uji=selesai-rekam]').click()
    await p.locator('[data-uji=kirim-rekam]').click()
    await p.locator('[data-uji=pesan-kirim]').waitFor({ timeout: 60000 })
    catat(/Terkirim/.test(await p.locator('[data-uji=pesan-kirim]').innerText()), 'Peserta: setoran terkirim')
    await p.screenshot({ path: join(tmp, 'setor.png') })
    // Cek sendiri: harakat terbuka sesudah terkirim
    await p.locator('[data-uji=buka-cek]').click()
    await p.locator('.kata-pudar').first().waitFor()
    catat(/[\u064B-\u0652]/.test(await p.locator('main').innerText()), 'Peserta: harakat terbuka sesudah setoran terkirim')
    await p.waitForFunction(() => document.querySelector('audio')?.readyState >= 1, null, { timeout: 15000 })
    await p.locator('button.kata:not(.kata-pudar)').nth(1).click()
    await p.screenshot({ path: join(tmp, 'cek.png') })
    await p.getByRole('button', { name: /Selesai · 1 kata/ }).click()
    await p.getByText(/Assalamu/).first().waitFor()
    catat(true, 'Peserta: kata meleset ditandai dan cek selesai')
    await ctx.close()
  }

  // 4. Ustadz mengoreksi: ketuk kata
  const antre = await ustadz('/api/setoran')
  catat(antre.length >= 1 && antre[0].nama === 'Dito', 'Ustadz: setoran masuk antrean')
  let koreksiId
  {
    const { ctx, p } = await halaman('ustadz', '/ustadz/antrean')
    await klik(p, 'Mulai koreksi').first().click()
    await p.getByText(/Ketuk kata yang salah/).waitFor()
    catat(await p.locator('button.kata-murid-meleset').count() === 1 && await p.locator('button.kata-murid-ragu').count() === 1, 'Ustadz: tanda ragu dan meleset dari murid terlihat')
    koreksiId = (await p.evaluate(() => location.hash)).split('/').pop()
    await p.waitForFunction(() => document.querySelector('audio')?.readyState >= 1, null, { timeout: 15000 })
    await klik(p, 'Putar').click()
    await tidur(1500)
    const kata = p.locator('button.kata')
    const n = await kata.count()
    await kata.nth(Math.min(2, n - 1)).click() // satu ketukan = satu kartu
    await p.getByText(/Batalkan kartu/).waitFor()
    const masihMain = await p.evaluate(() => !document.querySelector('audio').paused)
    catat(await berlatar(p.locator('button.kata-tanda')), 'Ustadz: kata yang diketuk berlatar warna')
    catat(masihMain, 'Ustadz: pemutaran tidak berhenti karena ketukan')
    await p.getByRole('button', { name: "I'rab" }).click()
    await p.waitForFunction(() => document.querySelector('.btn-primary.btn-xs'))
    await kata.nth(Math.min(2, n - 1)).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 230))
    await kata.nth(Math.min(2, n - 1)).click() // ketuk lagi = buka kartu, bukan ganda
    await tidur(500)
    const det = await ustadz(`/api/koreksi/${koreksiId}`)
    catat(det.kartu.length === 1 && det.kartu[0].kategori === 'irab', 'Ustadz: satu kartu dengan kategori satu ketuk, tanpa ganda', JSON.stringify({ waktu: det.kartu[0]?.waktu_ms, status: det.kartu[0]?.bentuk_status }))
    // kata kedua dari nomor 2 (bukan ayat, tanpa harakat) -> jalur cadangan
    const tanpa = det.butir.flatMap((b) => b.bagian).filter((g) => g.jenis === 'kalimat').at(-1).kata[0]
    const idx = await p.evaluate((t) => [...document.querySelectorAll('button.kata')].findIndex((e) => e.textContent.trim() === t), tanpa.gundul)
    await kata.nth(idx).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 230))
    await kata.nth(idx).click()
    await p.getByText(/Bentuk benar belum ada/).waitFor()
    catat(true, 'Ustadz: kata tanpa harakat tetap menjadi kartu (jalur cadangan)')
    await klik(p, /^Kirim koreksi/).click()
    await p.getByText(/Terkirim\. Peserta/).waitFor()
    catat(true, 'Ustadz: koreksi terkirim')
    await p.screenshot({ path: join(tmp, 'koreksi-ustadz.png') })
    await ctx.close()
  }

  // 5. Peserta membuka koreksi dan menyusun bentuk benar
  {
    const { ctx, p } = await halaman('dito')
    await p.getByText('Koreksi baru').waitFor()
    await p.getByText('Koreksi baru').click()
    await p.getByText(/kata perlu dilatih/).waitFor()
    catat(await p.locator('.kata-tanda').count() >= 2, 'Peserta: kata bertanda di teks, kartu tampil')
    catat(await p.getByRole('button', { name: /Bacaanmu/ }).count() > 0, 'Peserta: tombol "Bacaanmu" ada')
    let disusun = 0
    while (await klik(p, /Susun bentuk benar/).count()) {
      await klik(p, /Susun bentuk benar/).first().click()
      for (const huruf of await p.locator('div[dir=rtl] button.kata:not([disabled])').all()) { await huruf.click(); await p.getByRole('button', { name: 'fatha', exact: true }).click() }
      await klik(p, /Kirim ke ustadz/).click()
      disusun++
      await p.waitForFunction((n) => document.querySelectorAll('button.btn-primary').length >= 0 && [...document.querySelectorAll('p')].filter((e) => /menunggu persetujuan ustadz/.test(e.textContent)).length >= n, disusun)
    }
    catat(true, 'Peserta: bentuk benar disusun dengan tombol harakat dan dikirim ke ustadz')
    await p.evaluate(() => { location.hash = '#/buku' })
    await p.getByText('Buku Koreksi').first().waitFor()
    await p.locator('.card .arab').first().waitFor({ timeout: 15000 })
    catat(await p.locator('.card .arab').count() > 0, 'Peserta: Buku Koreksi menampilkan kartu')
    await p.screenshot({ path: join(tmp, 'buku.png') })
    await ctx.close()
  }
  // 6. Admin saja tidak bisa memutar rekaman
  {
    const rek = (await ustadz('/api/setoran?semua=1'))[0].rekaman_id
    const r = await fetch(`${ALAMAT}/api/rekaman/${rek}/bagian/0/audio`, { headers: { authorization: 'Bearer sesi-lain' } })
    catat(r.status === 403, 'Peserta lain: audio setoran ditolak', String(r.status))
  }
  // 7. Ustadz menyetujui bentuk benar -> kartu lengkap
  {
    const { ctx, p } = await halaman('ustadz', '/ustadz/antrean')
    await p.getByText(/Bentuk benar menunggu persetujuan/).waitFor()
    while (await klik(p, 'Setujui').count()) { await klik(p, 'Setujui').first().click(); await tidur(700) }
    await p.getByText(/Bentuk benar menunggu persetujuan/).waitFor({ state: 'detached' })
    const det = await ustadz(`/api/koreksi/${koreksiId}`)
    catat(det.kartu.every((c) => c.bentuk_status === 'lengkap'), 'Ustadz: persetujuan menjadikan kartu lengkap (siap dilatih)')
    await ctx.close()
  }
  // 7b. Admin menjadikan murid ustadz lalu mengembalikannya ke murid (Kelola kelas > Orang)
  {
    const { ctx, p } = await halaman('dito', '/kelas/orang')
    const kartuLain = p.locator('.card', { has: p.getByText('Lain', { exact: true }) })
    const pilih = () => p.getByLabel('Peran Lain')
    const tunggu = async (peran) => { for (let i = 0; i < 20; i++) { if ((await api('lain')('/api/saya')).peran.join(',') === peran) return true; await tidur(250) } return false }
    await pilih().selectOption('ustadz')
    const jadiUstadz = await tunggu('ustadz')
    await tidur(800) // tunggu animasi lembar selesai
    await p.screenshot({ path: join(tmp, '07b-pengguna.png'), fullPage: true })
    await pilih().selectOption('murid')
    catat(jadiUstadz && await tunggu('peserta'), 'Admin: mengubah peran murid ke ustadz dan kembali lewat pilihan')
    await ctx.close()
  }
  // 8. Latihan harian
  if (process.env.LATIHAN !== '0') await (await import('./e2e-latihan.mjs')).default({ halaman, klik, catat, tidur, ustadz, dito, tmp, ALAMAT })
} catch (e) {
  catat(false, 'Galat tak terduga', e.stack)
} finally {
  await browser.close()
  server?.kill()
  console.log(`\nTangkapan layar: ${tmp}`)
  const gagal = hasil.filter((h) => !h.lolos)
  console.log(gagal.length ? `${gagal.length} pemeriksaan gagal` : `Semua ${hasil.length} pemeriksaan lolos`)
  process.exitCode = gagal.length ? 1 : 0
}
