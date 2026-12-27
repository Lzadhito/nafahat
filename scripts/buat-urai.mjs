#!/usr/bin/env node
// Menyusun worker/data/urai.js (uraian setiap kata Al-Qur'an: imbuhan + kata inti) dari quran-morphology.txt.
// Sumber dan nomor kata sama dengan scripts/buat-akar.mjs.
// Pemakaian: node scripts/buat-urai.mjs <quran-morphology.txt> <commit sumber>
import { readFileSync, writeFileSync } from 'node:fs'
import INTI from '../data/mufradat/inti.json' with { type: 'json' }
import { KODE_IMBUHAN } from '../src/lib/mufradat/imbuhan.js'
import { ejaanMufradat, kerangka } from '../src/lib/mufradat/kata.js'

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

// Lema yang memuat beberapa makna atau bentuk dibedakan supaya artinya tepat: "ما:nafi" (tidak) lain dari "ما" (apa yang).
const MAKNA = { 'NEG ما': 'nafi', 'NEG إِن': 'nafi', 'CERT إِن': 'taukid', 'NEG لَمّا': 'nafi', 'EXP لَمّا': 'kecuali', 'SUR إِذا': 'kejutan', 'EXH لَوْلا': 'anjuran' }
const TUNJUK = [[/^هذه/, 'هذه'], [/^هذ[اي]?ن/, 'هذان'], [/^ها?تين/, 'هذان'], [/^هذا/, 'هذا'], [/^هكذا/, 'هكذا'], [/^ه?ا?ؤلا|^اولاء$/, 'هؤلاء'], [/^ذلك/, 'ذلك'], [/^ذا?نك/, 'ذانك'], [/^تلك/, 'تلك'], [/^اولا?ئك/, 'أولئك'], [/^ذا/, '']]
const ORANG = (c) => c.find((x) => /^[123][MF]?[SDP]$/.test(x)).replace(/^([23])[MF]D$/, '$1D')
/** Kunci kata inti di inti.json dari potongan-potongan intinya. Null untuk huruf pembuka surah (الم) yang tidak punya arti inti. */
function kunciInti(inti, ar) {
  const ciri = inti.map((x) => x.split('|'))
  const lema = ciri.map((c) => c.find((x) => x.startsWith('LEM:'))?.slice(4).normalize('NFC'))
  if (!lema[0]) return ciri[0][0] === 'PRON' ? `@${ORANG(ciri[0])}` : null
  if (lema.length > 1) return lema.join('+')
  const [l] = lema, k = kerangka(ar)
  if (l === 'إِيّا') return `${l}:${ORANG(ciri[0])}`
  if (l === 'أَيّ' && /^ايت?ه/.test(k)) return `${l}:panggilan`
  if (l === 'ذا') { const t = TUNJUK.find(([pola]) => pola.test(k)); if (!t) throw new Error(`Kata tunjuk tak dikenal: ${k}`); return t[1] ? `${l}:${t[1]}` : l }
  const makna = MAKNA[`${ciri[0][0]} ${l}`]
  return makna ? `${l}:${makna}` : l
}

const perSurah = new Map() // surah → "ayat:kata" → bagian
for (const baris of readFileSync(berkas, 'utf8').split('\n')) {
  const [lokasi, teks, , ciri] = baris.split('\t')
  if (!ciri) continue
  const ar = ejaanMufradat(teks) // ejaan yang sama dengan kata di layar
  const [s, a, p] = lokasi.split(':')
  if (!perSurah.has(s)) perSurah.set(s, new Map())
  const kata = perSurah.get(s)
  if (!kata.has(`${a}:${p}`)) kata.set(`${a}:${p}`, [])
  const bagian = kata.get(`${a}:${p}`)
  let k = kode(ciri)
  // Kata ganti sesudah huruf jar (لَ + هُمْ) bekerja seperti akhiran, bukan kata ganti yang berdiri sendiri (هُمْ).
  if (/^PRON\|/.test(ciri) && !/LEM:|SUFF/.test(ciri) && ['bi', 'li', 'ka'].includes(bagian.at(-1)?.k)) k = ORANG(ciri.split('|'))
  if (k && !KODE_IMBUHAN.includes(k)) throw new Error(`Kode imbuhan tak dikenal: ${k} (${lokasi})`)
  if (!ar) continue // akhiran yang tidak tertulis (يَٰقَوْمِ)
  if (k) { bagian.push({ k, ar }); continue }
  const inti = /(^|\|)(PREF|SUFF)(\||$)/.test(ciri) ? [] : [ciri] // imbuhan tak terdaftar ikut teks kata inti, bukan lemanya
  const c = ciri.split('|')
  const pelaku = c.includes('IMPF') ? c.find((x) => /^[123][MF]?[SDP]$/.test(x)) ?? '' : ''
  const pasif = c.includes('PASS')
  const akhir = bagian.at(-1)
  if (akhir && !akhir.k) { akhir.ar += ar; akhir.inti.push(...inti); akhir.pelaku ||= pelaku; akhir.pasif ||= pasif }
  else bagian.push({ ar, inti, pelaku, pasif })
}

// Kunci kata inti ditulis sekali di daftar (yang tersering dulu), lalu dirujuk dengan nomornya.
const semua = [...perSurah.values()].flatMap((kata) => [...kata.values()].flat()).filter((b) => !b.k)
const kali = new Map()
for (const b of semua) { b.kunci = b.inti.length ? kunciInti(b.inti, b.ar) : null; if (b.kunci) kali.set(b.kunci, (kali.get(b.kunci) ?? 0) + 1) }
const LEMA = [...kali].sort((x, y) => y[1] - x[1]).map(([k]) => k)
const nomor = new Map(LEMA.map((k, i) => [k, i.toString(36)]))
const tanpaArti = LEMA.filter((k) => !INTI.kata[k]), takDipakai = Object.keys(INTI.kata).filter((k) => !nomor.has(k))
if (tanpaArti.length || takDipakai.length) throw new Error(`inti.json tidak cocok. Tanpa arti: ${tanpaArti.join(' ')}. Tidak dipakai: ${takDipakai.join(' ')}`)

let jumlah = 0
const isi = [...perSurah].map(([s, kata]) => {
  const ayat = []
  for (const [lokasi, bagian] of kata) {
    jumlah++
    const [a, p] = lokasi.split(':').map(Number)
    if ((ayat[a - 1] ??= []).length !== p - 1) throw new Error(`Nomor kata tidak berurutan: ${s}:${lokasi}`)
    // Pelaku tidak diulang bila sudah tampak sebagai akhiran (يَدْخُلُ + ونَ).
    const adaPelaku = bagian.some((b, i) => b.k && /^[23]/.test(b.k) && /^[اوني]/.test(b.ar) && i > 0)
    // Kata tanpa imbuhan: teksnya sama dengan kata itu sendiri, jadi tidak ditulis lagi.
    ayat[a - 1].push(bagian.map((b) => (b.k ? `${b.k}=${b.ar}` : `*${adaPelaku ? '' : b.pelaku}${b.pasif ? '!' : ''}=${bagian.length > 1 ? b.ar : ''}=${b.kunci ? nomor.get(b.kunci) : ''}`)).join('/'))
  }
  return `${s}\t${ayat.map((x) => x.join(' ')).join('\t')}`
}).join('\n')
if (/[`\\$]/.test(isi + LEMA.join(''))) throw new Error('Ada karakter yang tidak aman untuk templat')
writeFileSync('worker/data/urai.js', `// DIBUAT OTOMATIS oleh scripts/buat-urai.mjs; jangan disunting langsung.
// Karya turunan, bukan salinan utuh: hanya potongan kata, golongan imbuhan, dan lema yang diambil lalu diringkas, dari versi
// perbaikan https://github.com/mustafa0x/quran-morphology (commit ${commit}). Pemberitahuan sumber asli:
//
${PEMBERITAHUAN}
//
// Satu baris per surah: surah TAB ayat 1 TAB ayat 2 …; ayat = kata dipisah spasi; kata = bagian/bagian…; bagian = kode=teks (imbuhan) atau *pelaku[!]=teks=nomor lema (kata inti;
// ! = kata kerja pasif, teks kosong = sama dengan katanya). Nomor lema (basis 36) menunjuk ke LEMA, kunci data/mufradat/inti.json.
export const LEMA = \`${LEMA.join('\t')}\`.split('\t')
export const URAI = \`
${isi}
\`
`)
console.log(`${jumlah} kata, ${LEMA.length} kata inti`)
