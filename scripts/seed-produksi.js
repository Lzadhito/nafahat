// Seed produksi: dijalankan pemilik SEKALI pada database produksi yang masih kosong.
//   node --env-file=.env scripts/seed-produksi.js
// Butuh di .env (git-ignored): DATABASE_URL_PRODUKSI (string koneksi Postgres Supabase; SSL wajib kecuali ada sslmode= di string) dan APP_URL (alamat aplikasi, untuk tautan).
// Roster asli (nama, gender, zona) dibaca dari berkas pribadi, bukan dari repo: ROSTER_PATH, default output/roster.json.
// Tidak pernah memakai src/lib/seed.js (data dummy). Pustaka hiwar tidak dimuat di sini; admin memuatnya lewat layar Atur.
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const JAM_PENGINGAT = '05:00';
const UKURAN_POTONGAN = 8; // baris per hari = 4 pasang

export class SeedDitolak extends Error {}
const tolak = (pesan) => { throw new SeedDitolak(pesan); };

// Roster: [{ nama, peran: ['peserta'|'admin'|'ustadz'], gender?: 'ikhwan'|'akhwat', zona }]
export function periksaRoster(roster) {
  if (!Array.isArray(roster) || roster.length !== 8) tolak('Roster harus berisi tepat 8 orang');
  const nama = new Set();
  roster.forEach((o, i) => {
    const n = `Orang ${i + 1}`;
    if (!String(o?.nama ?? '').trim()) tolak(`${n}: nama wajib diisi`);
    if (nama.has(o.nama.trim())) tolak(`${n}: nama ganda (${o.nama})`);
    nama.add(o.nama.trim());
    if (!Array.isArray(o.peran) || !o.peran.length || o.peran.some((x) => !['peserta', 'admin', 'ustadz'].includes(x))) tolak(`${o.nama}: peran tidak valid`);
    const ustadz = o.peran.includes('ustadz');
    if (ustadz && o.peran.length !== 1) tolak(`${o.nama}: ustadz tidak boleh merangkap peran lain`);
    if (o.peran.includes('admin') && !o.peran.includes('peserta')) tolak(`${o.nama}: admin harus juga peserta`);
    if (ustadz && o.gender != null) tolak(`${o.nama}: ustadz tidak punya gender`);
    if (!ustadz && !['ikhwan', 'akhwat'].includes(o.gender)) tolak(`${o.nama}: pilih ikhwan atau akhwat`);
    try { new Intl.DateTimeFormat('en', { timeZone: o.zona }); } catch { tolak(`${o.nama}: zona waktu tidak valid`); }
  });
  const hitung = (f) => roster.filter(f).length;
  if (hitung((o) => o.peran.includes('ustadz')) !== 1) tolak('Harus ada tepat 1 ustadz');
  if (hitung((o) => o.peran.includes('admin')) !== 1) tolak('Harus ada tepat 1 admin');
  if (hitung((o) => o.peran.includes('peserta')) !== 7) tolak('Harus ada tepat 7 peserta');
  return roster.map((o) => ({ nama: o.nama.trim(), peran: o.peran, gender: o.gender ?? null, zona: o.zona }));
}

export const buatToken = () => randomBytes(16).toString('hex'); // 128 bit acak
export const hashToken = (t) => createHash('sha256').update(t).digest('hex');

// `klien` = klien pg tersambung (query(sql, params)). Semua atau tidak sama sekali. Mengembalikan tautan mentah, yang hanya ada di memori.
export async function jalankan(roster, klien, urlDasar) {
  const orang = periksaRoster(roster);
  const tautan = [];
  await klien.query('begin');
  try {
    await klien.query('lock table orang in exclusive mode');
    const { rows } = await klien.query('select count(*)::int as n from orang');
    if (rows[0].n > 0) tolak('Tabel orang sudah berisi; seed tidak dijalankan lagi (tautan yang sudah dibagikan akan tidak berlaku)');
    for (const o of orang) {
      const token = buatToken();
      await klien.query(
        'insert into orang (nama, peran, gender, zona, jam_pengingat, token_hash) values ($1, $2, $3, $4, $5, $6)',
        [o.nama, o.peran, o.gender, o.zona, o.peran.includes('peserta') ? JAM_PENGINGAT : null, hashToken(token)],
      );
      tautan.push({ nama: o.nama, tautan: `${urlDasar}/?t=${token}` });
    }
    await klien.query('insert into pengaturan (ukuran_potongan) values ($1)', [UKURAN_POTONGAN]);
    await klien.query('commit');
  } catch (e) {
    await klien.query('rollback');
    throw e;
  }
  return tautan;
}

async function utama() {
  const { DATABASE_URL_PRODUKSI: url, APP_URL: app, ROSTER_PATH: jalur = 'output/roster.json' } = process.env;
  if (!url || !app) tolak('Isi DATABASE_URL_PRODUKSI dan APP_URL di .env dulu');
  let roster;
  try { roster = JSON.parse(readFileSync(jalur, 'utf8')); } catch { tolak(`Berkas roster tidak bisa dibaca: ${jalur}`); }
  periksaRoster(roster); // gagal sebelum menyambung ke database
  const { default: pg } = await import('pg');
  const klien = new pg.Client({ connectionString: url, ssl: /sslmode=/.test(url) ? undefined : { rejectUnauthorized: false } });
  await klien.connect();
  try {
    const hasil = await jalankan(roster, klien, app.replace(/\/$/, ''));
    console.log('Seed selesai. Simpan tautan ini sekarang (tidak akan ditampilkan lagi), bagikan secara pribadi:\n');
    for (const { nama, tautan } of hasil) console.log(`${nama}\n  ${tautan}`);
  } finally {
    await klien.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  utama().catch((e) => {
    console.error(e instanceof SeedDitolak ? `Ditolak: ${e.message}` : e);
    process.exit(1);
  });
}
