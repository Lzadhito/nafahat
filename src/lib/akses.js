// Aturan akses dari docs/rencana-produk.md ("Aturan visibilitas", "Mitra", "Zona waktu").
// Fungsi murni. Repo lokal memakainya; supabase/rls.sql harus mencerminkan aturan yang sama.

const HARI_MS = 86_400_000;

// Nomor minggu (Senin sebagai awal minggu) dari tanggal 'YYYY-MM-DD'.
export function mingguKe(tanggal) {
  const hari = Date.parse(tanggal + 'T00:00:00Z') / HARI_MS;
  return Math.floor((hari - 4) / 7); // 1970-01-01 hari Kamis, Senin = hari ke-4
}

// Tanggal lokal orang itu, 'YYYY-MM-DD', dalam zona waktunya sendiri.
export function hariLokal(zona, waktu) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(waktu);
}

// Menit sejak tengah malam, dalam zona waktu orang itu.
export function menitLokal(zona, waktu) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(waktu).map((x) => [x.type, x.value]));
  return +p.hour * 60 + +p.minute;
}

// Mitra ikhwan per minggu (metode lingkaran): tiap minggu berbeda, 5 kombinasi sebelum berulang untuk 6 orang.
// Hasilnya Map id -> id mitra.
export function mitraMinggu(ikhwanIds, minggu) {
  const n = ikhwanIds.length;
  if (n % 2) throw new Error('Jumlah ikhwan harus genap');
  const siklus = n - 1;
  const putaran = ((minggu % siklus) + siklus) % siklus;
  const sisa = ikhwanIds.slice(1);
  const urut = [ikhwanIds[0], ...sisa.slice(putaran), ...sisa.slice(0, putaran)];
  const mitra = new Map();
  for (let i = 0; i < n / 2; i++) {
    mitra.set(urut[i], urut[n - 1 - i]);
    mitra.set(urut[n - 1 - i], urut[i]);
  }
  return mitra;
}

// Boleh mendengar setoran, koreksi, atau balasan milik `pemilik`?
// `mitraPemilik` = id mitra minggu itu (null untuk akhwat, karena mitranya ustadz, yang sudah diizinkan).
export function bolehDengar(lihat, pemilik, mitraPemilik) {
  if (lihat.peran.includes('ustadz') || lihat.id === pemilik.id) return true;
  if (pemilik.gender === 'akhwat') return false; // tidak ada pengecualian
  return lihat.id === mitraPemilik;
}

// Peran hari ini ('A'/'B'): bergantian tiap hari; mitra selalu berlawanan (id lebih besar mendapat kebalikan).
export function peranHari(tanggal, id, idMitra = null) {
  const a = Math.floor(Date.parse(tanggal + 'T00:00:00Z') / HARI_MS) % 2 ? 'B' : 'A';
  return idMitra && id > idMitra ? (a === 'A' ? 'B' : 'A') : a;
}
