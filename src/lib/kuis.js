// Kuis harian (design decision 7). Fungsi murni: tanggal lokal yang sama dan data yang sama selalu memberi kuis yang sama,
// jadi semua peserta di tanggal itu mengerjakan kuis yang sama dan hasilnya bisa diuji.
// Hanya ayat yang diberikan pemanggil yang dipakai; pemanggil (repo) hanya memberi ayat yang sudah diperiksa.
import { cariPola, cocok, istilah, opsiFitur, POLA } from './tata-bahasa.js';

export const JUMLAH_SOAL = 5;
const POLA_MAKS = 2; // soal pola per kuis (dua bila ada kata kedua yang cocok)
const OPSI_MAKS = 4;

// Pengacak tetap dari teks (FNV-1a lalu mulberry32).
function pengacak(benih) {
  let h = 2166136261;
  for (const c of benih) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const kocok = (daftar, acak) => {
  const a = [...daftar];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const kunci = (v) => `${v.surah}:${v.ayat}`;
const punya = (p) => (v) => v.kata.some((k) => cocok(k, p));
// Dua kata yang sama (lema yang sama) tidak ditanyakan dua kali dalam satu kuis.
const kunciKata = ({ k }) => k.morf.lemma ?? k.teks;

const pertanyaan = (v, k, ekstra) => ({
  surah: v.surah, ayat: v.ayat, target: k.no, kata: v.kata.map(({ no, teks }) => ({ no, teks })), ...ekstra,
});

const TANYA_POLA = {
  kasus: "Apa i'rab kata yang disorot?",
  aspek: "Kata yang disorot termasuk fi'il apa?",
  bentuk: "Fi'il yang disorot berada di bentuk (wazan) yang mana?",
  jumlah: 'Kata yang disorot mufrad, mutsanna, atau jamak?',
  gender: 'Kata yang disorot mudzakkar atau muannats?',
  mood: "Fi'il mudhari' yang disorot dalam keadaan apa?",
  jenis: 'Kata yang disorot termasuk jenis apa?',
};

function soalPola(v, k, p, acak) {
  const benar = k.morf[p.fitur];
  // Jenis kata: pilihan hanya dari kelompok yang sama (isim atau huruf), supaya tidak ada pilihan yang jelas salah.
  let nilai = p.fitur === 'jenis'
    ? POLA.filter((x) => x.fitur === 'jenis' && x.grup === p.grup).map((x) => x.nilai)
    : opsiFitur(p.fitur).map((o) => o.nilai);
  if (nilai.length > OPSI_MAKS) {
    const lain = kocok(nilai.filter((n) => n !== benar), acak).slice(0, OPSI_MAKS - 1);
    nilai = nilai.filter((n) => n === benar || lain.includes(n)); // tetap urutan tabel
  }
  return pertanyaan(v, k, {
    jenis: 'pola', pola: p.id, tanya: TANYA_POLA[p.fitur],
    opsi: nilai.map((n) => ({ id: n, teks: istilah(p.fitur, n) })), benar,
  });
}

function soalArti(v, k, bank, acak) {
  const arti = k.arti.trim();
  const lain = [...new Set(bank
    .filter(({ k: x }) => x.arti.trim() && x.arti.trim() !== arti && (x.morf.lemma === undefined || x.morf.lemma !== k.morf.lemma))
    .map(({ k: x }) => x.arti.trim()))];
  if (!lain.length) return null; // tidak ada pengecoh: kata ini tidak bisa ditanyakan
  const opsi = kocok([arti, ...kocok(lain, acak).slice(0, OPSI_MAKS - 1)], acak);
  return pertanyaan(v, k, { jenis: 'arti', tanya: 'Apa arti kata yang disorot?', opsi: opsi.map((t) => ({ id: t, teks: t })), benar: arti });
}

// tanggal: 'YYYY-MM-DD' lokal. Masukan (semua ayat berbentuk { surah, ayat, kata } dengan arti yang berlaku):
//   pola, polaLalu: id pola minggu ini / minggu lalu (atau null)
//   pilihan: ayat pilihan ustadz minggu ini
//   semua: seluruh ayat yang sudah diperiksa, urut mushaf
// Urutan sumber ayat: pilihan ustadz -> ayat berpola minggu ini -> ayat berpola minggu lalu -> semua ayat diperiksa.
// Mengembalikan { urutPola, utama }: pola yang dikenal (minggu ini dulu) dan ayat sumber utama dalam urutannya.
export function sumberUtama({ pola = null, polaLalu = null, pilihan = [], semua = [] }) {
  const urutPola = [pola, polaLalu].filter((p) => p && cariPola(p)).map(cariPola);
  const utama = pilihan.length ? pilihan : urutPola.map((p) => semua.filter(punya(p))).find((l) => l.length) ?? semua;
  return { urutPola, utama };
}

// Bila sumber utama terlalu sedikit untuk lima soal, ayat diperiksa lain melengkapi (sumber utama tetap didahulukan).
// Mengembalikan daftar soal, atau null bila lima soal tidak bisa dibuat ("belum siap").
export function buatKuis(tanggal, bahan) {
  const { semua = [] } = bahan;
  if (!semua.length) return null;
  const acak = pengacak(tanggal);
  const { urutPola, utama } = sumberUtama(bahan);
  const ada = new Set(utama.map(kunci));
  const sisa = semua.filter((v) => !ada.has(kunci(v)));
  const kata = (ayat) => kocok(ayat.flatMap((v) => v.kata.map((k) => ({ v, k }))), acak);
  const urutan = [...kata(utama), ...kata(sisa)]; // kata dari sumber utama lebih dulu
  const bank = semua.flatMap((v) => v.kata.map((k) => ({ v, k })));

  // Pola soal: pola minggu ini, lalu minggu lalu, yang punya kata di ayat; bila tidak ada, satu pola yang punya kata cocok.
  const punyaKata = (p) => urutan.some(({ k }) => cocok(k, p));
  const p = urutPola.find(punyaKata) ?? kocok(POLA.filter(punyaKata), acak)[0];
  if (!p) return null;

  const dipakai = new Set();
  const dari = (w) => dipakai.add(kunciKata(w));
  const soalPolaDaftar = [];
  for (const w of urutan) {
    if (soalPolaDaftar.length >= POLA_MAKS) break;
    if (dipakai.has(kunciKata(w)) || !cocok(w.k, p)) continue;
    dari(w);
    soalPolaDaftar.push(soalPola(w.v, w.k, p, acak));
  }
  const soalArtiDaftar = [];
  for (const w of urutan) {
    if (soalArtiDaftar.length >= JUMLAH_SOAL - soalPolaDaftar.length) break;
    if (dipakai.has(kunciKata(w)) || !w.k.arti.trim()) continue;
    const s = soalArti(w.v, w.k, bank, acak);
    if (s) { dari(w); soalArtiDaftar.push(s); }
  }
  const semuaSoal = [...soalArtiDaftar, ...soalPolaDaftar];
  return semuaSoal.length === JUMLAH_SOAL ? semuaSoal : null;
}
