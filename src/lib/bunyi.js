// Bunyi umpan balik saat belajar mufradat. Nadanya disusun sendiri lewat Web Audio: tanpa berkas suara,
// jadi tidak perlu diunduh dan tetap berbunyi saat luring. Pilihan nyala/mati disimpan di perangkat ini.
const KUNCI = 'nafahat-bunyi'

/** Nada per bunyi: f = frekuensi (Hz), t = mulai (detik), d = lama (detik), v = keras (0–1), w = bentuk gelombang. */
export const NADA = {
  cocok: [{ f: 880, t: 0, d: 0.16, v: 0.16 }],
  benar: [{ f: 659.25, t: 0, d: 0.16, v: 0.2 }, { f: 987.77, t: 0.1, d: 0.4, v: 0.22 }],
  salah: [{ f: 246.94, t: 0, d: 0.2, v: 0.2, w: 'triangle' }, { f: 196, t: 0.15, d: 0.34, v: 0.2, w: 'triangle' }],
  selesai: [
    { f: 523.25, t: 0, d: 0.22, v: 0.17 }, { f: 659.25, t: 0.12, d: 0.22, v: 0.17 }, { f: 783.99, t: 0.24, d: 0.26, v: 0.17 },
    { f: 1046.5, t: 0.4, d: 0.8, v: 0.19 }, { f: 783.99, t: 0.4, d: 0.8, v: 0.09 }, { f: 659.25, t: 0.4, d: 0.8, v: 0.09 },
  ],
}

export const bunyiNyala = () => localStorage.getItem(KUNCI) !== 'mati'
export function setBunyi(nyala) {
  if (nyala) localStorage.removeItem(KUNCI)
  else localStorage.setItem(KUNCI, 'mati')
}

/** Jadwalkan nada satu bunyi pada konteks audio mana pun, mulai detik ke-`mulai`. */
export function jadwalkan(ctx, jenis, mulai) {
  for (const n of NADA[jenis]) {
    const awal = mulai + n.t, osilator = ctx.createOscillator(), keras = ctx.createGain()
    osilator.type = n.w ?? 'sine'
    osilator.frequency.value = n.f
    // Naik cepat lalu meluruh, supaya terdengar seperti denting dan tidak meletup di awal atau akhir.
    keras.gain.setValueAtTime(0, awal)
    keras.gain.linearRampToValueAtTime(n.v, awal + 0.01)
    keras.gain.exponentialRampToValueAtTime(0.001, awal + n.d)
    osilator.connect(keras).connect(ctx.destination)
    osilator.start(awal)
    osilator.stop(awal + n.d)
  }
}

let ctx = null
/** Mainkan bunyi. Panggil dari ketukan pengguna (syarat peramban). Gagal berbunyi tidak boleh mengganggu pelajaran. */
export async function bunyikan(jenis) {
  try {
    if (!bunyiNyala()) return
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') await ctx.resume() // iOS menjeda konteks setelah panggilan atau pindah aplikasi
    jadwalkan(ctx, jenis, ctx.currentTime)
  } catch { /* perangkat tanpa Web Audio: belajar tetap jalan tanpa bunyi */ }
}
