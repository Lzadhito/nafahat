// Pasangan kata yang artinya mirip, dengan kutipan tafsir terbitan (data/mufradat/pasangan.json). Murni, supaya mudah diuji.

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
