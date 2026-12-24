// Memilih contoh ayat dan kata bonus dari satu baris indeks akar (worker/data/akar.js). Murni, supaya mudah diuji.

/** Baris indeks akar yang memuat `lokasi` (surah:ayat:kata); null bila kata itu tidak punya akar (mis. kata tugas). */
export function cariAkar(indeks, lokasi) {
  const i = indeks.indexOf(` ${lokasi}:`)
  if (i < 0) return null
  const [akar, lema, isi] = indeks.slice(indeks.lastIndexOf('\n', i) + 1, indeks.indexOf('\n', i)).split('\t')
  const namaLema = lema.split(',')
  const kata = isi.trim().split(' ').map((x) => {
    const [s, a, p, l] = x.replace('*', '').split(':').map(Number)
    return { s, a, p, l, lokasi: `${s}:${a}:${p}`, wakil: x.endsWith('*') }
  })
  return { akar, lema: namaLema, kata, ini: kata.find((k) => k.lokasi === lokasi) }
}

/**
 * Urutan calon contoh di ayat lain, satu kata per ayat. Kata dasar (lema) yang sama didahulukan, dan surah
 * yang belum terpakai didahulukan supaya contohnya beragam. Urutan indeks (ayat pendek dulu) dipertahankan.
 */
export function calonContoh(baris) {
  const { ini } = baris
  const ayat = new Set([`${ini.s}:${ini.a}`]), surah = new Set([ini.s])
  const beda = [], sama = []
  for (const k of [...baris.kata.filter((x) => x.l === ini.l), ...baris.kata.filter((x) => x.l !== ini.l)]) {
    const kunci = `${k.s}:${k.a}`
    if (ayat.has(kunci)) continue
    ayat.add(kunci)
    if (surah.has(k.s)) sama.push(k)
    else { surah.add(k.s); beda.push(k) }
  }
  const lemaSama = (k) => (k.l === ini.l ? 0 : 1)
  return [...beda, ...sama].sort((x, y) => lemaSama(x) - lemaSama(y))
}

/**
 * Calon kata bonus: kata dasar lain dari akar yang sama dengan kata pelajaran, yang belum dikenal.
 * Satu per akar dulu, lalu sisanya; di tiap putaran yang paling sering muncul di Al-Qur'an didahulukan.
 */
export function calonBonus(indeks, lokasiPelajaran, lokasiDikenal) {
  const kenal = new Set([...lokasiDikenal, ...lokasiPelajaran])
  const perAkar = new Map()
  for (const lokasi of lokasiPelajaran) {
    const b = cariAkar(indeks, lokasi)
    if (!b || perAkar.has(b.akar)) continue
    const jumlah = new Map(), lemaKenal = new Set()
    for (const k of b.kata) { jumlah.set(k.l, (jumlah.get(k.l) ?? 0) + 1); if (kenal.has(k.lokasi)) lemaKenal.add(k.l) }
    perAkar.set(b.akar, b.kata.filter((k) => k.wakil && !lemaKenal.has(k.l))
      .map((k) => ({ ...k, akar: b.akar, dari: lokasi, jumlah: jumlah.get(k.l) })).sort((x, y) => y.jumlah - x.jumlah))
  }
  return [...perAkar.values()].flatMap((d) => d.map((k, putaran) => ({ ...k, putaran })))
    .sort((x, y) => x.putaran - y.putaran || y.jumlah - x.jumlah)
}
