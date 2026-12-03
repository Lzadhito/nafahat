// Aturan akses dari openspec/specs/access-control dan time-zones.
// Fungsi murni. Repo lokal memakainya; supabase/rls.sql harus mencerminkan aturan yang sama.

const HARI_MS = 86_400_000;

// Nomor minggu (Senin sebagai awal minggu) dari tanggal 'YYYY-MM-DD'.
export function mingguKe(tanggal) {
  const hari = Date.parse(tanggal + 'T00:00:00Z') / HARI_MS;
  return Math.floor((hari - 4) / 7); // 1970-01-01 hari Kamis, Senin = hari ke-4
}

// Geser tanggal 'YYYY-MM-DD' sebanyak n hari (boleh negatif). Hanya kalender, tanpa zona waktu.
export function tambahHari(tanggal, n) {
  return new Date(Date.parse(tanggal + 'T00:00:00Z') + n * HARI_MS).toISOString().slice(0, 10);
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

// Boleh mendengar setoran, koreksi, atau ta'bir milik `pemilik`? Hanya pemilik dan ustadz.
export function bolehDengar(lihat, pemilik) {
  return lihat.peran.includes('ustadz') || lihat.id === pemilik.id;
}

// Peran hari ini ('A'/'B'): bergantian tiap hari, sama untuk semua peserta.
export function peranHari(tanggal) {
  return Math.floor(Date.parse(tanggal + 'T00:00:00Z') / HARI_MS) % 2 ? 'B' : 'A';
}
