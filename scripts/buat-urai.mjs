#!/usr/bin/env node
// Menyusun worker/data/urai.js (uraian kata gabungan: imbuhan + kata inti) dari quran-morphology.txt.
// Sumber dan nomor kata sama dengan scripts/buat-akar.mjs.
// Pemakaian: node scripts/buat-urai.mjs <quran-morphology.txt> <commit sumber>
import { readFileSync, writeFileSync } from 'node:fs'
import INTI from '../data/mufradat/inti.json' with { type: 'json' }
import { KODE_IMBUHAN } from '../src/lib/mufradat/imbuhan.js'

const [berkas, commit] = process.argv.slice(2)
if (!berkas || !/^[0-9a-f]{40}$/.test(commit ?? '')) { console.error('Pemakaian: node scripts/buat-urai.mjs <quran-morphology.txt> <commit sumber>'); process.exit(1) }

// Pemberitahuan hak cipta sumber disalin dari berkas indeks akar supaya hanya ditulis di satu tempat.
const akar = readFileSync('worker/data/akar.js', 'utf8')
const PEMBERITAHUAN = akar.slice(akar.indexOf('// Quranic Arabic Corpus'), akar.indexOf('download\n') + 'download'.length)

// Golongan kata sumber + lema → kode imbuhan. Yang tidak terdaftar (mis. ذَا + لِكَ, أَيُّ + هَا) tetap menyatu dengan kata inti.
const AWALAN = {
  'DET ال': 'al', 'CONJ و': 'wa', 'REM و': 'wa', 'SUP و': 'wa', 'COM و': 'wa', 'CIRC و': 'wahal', 'P و': 'wasumpah', 'P ت': 'ta',
  'CONJ ف': 'fa', 'REM ف': 'fa', 'RSLT ف': 'fa', 'SUP ف': 'fa', 'CAUS ف': 'fa', 'P ب': 'bi', 'P ل': 'li', 'PRP ل': 'liagar', 'IMPV ل': 'liperintah',
  'EMPH ل': 'la', 'P ك': 'ka', 'INTG أ': 'a', 'EQ أ': 'a', 'FUT س': 'sa', 'VOC ي': 'ya',
}
function kode(ciri) {
  const c = ciri.split('|')
  const lema = c.find((x) => x.startsWith('LEM:'))?.slice(4)
  if (c.includes('PREF')) return AWALAN[`${c[0]} ${lema}`] ?? null
  if (!c.includes('SUFF')) return null
  if (c[0] === 'PRON') return c[2].replace(/^3[MF]D$/, '3D').replace(/^2[MF]D$/, '2D')
  return c[0] === 'EMPH' ? 'nun' : null
}

const perSurah = new Map() // surah → "ayat:kata" → bagian
for (const baris of readFileSync(berkas, 'utf8').split('\n')) {
  const [lokasi, ar, , ciri] = baris.split('\t')
  if (!ciri) continue
  const [s, a, p] = lokasi.split(':')
  if (!perSurah.has(s)) perSurah.set(s, new Map())
  const kata = perSurah.get(s)
  if (!kata.has(`${a}:${p}`)) kata.set(`${a}:${p}`, [])
  const bagian = kata.get(`${a}:${p}`)
  const k = kode(ciri)
  if (k && !KODE_IMBUHAN.includes(k)) throw new Error(`Kode imbuhan tak dikenal: ${k} (${lokasi})`)
  if (!ar) continue // akhiran yang tidak tertulis (يَٰقَوْمِ)
  if (k) { bagian.push({ k, ar }); continue }
  const lema = /(?:^|\|)LEM:([^|]+)/.exec(ciri)?.[1] ?? ''
  const pelaku = /(?:^|\|)IMPF(?:\||$)/.test(ciri) ? /\|([123][MF]?[SDP])(?:\||$)/.exec(ciri)?.[1] ?? '' : ''
  if (bagian.length && !bagian.at(-1).k) bagian.at(-1).ar += ar
  else bagian.push({ ar, lema, pelaku })
}

// Kata tanpa imbuhan hanya perlu dicatat di surah yang dipelajari per kata inti (untuk lemanya).
let jumlah = 0
const isi = [...perSurah].map(([s, kata]) => {
  const inti = s in INTI.surah
  const daftar = [...kata].filter(([, b]) => inti || b.length > 1).map(([lokasi, bagian]) => {
    jumlah++
    // Pelaku tidak diulang bila sudah tampak sebagai akhiran (يَدْخُلُ + ونَ).
    const adaPelaku = bagian.some((b, i) => b.k && /^[23]/.test(b.k) && /^[اوني]/.test(b.ar) && i > 0)
    return `${lokasi} ${bagian.map((b) => (b.k ? `${b.k}=${b.ar}` : `*${adaPelaku ? '' : b.pelaku}=${b.ar}${inti ? `=${b.lema}` : ''}`)).join('/')}`
  })
  return `${s}\t${daftar.join('\t')}`
}).join('\n')
if (/[`\\$]/.test(isi)) throw new Error('Ada karakter yang tidak aman untuk templat')
writeFileSync('worker/data/urai.js', `// DIBUAT OTOMATIS oleh scripts/buat-urai.mjs; jangan disunting langsung.
// Karya turunan, bukan salinan utuh: hanya potongan kata, golongan imbuhan, dan lema yang diambil lalu diringkas, dari versi
// perbaikan https://github.com/mustafa0x/quran-morphology (commit ${commit}). Pemberitahuan sumber asli:
//
${PEMBERITAHUAN}
//
// Satu baris per surah: surah TAB "ayat:kata bagian/bagian…" TAB …; bagian = kode=teks (imbuhan) atau *pelaku=teks[=lema] (kata inti).
export const URAI = \`
${isi}
\`
`)
console.log(`${jumlah} kata`)
