#!/usr/bin/env node
// Menyusun worker/data/akar.js (indeks akar kata Al-Qur'an) dari quran-morphology.txt.
// Sumber: https://github.com/mustafa0x/quran-morphology (turunan Quranic Arabic Corpus v0.4, GPL).
// Nomor kata sumber ini sama dengan nomor kata Quran Foundation (jumlah kata sama di 6.236 ayat).
// Pemakaian: node scripts/buat-akar.mjs <quran-morphology.txt> <commit sumber>
import { readFileSync, writeFileSync } from 'node:fs'
import { getSurahMeta } from 'quran-meta/hafs'

// Pemberitahuan hak cipta dari http://corpus.quran.com/download; wajib disertakan di karya turunan.
const PEMBERITAHUAN = `// Quranic Arabic Corpus (Version 0.4)
// Copyright (C) 2011 Kais Dukes
// License: GNU General Public License
//
// The Quranic Arabic Corpus includes syntactic and morphological
// annotation of the Quran, and builds on the verified Arabic text
// distributed by the Tanzil project.
//
// TERMS OF USE:
//
// - Permission is granted to copy and distribute verbatim copies
//   of this file, but CHANGING IT IS NOT ALLOWED.
//
// - This annotation can be used in any website or application,
//   provided its source (the Quranic Arabic Corpus) is clearly
//   indicated, and a link is made to http://corpus.quran.com to enable
//   users to keep track of changes.
//
// - This copyright notice shall be included in all verbatim copies
//   of the text, and shall be reproduced appropriately in all works
//   derived from or containing substantial portion of this file.
//
// Please check updates at: http://corpus.quran.com/download`

const [berkas, commit] = process.argv.slice(2)
if (!berkas || !/^[0-9a-f]{40}$/.test(commit ?? '')) { console.error('Pemakaian: node scripts/buat-akar.mjs <quran-morphology.txt> <commit sumber>'); process.exit(1) }

const panjangAyat = new Map() // "s:a" → jumlah kata
const kata = new Map()        // "s:a:p" → { akar, lema, bagian, nama }
for (const baris of readFileSync(berkas, 'utf8').split('\n')) {
  const [lokasi, , , ciri] = baris.split('\t')
  if (!ciri) continue
  const [s, a, p] = lokasi.split(':').map(Number)
  panjangAyat.set(`${s}:${a}`, Math.max(panjangAyat.get(`${s}:${a}`) ?? 0, p))
  const k = kata.get(`${s}:${a}:${p}`) ?? { s, a, p, bagian: 0 }
  kata.set(`${s}:${a}:${p}`, k)
  k.bagian++
  const akar = /(?:^|\|)ROOT:([^|]+)/.exec(ciri)?.[1]
  const lema = /(?:^|\|)LEM:([^|]+)/.exec(ciri)?.[1]
  if (akar && lema && !k.akar) Object.assign(k, { akar, lema, nama: /(?:^|\|)PN(?:\||$)/.test(ciri) })
}

const perAkar = new Map()
for (const k of kata.values()) if (k.akar) perAkar.set(k.akar, [...(perAkar.get(k.akar) ?? []), k])

// Ayat yang enak dibaca sebagai contoh (4–15 kata) didahulukan, dari yang terpendek; sisanya di belakang.
const panjang = (k) => panjangAyat.get(`${k.s}:${k.a}`)
const nilai = (k) => { const n = panjang(k); return n >= 4 && n <= 15 ? n : n < 4 ? 1000 - n : 1000 + n }
const baris = []
for (const [akar, daftar] of [...perAkar].sort(([x], [y]) => (x < y ? -1 : 1))) {
  const lema = [...new Set(daftar.map((k) => k.lema))]
  // Wakil lema untuk kata bonus: bentuk tanpa awalan/akhiran, dari surah terpendek (datanya paling ringan). Nama diri tidak diwakili.
  const wakil = new Set(lema.map((l) => daftar.filter((k) => k.lema === l && !k.nama)
    .sort((x, y) => x.bagian - y.bagian || getSurahMeta(x.s).ayahCount - getSurahMeta(y.s).ayahCount || nilai(x) - nilai(y))[0]))
  daftar.sort((x, y) => nilai(x) - nilai(y) || x.s - y.s || x.a - y.a || x.p - y.p)
  baris.push(`${akar}\t${lema.join(',')}\t ${daftar.map((k) => `${k.s}:${k.a}:${k.p}:${lema.indexOf(k.lema)}${wakil.has(k) ? '*' : ''}`).join(' ')} `)
}
const isi = baris.join('\n')
if (/[`\\$]/.test(isi)) throw new Error('Ada karakter yang tidak aman untuk templat')
writeFileSync('worker/data/akar.js', `// DIBUAT OTOMATIS oleh scripts/buat-akar.mjs; jangan disunting langsung.
// Karya turunan, bukan salinan utuh: hanya akar, lema, dan lokasi kata yang diambil lalu diurutkan ulang, dari versi
// perbaikan https://github.com/mustafa0x/quran-morphology (commit ${commit}). Pemberitahuan sumber asli:
//
${PEMBERITAHUAN}
//
// Satu baris per akar: akar TAB lema,lema TAB " surah:ayat:kata:nomor-lema[*] …"; * = wakil lema (untuk kata bonus).
export const AKAR = \`
${isi}
\`
`)
console.log(`${perAkar.size} akar, ${[...perAkar.values()].flat().length} kata`)
