#!/usr/bin/env node
// Uji alur Teman (pemberitahuan, ikuti, umpan, surat, undangan, sakelar Akun) di Chromium headless melawan `wrangler dev` lokal.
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
const ORANG = ['Dito', 'Yusuf', 'Ahmad', 'Bilal', 'Umar', 'Umair']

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

  const pemberitahuan = (p) => p.locator('[data-teman-terbuka]')
  const jawab = async (p, ind, ing) => { await pemberitahuan(p).waitFor(); await tombol(p, ind, ing).click(); await pemberitahuan(p).waitFor({ state: 'detached' }) }
  const oke = (p) => jawab(p, 'OK', 'OK')
  const buka = async (p, j) => { await p.goto(`${ALAMAT}/#${j}`); await p.reload(); await p.locator('[data-tombol-teman]').or(p.locator('.lembar')).first().waitFor() }
  const baris = (p, idOrang) => p.locator(`[data-orang="${idOrang}"]`).first()
  const ikuti = async (p, idOrang) => { await baris(p, idOrang).locator('button[aria-pressed="false"]').click(); await p.locator(`[data-orang="${idOrang}"] button[aria-pressed="true"]`).waitFor() }

  // Pemberitahuan sekali per akun; sebelum dijawab tidak ada yang bisa menemukannya.
  const yusuf = await orang('yusuf')
  await pemberitahuan(yusuf).waitFor()
  await foto(yusuf, '1-pemberitahuan')
  await yusuf.keyboard.press('Escape')
  catat(await pemberitahuan(yusuf).isVisible(), 'pemberitahuan tidak tertutup tanpa menjawab')
  await oke(yusuf)
  await yusuf.reload()
  await yusuf.locator('[data-tombol-teman]').waitFor()
  await tidur(700)
  catat(await pemberitahuan(yusuf).count() === 0, 'sudah dijawab: tidak muncul lagi')
  for (const n of ['ahmad', 'bilal', 'umair']) { const p = await orang(n); await oke(p); await p.context().close() }
  const umar = await orang('umar')
  await jawab(umar, 'Sembunyikan aku. Aku di bawah 18 tahun atau tidak mau.', 'Hide me. I am under 18 or prefer not to.')

  const dito = await orang('dito')
  await oke(dito)
  const kecil = await lebarTombol(dito)
  await dito.locator('[data-tombol-teman]').click()
  await dito.locator('[data-bagian="saran"]').waitFor()
  await tidur(500)
  catat(await lebarTombol(dito) > kecil + 30 && await dito.locator('nav.dock').isVisible(), 'halaman Teman: tombol melebar berlabel, tab bawah tetap ada')
  catat(await dito.locator('[data-bagian="saran"] li').count() === 4 && await baris(dito, 'umar').count() === 0, 'pertama kali: orang langsung tampil, yang bersembunyi tidak')
  await lebar(dito, 'Teman kosong')
  await foto(dito, '2-pertama-kali')
  await dito.getByRole('searchbox').fill('um')
  await dito.locator('[data-bagian="hasil"] li').first().waitFor()
  await tidur(600)
  catat(await dito.locator('[data-bagian="hasil"] li').count() === 1, 'cari nama depan di halaman yang sama')
  await foto(dito, '3-cari')
  await dito.getByRole('searchbox').fill('')
  await dito.locator('[data-bagian="saran"]').waitFor()
  for (const n of ['yusuf', 'ahmad', 'bilal']) await ikuti(dito, n)

  await buka(yusuf, '/teman')
  await yusuf.locator('[data-bagian="pengikut"]').waitFor()
  catat(await yusuf.locator('[data-bagian="ini"]').count() === 0, 'diikuti satu arah: belum ada hari yang terlihat')
  await tombol(yusuf, 'Ikuti balik', 'Follow back').click()
  await yusuf.locator('[data-bagian="ini"] [data-orang="dito"]').waitFor()
  catat(true, 'saling mengikuti: Dito tampil di "Hari ini"')
  await tombol(yusuf, 'Tulis surat untuk Dito', 'Write a letter to Dito').first().click()
  await yusuf.getByRole('radiogroup').waitFor()
  await foto(yusuf, '4-tulis-surat')
  await tombol(yusuf, 'Segel dan kirim', 'Seal and send').click()
  await yusuf.locator('[data-terkirim]').waitFor()

  await buka(dito, '/sirah')
  await dito.locator('[data-tanda-surat]').waitFor()
  catat(true, 'surat datang: segel merah di tombol Teman')
  await dito.locator('[data-tombol-teman]').click()
  await dito.locator('[data-surat]').waitFor()
  await dito.locator('[data-bagian="ini"]').waitFor()
  await dito.locator('[data-bagian="saran"]').waitFor()
  await lebar(dito, 'Teman berisi')
  await foto(dito, '5-umpan')
  await dito.locator('[data-surat] button').click()
  await tombol(dito, 'Buka suratnya', 'Open the letter').click()
  await dito.locator('[data-isi-surat]').waitFor()
  await dito.locator('[data-baca-surat]').getByRole('button', { name: id ? 'Tutup' : 'Close', exact: true }).click()
  await dito.locator('[data-baca-surat]').waitFor({ state: 'detached' })
  await dito.locator('[data-surat]').waitFor({ state: 'detached' })
  catat(await dito.locator('[data-tanda-surat]').count() === 0, 'surat yang sudah dibuka hilang bersama tandanya')

  // Tulisan sendiri: pilihan kecil di bawah kalimat siap pakai.
  await buka(yusuf, '/teman')
  await tombol(yusuf, 'Tulis surat untuk Dito', 'Write a letter to Dito').first().click()
  await yusuf.getByRole('radiogroup').waitFor()
  await yusuf.locator('[data-ganti-tulisan]').click()
  catat(await tombol(yusuf, 'Segel dan kirim', 'Seal and send').isDisabled(), 'tulisan kosong belum bisa dikirim')
  await yusuf.getByRole('textbox').fill('Semangat, Dito. Satu pelajaran pendek malam ini sudah cukup.')
  await lebar(yusuf, 'Tulis sendiri')
  await tombol(yusuf, 'Segel dan kirim', 'Seal and send').click()
  await yusuf.locator('[data-terkirim]').waitFor()
  await buka(dito, '/teman')
  await dito.locator('[data-surat] button').click()
  await tombol(dito, 'Buka suratnya', 'Open the letter').click()
  catat((await dito.locator('[data-isi-surat]').innerText()).startsWith('Semangat, Dito.'), 'tulisan sendiri sampai apa adanya')
  await dito.locator('[data-baca-surat]').getByRole('button', { name: id ? 'Tutup' : 'Close', exact: true }).click()

  // Tautan undangan: untuk tanpa akun, lalu sekali ketuk berteman (juga bagi yang bersembunyi).
  const tautan = (await dito.locator('[data-tautan-undangan]').innerText()).trim()
  catat(/#\/teman\/gabung\/[A-Z0-9]{12}$/.test(tautan), 'tautan undangan pribadi tampil')
  const tamu = await (await browser.newContext({ viewport: { width: 360, height: 780 } })).newPage()
  await tamu.goto(tautan)
  await tamu.getByRole('button', { name: /^(Sign in to add friends|Masuk untuk berteman)$/ }).click()
  await tamu.locator('.tutup-amplop').waitFor()
  catat(tamu.url().endsWith(`${tautan.split('#')[1]}/masuk`), 'tanpa akun: meminta masuk tanpa kehilangan kodenya')
  await tamu.context().close()
  await umar.goto(tautan)
  await umar.locator('[data-undangan]').waitFor()
  await foto(umar, '6-undangan')
  await tombol(umar, 'Berteman', 'Add friend').click()
  await umar.locator('[data-bagian="ini"] [data-orang="dito"]').waitFor()
  catat(await umar.locator('[data-tersembunyi]').count() === 1 && await umar.getByRole('searchbox').count() === 0, 'lewat tautan langsung berteman; yang bersembunyi tidak melihat daftar')

  // Sakelar di Akun.
  await buka(umar, '/akun')
  const cari = umar.locator('[data-sakelar="cari"]'), hari = umar.locator('[data-sakelar="hari"]')
  await cari.waitFor()
  catat(!(await cari.isChecked()) && await hari.isChecked(), 'Akun: sakelar mengikuti pilihan')
  await foto(umar, '7-akun')
  await lebar(umar, 'Akun')
  await cari.click()
  await hari.click()
  await tidur(700)
  await umar.reload()
  await cari.waitFor()
  catat(await cari.isChecked() && !(await hari.isChecked()), 'Akun: pilihan tersimpan')
  await buka(dito, '/teman')
  await dito.locator('[data-atur-teman] summary').click()
  catat(await dito.locator('[data-bagian="ini"] [data-orang="umar"]').count() === 0 && await dito.locator('[data-atur-teman] [data-orang="umar"]').count() === 1, 'hari yang disembunyikan tidak masuk umpan; temannya tetap ada di "Semua teman"')
  catat(galat.length === 0, 'tanpa galat halaman')
} finally {
  await browser.close()
  try { process.kill(-server.pid) } catch {}
}
console.log(`\n${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
