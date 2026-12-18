#!/usr/bin/env node
// Pencocokan kata ayat satu rentang halaman matn turath.io dengan Tanzil simple.
// Pemakaian: pnpm cocokkan [--buku 22665] [--halaman 9,10] [--kunci data/matn/kunci-uji-62-63.json] [--segarkan]
// Teks turath disimpan di data/matn/cache/ (tidak di-commit). Laporan ditulis ke laporan/ (tidak di-commit).
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { ambilArtikel, bacaHalaman } from '../src/lib/matn/turath.js'
import { buatMushaf } from '../src/lib/matn/mushaf.js'
import { cocokkanButir, hitung } from '../src/lib/matn/cocokkan.js'
import { periksaKunci } from '../src/lib/matn/gerbang.js'
import { buatLaporan } from '../src/lib/matn/laporan.js'

const akar = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { values: opsi } = parseArgs({
  options: {
    buku: { type: 'string', default: '22665' },
    halaman: { type: 'string', default: '9,10' },
    kunci: { type: 'string' },
    segarkan: { type: 'boolean', default: false },
    keluar: { type: 'string', default: join(akar, 'laporan') },
  },
})
const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const berhenti = (pesan) => { console.error(`Berhenti: ${pesan}\nTidak ada kata yang diisi.`); process.exit(1) }

// Mushaf
const require = createRequire(import.meta.url)
let jalurMushaf
try { jalurMushaf = require.resolve('ar.tanzil.quran-simple.txt/content.json') } catch { berhenti('berkas mushaf Tanzil simple tidak terpasang (pnpm install).') }
const bytesMushaf = readFileSync(jalurMushaf)
const metaMushaf = JSON.parse(readFileSync(join(dirname(jalurMushaf), 'metadata.json'), 'utf8'))
const sidikTercatat = JSON.parse(readFileSync(join(akar, 'data/quran/tanzil-simple.json'), 'utf8')).sha256
if (sha256(bytesMushaf) !== sidikTercatat) berhenti(`sidik berkas mushaf (${sha256(bytesMushaf)}) beda dari data/quran/tanzil-simple.json.`)
const { jumlahAyat } = JSON.parse(readFileSync(join(akar, 'data/quran/jumlah-ayat.json'), 'utf8'))
const mushaf = buatMushaf(JSON.parse(bytesMushaf), jumlahAyat)
const namaSurah = JSON.parse(readFileSync(join(akar, 'data/matn/nama-surah.json'), 'utf8'))

// Matn
const cache = join(akar, 'data/matn/cache')
mkdirSync(cache, { recursive: true })
const halamanWeb = opsi.halaman.split(',').map(Number)
const halaman = []
for (const p of halamanWeb) {
  const berkas = join(cache, `${opsi.buku}-${p}.html`)
  const url = `https://turath.io/book/${opsi.buku}?page=${p}`
  if (opsi.segarkan || !existsSync(berkas)) {
    let res
    try { res = await fetch(url) } catch (e) { berhenti(`gagal mengambil ${url}: ${e.cause?.message ?? e.message}`) }
    if (!res.ok) berhenti(`${url} menjawab ${res.status}.`)
    writeFileSync(berkas, await res.text())
  }
  const html = readFileSync(berkas, 'utf8')
  const { isi, halamanCetak } = ambilArtikel(html)
  halaman.push({ isi, halamanCetak, halamanWeb: p, url, sha256: sha256(html) })
}

const { butir, peringatan } = bacaHalaman(halaman)
const hasil = cocokkanButir(butir, mushaf, namaSurah)
const kunci = opsi.kunci ? JSON.parse(readFileSync(resolve(opsi.kunci), 'utf8')) : null
const gerbang = kunci ? periksaKunci(hasil, kunci) : null

const cetak = halaman.map((h) => h.halamanCetak).join('-')
const asal = {
  matn: halaman.map((h) => `${h.url} (hlm. cetak ${h.halamanCetak}, sha256 ${h.sha256.slice(0, 16)}…)`).join('; '),
  mushaf: `${metaMushaf.name} ${metaMushaf.version} (npm ar.tanzil.quran-simple.txt, sha256 ${sidikTercatat.slice(0, 16)}…)`,
  waktu: new Date().toISOString(),
}
mkdirSync(opsi.keluar, { recursive: true })
const nama = `${opsi.buku}-hlm-${cetak}`
writeFileSync(join(opsi.keluar, `${nama}.json`), JSON.stringify({ asal, peringatan, gerbang, hasil }, null, 1))
writeFileSync(join(opsi.keluar, `${nama}.html`), buatLaporan({ judul: `Pencocokan ayat · buku ${opsi.buku} hlm. ${cetak}`, hasil, asal, gerbang, peringatan }))

console.log(`Laporan: ${join(opsi.keluar, nama)}.html`)
console.log('Jumlah per status:', hitung(hasil))
for (const p of peringatan) console.log('Peringatan:', p)
for (const b of hasil) for (const bg of b.bagian ?? []) if (bg.galat) console.log(`Nomor ${b.nomor}: ${bg.galat}`)
if (gerbang) {
  console.log(`Gerbang (b): ${gerbang.lolos ? 'LOLOS' : 'GAGAL'}`)
  for (const g of gerbang.baris) console.log(`  ${g.lolos ? '✓' : '✗'} ${g.letak} ${g.kata} → ${g.catatan}`)
  if (!gerbang.lolos) process.exitCode = 2
}
