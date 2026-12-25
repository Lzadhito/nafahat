#!/usr/bin/env node
// Mengisi database dengan seluruh matn Al-Wasithiyyah dari turath.io (buku 22665), langsung berstatus siap.
//
// Pemakaian: pnpm isi-matn --local | --remote [--cache folder]
//            pnpm isi-matn --catat [--cache folder]     (menulis ulang data/matn/al-wasithiyyah.json)
//
// - Teks tidak disimpan di repo. Yang di-commit hanya sidik (SHA-256) tiap halaman yang sudah diperiksa; bila teks
//   dari turath.io atau hasil pencocokannya berubah, skrip berhenti tanpa menulis apa pun.
// - Harakat hanya dari mushaf (Tanzil), sama dengan impor lewat layar admin. Selain itu kosong.
// - Aman diulang: halaman cetak yang sudah ada di kitab ini (juga yang diimpor lewat layar admin) tidak disentuh.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { hitungStatus } from '../src/lib/matn/impor.js'
import { siapkanKitab } from '../src/lib/matn/kitab.js'
import { buatMushaf } from '../src/lib/matn/mushaf.js'
import { ambilArtikel } from '../src/lib/matn/turath.js'

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'))
const { values: o } = parseArgs({ options: { local: { type: 'boolean' }, remote: { type: 'boolean' }, catat: { type: 'boolean' }, cache: { type: 'string' } } })
if ([o.local, o.remote, o.catat].filter(Boolean).length !== 1) { console.error('Pilih salah satu: --local, --remote, atau --catat.'); process.exit(1) }

const BERKAS = 'data/matn/al-wasithiyyah.json'
const KITAB = { judul: "Al-'Aqidah Al-Wasithiyyah", muhaqqiq: "Asyraf 'Abdul Maqshud", buku: '22665', jumlahHalamanWeb: 72 }
const sha256 = (s) => createHash('sha256').update(s).digest('hex')
const q = (s) => (s == null ? 'NULL' : typeof s === 'number' ? String(s) : `'${String(s).replace(/'/g, "''")}'`)
const tidur = (ms) => new Promise((r) => setTimeout(r, ms))

async function ambilHalaman(web) {
  const berkas = o.cache && join(o.cache, `${web}.html`)
  if (berkas && existsSync(berkas)) return readFileSync(berkas, 'utf8')
  for (let coba = 1; ; coba++) {
    try {
      const res = await fetch(`https://turath.io/book/${KITAB.buku}?page=${web}`, { headers: { 'user-agent': 'nafahat/1.0' }, signal: AbortSignal.timeout(30_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const html = await res.text()
      if (berkas) { mkdirSync(o.cache, { recursive: true }); writeFileSync(berkas, html) }
      return html
    } catch (e) {
      if (coba === 4) throw new Error(`turath.io halaman web ${web}: ${e.message}`)
      await tidur(2000 * coba)
    }
  }
}

async function siapkan() {
  const artikel = new Array(KITAB.jumlahHalamanWeb)
  let berikut = 0
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (berikut < artikel.length) { const i = berikut++; artikel[i] = { ...ambilArtikel(await ambilHalaman(i + 1)), halamanWeb: i + 1 } }
  }))
  const { jumlahAyat } = JSON.parse(readFileSync('data/quran/jumlah-ayat.json', 'utf8'))
  const mushaf = buatMushaf(createRequire(import.meta.url)('ar.tanzil.quran-simple.txt/content.json'), jumlahAyat)
  return siapkanKitab(artikel, mushaf, jumlahAyat, JSON.parse(readFileSync('data/matn/nama-surah.json', 'utf8')))
}

if (o.catat) {
  const { halaman, dilewati } = await siapkan()
  writeFileSync(BERKAS, `{
  "_catatan": "Sidik tiap halaman setoran yang sudah diperiksa; bukan teksnya. Ditulis oleh: pnpm isi-matn --catat",
  "buku": "${KITAB.buku}",
  "dilewati": ${JSON.stringify(dilewati)},
  "halaman": [
${halaman.map((h) => '    ' + JSON.stringify({ cetak: h.cetak, web: h.web, kata: h.baris.length, sidik: sha256(h.teks) })).join(',\n')}
  ]
}
`)
  const n = hitungStatus(halaman.flatMap((h) => h.baris))
  console.log(`${halaman.length} halaman, ${n.total} kata: ${n.terisi} terisi dari mushaf, ${n.tidakCocok} perlu diperiksa, ${n.kosong} bukan ayat. Ditulis ke ${BERKAS}.`)
  process.exit(0)
}

const tujuan = o.remote ? '--remote' : '--local'
const d1 = (...a) => execFileSync('pnpm', ['--silent', 'exec', 'wrangler', 'd1', 'execute', 'nafahat-utama', tujuan, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 << 20 })
const baca = (sql) => { const t = d1('--json', '--command', sql); return JSON.parse(t.slice(t.indexOf('[')))[0].results }

const catatan = JSON.parse(readFileSync(BERKAS, 'utf8'))
const idHalaman = (h) => `h${KITAB.buku}-${h.cetak[0]}`
const kitab = baca(`SELECT id FROM kitab WHERE turath_buku = ${q(KITAB.buku)} ORDER BY dibuat LIMIT 1`)[0]
const ada = kitab ? baca(`SELECT h.id, h.cetak_awal, h.cetak_akhir, h.status, (SELECT COUNT(*) FROM kata k WHERE k.halaman_id = h.id) AS kata FROM halaman h WHERE h.kitab_id = ${q(kitab.id)}`) : []
// Sisa pengisian yang terputus: halaman buatan skrip ini yang masih draf dan katanya belum lengkap.
const setengah = (h, a) => a.id === idHalaman(h) && a.status === 'draf' && a.kata < h.kata
const bentrok = (h) => ada.some((a) => a.cetak_awal <= h.cetak.at(-1) && a.cetak_akhir >= h.cetak[0] && !setengah(h, a))
const kurang = catatan.halaman.filter((h) => !bentrok(h))
if (!kurang.length) { console.log(`Matn sudah lengkap (${ada.length} halaman); tidak ada yang diisi.`); process.exit(0) }

console.log(`Mengambil ${KITAB.judul} dari turath.io…`)
const { halaman } = await siapkan()
const isi = kurang.map((h) => {
  const x = halaman.find((y) => y.cetak[0] === h.cetak[0])
  if (!x || sha256(x.teks) !== h.sidik) { console.error(`Berhenti: teks hlm. ${h.cetak.join('–')} berbeda dari yang sudah diperiksa. Tidak ada yang ditulis. Periksa, lalu jalankan --catat.`); process.exit(1) }
  return { ...h, baris: x.baris }
})

const kitabId = kitab?.id ?? `k${KITAB.buku}`
const KOLOM = ['urut', 'butir', 'letak', 'jenis', 'bagian', 'rujukan_teks', 'rujukan', 'galat', 'gundul', 'berharakat', 'asal', 'status', 'usulan', 'pembanding', 'posisi_mushaf', 'disetujui']
const sql = []
if (!kitab) sql.push(`INSERT INTO kitab (id, judul, muhaqqiq, sumber, turath_buku) VALUES (${[kitabId, KITAB.judul, KITAB.muhaqqiq, 'turath.io', KITAB.buku].map(q).join(', ')})`)
for (const h of isi) {
  const id = idHalaman(h)
  const asal = JSON.stringify({ sumber: 'turath.io', buku: KITAB.buku, halamanWeb: h.web, sidikIsi: h.sidik, mushaf: 'Tanzil simple 1.0.2', waktu: new Date().toISOString(), peringatan: [] })
  sql.push(`DELETE FROM kata WHERE halaman_id = ${q(id)}`)
  sql.push(`INSERT OR IGNORE INTO halaman (id, kitab_id, cetak_awal, cetak_akhir, urutan, asal) VALUES (${[id, kitabId, h.cetak[0], h.cetak.at(-1), h.cetak[0], asal].map(q).join(', ')})`)
  for (let i = 0; i < h.baris.length; i += 50) sql.push(`INSERT INTO kata (halaman_id, ${KOLOM.join(', ')}) VALUES\n${h.baris.slice(i, i + 50).map((k) => `(${[id, ...KOLOM.map((c) => k[c])].map(q).join(', ')})`).join(',\n')}`)
  sql.push(`UPDATE halaman SET status = 'siap' WHERE id = ${q(id)}`)
}
// Halaman yang diimpor lewat layar admin ikut diurutkan menurut nomor cetak.
sql.push(`UPDATE halaman SET urutan = cetak_awal WHERE kitab_id = ${q(kitabId)}`)

const folder = mkdtempSync(join(tmpdir(), 'isi-matn-'))
try {
  writeFileSync(join(folder, 'matn.sql'), sql.join(';\n') + ';\n')
  d1('--yes', '--file', join(folder, 'matn.sql'))
} finally { rmSync(folder, { recursive: true, force: true }) }
const n = hitungStatus(isi.flatMap((h) => h.baris))
console.log(`✓ ${isi.length} halaman diisi (${n.total} kata; ${n.terisi} berharakat dari mushaf; ${n.tidakCocok} perlu diperiksa). Sudah ada sebelumnya: ${catatan.halaman.length - isi.length}.`)
