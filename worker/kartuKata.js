// Kartu Kata (akar + contoh di ayat lain) dan kata bonus. Semua teks dan arti dari data surah terbitan; akar dari indeks.
import { calonBonus, calonContoh, cariAkar } from '../src/lib/mufradat/akar.js'
import DATA_MIRIP from '../data/mufradat/pasangan.json'
import { pasanganMirip } from '../src/lib/mufradat/mirip.js'
import { kerangka, kunciKata } from '../src/lib/mufradat/kata.js'
import { satuanKata } from '../src/lib/mufradat/urai.js'
import { AKAR } from './data/akar.js'
import { uraiKata } from './urai.js'

const MAKS_CONTOH = 3
const MAKS_BONUS = 2
const MAKS_COBA = 6 // batas ayat calon yang diperiksa, supaya satu permintaan tidak memuat terlalu banyak surah

const ambilAyat = (data, k) => {
  const ay = data.ayat.find((x) => x.a === k.a)
  const kata = ay?.kata.find((x) => x.p === k.p)
  return kata ? { ay, kata } : null
}
const potret = (k, { ay, kata }) => ({ lokasi: `${k.s}:${k.a}:${k.p}`, surah: k.s, a: k.a, p: k.p, ar: kata.ar, arti: kata.arti, ...(kata.asal && { asal: kata.asal }), terjemah: ay.terjemah, kata: ay.kata.map(({ p, ar }) => ({ p, ar })) })
const teksAyat = (ay) => ay.kata.map((k) => kerangka(k.ar)).join(' ')

/** @param {(surah: number) => Promise<object>} muat pemuat data surah. Null bila kata tidak ada. */
export async function kartuKata(muat, lokasi, b) {
  const [s, a, p] = lokasi.split(':').map(Number)
  const ini = ambilAyat(await muat(s), { a, p })
  if (!ini) return null
  const baris = cariAkar(AKAR, lokasi)
  const kartu = { ...potret({ s, a, p }, ini), akar: baris?.akar ?? null, lema: baris?.lema[baris.ini.l] ?? null, jumlah: baris?.kata.length ?? 0, u: uraiKata(s, a, p, b), contoh: [], kurang: false }
  kartu.mirip = b === 'en' ? [] : pasanganMirip(DATA_MIRIP, kartu.akar, kartu.lema) // kutipannya hanya ada dalam bahasa Indonesia
  if (!baris) return kartu
  const terlihat = new Set([teksAyat(ini.ay)]) // ayat yang berulang persis tidak dijadikan contoh dua kali
  for (const k of calonContoh(baris).slice(0, MAKS_COBA)) {
    if (kartu.contoh.length === MAKS_CONTOH) break
    try {
      const c = ambilAyat(await muat(k.s), k)
      if (!c || !c.ay.terjemah || terlihat.has(teksAyat(c.ay))) continue
      terlihat.add(teksAyat(c.ay))
      kartu.contoh.push(potret(k, c))
    } catch (e) { console.error(e); kartu.kurang = true; break } // sumber luar sedang gagal: tampilkan yang sudah ada
  }
  return kartu
}

/** Pasangan kata mirip untuk kata-kata satu sesi: [{untuk: lokasi kata sesi, kata: [kata ini, kata mirip]}]. */
export const miripSesi = (lokasi) => lokasi.flatMap((untuk) => {
  const b = cariAkar(AKAR, untuk)
  return b ? pasanganMirip(DATA_MIRIP, b.akar, b.lema[b.ini.l]).map((kata) => ({ untuk, kata })) : []
})

/** Dua kata bonus yang belum dikenal. `dikenal` = [{kunci, lokasi}] milik pengguna. */
export async function kataBonus(muat, lokasiPelajaran, dikenal, b) {
  const kunciAda = new Set(dikenal.map((k) => k.kunci))
  const bonus = []
  for (const k of calonBonus(AKAR, lokasiPelajaran, dikenal.map((x) => x.lokasi)).slice(0, MAKS_COBA)) {
    if (bonus.length === MAKS_BONUS) break
    const c = ambilAyat(await muat(k.s), k)
    if (!c?.kata.arti) continue
    const inti = satuanKata(k.s, k.a, { ...c.kata, u: uraiKata(k.s, k.a, k.p, b) }).find((s) => !s.imbuhan)
    if (!inti || kunciAda.has(inti.kunci) || kunciAda.has(kunciKata(c.kata))) continue
    kunciAda.add(inti.kunci)
    bonus.push({ ...inti, akar: k.akar, dari: k.dari, jumlah: k.jumlah })
  }
  return bonus
}
