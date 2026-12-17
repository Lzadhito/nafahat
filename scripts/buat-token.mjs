#!/usr/bin/env node
// Membuat token uji fase 0. Keluaran:
//  - tautan uji per orang (rahasia; bagikan lewat pesan pribadi)
//  - nilai TOKEN_UJI (hanya sidik SHA-256) untuk `wrangler secret put TOKEN_UJI` atau .dev.vars
// Pemakaian: node scripts/buat-token.mjs https://nafahat.<akun>.workers.dev dito:peserta ustadz:ustadz
import { createHash, randomBytes } from 'node:crypto'
const [alamat, ...orang] = process.argv.slice(2)
if (!alamat || !orang.length) { console.error('Pemakaian: node scripts/buat-token.mjs <alamat> nama:peran [nama:peran ...]'); process.exit(1) }
const daftar = {}
console.log('Tautan uji (rahasia):')
for (const o of orang) {
  const [nama, peran = 'peserta'] = o.split(':')
  const token = randomBytes(24).toString('base64url')
  daftar[createHash('sha256').update(token).digest('hex')] = { nama, peran }
  console.log(`  ${nama} (${peran}): ${alamat.replace(/\/$/, '')}/#t=${token}`)
}
console.log('\nTOKEN_UJI:')
console.log(JSON.stringify(daftar))
