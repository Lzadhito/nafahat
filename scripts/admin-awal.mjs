#!/usr/bin/env node
// Dipakai saat pemasangan otomatis (GitHub Actions). Menyiapkan admin pertama tanpa pernah
// mencetak rahasia. Dua cara masuk, boleh salah satu atau keduanya:
//   ADMIN_EMAIL  email Google admin: admin cukup menekan "Masuk dengan Google".
//   ADMIN_TOKEN  tautan rahasia <alamat>/#t=<ADMIN_TOKEN> (hanya sidik SHA-256 yang dikirim ke D1).
// Aman diulang: id orang diturunkan dari token (atau email bila tanpa token), jadi pemasangan
// berikutnya tidak membuat admin kedua.
// Env: ADMIN_EMAIL, ADMIN_TOKEN, ADMIN_NAMA (bawaan "Admin"), ADMIN_ZONA (bawaan Asia/Jakarta).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const token = process.env.ADMIN_TOKEN || ''
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
if (!token && !email) { console.log('ADMIN_EMAIL dan ADMIN_TOKEN kosong; admin pertama dilewati.'); process.exit(0) }
if (token && token.length < 24) { console.error('ADMIN_TOKEN terlalu pendek (min. 24 karakter acak).'); process.exit(1) }
if (token && !/^[A-Za-z0-9_-]+$/.test(token)) { console.error('ADMIN_TOKEN hanya boleh huruf, angka, - dan _ (aman di alamat).'); process.exit(1) }
if (email && !/^[^\s@']+@[^\s@']+\.[^\s@']+$/.test(email)) { console.error('ADMIN_EMAIL tidak sah.'); process.exit(1) }
const nama = process.env.ADMIN_NAMA || 'Admin'
const zona = process.env.ADMIN_ZONA || 'Asia/Jakarta'
const sha = (s) => createHash('sha256').update(s).digest('hex')
const id = 'o' + sha(token || 'email:' + email).slice(0, 18)
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
let sql = `INSERT OR IGNORE INTO orang (id, nama, peran, zona) VALUES (${q(id)}, ${q(nama)}, 'peserta,admin', ${q(zona)});`
if (token) sql += ` INSERT OR IGNORE INTO tautan (sha256, orang_id) VALUES (${q(sha(token))}, ${q(id)});`
if (email) sql += ` UPDATE orang SET email = ${q(email)}, aktif = 1 WHERE id = ${q(id)} AND NOT EXISTS (SELECT 1 FROM orang WHERE email = ${q(email)} AND id != ${q(id)});`
// Bila email admin sudah mendaftar sendiri lewat Google (otomatis murid), naikkan akun itu menjadi admin.
if (email) sql += ` UPDATE orang SET peran = 'peserta,admin', aktif = 1 WHERE email = ${q(email)};`
execFileSync('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'nafahat-utama', '--remote', '--command', sql], { stdio: ['ignore', 'ignore', 'inherit'] })
console.log(`Admin pertama siap (${nama}).${email ? ' Masuk dengan Google memakai ADMIN_EMAIL.' : ''}${token ? ' Tautan: <alamat>/#t=<ADMIN_TOKEN>.' : ''}`)
