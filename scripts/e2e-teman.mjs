#!/usr/bin/env node
// Uji alur Teman (lingkaran, undangan, surat, Cari teman) di Chromium headless melawan `wrangler dev` lokal.
// Pemakaian: pnpm build && node scripts/e2e-teman.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { chromium } from './pw.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' }, bahasa: { type: 'string', default: 'id' } } })
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env })
const sidik = (s) => createHash('sha256').update(s).digest('hex')
const ORANG = ['Dito', 'Yusuf', 'Ahmad', 'Bilal', 'Umar']

rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
const hariIni = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())
wr('d1', 'execute', 'nafahat-utama', '--local', '--command', ORANG.map((n) => { const id = n.toLowerCase(); return `INSERT INTO orang (id, nama) VALUES ('${id}', '${n}'); INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik(`tautan-${id}`)}', '${id}'); INSERT INTO hari_belajar (orang_id, jenis, tanggal) VALUES ('${id}', 'sirah', '${hariIni}');` }).join(' '))
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
  const galat = []
  const orang = async (id) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: o.gambar ? 2 : 1 })
    await ctx.addInitScript((b) => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1'); localStorage.setItem('nafahat-bahasa', b); localStorage.setItem('nafahat-pasang-tutup', String(Date.now())) } catch {} }, o.bahasa)
    const p = await ctx.newPage()
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
    await p.goto(`${ALAMAT}/#t=tautan-${id}`)
    await p.locator('[data-tombol-teman]').waitFor()
    return p
  }
  const foto = async (p, nama) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(900); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 85 }) }
  const id = o.bahasa === 'id'
  const tombol = (p, ind, ing) => p.getByRole('button', { name: id ? ind : ing, exact: true })
  const lebar = async (p, nama) => { const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) catat(false, `${nama} melebar ${x}px`) }
  const lebarTombol = (p) => p.locator('[data-tombol-teman]').evaluate((e) => e.getBoundingClientRect().width)

  const dito = await orang('dito')
  const kecil = await lebarTombol(dito)
  catat(await dito.locator('[data-istiqamah]').count() === 0 && kecil < 60, 'kepala layar: tombol Teman hanya ikon, matahari sudah tidak ada', `${kecil}px`)
  await foto(dito, '1-beranda')
  await dito.locator('[data-tombol-teman]').click()
  await dito.locator('[data-ajak-lingkaran]').waitFor()
  await tidur(500)
  catat(await lebarTombol(dito) > kecil + 30 && await dito.locator('nav.dock').isVisible() && await dito.locator('.dock-active').count() === 0, 'halaman Teman: tombol melebar berlabel, tab bawah tetap ada')
  await lebar(dito, 'Teman kosong')
  await foto(dito, '2-belum-punya-lingkaran')
  await tombol(dito, 'Buat lingkaran', 'Create a circle').click()
  const tautan = (await dito.locator('[data-tautan-undangan]').innerText()).trim()
  catat(/#\/teman\/gabung\/[A-Z0-9]{12}$/.test(tautan), 'lingkaran dibuat; tautan undangan tampil')

  const tamu = await (await browser.newContext({ viewport: { width: 360, height: 780 } })).newPage()
  await tamu.goto(tautan)
  await tamu.getByRole('button', { name: /^(Sign in to add friends|Masuk untuk berteman)$/ }).click()
  await tamu.locator('.tutup-amplop').waitFor()
  catat(tamu.url().endsWith(`${tautan.split('#')[1]}/masuk`), 'tanpa akun: undangan menjelaskan dulu, lalu meminta masuk tanpa kehilangan kodenya')
  await tamu.context().close()

  const yusuf = await orang('yusuf')
  await yusuf.goto(tautan)
  await yusuf.locator('[data-undangan]').waitFor()
  await foto(yusuf, '3-undangan')
  await tombol(yusuf, 'Gabung', 'Join').click()
  await yusuf.locator('[data-sepekan]').waitFor()
  catat(await yusuf.locator('[data-sepekan] li').count() === 2, 'bergabung lewat tautan; dua nama di sepekan')
  await tombol(yusuf, 'Tulis surat untuk Dito', 'Write a letter to Dito').first().click()
  await yusuf.getByRole('radiogroup').waitFor()
  await foto(yusuf, '4-tulis-surat')
  await tombol(yusuf, 'Segel dan kirim', 'Seal and send').click()
  await yusuf.locator('[data-terkirim]').waitFor()

  await dito.goto(`${ALAMAT}/#/sirah`)
  await dito.locator('[data-tanda-surat]').waitFor()
  catat(true, 'surat datang: segel merah di tombol Teman')
  await foto(dito, '5-surat-datang')
  await dito.locator('[data-tombol-teman]').click()
  await dito.locator('[data-surat]').waitFor()
  await lebar(dito, 'Teman berisi')
  await foto(dito, '6-teman')
  await dito.locator('[data-surat] button').click()
  await tombol(dito, 'Buka suratnya', 'Open the letter').click()
  await dito.locator('[data-isi-surat]').waitFor()
  await foto(dito, '7-surat-dibuka')
  await dito.locator('[data-baca-surat]').getByRole('button', { name: id ? 'Tutup' : 'Close', exact: true }).click()
  await dito.locator('[data-baca-surat]').waitFor({ state: 'detached' })
  await dito.locator('[data-surat]').waitFor({ state: 'detached' })
  catat(await dito.locator('[data-tanda-surat]').count() === 0, 'surat yang sudah dibuka hilang bersama tandanya')

  // Tulisan sendiri: pilihan kecil di bawah kalimat siap pakai.
  await yusuf.goto(`${ALAMAT}/#/teman`)
  await yusuf.locator('[data-sepekan]').waitFor()
  await tombol(yusuf, 'Tulis surat untuk Dito', 'Write a letter to Dito').first().click()
  await yusuf.getByRole('radiogroup').waitFor()
  await yusuf.locator('[data-ganti-tulisan]').click()
  catat(await tombol(yusuf, 'Segel dan kirim', 'Seal and send').isDisabled(), 'tulisan kosong belum bisa dikirim')
  await yusuf.getByRole('textbox').fill('Semangat, Dito. Satu pelajaran pendek malam ini sudah cukup.')
  await lebar(yusuf, 'Tulis sendiri')
  await foto(yusuf, '4b-tulis-sendiri')
  await tombol(yusuf, 'Segel dan kirim', 'Seal and send').click()
  await yusuf.locator('[data-terkirim]').waitFor()
  await dito.goto(`${ALAMAT}/#/teman`)
  await dito.reload()
  await dito.locator('[data-surat] button').click()
  await tombol(dito, 'Buka suratnya', 'Open the letter').click()
  catat((await dito.locator('[data-isi-surat]').innerText()).startsWith('Semangat, Dito.'), 'tulisan sendiri sampai apa adanya')
  await foto(dito, '7b-tulisan-sendiri-dibuka')
  await dito.locator('[data-baca-surat]').getByRole('button', { name: id ? 'Tutup' : 'Close', exact: true }).click()

  const nyalakan = async (p) => {
    await p.goto(`${ALAMAT}/#/teman/jelajah`)
    await p.locator('[data-nyalakan]').waitFor()
    await p.getByRole('radio', { name: id ? 'Ikhwan' : 'Brother' }).click()
    await p.getByRole('checkbox').check()
    await tombol(p, 'Nyalakan Cari teman', 'Turn on Find friends').click()
    await p.getByRole('searchbox').waitFor()
  }
  const umar = await orang('umar')
  await nyalakan(umar)
  const bilal = await orang('bilal')
  await bilal.goto(`${ALAMAT}/#/teman/jelajah`)
  await bilal.locator('[data-nyalakan]').waitFor()
  await foto(bilal, '8-nyalakan-cari-teman')
  await nyalakan(bilal)
  await bilal.locator('[data-calon="umar"]').waitFor()
  await bilal.locator('[data-calon="umar"]').getByRole('button', { name: id ? 'Ikuti' : 'Follow', exact: true }).click()
  await bilal.locator('[data-calon="umar"] button[aria-pressed="true"]').waitFor()
  await lebar(bilal, 'Cari teman')
  await foto(bilal, '9-cari-teman')
  await umar.goto(`${ALAMAT}/#/teman`)
  await umar.locator('[data-orang="bilal"]').waitFor()
  catat(await umar.locator('[data-sepekan]').count() === 0, 'diikuti satu arah: belum ada hari yang terlihat')
  await foto(umar, '10-diikuti')
  await tombol(umar, 'Ikuti balik', 'Follow back').click()
  await umar.locator('[data-teman="bilal"]').waitFor()
  catat(await umar.locator('[data-teman="bilal"] .bg-success').count() === 1, 'saling mengikuti: sepekan Bilal terlihat')
  catat(galat.length === 0, 'tanpa galat halaman')
} finally {
  await browser.close()
  try { process.kill(-server.pid) } catch {}
}
console.log(`\n${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
