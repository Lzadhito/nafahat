#!/usr/bin/env node
// Uji alur Tilawah di Chromium headless melawan `wrangler dev` lokal dengan basis data bersih.
// Pemakaian: pnpm build && node scripts/e2e-tilawah.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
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
const orang = [['dito', 'Dito', 'peserta,admin'], ['ustadz', 'Ustadz', 'ustadz'], ['murid', 'Murid', 'peserta']]
wr('d1', 'execute', 'nafahat-utama', '--local', '--command', orang.map(([id, nama, peran]) => `INSERT INTO orang (id, nama, peran) VALUES ('${id}', '${nama}', '${peran}'); INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-' + id)}', '${id}')`).join('; '))
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
  const galat = []
  const masuk = async (id) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
    await ctx.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
    const p = await ctx.newPage()
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
    await p.goto(`${ALAMAT}/#t=tautan-${id}`)
    await p.locator('.dock').waitFor()
    return p
  }
  const murid = await masuk('murid')
  catat(await murid.locator('.dock button').count() === 3, 'murid belum melihat tab Tilawah')
  const ustadz = await masuk('ustadz')
  catat(await ustadz.locator('.dock button').count() === 4, 'ustadz melihat tab Tilawah')

  let p = await masuk('dito')
  const foto = async (nama, penuh = false) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(400); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 85, fullPage: penuh }) }
  const tombol = (n) => p.getByRole('button', { name: n })
  const isian = async () => [Number(await p.locator('select').inputValue()), ...(await p.locator('input[type=number]').evaluateAll((e) => e.map((x) => Number(x.value))))].join()
  await tombol('Murid').click()
  catat(await p.locator('.dock button').count() === 4, 'admin tetap melihat Tilawah di tampilan Murid')
  await tombol('Tilawah').click()
  await p.getByText('Kamu mau memahami yang mana?').waitFor()
  await foto('1-pilih')

  // Buka semua surat pada pilihan, kumpulkan ayat yang tampil, lalu pastikan ayat pilihan lengkap.
  async function baca(s, a, b, { nama, animasi } = {}) {
    await p.locator('select').selectOption(String(s))
    await p.locator('input[type=number]').nth(0).fill(String(a))
    await p.locator('input[type=number]').nth(1).fill(String(b))
    await tombol('Pahami ayat ini').click()
    const tampil = new Set()
    let surat = 0
    for (;;) {
      await p.locator('[data-cakupan]').waitFor()
      const amplop = p.locator('.tilawah-amplop')
      if (!(await amplop.count())) break
      if (surat === 0 && nama) await foto(nama)
      if (surat === 0 && animasi) { await p.emulateMedia({ reducedMotion: 'no-preference' }) }
      await amplop.click()
      await p.locator('[data-ayat]').first().waitFor()
      if (surat === 0 && animasi) await p.emulateMedia({ reducedMotion: 'reduce' })
      const isi = await p.locator('[data-ayat]').evaluateAll((e) => e.map((x) => [x.dataset.ayat, x.querySelector('details p').textContent.length]))
      for (const [id, panjang] of isi) if (panjang > 12) tampil.add(id)
      if (surat === 0 && nama) await foto(`${nama}-surat`, true)
      surat++
      await tombol('Selesai').click()
    }
    const hilang = []
    for (let n = a; n <= b; n++) if (!tampil.has(`${s}:${n}`)) hilang.push(n)
    catat(!hilang.length && surat > 0, `QS ${s}: ${a}–${b} lengkap dalam ${surat} surat`, hilang.join())
    await tombol('Lanjut ke ayat berikutnya').click()
    await p.locator('select').waitFor()
  }
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await baca(2, 1, 5, { nama: '2-satu', animasi: true })
  await p.waitForFunction(() => document.querySelector('input[type=number]')?.value === '6')
  catat(await isian() === '2,6,10', 'usulan berikutnya mulai dari ayat 6', await isian())
  await p.locator('ol li').first().waitFor()
  await foto('3-berikutnya')
  await baca(2, 6, 10, { nama: '4-dua' })
  await p.waitForFunction(() => document.querySelector('input[type=number]')?.value === '17')
  catat(true, 'ayat 11–16 yang ikut digabungkan tidak diulang')
  await baca(55, 1, 78)
  await p.waitForFunction(() => document.querySelector('select')?.value === '56')
  catat(await isian() === '56,1,78', 'akhir surah lanjut ke surah berikutnya', await isian())
  await baca(18, 60, 82)
  await baca(114, 1, 6)

  // Isian di luar batas dirapikan.
  await p.locator('select').selectOption('1')
  await p.locator('input[type=number]').nth(1).fill('99')
  await p.locator('input[type=number]').nth(1).blur()
  catat(await isian() === '1,1,7', 'ayat di luar surah dirapikan', await isian())
  await p.goto(`${ALAMAT}/#/tilawah/2/280-300`)
  await p.getByText('Kamu mau memahami yang mana?').waitFor()
  catat(true, 'tautan ayat yang tidak ada kembali ke pemilih')

  // Perangkat baru: lanjut dari surat yang terakhir dibuka.
  p = await masuk('dito')
  await tombol('Tilawah').click()
  await p.waitForFunction(() => document.querySelector('input[type=number]')?.value === '1' && document.querySelector('select').value === '1')
  await p.locator('select').selectOption('55')
  await p.locator('ol li').first().waitFor()
  catat(await p.locator('ol li').count() === 6, 'perangkat baru: surat yang sudah dibuka kembali dari server')

  // Isi yang gagal dimuat bisa dicoba lagi.
  await p.route('**/tilawah/36.json', (r) => r.abort())
  await p.goto(`${ALAMAT}/#/tilawah/36/1-5`)
  await tombol('Coba lagi').waitFor()
  await p.unroute('**/tilawah/36.json')
  await tombol('Coba lagi').click()
  await p.locator('.tilawah-amplop').waitFor()
  catat(true, 'sambungan putus: Coba lagi memuat surahnya')

  // Semua surah: surat pertama dan surat dengan ayat terpanjang muat di layar 320 px.
  await p.setViewportSize({ width: 320, height: 640 })
  const melebar = []
  const ukur = async (j) => { const l = await p.evaluate(() => document.documentElement.scrollWidth); if (l > 320) melebar.push(`${j} ${l}`) }
  for (let s = 1; s <= 114; s++) {
    const d = JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8'))
    const panjang = d.ayat.reduce((m, x, i) => (x[0].length > d.ayat[m][0].length ? i : m), 0) + 1
    for (const x of new Set([d.surat[0], d.surat.find((v) => v.a <= panjang && v.b >= panjang)])) {
      await p.goto(`${ALAMAT}/#/tilawah/${s}/${x.a}-${x.b}/${x.a}`)
      await p.locator(`[data-ayat="${s}:${x.b}"]`).waitFor()
      await ukur(`${s}:${x.a}`)
    }
  }
  for (const j of ['/tilawah', '/tilawah/2/1-20', '/tilawah/sumber']) { await p.goto(`${ALAMAT}/#${j}`); await tidur(300); await ukur(j) }
  catat(!melebar.length, 'semua surah muat di 320 px', melebar.join(', '))
  await p.goto(`${ALAMAT}/#/tilawah`); await foto('5-320px')
  catat(!galat.length, 'tanpa galat halaman')
} finally {
  await browser.close()
  process.kill(-server.pid)
}
console.log(`${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
