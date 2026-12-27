#!/usr/bin/env node
// Uji alur Sirah di Chromium headless (390 px) melawan `wrangler dev` lokal dengan basis data bersih.
// Pemakaian: pnpm build && node scripts/e2e-sirah.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { SURAT } from '../src/lib/sirah/isi.js'
import { chromium } from './pw.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' } } })
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env })

rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
wr('d1', 'execute', 'nafahat-utama', '--local', '--command', `INSERT INTO orang (id, nama, peran) VALUES ('dito', 'Dito', 'peserta'); INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-dito')}', 'dito')`)
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
  const p = await ctx.newPage()
  p.setDefaultTimeout(10000)
  const galat = []
  p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
  const foto = async (nama) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(500); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 85 }) }
  const tombol = (n) => p.getByRole('button', { name: n })

  await p.goto(`${ALAMAT}/#t=tautan-dito`)
  await tombol('Sirah').click()
  await p.getByText('Seluruh sirah').waitFor()
  catat(await p.locator('.sirah-jalan li').count() === 30, 'tab Sirah: 30 perjalanan')
  await foto('1-sirah')
  await tombol('Mulai perjalanan').click()
  await tombol('Buka surat: Keluar Makkah').waitFor()
  catat(await p.locator('.sirah-henti:disabled').count() === 8, 'peta: hanya surat pertama yang terbuka')
  await foto('2-peta-awal')
  await p.goto(`${ALAMAT}/#/sirah/hijrah/5`)
  await tombol('Buka surat: Keluar Makkah').waitFor()
  catat(true, 'tautan ke surat yang belum terbuka kembali ke peta')

  for (const [i, s] of SURAT.entries()) {
    if (i === 1) await p.emulateMedia({ reducedMotion: 'reduce' }) // surat pertama dengan gerakan, sisanya tanpa
    await tombol(`Buka surat: ${s.nama}`).click()
    await p.locator('h2', { hasText: s.judul }).waitFor()
    if (i === 0) await p.locator('.sirah-amplop').waitFor({ state: 'hidden' })
    if (i > 0 && !(await p.locator('[data-hasil-tebakan]').isVisible())) catat(false, `hasil tebakan tidak tampil di surat ${i + 1}`)
    for (const [j, a] of s.adegan.entries()) {
      await p.getByText(a.teks, { exact: true }).waitFor()
      if (j === 0) await foto(`surat-${i + 1}`)
      if (j === 0 && i === 1) catat((await p.locator('[data-hasil-tebakan]').innerText()).includes('Tebakanmu tepat'), 'tebakan dijawab di surat berikutnya')
      if (a.ayat) await foto(`ayat-${i + 1}`)
      const lebar = await p.evaluate(() => document.documentElement.scrollWidth)
      if (lebar > 390) catat(false, `melebar di surat ${i + 1}`, String(lebar))
      if (j < s.adegan.length - 1) await tombol(/^Lanjut$/).click()
    }
    if (s.tebak) {
      await tombol('Tebak kelanjutannya').click()
      if (!(await tombol('Pilih tebakanmu').isDisabled())) catat(false, 'tombol segel aktif sebelum menebak')
      if (i === 0) await foto('3-tebakan')
      await tombol(s.tebak.pilihan[s.tebak.benar]).click()
    }
    await tombol('Segel surat ini').click()
    if (i === 0) { await tombol(/^Menuju Darun Nadwah/).waitFor(); await foto('4-jalan-digores') }
    if (i === 5) { await tombol('Buka surat: Jalur pesisir').waitFor(); await foto('5-peta-tengah') }
  }
  await p.locator('[data-tamat-hijrah]').waitFor()
  catat(true, '9 surat dibaca sampai tamat')
  await foto('6-tamat')
  await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('nafahat-sirah')).forEach((k) => localStorage.removeItem(k)))
  await p.reload()
  await p.locator('[data-tamat-hijrah]').waitFor()
  catat(await p.locator('.sirah-henti.usai').count() === 9, 'perangkat baru: kemajuan kembali dari server')
  await p.locator('.sirah-henti').first().click()
  await p.getByText(SURAT[0].adegan[0].teks).waitFor()
  catat(await p.locator('.sirah-garis i').count() === SURAT[0].adegan.length, 'surat lama bisa dibaca lagi tanpa tebakan')
  for (const j of ['/sirah', '/sirah/hijrah', '/sirah/hijrah/7', '/sirah/sumber']) {
    await p.setViewportSize({ width: 320, height: 640 })
    await p.goto(`${ALAMAT}/#${j}`); await tidur(400)
    const l = await p.evaluate(() => document.documentElement.scrollWidth)
    catat(l <= 320, `320 px tanpa geser samping: ${j}`, String(l))
  }
  await foto('7-sumber')
  catat(!galat.length, 'tanpa galat halaman')
} finally {
  await browser.close()
  process.kill(-server.pid)
}
console.log(`${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
