#!/usr/bin/env node
// Uji alur Sirah di Chromium headless (390 px) melawan `wrangler dev` lokal dengan basis data bersih.
// Pemakaian: pnpm build && node scripts/e2e-sirah.mjs [--gambar folder]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { PERJALANAN } from '../src/lib/sirah/isi.js'
import { SOAL } from '../src/lib/sirah/ulang.js'
import { chromium } from './pw.mjs'
import { lewatiSurat } from './surat.mjs'

const { values: o } = parseArgs({ options: { gambar: { type: 'string' } } })
const SURAT = PERJALANAN.find((p) => p.id === 'hijrah').daftar
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push(lolos); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
/** Bagian yang dilipat di tab Sirah dibuka dulu, supaya tiap perjalanannya bisa dijangkau. */
const bukaSemuaBagian = async (p) => { await p.waitForTimeout(800); const tertutup = p.locator('button[aria-expanded="false"]'); while (await tertutup.count()) await tertutup.first().click() }
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env })

rmSync('.wrangler/state', { recursive: true, force: true })
wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local')
wr('d1', 'execute', 'nafahat-utama', '--local', '--command', `INSERT INTO orang (id, nama) VALUES ('dito', 'Dito'); INSERT INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-dito')}', 'dito'); INSERT INTO teman_profil (orang_id, tahu) VALUES ('dito', 1)`)
const ALAMAT = 'http://localhost:8787'
const server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: 'ignore', env, detached: true })
const browser = await chromium.launch()
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.gambar ? 2 : 1 })
  await ctx.addInitScript(() => { try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch {} })
  await ctx.addInitScript(() => localStorage.setItem('nafahat-bahasa', 'id'))
  const p = await ctx.newPage()
  p.setDefaultTimeout(10000)
  const galat = []
  p.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
  const foto = async (nama) => { if (!o.gambar) return; mkdirSync(o.gambar, { recursive: true }); await tidur(500); await p.screenshot({ path: `${o.gambar}/${nama}.jpg`, type: 'jpeg', quality: 85 }) }
  const tombol = (n) => p.getByRole('button', { name: n })

  const baru = await (await browser.newContext()).newPage()
  await baru.goto(ALAMAT)
  await baru.getByRole('heading', { name: 'Learn Islam, little by little' }).waitFor()
  catat(true, 'tanpa pilihan tersimpan, aplikasi tampil dalam bahasa Inggris')
  await baru.context().close()

  await p.goto(`${ALAMAT}/#t=tautan-dito`)
  await p.getByRole('button', { name: 'Sirah', exact: true }).click()
  await p.getByRole('heading', { name: 'Seluruh sirah' }).waitFor()
  await bukaSemuaBagian(p)
  catat(await p.locator('.sirah-jalan li').count() === 30, 'tab Sirah: 30 perjalanan')
  catat(await p.locator('[data-tujuan-sirah]').count() === 1, 'tab Sirah: kartu tujuan berikutnya tampil')
  catat(await p.locator('.sirah-jalan li button').count() === PERJALANAN.length, `${PERJALANAN.length} perjalanan bisa dibuka`)
  await foto('1-sirah')
  await tombol('Mulai perjalanan').click()
  await p.locator('[data-surat-belajar=surat]').getByRole('heading', { name: PERJALANAN[0].daftar[0].judul }).waitFor()
  catat(true, 'tab Sirah: tombol belajar langsung membuka surat kisah berikutnya')
  await p.goto(`${ALAMAT}/#/sirah/${PERJALANAN[0].id}`)
  await tombol(`Buka kisah: ${PERJALANAN[0].daftar[0].nama}`).waitFor()
  await p.goto(`${ALAMAT}/#/sirah/tidak-ada`)
  await p.getByRole('heading', { name: 'Seluruh sirah' }).waitFor()
  await bukaSemuaBagian(p)
  catat(true, 'perjalanan yang belum ada kembali ke tab Sirah')
  await tombol(/^Hijrah/).click()
  await tombol('Buka kisah: Keluar Makkah').waitFor()
  catat(await p.locator('.sirah-henti:disabled').count() === 8, 'peta: hanya surat pertama yang terbuka')
  await foto('2-peta-awal')
  await p.goto(`${ALAMAT}/#/sirah/hijrah/5`)
  await tombol('Buka kisah: Keluar Makkah').waitFor()
  catat(true, 'tautan ke surat yang belum terbuka kembali ke peta')

  // Sesudah kisah baru hari ini, peta mengajak berhenti; melanjutkan lewat "Lanjut membaca".
  const buka = (nama) => tombol(`Buka kisah: ${nama}`).or(tombol('Lanjut membaca')).click()
  for (const [i, s] of SURAT.entries()) {
    if (i === 1) {
      await p.emulateMedia({ reducedMotion: 'reduce' }) // surat pertama dengan gerakan, sisanya tanpa
      await p.getByText('Cukup untuk hari ini').waitFor()
      await foto('4b-cukup')
      await tombol('Kenapa?').click()
      await p.getByRole('link', { name: 'Muslim 783' }).waitFor()
      await foto('4c-kenapa')
      await p.locator('dialog').getByRole('button', { name: 'Tutup' }).last().click()
      await tombol('Selesai').click()
      await p.getByRole('heading', { name: 'Seluruh sirah' }).waitFor()
      await bukaSemuaBagian(p)
      catat(await p.locator('[data-cukup]').count() === 1, 'sesudah satu kisah: cukup untuk hari ini, di peta dan di tab Sirah')
      await tombol(/^Hijrah/).click()
    }
    await buka(s.nama)
    if (i === 0) {
      await p.locator('[data-surat-belajar=surat]').getByRole('heading', { name: s.judul }).waitFor()
      catat(await p.getByText(s.adegan[0].teks, { exact: true }).count() === 0, 'kisah baru didahului surat; kisahnya belum tampil')
      await foto('2b-surat')
      for (const [w, h] of [[320, 568], [390, 844]]) {
        await p.setViewportSize({ width: w, height: h })
        const m = await p.locator('.surat-belajar .muka').evaluate((x) => [x.scrollWidth <= x.clientWidth, x.scrollHeight <= x.clientHeight])
        catat(m.every(Boolean), `surat muat di ${w}×${h}`)
      }
      await tombol('Ke menu').click()
      await p.getByRole('heading', { name: 'Seluruh sirah' }).waitFor()
      await bukaSemuaBagian(p)
      catat(true, 'surat: "Ke menu" kembali ke tab Sirah')
      await tombol(/^Hijrah/).click()
      await buka(s.nama)
      await tombol('Bismillah, buka suratnya').click()
      await p.locator('[data-doa]').waitFor()
      await tidur(1300)
      await foto('2c-doa')
      // Tanpa ketukan: pelajarannya terbuka sendiri.
      await p.locator('[data-surat-belajar]').waitFor({ state: 'detached', timeout: 10000 })
    } else await lewatiSurat(p)
    await p.locator('h2', { hasText: s.judul }).waitFor()
    for (const [j, a] of s.adegan.entries()) {
      await p.getByText(a.teks, { exact: true }).waitFor()
      if (j === 0) await foto(`surat-${i + 1}`)
      if (i > 0) {
        const di = SURAT[i - 1].tebak.adegan - 1
        const [pengingat, hasilTebakan] = [await p.locator('[data-tebakan-lalu]').count(), await p.locator('[data-hasil-tebakan]').count()]
        if (hasilTebakan !== Number(j === di)) catat(false, `hasil tebakan salah tempat di surat ${i + 1}`, `adegan ${j + 1}`)
        if (pengingat !== Number(j === 0 && di !== 0)) catat(false, `pengingat tebakan salah tempat di surat ${i + 1}`, `adegan ${j + 1}`)
        if (j === di && i === 1) catat((await p.locator('[data-hasil-tebakan]').innerText()).includes('Tebakanmu tepat'), 'tebakan dijawab di adegan yang menjawabnya')
        if (j === di) await foto(`hasil-${i + 1}`)
        if (j === 0 && i === 1) await foto('pengingat-2')
      }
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
    await tombol('Segel kisah ini').click()
    await p.getByText(s.pelajaran.teks, { exact: true }).waitFor()
    if (i === 0) {
      await foto('3b-tersegel')
      await tombol('+ Apa yang sudah kamu pelajari?').click()
      await p.getByRole('textbox').fill('Bertawakal sambil berusaha')
      await foto('3c-catatan')
    }
    await tombol('Kembali ke peta').click()
    if (i === 0) { await tombol(/^Menuju Darun Nadwah/).waitFor(); await foto('4-jalan-digores') }
    if (i === 5) { await p.getByText('Kisah berikutnya: Jalur pesisir').waitFor(); await foto('5-peta-tengah') }
  }
  await p.locator('[data-tamat-sirah]').waitFor()
  catat(true, '9 surat dibaca sampai tamat')
  await foto('6-tamat')
  await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('nafahat-sirah')).forEach((k) => localStorage.removeItem(k)))
  await p.reload()
  await p.locator('[data-tamat-sirah]').waitFor()
  catat(await p.locator('.sirah-henti.usai').count() === 9, 'perangkat baru: kemajuan kembali dari server')
  await p.locator('.sirah-henti').first().click()
  await p.getByText(SURAT[0].adegan[0].teks).waitFor()
  catat(await p.locator('.sirah-garis i').count() === SURAT[0].adegan.length, 'surat lama bisa dibaca lagi tanpa tebakan')
  for (let j = 1; j < SURAT[0].adegan.length; j++) await tombol(/^Lanjut$/).click()
  await tombol('Lihat pelajaran').click()
  await p.getByText(SURAT[0].pelajaran.teks, { exact: true }).waitFor()
  catat(await p.locator('[data-tersegel]').count() === 1, 'membaca ulang berakhir di halaman pelajaran')
  for (const j of ['/sirah', '/sirah/hijrah', '/sirah/hijrah/7', '/sirah/sumber']) {
    await p.setViewportSize({ width: 320, height: 640 })
    await p.goto(`${ALAMAT}/#${j}`); await tidur(400)
    const l = await p.evaluate(() => document.documentElement.scrollWidth)
    catat(l <= 320, `320 px tanpa geser samping: ${j}`, String(l))
  }
  await foto('7-sumber')

  // Makna dan tafsir ayat di atas kisah, lalu ke Tafsir dan kembali ke adegan yang sama.
  await p.setViewportSize({ width: 390, height: 844 })
  const kartu = { surah: 9, a: 108, p: 4, ar: 'أَبَدٗا', arti: 'selama-lamanya', terjemah: null, kata: [], akar: null, lema: null, jumlah: 0, u: [], mirip: [], contoh: [], kurang: false }
  await p.route('**/api/mufradat/kartu/**', (r) => r.fulfill({ json: kartu }))
  await p.goto(`${ALAMAT}/#/sirah/hijrah/8`)
  await p.getByText(SURAT[7].adegan[0].teks).waitFor()
  for (let i = 1; i < SURAT[7].adegan.length; i++) await tombol(/^Lanjut$/).click()
  await tombol('Makna dan tafsir').click()
  await p.locator('[data-ayat-sirah="9:108"]').waitFor()
  await foto('10-makna-dan-tafsir')
  catat(await p.locator('.kata-ketuk').count() === 23 && await p.locator('.kata-ketuk.dikutip').count() === 7, 'ayat tampil utuh, bagian yang dikutip ditandai')
  catat(await p.getByText('Nur Fajri Romadhon').count() === 1, 'kutipan Tafsīr Ijmāliyy ikut tampil')
  await p.locator('[data-kata="9:108:4"]').click()
  await p.getByText('selama-lamanya', { exact: true }).waitFor()
  await foto('11-kartu-kata')
  await tombol('Tutup kartu kata').click()
  catat(await p.locator('[data-ayat-sirah]').isVisible(), 'menutup Kartu Kata kembali ke lembar ayat')
  catat(!(await p.evaluate(() => Object.entries(localStorage).some(([k, v]) => k.startsWith('nafahat-tilawah') && v.includes('9:107')))), 'membuka lembar tidak menandai surat tafsir')
  await p.setViewportSize({ width: 320, height: 640 })
  catat(await p.evaluate(() => { const m = document.querySelector('.modal[open] .modal-box'); return m.scrollWidth <= m.clientWidth }), 'lembar ayat muat di 320 px')
  await p.setViewportSize({ width: 390, height: 844 })
  await tombol('Baca bersama ayat sekitarnya di Tafsir').click()
  await p.locator('[data-ayat="9:108"]').waitFor()
  await tombol('Kembali ke kisah').click()
  await p.getByText(SURAT[7].adegan.at(-1).teks, { exact: true }).waitFor()
  catat(true, 'dari Tafsir kembali ke adegan yang sama')

  // Perjalanan lain: baca satu sampai tamat lewat tombol, lalu buka semua peta dan surat di dua ukuran layar.
  await p.setViewportSize({ width: 390, height: 844 })
  const satu = PERJALANAN[3]
  await p.goto(`${ALAMAT}/#/sirah/${satu.id}`)
  for (const s of satu.daftar) {
    await buka(s.nama)
    await lewatiSurat(p)
    for (const a of s.adegan) { await p.getByText(a.teks, { exact: true }).waitFor(); if (a !== s.adegan.at(-1)) await tombol(/^Lanjut$/).click() }
    if (s.tebak) { await tombol('Tebak kelanjutannya').click(); await tombol(s.tebak.pilihan[s.tebak.benar]).click() }
    await tombol('Segel kisah ini').click()
    await tombol('Kembali ke peta').click()
  }
  await p.getByText(`Perjalanan berikutnya: ${PERJALANAN[4].judul}`).waitFor()
  catat(true, `${satu.judul}: dibaca sampai tamat, lalu ditawari perjalanan berikutnya`)
  await foto('8-tamat-lain')
  await p.goto(`${ALAMAT}/#/sirah`)
  await tombol('Lanjut membaca').waitFor()
  catat(await p.locator('.amplop h2').first().innerText() === PERJALANAN[4].judul, 'tab Sirah mengajak ke perjalanan sesudahnya')
  await foto('9-sirah-berjalan')

  // "Ingat lagi": mundurkan waktu segel, lalu buka kisah baru.
  const mundur = () => wr('d1', 'execute', 'nafahat-utama', '--local', '--command', "UPDATE sirah_surat SET waktu = '2026-01-01T03:00:00.000Z'; DELETE FROM sirah_ulang")
  const bersihkan = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('nafahat-sirah')).forEach((k) => localStorage.removeItem(k)))
  mundur(); await bersihkan()
  await p.reload()
  await p.getByRole('heading', { name: 'Seluruh sirah' }).waitFor()
  await bukaSemuaBagian(p)
  await tidur(800) // waktu segel dan jadwal diambil dari server
  const ingat = p.locator('[data-ingat]')
  // Baca satu kisah baru sampai halaman pelajarannya.
  const segelKisah = async (x, n) => {
    const s = x.daftar[n]
    await p.goto(`${ALAMAT}/#/sirah/${x.id}/${n + 1}`)
    await lewatiSurat(p)
    await p.getByText(s.adegan[0].teks, { exact: true }).waitFor()
    if (await ingat.count()) catat(false, 'pertanyaan muncul sebelum kisah')
    for (let j = 1; j < s.adegan.length; j++) await tombol(/^Lanjut$/).click()
    if (s.tebak) { await tombol('Tebak kelanjutannya').click(); await tombol(s.tebak.pilihan[s.tebak.benar]).click() }
    await tombol('Segel kisah ini').click()
    await p.getByText(s.pelajaran.teks, { exact: true }).waitFor()
  }
  await segelKisah(PERJALANAN[4], 0)
  await tombol(/^Lanjut$/).click()
  await ingat.waitFor()
  const id = await ingat.getAttribute('data-ingat')
  catat(Boolean(SOAL[id]), 'pertanyaan dari kisah lama datang sesudah kisah disegel', id)
  catat((await ingat.locator('[data-asal]').innerText()).startsWith('Dari kisah lama: '), 'pertanyaan menyebut kisah asalnya')
  await foto('ingat-1')
  await tombol(SOAL[id].pilihan[SOAL[id].benar]).click()
  await p.getByText('Kamu masih ingat.').waitFor()
  catat(await tombol('Satu lagi').isVisible() && !(await tombol('Lewati').count()), 'jawaban benar tampil bersama sumber dan tawaran satu lagi')
  await foto('ingat-2')
  await tombol(/^Lanjut$/).click()
  await p.locator('.sirah-peta').waitFor()
  await segelKisah(PERJALANAN[4], 1)
  catat(!(await tombol(/^Lanjut$/).count()) && await tombol('Kembali ke peta').isVisible(), 'hanya satu pertanyaan sehari yang datang sendiri')

  mundur(); await bersihkan()
  await p.goto(`${ALAMAT}/#/sirah`)
  await p.reload()
  await p.getByRole('heading', { name: 'Seluruh sirah' }).waitFor()
  await bukaSemuaBagian(p)
  await tidur(800)
  // Waktu segel dimundurkan, jadi kisah baru berikutnya yang pertama hari itu lagi.
  await segelKisah(PERJALANAN[4], 2)
  await tombol(/^Lanjut$/).click()
  await ingat.waitFor()
  await tombol('Lewati').click()
  await p.locator('.sirah-peta').waitFor()
  catat(await p.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('nafahat-sirah')).every(([, v]) => !Object.keys(JSON.parse(v).ulang ?? {}).length)), '"Lewati" kembali ke peta tanpa menyimpan jawaban')

  await p.evaluate((selesai) => fetch('/api/sirah', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${localStorage.getItem('nafahat-sesi')}` }, body: JSON.stringify({ selesai }) }), PERJALANAN.flatMap((x) => x.daftar.map((s) => s.id)))
  mundur(); await bersihkan()
  await p.goto(`${ALAMAT}/#/sirah`)
  await p.reload()
  await ingat.waitFor()
  await tombol('Aku lupa').click()
  await p.getByText('Ini jawabannya.').waitFor()
  catat(await tombol('Baca lagi kisahnya').isVisible(), 'sesudah semua kisah, pertanyaan ada di tab Sirah; lupa ditawari membaca lagi')
  await p.setViewportSize({ width: 320, height: 640 })
  catat(await p.evaluate(() => document.documentElement.scrollWidth) <= 320, '320 px tanpa geser samping: Ingat lagi')
  await foto('ingat-3')

  // Dibagi ke beberapa halaman sekaligus: dua ukuran layar, masing-masing beberapa pekerja.
  const melebar = [], BAGI = 3
  const urut = [...PERJALANAN].sort((a, b) => b.daftar.length - a.daftar.length)
  await Promise.all([390, 320].flatMap((lebar) => Array.from({ length: BAGI }, async (_, n) => {
    const q = await ctx.newPage()
    q.setDefaultTimeout(20000)
    q.on('pageerror', (e) => { galat.push(e.message); console.log('  [pageerror]', e.message) })
    await q.setViewportSize({ width: lebar, height: lebar === 390 ? 844 : 640 })
    await q.emulateMedia({ reducedMotion: 'reduce' })
    await q.goto(`${ALAMAT}/#/sirah`)
    await q.getByText('Semua kisah selesai').waitFor()
    const ukur = async (j) => { const l = await q.evaluate(() => document.documentElement.scrollWidth); if (l > lebar) melebar.push(`${j} ${l}`) }
    for (const x of urut.filter((_, i) => i % BAGI === n)) {
      await q.goto(`${ALAMAT}/#/sirah/${x.id}`)
      await q.locator('[data-tamat-sirah]').waitFor()
      await ukur(x.id)
      const terpotong = await q.locator('.sirah-henti .nm').evaluateAll((s) => s.filter((e) => { const r = e.getBoundingClientRect(), p = e.closest('.sirah-peta').getBoundingClientRect(); return r.left < p.left || r.right > p.right }).map((e) => e.textContent))
      if (terpotong.length) melebar.push(`${lebar} nama terpotong: ${terpotong.join(', ')}`)
      if (o.gambar && lebar === 390) { await tidur(300); await q.locator('.sirah-peta').screenshot({ path: `${o.gambar}/peta-${x.id}.jpg`, type: 'jpeg', quality: 80 }) }
      for (const [i, s] of x.daftar.entries()) {
        await q.goto(`${ALAMAT}/#/sirah/${x.id}/${i + 1}`)
        for (const [j, a] of s.adegan.entries()) {
          await q.getByText(a.teks, { exact: true }).waitFor()
          await ukur(`${s.id} adegan ${j + 1}`)
          if (o.gambar && lebar === 390 && j === 0) { await tidur(300); await q.screenshot({ path: `${o.gambar}/kepala-${s.id}.jpg`, type: 'jpeg', quality: 85 }) }
          if (j < s.adegan.length - 1) await q.getByRole('button', { name: /^Lanjut$/ }).click()
        }
      }
    }
    await q.close()
  })))
  catat(!melebar.length, 'semua peta, surat, dan adegan muat di 390 dan 320 px', melebar.join(', '))

  // Nama yang bisa diketuk dan baris tahun.
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto(`${ALAMAT}/#/sirah/terang/5`)
  await p.locator('[data-waktu]').waitFor()
  catat((await p.locator('[data-waktu]').innerText()).includes('tahun ke-4 kenabian'), 'baris tahun tampil di bawah judul')
  for (let i = 0; i < 8 && !(await tombol(/^Bilal$/).count()); i++) await tombol(/^Lanjut$/).click()
  await foto('nama-1-adegan')
  await tombol(/^Bilal$/).click()
  const lembar = p.locator('[data-kartu-orang]')
  await lembar.waitFor()
  catat((await lembar.innerText()).includes('Bilal bin Rabah') && await lembar.locator('[data-kelak]').count() === 1, 'ketuk nama: kartunya terbuka, lengkap karena semua kisahnya sudah disegel')
  await foto('nama-2-kartu')
  await tombol('Lanjut membaca').click()
  await lembar.waitFor({ state: 'detached' })
  await tombol(/^Bilal$/).click()
  const asal = `${p.url().replace(/(#\/sirah\/terang\/5).*$/, '$1')}/${await p.locator('.sirah-garis i.ya').count()}`
  await lembar.getByRole('link').first().click()
  await p.waitForURL(/#\/sirah\/diam\/2$/)
  await p.locator('h2', { hasText: PERJALANAN[3].daftar[1].judul }).waitFor()
  await lembar.waitFor({ state: 'detached' })
  catat(p.url().endsWith('#/sirah/diam/2'), 'tautan di kartu membuka kisah yang disebut', p.url())
  const pulang = p.locator('[data-kembali-rujukan]')
  const diAsal = async (cara) => {
    await p.waitForURL(asal)
    await tombol(/^Bilal$/).waitFor()
    catat(await pulang.count() === 0, `${cara}: kembali ke adegan yang tadi dibaca`, p.url())
  }
  const rujukLagi = async () => { await tombol(/^Bilal$/).click(); await lembar.getByRole('link').first().click(); await pulang.waitFor() }
  await foto('nama-3-rujukan')
  await tombol(/^Lanjut$/).click() // tetap ada di adegan berikutnya
  await pulang.click()
  await diAsal('tombol kembali ke kisah')
  await rujukLagi()
  await tombol('Tutup').click()
  await diAsal('tombol ✕')
  await rujukLagi()
  await p.goBack()
  await diAsal('tombol kembali HP')
  catat(!galat.length, 'tanpa galat halaman')
} finally {
  await browser.close()
  process.kill(-server.pid)
}
console.log(`${hasil.filter(Boolean).length}/${hasil.length} lolos`)
process.exit(hasil.every(Boolean) ? 0 : 1)
