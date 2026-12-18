#!/usr/bin/env node
// Mengisi database LOKAL dengan data contoh supaya setiap layar punya isi untuk demo.
// Tidak pernah menyentuh database Cloudflare: semua perintah wrangler memakai --local, dan --remote ditolak.
//
// Pemakaian: pnpm isi-demo [--ulang] [--turath] [--alamat http://localhost:8787] [--port 8787]
//   --ulang    hapus database lokal lebih dulu (wajib bila database lokal sudah berisi orang)
//   --turath   tambahkan hlm. cetak 62–63 Al-Wasithiyyah dari turath.io (buku 22665) lewat jalur impor biasa
//   --alamat   alamat yang dipakai di tautan pribadi yang dicetak (bawaan http://localhost:8787)
//
// ATURAN TEKS: skrip ini tidak menulis teks matn, ayat, atau harakat dari ingatan.
//  - Kalimat matn di "Kitab Contoh" adalah teks PENGGANTI yang jelas bukan bahasa: huruf yang diulang (ببب تتت ثثث).
//  - Kutipan ayat diambil dari berkas Tanzil simple (paket ar.tanzil.quran-simple.txt), lapis berharakatnya
//    diisi oleh pencocokan aplikasi sendiri, persis seperti impor biasa.
//  - Harakat yang dipakai untuk alur "usulan peserta" dan "isian admin" hanya fathah di atas huruf pengganti.
//  - Teks asli hanya masuk lewat --turath, yang mengambil halaman dari turath.io dengan pembaca yang sama dengan
//    layar Admin > Matn.
import { execFileSync, spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { Mp3Encoder } from '@breezystack/lamejs'
import { pecahKata } from '../src/lib/matn/kunci.js'
import { buatMushaf } from '../src/lib/matn/mushaf.js'
import { jatuhTempoBaru, tingkatBerikut, ATURAN } from '../src/lib/latihan.js'
import { batasBawaan, kamisPekan, tambahHari, tanggalLokal, ZONA_WIB } from '../src/lib/waktu.js'

const akar = resolve(dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(akar)

// ---- Pengaman: hanya lokal
const DILARANG = ['--remote', '-r', '--env', '-e', '--preview']
const dilarang = process.argv.slice(2).find((a) => DILARANG.includes(a.split('=')[0]))
if (dilarang) {
  console.error(`Berhenti: ${dilarang} tidak diizinkan. Skrip data contoh hanya mengisi database LOKAL (.wrangler/state).`)
  process.exit(1)
}
const { values: o } = parseArgs({
  options: {
    ulang: { type: 'boolean', default: false },
    turath: { type: 'boolean', default: false },
    alamat: { type: 'string', default: 'http://localhost:8787' },
    port: { type: 'string', default: '8787' },
  },
})

const tidur = (ms) => new Promise((r) => setTimeout(r, ms))
const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const angkaArab = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])
const idAcak = (awalan) => awalan + randomBytes(9).toString('hex')
const q = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`)
/** Instan UTC untuk tanggal + jam lokal pada zona IANA mana pun. */
function instanLokal(tanggal, jam, zona) {
  const tebak = Date.parse(`${tanggal}T${jam}:00Z`)
  const lokal = Date.parse(new Date(tebak).toLocaleString('sv-SE', { timeZone: zona }).replace(' ', 'T') + 'Z')
  return new Date(tebak - (lokal - tebak)).toISOString()
}
const ENV = { ...process.env, WRANGLER_SEND_METRICS: 'false' }

// Acak berbenih: hasil sama setiap kali dijalankan (kecuali waktu dan token).
let benih = 20261218
const acak = () => ((benih = (benih * 1103515245 + 12345) % 2147483648) / 2147483648)

/** wrangler d1 khusus lokal. --local selalu ditulis di sini, tidak pernah dari argumen. */
function d1(perintah, db, ...args) {
  return execFileSync('pnpm', ['wrangler', 'd1', ...perintah.split(' '), db, ...args, '--local'], { stdio: 'pipe', env: ENV }).toString()
}
const d1Json = (sql) => JSON.parse(execFileSync('pnpm', ['--silent', 'wrangler', 'd1', 'execute', 'nafahat-utama', '--local', '--json', '--command', sql], { stdio: 'pipe', env: ENV }).toString())

// ---- 1. Database lokal
if (o.ulang) {
  rmSync('.wrangler/state/v3/d1', { recursive: true, force: true })
  console.log('Database lokal dihapus (.wrangler/state/v3/d1).')
}
d1('migrations apply', 'nafahat-utama')
d1('migrations apply', 'nafahat-audio')
const sudahAda = d1Json('SELECT COUNT(*) AS n FROM orang')[0].results[0].n
if (sudahAda > 0) {
  console.error(`Berhenti: database lokal sudah berisi ${sudahAda} orang. Jalankan dengan --ulang untuk menghapus dan mengisi ulang.`)
  process.exit(1)
}
if (!existsSync('dist/index.html')) { console.log('Membangun aplikasi (dist/ belum ada)…'); execFileSync('pnpm', ['build'], { stdio: 'inherit', env: ENV }) }

// Admin pertama: sama seperti buat-admin.mjs, tetapi ke database lokal.
const ADMIN = { id: idAcak('o'), nama: 'Admin Contoh', token: randomBytes(24).toString('base64url') }
d1('execute', 'nafahat-utama', '--command', `INSERT INTO orang (id, nama, peran, zona) VALUES (${q(ADMIN.id)}, ${q(ADMIN.nama)}, 'admin', 'Asia/Jakarta'); INSERT INTO tautan (sha256, orang_id) VALUES (${q(sha256(ADMIN.token))}, ${q(ADMIN.id)});`)

// ---- 2. Server lokal
const BASIS = `http://localhost:${o.port}`
console.log(`Menjalankan wrangler dev --local di ${BASIS}…`)
const server = spawn('pnpm', ['wrangler', 'dev', '--local', '--port', o.port, '--test-scheduled'], { stdio: 'ignore', env: ENV, detached: true })
const hentikan = () => { try { process.kill(-server.pid, 'SIGTERM') } catch {} }
process.on('exit', hentikan)
process.on('SIGINT', () => { hentikan(); process.exit(130) })
let hidup = false
for (let i = 0; i < 120 && !hidup; i++) { try { hidup = (await fetch(`${BASIS}/api/sehat`)).ok } catch {} if (!hidup) await tidur(500) }
if (!hidup) { console.error(`Berhenti: wrangler dev tidak menjawab di ${BASIS}. Port ${o.port} mungkin terpakai; pakai --port.`); process.exit(1) }

async function panggil(sesi, jalur, init = {}) {
  const r = await fetch(BASIS + jalur, { ...init, headers: { 'content-type': 'application/json', ...(sesi ? { authorization: `Bearer ${sesi}` } : {}), ...init.headers }, body: init.body == null || init.body instanceof Uint8Array ? init.body : JSON.stringify(init.body) })
  const t = await r.text()
  let j; try { j = JSON.parse(t) } catch { j = t }
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${jalur} -> ${r.status} ${t}`)
  return j
}
const masuk = async (token) => (await panggil(null, '/api/masuk', { method: 'POST', body: { token } })).sesi
const sebagai = (sesi) => (jalur, init) => panggil(sesi, jalur, init)

try {
  const admin = sebagai(await masuk(ADMIN.token))

  // ---- 3. Orang
  const DAFTAR = [
    { kunci: 'ustadz', nama: 'Ustadz Contoh', peran: ['ustadz'], zona: 'Asia/Jakarta', jam: '07:00' },
    { kunci: 'ahmad', nama: 'Ahmad (contoh)', peran: ['peserta'], zona: 'Asia/Jakarta', jam: '06:00', wa: '6281200000001' },
    { kunci: 'fatimah', nama: 'Fatimah (contoh)', peran: ['peserta'], zona: 'Asia/Jakarta', jam: '18:00', wa: '6281200000002' },
    { kunci: 'yusuf', nama: 'Yusuf (contoh)', peran: ['peserta'], zona: 'Asia/Jakarta', jam: '06:00', wa: '6281200000003' },
    { kunci: 'maryam', nama: 'Maryam (contoh)', peran: ['peserta'], zona: 'Asia/Makassar', jam: '20:00', wa: '6281200000004' },
    { kunci: 'hasan', nama: 'Hasan (contoh)', peran: ['peserta'], zona: 'Europe/Berlin', jam: '06:00', wa: '4915100000005' },
  ]
  const orang = {}
  for (const d of DAFTAR) {
    const { id, tautan } = await admin('/api/admin/orang', { method: 'POST', body: { nama: d.nama, peran: d.peran, zona: d.zona, wa: d.wa } })
    const sesi = await masuk(tautan)
    await panggil(sesi, '/api/saya/pengaturan', { method: 'PATCH', body: { jam_ingat: d.jam } })
    orang[d.kunci] = { ...d, id, tautan, api: sebagai(sesi) }
  }
  const ustadz = orang.ustadz.api
  const PESERTA = ['ahmad', 'fatimah', 'yusuf', 'maryam', 'hasan']
  console.log(`✓ ${DAFTAR.length + 1} orang`)

  // ---- 4. Kitab contoh dengan teks pengganti + ayat dari Tanzil
  const require = createRequire(import.meta.url)
  const tanzil = require('ar.tanzil.quran-simple.txt/content.json')
  const { jumlahAyat } = JSON.parse(readFileSync('data/quran/jumlah-ayat.json', 'utf8'))
  const mushaf = buatMushaf(tanzil, jumlahAyat)
  const namaSurah = Object.entries(JSON.parse(readFileSync('data/matn/nama-surah.json', 'utf8'))).filter(([k]) => !k.startsWith('_'))
  // Ayat pendek (4–8 kata) dari surah yang namanya dikenal pembaca rujukan; dua dari tiap surah.
  const pilihanAyat = []
  for (const [nama, s] of namaSurah) {
    let n = 0
    for (let a = 1; a <= jumlahAyat[s - 1] && n < 2; a++) {
      const k = pecahKata(mushaf.ayat(s, a)).length
      if (k >= 4 && k <= 8) { pilihanAyat.push({ nama, s, a }); n++ }
    }
  }
  const HURUF = 'بتثجحخدذرزسشصضطظعغفقكلمنهوي'
  let hurufKe = 0
  /** Kalimat pengganti: n "kata" yang masing-masing satu huruf diulang tiga kali. Jelas bukan matn. */
  const pengganti = (n) => Array.from({ length: n }, () => HURUF[hurufKe++ % HURUF.length].repeat(3)).join(' ')
  let ayatKe = 0
  function htmlHalamanContoh(cetak, nomorAwal) {
    let isi = `<div class="page-no">${angkaArab(cetak)}</div><span data-type=title>[${pengganti(2)}]</span><br>`
    for (let i = 0; i < 3; i++) {
      const ay = pilihanAyat[ayatKe++ % pilihanAyat.length]
      isi += `${angkaArab(nomorAwal + i)}- ${pengganti(5 + (i % 3))} ﴿${mushaf.ayat(ay.s, ay.a)}﴾ <span class=ayah-tag>[${ay.nama}: ${angkaArab(ay.a)}]</span> ${pengganti(3)}.<br>`
    }
    return `<article class="paper">${isi}</article>`
  }
  const { id: kitabContoh } = await admin('/api/matn/kitab', { method: 'POST', body: { judul: 'Kitab Contoh (teks pengganti, bukan matn)', muhaqqiq: 'Data demo', sumber: 'contoh' } })
  const halaman = []
  for (let h = 1; h <= 5; h++) {
    const r = await admin('/api/matn/halaman', { method: 'POST', body: { kitab_id: kitabContoh, halaman_web: [h], html: [htmlHalamanContoh(h, (h - 1) * 3 + 1)], cetak_awal: h, cetak_akhir: h } })
    if (h <= 4) await admin(`/api/matn/halaman/${r.id}/siap`, { method: 'POST' })
    halaman.push({ id: r.id, label: r.label, ringkas: r.ringkas })
  }
  console.log(`✓ Kitab Contoh: 4 halaman siap + 1 draf (kata ayat terisi dari Tanzil: ${halaman.map((h) => h.ringkas.terisi).join(', ')})`)

  // Isian harakat admin pada kata pengganti (hlm. 4) -> menunggu persetujuan ustadz.
  const fathah = (kata) => [...kata].map((c) => c + '\u064E').join('')
  {
    const det = await admin(`/api/matn/halaman/${halaman[3].id}`)
    const kata = det.butir.flatMap((b) => b.bagian).filter((g) => g.jenis === 'kalimat').flatMap((g) => g.kata).slice(0, 2)
    for (const k of kata) await admin(`/api/matn/kata/${k.id}`, { method: 'PUT', body: { berharakat: fathah(k.gundul) } })
  }

  let halamanTurath = null
  if (o.turath) {
    const cache = 'data/matn/cache'
    mkdirSync(cache, { recursive: true })
    const html = []
    for (const p of [9, 10]) {
      const berkas = join(cache, `22665-${p}.html`)
      if (!existsSync(berkas)) {
        const res = await fetch(`https://turath.io/book/22665?page=${p}`)
        if (!res.ok) throw new Error(`turath.io menjawab ${res.status} untuk halaman ${p}`)
        writeFileSync(berkas, await res.text())
      }
      html.push(readFileSync(berkas, 'utf8'))
    }
    const { id: kitab } = await admin('/api/matn/kitab', { method: 'POST', body: { judul: "Al-'Aqidah Al-Wasithiyyah", muhaqqiq: 'Asyraf', turath_buku: '22665' } })
    const r = await admin('/api/matn/halaman', { method: 'POST', body: { kitab_id: kitab, halaman_web: [9, 10], html } })
    await admin(`/api/matn/halaman/${r.id}/siap`, { method: 'POST' })
    halamanTurath = r.id
    console.log(`✓ Al-Wasithiyyah ${r.label} dari turath.io (${r.ringkas.terisi} kata ayat terisi, ${r.ringkas.kosong} kosong)`)
  }

  // ---- 5. Audio contoh (nada sintetis, bukan suara manusia)
  function mp3Contoh(detik, nada) {
    const rate = 24000, n = rate * detik
    const enc = new Mp3Encoder(1, rate, 48)
    const pcm = new Int16Array(n)
    for (let i = 0; i < n; i++) {
      const t = i / rate
      const suku = (t * 3.2) % 1 // ±3 "suku kata" per detik dengan jeda tiap 4 detik
      const amp = (t % 4) > 3.4 ? 0 : Math.sin(Math.PI * suku) ** 2
      const f = nada * (1 + 0.08 * Math.sin(t * 1.7))
      pcm[i] = Math.round(9000 * amp * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)))
    }
    const bagian = []
    for (let o = 0; o < n; o += 1152) { const b = enc.encodeBuffer(pcm.subarray(o, o + 1152)); if (b.length) bagian.push(Buffer.from(b)) }
    bagian.push(Buffer.from(enc.flush()))
    return { bytes: new Uint8Array(Buffer.concat(bagian)), durasiMs: detik * 1000 }
  }
  const AUDIO = { setoran: [mp3Contoh(62, 180), mp3Contoh(75, 210), mp3Contoh(54, 160)], penjelasan: mp3Contoh(9, 140), catatan: mp3Contoh(14, 140) }
  const POTONGAN = 512 * 1024
  async function unggah(api, jenis, audio) {
    const id = idAcak('r')
    await api(`/api/rekaman/${id}`, { method: 'PUT', body: { cara: 'B', jenis, info: { sumber: 'data contoh' } } })
    const sidik = []
    for (let n = 0, o = 0; o < audio.bytes.length; n++, o += POTONGAN) {
      const isi = audio.bytes.subarray(o, o + POTONGAN)
      sidik.push(sha256(isi))
      await api(`/api/rekaman/${id}/bagian/0/potongan/${n}`, { method: 'PUT', body: isi, headers: { 'content-type': 'application/octet-stream', 'x-sha256': sidik[n] } })
    }
    await api(`/api/rekaman/${id}/selesai`, { method: 'POST', body: { bagian: [{ format: 'audio/mpeg', jumlah: sidik.length, ukuran: audio.bytes.length, sha256: sha256(audio.bytes), sidik, durasiMs: audio.durasiMs }] } })
    return id
  }

  // ---- 6. Pekan, penugasan, setoran, koreksi
  const W0 = kamisPekan(tanggalLokal(Date.now(), ZONA_WIB))
  const pekan = [tambahHari(W0, -21), tambahHari(W0, -14), tambahHari(W0, -7), W0]
  const WIB = (tanggal, jam) => new Date(Date.parse(`${tanggal}T${jam}:00+07:00`)).toISOString()
  const sql = [] // penyesuaian waktu (mundur ke masa lalu) setelah alur API selesai
  const KATEGORI = ['irab', 'sukun-berlebih', 'sharaf-wazan', 'sharaf-jenis', 'makna', 'huruf', 'lain']
  const kartuPeserta = Object.fromEntries(PESERTA.map((p) => [p, []])) // {id, tersedia: tanggal}

  /** Ustadz mengoreksi satu setoran: beberapa kartu pada kata ayat (berharakat), satu pada kata pengganti. */
  async function koreksi(setoranId, { jumlah, kirim, pengganti: pakaiPengganti = true, suara = false, catatan = false }) {
    const { id } = await ustadz(`/api/setoran/${setoranId}/koreksi/mulai`, { method: 'POST' })
    const det = await ustadz(`/api/koreksi/${id}`)
    const durasi = det.rekaman.bagian[0]?.durasiMs ?? 60000
    const kutipan = det.butir.flatMap((b) => b.bagian).filter((g) => g.jenis === 'kutipan').flatMap((g) => g.kata).filter((k) => k.berharakat)
    const kalimat = det.butir.flatMap((b) => b.bagian).filter((g) => g.jenis === 'kalimat').flatMap((g) => g.kata).filter((k) => !k.berharakat)
    const pilih = []
    for (let i = 0; i < jumlah; i++) pilih.push(kutipan[Math.floor(acak() * kutipan.length)])
    if (pakaiPengganti && kalimat.length) pilih.push(kalimat[Math.floor(acak() * kalimat.length)])
    const kartu = []
    for (const [i, k] of [...new Set(pilih)].entries()) {
      const waktu = Math.round(((i + 1) / (pilih.length + 1)) * durasi) + 5000
      const { kartu: c, baru } = await ustadz(`/api/koreksi/${id}/kartu`, { method: 'POST', body: { kata_id: k.id, waktu_ms: waktu } })
      if (!baru) continue
      const ubah = { kategori: acak() < 0.85 ? KATEGORI[Math.floor(acak() * KATEGORI.length)] : null }
      if (i === 0) ubah.teks = 'Penjelasan contoh: perhatikan harakat akhir kata ini.'
      if (i === 1) ubah.dibaca = '(contoh) dibaca dengan harakat lain'
      if (i === 0 && suara) ubah.suara_id = await unggah(ustadz, 'penjelasan', AUDIO.penjelasan)
      await ustadz(`/api/kartu/${c.id}`, { method: 'PATCH', body: ubah })
      kartu.push({ id: c.id, status: c.bentuk_status, kata: k })
    }
    const catatanUbah = { catatan_teks: 'Catatan contoh dari ustadz: bacaan sudah lancar, ulangi bagian yang ditandai.' }
    if (catatan) catatanUbah.catatan_rekaman_id = await unggah(ustadz, 'catatan', AUDIO.catatan)
    await ustadz(`/api/koreksi/${id}`, { method: 'PUT', body: catatanUbah })
    if (kirim) await ustadz(`/api/koreksi/${id}/kirim`, { method: 'POST' })
    return { id, kartu }
  }

  const ringkasan = []
  for (const [wi, w] of pekan.entries()) {
    const kini = wi === 3
    const halUntuk = (pi) => (kini && halamanTurath && pi < 2 ? halamanTurath : halaman[(pi + wi) % 4].id)
    const { penugasan } = await ustadz('/api/penugasan', { method: 'PUT', body: { pekan: w, penugasan: PESERTA.map((p, pi) => ({ orang_id: orang[p].id, halaman_id: halUntuk(pi) })) } })
    const batas = batasBawaan(w)
    for (const [pi, p] of PESERTA.entries()) {
      const tugas = penugasan.find((t) => t.orang_id === orang[p].id)
      sql.push(`UPDATE penugasan SET dibuat = ${q(WIB(w, '08:00'))} WHERE id = ${q(tugas.id)}`)
      sql.push(`UPDATE pesan SET dibuat = ${q(WIB(w, '08:00'))}${kini ? '' : `, terkirim = ${q(WIB(w, '08:30'))}`} WHERE kunci = ${q('penugasan:' + tugas.id)}`)
      // Pekan ini: Ahmad belum setor, Fatimah menunggu, Yusuf sedang dikoreksi, Maryam dikoreksi (belum dibuka), Hasan sudah dibuka.
      if (kini && p === 'ahmad') continue
      const rek = await unggah(orang[p].api, 'setoran', AUDIO.setoran[(pi + wi) % 3])
      const { id: setoranId } = await orang[p].api('/api/setoran', { method: 'POST', body: { penugasan_id: tugas.id, rekaman_id: rek } })
      const telat = !kini && p === 'maryam' && wi === 1
      const dikirim = kini ? null : telat ? new Date(Date.parse(batas) + 9 * 3600_000).toISOString() : WIB(w, `${String(12 + pi * 2).padStart(2, '0')}:15`)
      if (dikirim) {
        sql.push(`UPDATE setoran SET dikirim = ${q(dikirim)}, telat = ${telat ? 1 : 0} WHERE id = ${q(setoranId)}`)
        sql.push(`UPDATE rekaman SET dibuat = ${q(dikirim)}, selesai = ${q(dikirim)} WHERE id = ${q(rek)}`)
      }
      if (kini && p === 'fatimah') continue
      const k = await koreksi(setoranId, { jumlah: 2 + (pi % 3), kirim: !(kini && p === 'yusuf'), pengganti: !(kini && halamanTurath && pi < 2), suara: pi % 2 === 0, catatan: p === 'hasan' })
      if (!kini) {
        const tKoreksi = new Date(Date.parse(dikirim) + (20 + pi * 3) * 3600_000)
        const tBuka = new Date(tKoreksi.getTime() + (p === 'yusuf' ? 70 : 3 + pi) * 3600_000)
        sql.push(`UPDATE koreksi SET dibuat = ${q(tKoreksi.toISOString())}, dikirim = ${q(tKoreksi.toISOString())}, detik_aktif = ${240 + Math.floor(acak() * 420)} WHERE id = ${q(k.id)}`)
        sql.push(`UPDATE setoran SET mulai_koreksi = ${q(tKoreksi.toISOString())} WHERE id = ${q(setoranId)}`)
        sql.push(`UPDATE kartu SET dibuat = ${q(tKoreksi.toISOString())} WHERE koreksi_id = ${q(k.id)}`)
        sql.push(`UPDATE pesan SET dibuat = ${q(tKoreksi.toISOString())}, terkirim = ${q(tKoreksi.toISOString())} WHERE kunci = ${q('koreksi:' + k.id)}`)
        sql.push(`UPDATE koreksi SET dibuka = ${q(tBuka.toISOString())} WHERE id = ${q(k.id)}`)
        await orang[p].api(`/api/koreksi/${k.id}/dibuka`, { method: 'POST' })
        for (const c of k.kartu) kartuPeserta[p].push({ ...c, tersedia: tanggalLokal(tBuka, orang[p].zona) })
      } else {
        sql.push(`UPDATE koreksi SET detik_aktif = ${180 + Math.floor(acak() * 300)} WHERE id = ${q(k.id)}`)
        if (p === 'hasan') await orang[p].api(`/api/koreksi/${k.id}/dibuka`, { method: 'POST' })
        for (const c of k.kartu) kartuPeserta[p].push({ ...c, tersedia: null })
      }
    }
    ringkasan.push(w)
  }
  console.log(`✓ Penugasan, setoran, dan koreksi untuk pekan ${pekan.join(', ')}`)

  // Jalur cadangan bentuk benar (kata pengganti tanpa harakat): satu disetujui, satu menunggu ustadz.
  {
    const belum = (p) => kartuPeserta[p].filter((c) => c.status === 'belum' && c.tersedia)
    const setuju = belum('fatimah')[0], tunggu = belum('ahmad')[0]
    if (setuju) {
      await orang.fatimah.api(`/api/kartu/${setuju.id}/usulan`, { method: 'PUT', body: { bentuk: [fathah(setuju.kata.gundul)] } })
      await ustadz(`/api/kartu/${setuju.id}/setujui`, { method: 'POST', body: {} })
      setuju.status = 'lengkap'
    }
    if (tunggu) await orang.ahmad.api(`/api/kartu/${tunggu.id}/usulan`, { method: 'PUT', body: { bentuk: [fathah(tunggu.kata.gundul)] } })
  }

  // ---- 7. Penilaian ustadz untuk pekan lama (pekan ini dibiarkan kosong supaya pertanyaannya tampil)
  const NILAI = ['sama', 'lebih-ringan', 'lebih-ringan']
  pekan.slice(0, 3).forEach((w, i) => sql.push(`INSERT OR REPLACE INTO penilaian (pekan, orang_id, nilai, dibuat) VALUES (${q(w)}, ${q(orang.ustadz.id)}, ${q(NILAI[i])}, ${q(WIB(tambahHari(w, 6), '20:00'))})`))

  // Terapkan penyesuaian waktu sebelum latihan supaya urutan kartu (dibuat) benar.
  const berkasSql = join('.wrangler', 'isi-demo.sql')
  writeFileSync(berkasSql, sql.join(';\n') + ';\n')
  d1('execute', 'nafahat-utama', '--file', berkasSql)
  rmSync(berkasSql)

  // ---- 8. Latihan 6 hari terakhir (lewat API, dengan waktu jawaban di masa lalu)
  const POLA = { ahmad: 0.8, fatimah: 0.9, yusuf: 0.4, maryam: 0.7, hasan: 0.85 } // peluang berlatih per hari
  let jumlahJawaban = 0
  for (const p of PESERTA) {
    const z = orang[p].zona
    const hariIni = tanggalLokal(Date.now(), z)
    const jadwal = new Map() // kartu -> {tingkat, tempo}
    const kartu = kartuPeserta[p].filter((c) => c.status === 'lengkap' && c.tersedia)
    const jawaban = []
    for (let d = -6; d <= -1; d++) {
      const tgl = tambahHari(hariIni, d)
      if (acak() > POLA[p]) continue
      const jatuh = kartu.filter((c) => jadwal.get(c.id)?.tempo <= tgl)
      const baru = kartu.filter((c) => !jadwal.has(c.id) && c.tersedia <= tgl).slice(0, ATURAN.maksBaru)
      const sesi = [...jatuh, ...baru].slice(0, ATURAN.maksSesi)
      sesi.forEach((c, i) => {
        const hasil = acak() < 0.75 ? 'ingat' : 'lupa'
        const tingkat = tingkatBerikut(jadwal.get(c.id)?.tingkat ?? 0, hasil)
        jadwal.set(c.id, { tingkat, tempo: jatuhTempoBaru(tgl, tingkat) })
        jawaban.push({ kunci: idAcak('j'), kartu_id: c.id, hasil, waktu: instanLokal(tgl, `19:${String(10 + i).padStart(2, '0')}`, z) })
      })
    }
    for (let i = 0; i < jawaban.length; i += 50) {
      const r = await orang[p].api('/api/latihan/jawab', { method: 'POST', body: { jawaban: jawaban.slice(i, i + 50) } })
      const gagal = r.hasil.filter((x) => x.galat)
      if (gagal.length) throw new Error(`Jawaban latihan ${p} ditolak: ${JSON.stringify(gagal[0])}`)
    }
    jumlahJawaban += jawaban.length
  }
  console.log(`✓ ${jumlahJawaban} jawaban latihan dalam 6 hari terakhir`)

  // ---- 9. Pengingat: satu putaran cron (hasilnya tergantung jam saat skrip dijalankan)
  await fetch(`${BASIS}/__scheduled?cron=*/15+*+*+*+*`).catch(() => {})
  const pesan = await admin('/api/admin/pesan')
  console.log(`✓ ${pesan.length} pesan pengingat menunggu di Admin > Pesan`)

  // ---- 10. Tautan pribadi
  const ALAMAT = o.alamat.replace(/\/$/, '')
  const baris = [
    `# Tautan pribadi data contoh (database lokal, ${new Date().toISOString()})`,
    `# Rahasia untuk database lokal ini saja. Buka di jendela/perangkat terpisah untuk tiap orang.`,
    '',
    `${ADMIN.nama.padEnd(18)} admin     ${ALAMAT}/#t=${ADMIN.token}`,
    ...DAFTAR.map((d) => `${d.nama.padEnd(18)} ${d.peran.join(',').padEnd(9)} ${ALAMAT}/#t=${orang[d.kunci].tautan}`),
  ]
  writeFileSync('demo-tautan.txt', baris.join('\n') + '\n')
  console.log('\n' + baris.slice(3).join('\n'))
  console.log(`\nTautan juga disimpan di demo-tautan.txt (tidak di-commit).`)
  console.log('Isi pekan ini: Ahmad belum setor · Fatimah menunggu koreksi · Yusuf sedang dikoreksi · Maryam koreksi baru · Hasan sudah membuka.')
  console.log('Lanjutkan dengan: pnpm preview   (lalu buka salah satu tautan di atas)')
} catch (e) {
  console.error('\nGagal mengisi data contoh:', e.message)
  process.exitCode = 1
} finally {
  hentikan()
}
