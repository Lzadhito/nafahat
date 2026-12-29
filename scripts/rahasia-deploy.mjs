#!/usr/bin/env node
// Menulis berkas JSON rahasia Worker (QF_CLIENT_ID, QF_CLIENT_SECRET, GOOGLE_CLIENT_ID, ISTIQAMAH_*) dari env untuk
// `wrangler deploy --secrets-file`. Yang kosong dilewati, jadi rahasia lama tetap dipakai.
import { writeFileSync } from 'node:fs'
const [berkas] = process.argv.slice(2)
const isi = {}
for (const k of ['QF_CLIENT_ID', 'QF_CLIENT_SECRET', 'GOOGLE_CLIENT_ID', 'ISTIQAMAH_SUPABASE_URL', 'ISTIQAMAH_SUPABASE_ANON_KEY']) if (process.env[k]) isi[k] = process.env[k]
writeFileSync(berkas, JSON.stringify(isi), { mode: 0o600 })
console.log(`Rahasia Worker: ${Object.keys(isi).join(', ') || '(tidak ada)'}`)
