import { For } from 'solid-js'

const WARNA = ['var(--color-base-200)', 'var(--color-secondary)', 'var(--color-accent)', 'var(--color-success)', 'var(--color-error)', 'var(--color-base-300)']
const antara = (a, b) => a + Math.random() * (b - a)

/** Serpihan kertas dan amplop kecil yang melayang turun sekali (gaya di src/gerak.css). Tidak tampil bila gerakan dikurangi. */
export default function Taburan() {
  const serpih = Array.from({ length: 34 }, (_, i) => ({
    amplop: i % 6 === 0,
    gaya: { '--x': `${antara(-8, 96)}%`, '--w': WARNA[i % WARNA.length], '--l': `${antara(2.2, 3.8)}s`, '--t': `${antara(0, 0.9)}s`, '--g': `${antara(30, 150)}px`, '--p': `${antara(-500, 500)}deg` },
  }))
  return <div class="taburan" aria-hidden="true"><For each={serpih}>{(s) => <i class={s.amplop ? 'amplopnya' : ''} style={s.gaya} />}</For></div>
}
