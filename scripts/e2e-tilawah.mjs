#!/usr/bin/env node
// Uji alur Tilawah di Chromium headless melawan `wrangler dev` lokal dengan basis data bersih.
// Pemakaian: pnpm build && node scripts/e2e-tilawah.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { chromium } from './pw.mjs'
import { lewatiSurat } from './surat.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' } } })
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env })

rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
const orang = [['dito', 'Dito']]
wr('d1', 'execute', 'nafahat-utama', '--local', '--command', orang.map(([id, nama]) => `INSERT INTO orang (id, nama) VALUES ('${id}', '${nama}'); INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-' + id)}', '${id}'); INSERT INTO teman_profil (orang_id, tahu) VALUES ('${id}', 1)`).join('; '))
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
  const galat = []
  const masuk = async (id) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
    await ctx.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
    const p = await ctx.newPage()
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
    await p.goto(`${ALAMAT}/#t=tautan-${id}`)
    await p.locator('.dock').waitFor()
    return p
  }
  let p = await masuk('dito')
  const foto = async (nama, penuh = false) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(400); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 85, fullPage: penuh }) }
  const tombol = (n) => p.getByRole('button', { name: n })
  const isian = async () => [Number(await p.locator('select').inputValue()), ...(await p.locator('input[type=number]').evaluateAll((e) => e.map((x) => Number(x.value))))].join()
  catat(await p.locator('.dock button').count() === 3, 'tab Tafsir tampil')
  await tombol('Tafsir').click()
  await p.locator('[data-kemajuan-tafsir]').waitFor()
  await foto('0-tab')

  // Juz 1 dari singgahan pertama sampai terakhir: tebak, baca, segel, kembali ke peta.
  await tombol('Mulai perjalanan').click()
  await p.locator('[data-singgahan]').first().waitFor()
  await foto('0-peta')
  const JUZ2 = JSON.parse(readFileSync('data/tafsir/juz2.json', 'utf8')).singgahan
  const JUZ1 = JSON.parse(readFileSync('data/tafsir/juz1.json', 'utf8')).singgahan
  catat(await p.locator('[data-singgahan] button:disabled').count() === JUZ1.length - 1, 'hanya singgahan pertama yang terbuka')
  await p.goto(`${ALAMAT}/#/tilawah/juz/1/5`)
  await p.waitForURL('**/#/tilawah/juz/1')
  catat(true, 'singgahan yang belum terbuka kembali ke peta')
  const halamanDibaca = new Set()
  const jelajahi = async (daftar, no) => { for (const [i, x] of daftar.entries()) {
    await p.locator('.tafsir-navi button').click()
    if (no === 1 && i === 0) {
      await p.locator('[data-surat-belajar=surat]').getByRole('heading', { name: x.nama }).waitFor()
      catat(await p.locator('[data-jawab]').count() === 0, 'singgahan baru didahului surat')
      await foto('0-surat')
      await tombol('Ke menu').click()
      await p.locator('[data-kemajuan-tafsir]').waitFor()
      catat(true, 'surat: "Ke menu" kembali ke tab Tafsir')
      await tombol('Mulai perjalanan').click()
      await p.locator('.tafsir-navi button').click()
    }
    await lewatiSurat(p)
    // Halaman mushaf sebelum tebakan.
    // Juz 1 membaca mushafnya; juz 2 melewatinya lewat tombol di atas halaman.
    await p.locator('[data-baca-quran]').waitFor()
    if (no === 2) {
      await p.locator('[data-lewati]').click()
      await p.locator('[data-jawab]').first().waitFor()
      if (i === 0) catat(await p.locator('[data-baca-quran]').count() === 0, 'membaca mushaf bisa dilewati dari atas halaman')
    }
    if (no === 1 && i < 2) await foto(`0-quran-${i + 1}`, true)
    if (no === 1 && i === 0) catat(await p.locator('[data-jawab]').count() === 0 && await p.locator('.halaman-quran [data-ayat]').count() === 7, 'halaman mushaf tampil sebelum tebakan')
    if (no === 1 && i === 1) await p.reload().then(() => lewatiSurat(p))
    for (;;) {
      if (no === 2) break
      const h = await p.locator('[data-baca-quran]').getAttribute('data-baca-quran')
      halamanDibaca.add(h)
      if (await p.locator('.halaman-quran').evaluate((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth)) catat(false, `halaman ${h} terpotong`)
      await p.locator('.tafsir-navi .btn-primary').click()
      await p.waitForFunction((x) => document.querySelector('[data-baca-quran]')?.dataset.bacaQuran !== x, h)
      if (await p.locator('[data-baca-quran]').count() === 0) break
    }
    const benar = i !== 1 // singgahan kedua sengaja salah tebak
    await p.locator(`[data-jawab="${benar ? x.soal.benar : (x.soal.benar + 1) % 3}"]`).click()
    if (i === 0) catat(await p.locator('[data-jawab] .arab-quran').count() === 3, 'tiap pilihan tebakan berteks Arab')
    if (i === 0) catat((await p.locator('[data-jawab] [data-qs]').allInnerTexts()).every((q) => /^QS\. .+: \d+$/.test(q)), 'tiap pilihan tebakan menyebut surah dan ayatnya')
    if (i === 2) await foto(`0-tebak-${no}`)
    await tombol('Buka bacaannya').click()
    const tampil = []
    for (let h = 0; h < x.bacaan.length; h++) {
      await p.waitForFunction((n) => document.querySelectorAll('.sirah-garis .ya').length === n, h + 2)
      tampil.push(...await p.locator('[data-bacaan] [data-ayat]').evaluateAll((e) => e.map((y) => y.dataset.ayat)))
      if (await p.locator('[data-gambar]').getAttribute('data-t') !== String(h + 1)) catat(false, `gambar singgahan ${i + 1} mengikuti halaman ${h + 1}`)
      if (i === 2 && h === 0) await foto(`0-baca-${no}`)
      if (no === 1 && i === 9 && h === 1) await foto('0-api')
      if (no === 1 && i === 7 && h === 0) catat(await p.getByText('Nama Nebukadnezar dari buku ini.').count() === 1, 'nama yang tidak ada di ayat diberi keterangan')
      await p.locator('.tafsir-navi .btn-primary').click()
    }
    await p.locator('[data-tersegel]').waitFor()
    if (i === 2) { await tidur(600); await foto(`0-segel-${no}`) }
    const teks = await p.locator('[data-hasil-tebakan]').innerText()
    const lengkap = tampil.join() === x.bacaan.flat().filter((y) => typeof y === 'string').join()
    if (!lengkap || teks.includes('Tebakanmu tepat') !== benar) catat(false, `juz ${no} singgahan ${i + 1}`, `${tampil} ${teks}`)
    await p.locator('.tafsir-navi button').click()
    await p.locator('[data-singgahan]').first().waitFor()
  } }
  await jelajahi(JUZ1, 1)
  catat(halamanDibaca.size === 21, 'Juz 1 selesai: semua 21 halaman mushafnya dibaca', String(halamanDibaca.size))
  catat(await p.locator('[data-tamat-juz]').count() === 1 && await p.locator('.tafsir-jalan .usai').count() === JUZ1.length, 'Juz 1 selesai: semua singgahan tersegel')
  catat(await p.locator('.tafsir-jalan [data-gambar] svg').count() === JUZ1.length, 'peta juz bergambar di setiap singgahan')
  await foto('0-juz-selesai', true)
  await p.goto(`${ALAMAT}/#/tilawah`)
  await p.getByText('Juz 2 · singgahan 1 dari 10').waitFor()
  catat((await p.locator('[data-kemajuan-khatam]').innerText()).includes('21/604'), 'tab Tafsir menghitung halaman khatam')
  await foto('0-tab-2')
  await tombol('Mulai perjalanan').click()
  await p.waitForURL('**/#/tilawah/juz/2')
  await jelajahi(JUZ2, 2)
  await p.goto(`${ALAMAT}/#/tilawah/juz/2/1`)
  await tombol("Baca halaman Al-Qur'annya").click()
  await p.locator('[data-baca-quran="22"]').waitFor()
  catat(true, 'halaman yang dilewati bisa dibaca saat singgahannya dibuka lagi')
  await p.goto(`${ALAMAT}/#/tilawah/juz/2`)
  await p.locator('[data-singgahan]').first().waitFor()
  catat(await p.locator('[data-tamat-juz]').count() === 1 && await p.locator('.tafsir-jalan .usai').count() === JUZ2.length, 'Juz 2 selesai: semua singgahan tersegel')
  await tidur(1500)
  await foto('0-juz-selesai-2', true)
  await p.goto(`${ALAMAT}/#/tilawah`)
  await p.getByText('Juz 3 · singgahan 1 dari 10').waitFor()
  catat(await p.locator('[data-ulang]').count() === 0, 'soal belum diulang di hari yang sama')
  await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('nafahat-tilawah-')), v = JSON.parse(localStorage[k]); v.ulang['j1-3'].j = v.ulang['j1-4'].j = '2020-01-01'; localStorage[k] = JSON.stringify(v) })
  await p.reload()
  await p.locator('[data-ulang]').click()
  await p.locator(`[data-jawab="${JUZ1[2].soal.benar}"]`).click()
  catat((await p.locator('[data-umpan]').innerText()).startsWith('Tepat'), 'ulangan: jawaban benar')
  await foto('0-ulang')
  await tombol('Lanjut').click()
  await p.getByText('Soal 2 dari 2').waitFor()
  await p.locator(`[data-jawab="${(JUZ1[3].soal.benar + 1) % 3}"]`).click()
  catat((await p.locator('[data-umpan]').innerText()).startsWith('Belum tepat'), 'ulangan: jawaban salah')
  await tombol('Selesai').click()
  await p.locator('.dock').waitFor()
  catat(await p.locator('[data-ulang]').count() === 0, 'ulangan selesai tidak ditawarkan lagi')

  await tombol('Baru selesai tilawah?').click()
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
  await tombol('Tafsir').click()
  await p.getByText('Juz 3 · singgahan 1 dari 10').waitFor()
  catat(true, 'perangkat baru: singgahan yang tersegel kembali dari server')
  await tombol('Baru selesai tilawah?').click()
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
  for (const j of ['/tilawah', '/tilawah/2/1-20', '/tilawah/sumber', '/tilawah/pilih', ...[1, 2].flatMap((n) => Array.from({ length: 10 }, (_, i) => `/tilawah/juz/${n}/${i + 1}`)), ...readdirSync('data/tafsir').map((f) => `/tilawah/juz/${f.match(/\d+/)[0]}`)]) { await p.goto(`${ALAMAT}/#${j}`); await tidur(300); await ukur(j) }
  catat(!melebar.length, 'semua surah muat di 320 px', melebar.join(', '))
  await p.goto(`${ALAMAT}/#/tilawah/pilih`); await foto('5-320px')
  catat(!galat.length, 'tanpa galat halaman')
} finally {
  await browser.close()
  process.kill(-server.pid)
}
console.log(`${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
