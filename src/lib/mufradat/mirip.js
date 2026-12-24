// Pasangan kata yang artinya mirip, dengan kutipan tafsir terbitan (data/mufradat/pasangan.json). Murni, supaya mudah diuji.
import { acakBerbenih, kocok } from './pelajaran.js'

const MAKS_MIRIP = 2 // pasangan per sesi

/**
 * Pasangan untuk kata berakar `akar` dan berkata dasar `lema` (ejaan quran-morphology), di ayat mana pun kata itu dipelajari.
 * Tiap hasil = [kata ini, kata yang mirip]; masing-masing {lokasi, surah, a, ar, kutipan, tafsir}.
 */
export function pasanganMirip(data, akar, lema) {
  if (!akar || !lema) return []
  const sama = (k) => k.akar === akar && k.lema === lema
  const isi = ({ lokasi, ar, kutipan }) => {
    const [surah, a] = lokasi.split(':').map(Number)
    return { lokasi, surah, a, ar, kutipan, tafsir: data.tafsir[`${surah}:${a}`] }
  }
  return data.pasangan.filter((p) => p.some(sama)).map((p) => (sama(p[0]) ? p : [p[1], p[0]]).map(isi))
}

/**
 * Soal E9 untuk satu sesi: kutipan tafsir ditampilkan, pengguna memilih kata yang dimaksud di antara dua kata mirip.
 * Kata yang baru dikenal didahului perkenalan pasangannya. Soal ini tidak mengubah tingkat kata (`kunci` kosong),
 * karena yang diuji adalah beda dua kata, bukan arti satu kata.
 * @param {{pasangan: object[][], baru: Set<string>, benih: string}} o pasangan = [kata sesi, kata mirip]; baru = lokasi kata sesi yang belum dikenal.
 */
export function susunMirip({ pasangan, baru = new Set(), benih = 'mirip' }) {
  const terpakai = new Set(), hasil = []
  for (const { untuk, kata } of pasangan) {
    const id = kata.map((k) => k.lokasi).sort().join('|')
    if (terpakai.has(id)) continue
    if (terpakai.size === MAKS_MIRIP) break
    terpakai.add(id)
    const acak = acakBerbenih(`${benih}-${id}`)
    const ditanya = kata[acak() < 0.5 ? 0 : 1]
    if (baru.has(untuk)) hasil.push({ jenis: 'E9', perkenalan: true, tanpaNilai: true, pasangan: kata, kunci: [] })
    hasil.push({ jenis: 'E9', pasangan: kata, kutipan: ditanya.kutipan, pilihan: kocok(kata, acak).map(({ lokasi, ar }) => ({ lokasi, ar })), benar: ditanya.lokasi, kunci: [] })
  }
  return hasil
}
