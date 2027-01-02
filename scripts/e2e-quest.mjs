#!/usr/bin/env node
// Uji alur dua quest (pesan surah di "Salatku" dan "Sehari bersama sirah") di Chromium headless melawan `wrangler dev` lokal.
// Pemakaian: pnpm build && node scripts/e2e-quest.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { chromium } from './pw.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' } } })
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env })
const MOMEN = JSON.parse(readFileSync('data/quest/momen.json', 'utf8')).momen
const surah = (s) => JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8')).ayat

rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
wr('d1', 'execute', 'nafahat-utama', '--local', '--command', `INSERT INTO orang (id, nama) VALUES ('dito', 'Dito'); INSERT INTO tautan (sha256, orang_id) VALUES ('${createHash('sha256').update('tautan-dito').digest('hex')}', 'dito'); INSERT INTO teman_profil (orang_id, tahu) VALUES ('dito', 1)`)
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
  const galat = []
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: o.gambar ? 2 : 1 })
  await ctx.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1'); localStorage.setItem('nafahat-bahasa', 'id') } catch {} })
  const p = await ctx.newPage()
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
  const foto = async (nama) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(500); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 85 }) }
  const tombol = (n) => p.getByRole('button', { name: n, exact: true })
  const lebar = async (nama) => { const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) catat(false, `${nama} melebar ${x}px`) }
  /** Ubah semua tanggal catatan quest menjadi kemarin, seolah sehari sudah berlalu. */
  const besok = () => p.evaluate(() => { const k = 'nafahat-quest-dito', x = JSON.parse(localStorage.getItem(k)); for (const b of Object.values(x.bawa)) b.hari = '2000-01-01'; for (const u of Object.values(x.ulang)) u.j = '2000-01-02'; localStorage.setItem(k, JSON.stringify(x)) })
  await p.goto(`${ALAMAT}/#t=tautan-dito`)
  await p.locator('.dock').waitFor()
  // Akun baru disambut perkenalan sirah; quest diuji lewat jalurnya langsung sesudahnya.
  await p.goto(`${ALAMAT}/#/sirah/sehari`)
  await p.locator('[data-momen]').first().waitFor()
  catat(await p.locator('[data-momen]').count() === MOMEN.length && await p.locator('[data-momen][data-paham]').count() === 0, 'semua momen tampil dan belum ada yang dipahami')
  await lebar('daftar momen'); await foto('sirah-1')
  for (const [i, m] of MOMEN.entries()) {
    await p.locator(`[data-momen="${m.id}"]`).click()
    for (let h = 0; h < m.adegan.length; h++) { await p.locator('[data-lanjut]').waitFor(); if (i === 0 && h === 0) await foto('sirah-2'); await lebar(m.id); await p.locator('[data-lanjut]').click() }
    await p.locator(`[data-pilih="${m.id}"]`).click()
    if (i === 0) await foto('sirah-3')
    await tombol(i === 0 ? 'Bawa hari ini' : 'Simpan saja').click()
    await p.locator(`[data-momen="${m.id}"][data-paham]`).waitFor()
  }
  catat(await p.locator('[data-momen][data-paham]').count() === MOMEN.length, 'tujuh momen dipahami')
  catat(await p.locator('[data-dibawa]').count() === 1, 'yang dibawa tampil di atas')
  await p.locator(`[data-momen="${MOMEN[1].id}"]`).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Bawa hari ini' }).waitFor()
  await foto('sirah-4')
  await p.getByRole('dialog').getByRole('button', { name: 'Tutup' }).click()
  await besok(); await p.reload()
  await p.locator('[data-tanya]').waitFor()
  await foto('sirah-5')
  await p.locator(`[data-tanya] [data-pilih="${MOMEN[0].id}"]`).click()
  await p.locator('[data-tanya]').getByRole('button', { name: 'Lanjut' }).click()
  catat(await p.locator('[data-tanya]').count() === 0, 'yang dibawa kemarin ditanyakan sekali')
  catat((await p.locator(`[data-momen="${MOMEN[2].id}"]`).textContent()).includes('Masih ingat?'), 'momen lama meredup')

  let pernahSalah = false
  const jawabSurah = async (s) => {
    const ayat = surah(s)
    for (let i = 0; i < ayat.length; i++) { await lebar(`surah ${s}`); if (s === 103 && i === 0) await foto('tafsir-2'); await p.locator('[data-lanjut]').click() }
    for (let n = 0; n < ayat.length; n++) {
      await p.locator('[data-soal]').waitFor()
      const a = await p.locator('[data-soal]').getAttribute('data-soal')
      // Satu jawaban sengaja salah: ayatnya muncul lagi.
      if (s === 103 && !pernahSalah) {
        pernahSalah = true
        const salah = (await p.locator('[data-soal] [data-pilih]').evaluateAll((e) => e.map((x) => x.dataset.pilih))).find((x) => x !== a)
        await p.locator(`[data-soal] [data-pilih="${salah}"]`).click()
        await foto('tafsir-3'); await p.locator('[data-lanjut]').click()
        n--; continue
      }
      await p.locator(`[data-soal] [data-pilih="${a}"]`).click()
      await p.locator('[data-lanjut]').click()
    }
    await p.locator('[data-bawa="0"]').waitFor()
    if (s === 103) await foto('tafsir-4')
    await tombol('Bawa ayat ini').click()
    await p.locator(`[data-surah="${s}"][data-paham]`).waitFor()
  }
  // Data kata tidak ada di uji ini (tanpa kunci Quran Foundation): Salatku tetap menampilkan ayat, arti, dan pesannya.
  const buka = async (s) => { const b = p.locator(`[data-buka="${s}"]`); await b.waitFor(); if (await b.getAttribute('aria-expanded') === 'false') await b.click() }
  await p.goto(`${ALAMAT}/#/tilawah/salat`)
  await p.locator('[data-surah]').first().waitFor()
  catat(await p.locator('[data-surah]').count() === 6 && await p.locator('[data-surah][data-paham]').count() === 0, 'enam surah tampil')
  await foto('tafsir-1')
  for (const s of [103, 1]) { await buka(s); await p.locator(`[data-pahami="${s}"]`).click(); await jawabSurah(s) }
  catat(true, 'dua surah dipahami, jawaban salah diulang')
  await buka(103)
  await p.locator('[data-surah="103"]').getByRole('button', { name: 'Arti ayat 1' }).click()
  await p.locator('[data-arti] p[lang=id]').waitFor()
  await lebar('Salatku'); await foto('tafsir-5')
  await p.locator('[data-bekal]').click()
  await p.locator('[data-rakaat="1-114"]').click()
  await foto('tafsir-6')
  await p.locator('[data-lanjut]').click()
  catat(await p.locator('[data-bacaan="112"]').count() === 1 && await p.locator('[data-bacaan="114"]').count() === 1, 'bekal salat memuat dua surah pilihan')
  await lebar('bekal salat')
  await besok(); await p.goto(`${ALAMAT}/#/kata/shalat`); await p.reload()
  await p.locator('[data-tanya]').waitFor()
  await foto('tafsir-7')
  await p.locator('[data-tanya] [data-pilih="0"]').click()
  await p.locator('[data-tanya]').getByRole('button', { name: 'Lanjut' }).click()
  await buka(103)
  catat(await p.locator('[data-tanya]').count() === 0 && await p.locator('[data-pahami="103"]').innerText() === 'Segarkan pesan surah ini', 'ayat kemarin ditanyakan, surah lama menawarkan penyegaran')

  // Kemajuan ikut akun, dan tidak membuka kisah di peta.
  await tidur(800)
  const tersimpan = (tabel) => JSON.parse(wr('d1', 'execute', 'nafahat-utama', '--local', '--json', '--command', `SELECT surat FROM ${tabel} WHERE orang_id = 'dito'`).toString())[0].results.map((r) => r.surat)
  const sirah = tersimpan('sirah_surat'), tafsir = tersimpan('tilawah_surat')
  catat(sirah.filter((x) => x.startsWith('m-')).length === MOMEN.length && ['p103', 'p1'].every((x) => tafsir.includes(x)), 'kemajuan tersimpan di akun', tafsir.join(' '))
  await p.goto(`${ALAMAT}/#/sirah/akhlak`)
  await p.locator('.sirah-peta').waitFor()
  catat(!sirah.includes('akhlak-1'), 'momen tidak menyegel kisah di petanya')
  catat(galat.length === 0, 'tanpa galat halaman', galat.join('; '))
} finally {
  await browser.close()
  try { process.kill(-server.pid) } catch {}
}
console.log(`${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
