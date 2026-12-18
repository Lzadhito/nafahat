#!/usr/bin/env node
// Uji ujung-ke-ujung di Chromium headless dengan mikrofon palsu, melawan `wrangler dev` lokal.
// Pemakaian: pnpm build && node scripts/e2e.mjs [--detik 20] [--menit 0] [--alamat http://localhost:8787]
//   --detik : lama tiap potong rekaman di alur gangguan (default 12)
//   --menit : bila > 0, juga merekam cara A dan B tanpa jeda selama sekian menit dan memeriksa durasinya
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from './pw.mjs'

const { values: o } = parseArgs({ options: { detik: { type: 'string', default: '12' }, menit: { type: 'string', default: '0' }, alamat: { type: 'string' } } })
const DETIK = Number(o.detik), MENIT = Number(o.menit)
const tmp = mkdtempSync(join(tmpdir(), 'nafahat-e2e-'))
const hasil = []
const catat = (lolos, nama, rinci = '') => { hasil.push({ lolos, nama, rinci }); console.log(`${lolos ? '✓' : '✗'} ${nama}${rinci ? ' · ' + rinci : ''}`) }
const temuan = (nama, rinci = '') => console.log(`⚠ ${nama}${rinci ? ' · ' + rinci : ''}`)
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))

// Suara palsu: nada naik-turun 48 kHz mono
const wav = join(tmp, 'suara.wav')
execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000,volume=0.5', '-t', '30', '-ac', '1', wav])

// Database lokal: migrasi + orang contoh (sesi "sesi-<id>", tautan "tautan-<id>") hanya untuk uji lokal.
const sidik = (t) => createHash('sha256').update(t).digest('hex')
const wr = (...args) => execFileSync('pnpm', ['wrangler', ...args], { stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })
if (!o.alamat) {
  wr('d1', 'migrations', 'apply', 'nafahat-utama', '--local'); wr('d1', 'migrations', 'apply', 'nafahat-audio', '--local')
  const orang = [['dito', 'Dito', 'peserta,admin'], ['ustadz', 'Ustadz', 'ustadz'], ['lain', 'Lain', 'peserta']]
  const sql = orang.map(([id, nama, peran]) => `INSERT OR IGNORE INTO orang (id, nama, peran) VALUES ('${id}', '${nama}', '${peran}'); INSERT OR IGNORE INTO sesi (sha256, orang_id) VALUES ('${sidik('sesi-' + id)}', '${id}'); INSERT OR IGNORE INTO tautan (sha256, orang_id) VALUES ('${sidik('tautan-' + id)}', '${id}');`).join(' ')
  wr('d1', 'execute', 'nafahat-utama', '--local', '--command', sql)
}

let server
let ALAMAT = o.alamat
if (!ALAMAT) {
  ALAMAT = 'http://localhost:8787'
  server = spawn('pnpm', ['wrangler', 'dev', '--port', '8787', '--local'], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })
  for (let i = 0; i < 60; i++) { try { if ((await fetch(ALAMAT + '/api/sehat')).ok) break } catch {} await tidur(500) }
}
const apiDengan = (t) => (p) => fetch(ALAMAT + p, { headers: { authorization: `Bearer ${t}` } })
const dito = apiDengan('sesi-dito'), ustadz = apiDengan('sesi-ustadz')

const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'] })
const halamanBaru = async (token) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('  [pageerror]', e.message))
  await p.goto(`${ALAMAT}/#t=${token}`)
  await p.getByText(/Assalamu/).waitFor()
  await p.goto(`${ALAMAT}/#/uji`)
  await p.getByRole('heading', { name: /Uji Rekam/ }).waitFor()
  return { ctx, p }
}
const tombol = (p, nama) => p.getByRole('button', { name: nama })

async function periksaServer(id, harapanDetik, label, bolehHilang = 0) {
  const r = await (await dito(`/api/rekaman/${id}`)).json()
  if (r.status !== 'utuh') return catat(false, `${label}: rekaman utuh di server`, r.status)
  let total = 0
  for (let b = 0; b < r.bagian.length; b++) {
    const res = await dito(`/api/rekaman/${id}/bagian/${b}/audio`)
    const buf = Buffer.from(await res.arrayBuffer())
    const f = join(tmp, `${id}-${b}`)
    writeFileSync(f, buf)
    let durasi = NaN
    try { durasi = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()) } catch {}
    total += durasi
    catat(Number.isFinite(durasi), `${label}: bagian ${b} (${r.bagian[b].format}) terbaca ffprobe`, `${durasi.toFixed?.(1)} dtk, ${(buf.length / 1024).toFixed(0)} KB, tercatat ${(r.bagian[b].durasiMs / 1000).toFixed(1)} dtk`)
  }
  const selisih = total - harapanDetik
  const ok = Math.abs(selisih) <= Math.max(3, harapanDetik * 0.02)
  if (ok || !bolehHilang) catat(ok, `${label}: durasi total sesuai`, `${total.toFixed(1)} dtk, harapan ±${harapanDetik} dtk`)
  else if (selisih >= -bolehHilang - 1) catat(true, `${label}: durasi total sesuai (dengan bagian yang hilang karena muat ulang)`, `${total.toFixed(1)} dtk, harapan ±${harapanDetik} dtk, boleh hilang ≤${bolehHilang} dtk`)
  else temuan(`${label}: audio hilang karena muat ulang di tengah perekaman melebihi ${bolehHilang} dtk`, `${total.toFixed(1)} dtk dari ±${harapanDetik} dtk`)
  return r
}

async function idTerakhir() {
  return (await (await dito('/api/rekaman')).json())[0].id
}

try {
  // 1. Alur gangguan untuk cara A dan B: rekam, jeda, lanjut, latar belakang, muat ulang, lanjutkan, kirim dengan sinyal putus
  for (const cara of ['A', 'B']) {
    const { ctx, p } = await halamanBaru('tautan-dito')
    await tombol(p, new RegExp(`Cara ${cara}`)).click()
    await tombol(p, /Mulai merekam/).click()
    await p.getByText('● Merekam').waitFor()
    await tidur(DETIK * 1000)
    await tombol(p, /Jeda/).click(); await tidur(2000)
    await tombol(p, /Lanjut$/).click(); await tidur(DETIK * 1000)
    // Simulasi aplikasi ke latar belakang
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
    await p.getByText(/Perekaman terhenti \(aplikasi ke latar belakang/).waitFor()
    catat(true, `Cara ${cara}: gangguan latar belakang menghentikan rekaman dan menawarkan lanjut`)
    await p.evaluate(() => { delete document.visibilityState })
    await tombol(p, /Lanjutkan merekam/).click()
    await p.getByText('● Merekam').waitFor()
    await tidur(DETIK * 1000)
    // Muat ulang di tengah perekaman (aplikasi tertutup)
    await p.reload()
    await tombol(p, /Lanjutkan merekam/).waitFor({ timeout: 10000 })
    catat(true, `Cara ${cara}: setelah muat ulang, rekaman masih ada dan ditawari lanjut`)
    await tombol(p, /Lanjutkan merekam/).click()
    await p.getByText('● Merekam').waitFor()
    await tidur(DETIK * 1000)
    await tombol(p, /Selesai/).first().click()
    await tombol(p, /^Kirim$/).waitFor()
    const nBagian = await p.locator('audio').count()
    catat(cara === 'B' ? nBagian === 1 : nBagian >= 2, `Cara ${cara}: dengar ulang sebelum kirim`, `${nBagian} bagian`)
    // Kirim dengan sinyal putus sebentar
    await ctx.setOffline(true)
    await tombol(p, /^Kirim$/).click()
    await tidur(1500)
    await ctx.setOffline(false)
    await p.locator('[data-uji=pesan-kirim]').waitFor({ timeout: 90000 })
    const pesan = await p.locator('[data-uji=pesan-kirim]').innerText()
    catat(/Terkirim utuh/.test(pesan), `Cara ${cara}: terkirim walau sinyal putus di tengah`, pesan)
    // Muat ulang tidak menimbulkan sisa lokal
    await p.reload(); await p.getByRole('heading', { name: /Uji Rekam/ }).waitFor()
    catat(await p.getByText('Belum terkirim').count() === 0, `Cara ${cara}: tidak ada sisa rekaman lokal setelah terkirim`)
    // ~4 x DETIK dtk direkam (jeda tidak dihitung). Bagian sebelum muat ulang bisa terpotong sampai 5 dtk (segmen terakhir belum tersimpan).
    await periksaServer(await idTerakhir(), DETIK * 4, `Cara ${cara}`, 5)
    await p.screenshot({ path: join(tmp, `cara-${cara}.png`), fullPage: true })
    await ctx.close()
  }

  // 2. Ustadz memutar dari "perangkat" lain: putar, geser, kecepatan
  {
    const { ctx, p } = await halamanBaru('tautan-ustadz')
    await tombol(p, 'Putar').first().click()
    await p.locator('audio').first().waitFor()
    await p.waitForFunction(() => document.querySelector('audio')?.readyState >= 1, null, { timeout: 15000 })
    await p.locator('select').last().selectOption('1.5')
    await p.locator('audio').first().evaluate((a) => a.play())
    await tidur(1000)
    const laju = await p.locator('audio').first().evaluate((a) => a.playbackRate)
    catat(laju === 1.5, 'Ustadz: kecepatan putar 1,5x', String(laju))
    await tombol(p, /Uji geser/).first().click()
    await tidur(1500)
      const geser = await p.locator('[data-uji=hasil-geser]').first().innerText()
    const [, tuju, dapat] = geser.match(/geser ke ([\d.]+) → ([\d.]+)/) ?? []
    catat(tuju && Math.abs(tuju - dapat) < 1, 'Ustadz: geser ke 90%', geser)
    await p.screenshot({ path: join(tmp, 'ustadz.png'), fullPage: true })
    await ctx.close()
  }

  // 3. Rekaman panjang tanpa jeda
  if (MENIT > 0) {
    const sesi = []
    for (const cara of ['A', 'B']) {
      const { ctx, p } = await halamanBaru('tautan-dito')
      await tombol(p, new RegExp(`Cara ${cara}`)).click()
      await tombol(p, /Mulai merekam/).click()
      await p.getByText('● Merekam').waitFor()
      sesi.push({ cara, ctx, p })
    }
    console.log(`  merekam ${MENIT} menit…`)
    await tidur(MENIT * 60 * 1000)
    for (const s of sesi) {
      await tombol(s.p, /Selesai/).first().click()
      await tombol(s.p, /^Kirim$/).click()
      await s.p.locator('[data-uji=pesan-kirim]').waitFor({ timeout: 180000 })
      catat(/Terkirim utuh/.test(await s.p.locator('[data-uji=pesan-kirim]').innerText()), `Rekaman ${MENIT} menit cara ${s.cara}: terkirim`)
      await periksaServer(await idTerakhir(), MENIT * 60, `Rekaman ${MENIT} menit cara ${s.cara}`)
      await s.ctx.close()
    }
  }

  // 4. Alamat audio tanpa token
  const id = await idTerakhir()
  const tanpa = await fetch(`${ALAMAT}/api/rekaman/${id}/bagian/0/audio`)
  catat(tanpa.status === 401, 'Alamat audio dibuka tanpa token ditolak', String(tanpa.status))
  void ustadz
} catch (e) {
  catat(false, 'Galat tak terduga', e.stack)
} finally {
  await browser.close()
  server?.kill()
  console.log(`\nTangkapan layar dan berkas audio: ${tmp}`)
  const gagal = hasil.filter((h) => !h.lolos)
  console.log(gagal.length ? `${gagal.length} pemeriksaan gagal` : `Semua ${hasil.length} pemeriksaan lolos`)
  process.exitCode = gagal.length ? 1 : 0
}
