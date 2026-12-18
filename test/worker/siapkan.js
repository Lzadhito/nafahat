import { applyD1Migrations, env } from 'cloudflare:test'
import { sha256 } from '../../worker/util.js'
await applyD1Migrations(env.UTAMA, env.MIGRASI_UTAMA)
await applyD1Migrations(env.AUDIO, env.MIGRASI_AUDIO)

// Orang contoh. Sesi: "sesi-<id>", tautan: "tautan-<id>".
export const ORANG = [
  { id: 'dito', nama: 'Dito', peran: 'peserta,admin', zona: 'Asia/Jakarta' },
  { id: 'ustadz', nama: 'Ustadz', peran: 'ustadz', zona: 'Asia/Jakarta' },
  { id: 'lain', nama: 'Lain', peran: 'peserta', zona: 'Asia/Jakarta' },
  { id: 'admin', nama: 'Admin Saja', peran: 'admin', zona: 'Asia/Jakarta' },
  { id: 'korea', nama: 'Kim', peran: 'peserta', zona: 'Asia/Seoul' },
]
for (const o of ORANG) {
  await env.UTAMA.prepare('INSERT OR IGNORE INTO orang (id, nama, peran, zona, wa) VALUES (?, ?, ?, ?, ?)').bind(o.id, o.nama, o.peran, o.zona, '6281200000' + o.id.length).run()
  await env.UTAMA.prepare('INSERT OR IGNORE INTO sesi (sha256, orang_id) VALUES (?, ?)').bind(await sha256(`sesi-${o.id}`), o.id).run()
  await env.UTAMA.prepare('INSERT OR IGNORE INTO tautan (sha256, orang_id) VALUES (?, ?)').bind(await sha256(`tautan-${o.id}`), o.id).run()
}
