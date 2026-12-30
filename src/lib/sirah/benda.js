// Bentuk dasar gambar Sirah: rumah, pohon, gunung, dan langit. Hanya tempat dan benda, tanpa makhluk bernyawa.
// Warna memakai variabel CSS (.sirah-pudar / .sirah-warna di styles.css). Cahaya selalu datang dari kiri, jadi sisi kanan teduh.
// Tebal garis bisa dikecilkan lewat --tg saat gambarnya dibesarkan.
export const P = (d, f, s = '') => `<path d="${d}" fill="${f}" ${s}/>`
export const g = 'stroke="var(--garis)" stroke-width="var(--tg, 2)" stroke-linejoin="round" stroke-linecap="round"'
export const T = (x, y, s, i) => `<g transform="translate(${x} ${y}) scale(${s})">${i}</g>`
const b = (n) => Math.round(n * 10) / 10
export const garis = (d, w = 1.2, f = 'var(--garis)', s = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${s}/>`
export const bulat = (x, y, r, f, s = '') => `<circle cx="${b(x)}" cy="${b(y)}" r="${b(r)}" fill="${f}" ${s}/>`
export const oval = (x, y, rx, ry, f, s = '') => `<ellipse cx="${b(x)}" cy="${b(y)}" rx="${b(rx)}" ry="${b(ry)}" fill="${f}" ${s}/>`
/** Bayangan di tanah, jatuh ke kanan. */
export const bayang = (x, y, w, h = 4) => oval(x + w * 0.12, y, w / 2, h, 'var(--garis)', 'opacity=".2"')
/** Angka acak yang selalu sama untuk kunci yang sama. */
export function acak(kunci) {
  let n = 2166136261
  for (const c of String(kunci)) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return () => { n = (n + 0x9e3779b9) | 0; let t = Math.imul(n ^ (n >>> 16), 0x21f0aaad); t = Math.imul(t ^ (t >>> 15), 0x735a2d97); return ((t ^ (t >>> 15)) >>> 0) / 4294967296 }
}

/** Satu pelepah: tulang daun melengkung, helainya menggantung di sisi bawah. */
function pelepah([x, y, cx, cy], f) {
  const n = 8, titik = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * 4 + 2 * u * t * cx + t * t * x, u * u * -45 + 2 * u * t * cy + t * t * y] })
  const lebar = (i) => 7.5 * Math.sin(Math.PI * Math.min(0.92, (i + 0.6) / n)) ** 0.7, ke = x > 4 ? 1 : -1
  let bawah = ''
  for (let i = n - 1; i > 0; i--) { const [px, py] = titik[i], w = lebar(i); bawah += `L${b(px + ke * 2.4)} ${b(py + w)}L${b(px - ke * 0.6)} ${b(py + w * 0.45)}` }
  return P(`M4-45Q${cx} ${cy - 3} ${x} ${y}${bawah}Z`, f, 'stroke="var(--garis)" stroke-width="var(--td, 1.3)" stroke-linejoin="round"') + garis(`M4-45Q${cx} ${cy} ${b(titik[n - 1][0])} ${b(titik[n - 1][1])}`, 0.9, 'var(--daun3)')
}
export const kurma = (x, y, s = 1) => T(x, y, s, bayang(6, 0, 30, 3) + '<g class="g-kurma">' + [[-13, -71, -8, -66], [20, -72, 14, -68], [-24, -27, -20, -52], [32, -27, 28, -52]].map((a) => pelepah(a, 'var(--daun2)')).join('')
  + P('M-4 0Q-1-26 1-45H7Q6-24 6 0Z', 'var(--batang)', g) + P('M2 0Q4-24 4-45H7Q6-24 6 0Z', 'var(--garis)', 'opacity=".35"') + garis('M-3-7l4 3 5-3M-2-15l4 3 4-3M-1-23l3 3 4-3M0-31l3 3 4-3M1-38l2 2 4-2', 1)
  + [[-1, -38], [2, -35], [-3, -35], [0, -32], [9, -39], [12, -36], [8, -35], [10, -32]].map(([a, c], i) => bulat(a, c, 2.4, i % 3 ? 'var(--emasp)' : 'var(--batang)')).join('')
  + [[-31, -40, -16, -64], [-24, -58, -10, -67], [39, -40, 24, -64], [32, -58, 18, -68]].map((a) => pelepah(a, 'var(--daun)')).join('') + '</g>')

/** Rumah bata lumpur: tembok pembatas atap, ujung kayu, pintu papan, dan jendela berteralis. */
export const rumah = (x, y, w, h) => {
  const a = y - h, m = x + w / 2, dp = Math.min(6.5, w * 0.16), dt = Math.min(h * 0.55, 24), lebar = w > 33, jw = Math.min(5, w * 0.12)
  const jendela = (jx) => `<path d="M${b(jx)} ${b(a + h * 0.48)}v${b(-h * 0.13)}q${b(jw)} -4.5 ${b(jw * 2)} 0v${b(h * 0.13)}z" fill="var(--jendela)" stroke="var(--garis)" stroke-width="1.2"/>` + garis(`M${b(jx + jw)} ${b(a + h * 0.48)}v${b(-h * 0.13 - 2)}`, 0.9)
  return bayang(m + 3, y, w + 16, 4) + `<g ${g}><path d="M${x + w} ${a}l9-7v${h}l-9 7z" fill="var(--teduh)"/><path d="M${x} ${a}l9-7h${w}l-9 7z" fill="var(--teduh)"/><path d="M${x + 5} ${a - 0.5}l5-4h${w - 6}l-4 4z" fill="var(--garis)" opacity=".3" stroke="none"/><rect x="${x}" y="${a}" width="${w}" height="${h}" fill="var(--rumah)"/></g>`
    + P(`M${x + 1} ${y - 1}v${b(-h * 0.14)}q${b(w * 0.25)} -4 ${b(w * 0.5)} 0t${b(w * 0.5 - 2)} -1V${y - 1}z`, 'var(--teduh)', 'opacity=".55"') + P(`M${b(x + w - w * 0.13)} ${a + 1}h${b(w * 0.13 - 1)}V${y - 1}h${b(-w * 0.09)}z`, 'var(--teduh)', 'opacity=".5"')
    + garis(Array.from({ length: Math.max(3, Math.round(w / 9)) }, (_, i, r) => `M${b(x + (w * (i + 0.5)) / Math.max(3, Math.round(w / 9)))} ${b(a + 5)}v2.5`).join(''), 2.4, 'var(--batang)')
    + garis(`M${b(x + w * 0.1)} ${b(y - h * 0.3)}h4m-6 3h5M${b(x + w * 0.74)} ${b(a + h * 0.68)}h5m-3 3h5`, 1, 'var(--teduh)')
    + `<path d="M${b(m - dp)} ${y}v${b(-dt + 5)}q${b(dp)} -8 ${b(dp * 2)} 0v${b(dt - 5)}z" fill="var(--batang)" ${g}/>` + garis(`M${b(m)} ${y}v${b(-dt + 1)}M${b(m - dp)} ${b(y - dt * 0.4)}h${b(dp * 2)}`, 1)
    + (lebar ? jendela(x + w * 0.13) + jendela(x + w * 0.87 - jw * 2) : '')
}

/** Rumah jauh yang disederhanakan, untuk deretan di belakang. */
export const rumahJauh = (x, y, w, h, nyala) => P(`M${x} ${y}V${y - h}h${w}V${y}z`, 'var(--rumah)', 'stroke="var(--garis)" stroke-width="1.2"') + P(`M${x + w} ${y - h}l5-4V${y - 3}l-5 3zM${x} ${y - h}l5-4h${w}l-5 4z`, 'var(--teduh)', 'stroke="var(--garis)" stroke-width="1.2" stroke-linejoin="round"') + P(`M${b(x + w * 0.4)} ${y}v-6q2.5-4 5 0v6zM${b(x + w * 0.2)} ${b(y - h * 0.62)}h3v4h-3z`, nyala ? 'var(--jendela)' : 'var(--gelap)')

const TEBING = [
  { luar: [[-0.5, 0], [-0.43, 0.15], [-0.35, 0.3], [-0.28, 0.38], [-0.21, 0.6], [-0.14, 0.63], [-0.08, 0.8], [0, 1], [0.05, 0.94], [0.1, 0.79], [0.19, 0.67], [0.27, 0.62], [0.35, 0.36], [0.43, 0.2], [0.5, 0]], puncak: 7, tulang: [[0.02, 0.8], [-0.03, 0.62], [0.05, 0.42], [0, 0.22], [0.07, 0]], anak: [[-0.14, 0.63], [-0.16, 0.42], [-0.11, 0.26], [-0.17, 0.08], [-0.25, 0.12], [-0.22, 0.36]] },
  { luar: [[-0.5, 0], [-0.44, 0.22], [-0.36, 0.36], [-0.3, 0.55], [-0.24, 0.57], [-0.15, 0.82], [-0.08, 0.86], [-0.04, 1], [0.03, 0.97], [0.09, 0.74], [0.17, 0.7], [0.23, 0.5], [0.33, 0.44], [0.41, 0.17], [0.5, 0]], puncak: 8, tulang: [[0, 0.78], [0.05, 0.56], [-0.01, 0.38], [0.06, 0.2], [0.02, 0]], anak: [[-0.24, 0.57], [-0.23, 0.4], [-0.17, 0.24], [-0.22, 0.06], [-0.31, 0.1], [-0.29, 0.32]] },
]
/** Gunung batu: puncak bergerigi, sisi kanan teduh, dengan lapisan batu. */
export const gunung = (x, y, w, h, f = 'bukit', rupa = Math.abs(Math.round(x + h)) % 2) => {
  const { luar, puncak, tulang, anak } = TEBING[rupa], t = (p) => p.map(([a, c]) => `${b(x + a * w)} ${b(y - c * h)}`).join('L')
  const q = (a, c, l) => `M${b(x + a * w)} ${b(y - c * h)}l${b(l * w)} ${b(h * 0.025)}l${b(l * w * 0.7)} ${b(-h * 0.02)}`
  return P(`M${t(luar)}Z`, `var(--${f})`, g) + P(`M${t([...luar.slice(puncak), ...tulang.slice().reverse()])}Z`, 'var(--garis)', 'opacity=".26"') + P(`M${t(anak)}Z`, 'var(--garis)', 'opacity=".15"')
    + P(`M${t([luar[puncak], ...tulang.slice(0, 3), [-0.08, 0.5], [-0.05, 0.72]])}Z`, 'var(--terang)', 'opacity=".28"')
    + garis(q(-0.38, 0.14, 0.05) + q(-0.08, 0.3, 0.04) + q(0.16, 0.45, 0.05) + q(0.22, 0.2, 0.06) + q(0.12, 0.1, 0.04) + q(-0.3, 0.3, 0.03), 1, 'var(--garis)', 'opacity=".45"')
}
export const batu = (x, y, s = 1) => T(x, y, s, bayang(2, 0, 34, 3) + P('M-15 0L-12-7L-5-13L3-12L11-7L15 0Z', 'var(--batu)', g) + P('M-12-7L-5-13L3-12L-1-7L-6-5Z', 'var(--terang)', 'opacity=".3"') + garis('M-1-7l3 6M3-12l2 5', 1, 'var(--garis)', 'opacity=".6"'))
export const kerikil = (x, y) => [[0, 0, 2.6], [7, 2, 1.8], [-6, 3, 1.5], [13, -1, 1.2]].map(([a, c, r]) => oval(x + a, y + c, r, r * 0.65, 'var(--bukit2)', 'opacity=".7"')).join('')
export const rumput = (x, y, s = 1) => T(x, y, s, garis('M0 0q-3-9-10-13M0 0q-1-11-4-18M0 0q1-12 3-19M0 0q3-9 10-14M0 0q-5-5-13-6M0 0q5-6 14-7', 2, 'var(--daun2)') + garis('M0 0q0-9-1-15M0 0q3-8 7-10', 1.6, 'var(--daun3)'))
/** Menara tanah liat dengan gerigi, celah pandang, dan pintu. */
export const benteng = (x, y, s = 1) => T(x, y, s, bayang(4, 0, 38, 4) + P('M-15 0L-12-46H12L15 0Z', 'var(--teduh)', g) + P('M-14 0L-11-45H-2L-3 0Z', 'var(--rumah)', 'opacity=".75"') + P('M5 0L4-45H11L14 0Z', 'var(--garis)', 'opacity=".18"')
  + garis('M-13-14h7m-2-4h6M4-18h7m-3-4h3M-11-36h6M3-38h6M-12-26h5', 1, 'var(--garis)', 'opacity=".45"') + garis('M-9-44v2M-3-44v2M3-44v2M9-44v2', 2, 'var(--batang)')
  + P('M-15-46v-9h7v5h5v-5h6v5h5v-5h7v9z', 'var(--rumah)', g) + P('M8-46v-9h7v9z', 'var(--teduh)', 'opacity=".7"') + P('M-2.5-25v-8q2.5-4 5 0v8z', 'var(--jendela)', 'stroke="var(--garis)" stroke-width="1"') + `<path d="M-5 0v-12q5-7 10 0v12z" fill="var(--batang)" ${g}/>` + garis('M0 0v-15', 1))
/** Tenda bulu: kain bergaris, tiang, tali, dan pasak. */
export const tenda = (x, y, s, f = 'var(--batang)') => T(x, y, s, bayang(4, 1, 72, 4) + garis('M-12-26L-39 2M14-28L40 2M0-20L-20 4', 1) + garis('M-39 3v-5M40 3v-5', 2.4, 'var(--batang)') + garis('M-12-24v-7M14-26v-7', 2.4, 'var(--batang)')
  + P('M-30 0Q-19-10-12-26Q-6-21 0-20Q8-22 14-28Q20-10 30 0Z', f, g) + P('M14-28Q20-10 30 0H16Q15-14 14-28Z', 'var(--garis)', 'opacity=".28"') + garis('M-24-6Q-14-3-7-5M-17-15Q-10-11-4-12M8-6Q18-3 26-5M7-14Q13-12 19-15', 2, 'var(--rumah)', 'opacity=".5"')
  + P('M-6 0Q-2-10 0-20Q3-9 8 0Z', 'var(--gelap)') + P('M0-20Q3-9 8 0L13-1Q5-9 0-20Z', 'var(--terang)', 'stroke="var(--garis)" stroke-width="1"'))
export const gentong = (x, y, s = 1) => T(x, y, s, bayang(3, 0, 24, 3) + P('M-6 0Q-14-9-7-18L-6-22H6L7-18Q14-9 6 0Z', 'var(--bukit2)', g) + P('M2 0Q10-9 4-21L7-18Q14-9 6 0Z', 'var(--garis)', 'opacity=".3"') + garis('M-9-13q9 3 18 0', 1.4, 'var(--rumah)') + oval(0, -22, 6, 1.8, 'var(--gelap)'))
export const awan = (x, y, s, o = 1) => T(x, y, s, `<g class="g-awan" opacity="${o}">` + P('M0 0Q-9-1-7-8T6-13Q8-24 20-23Q28-34 42-27Q50-24 50-16Q61-20 66-11Q79-11 77-3Q76 0 70 0Z', 'var(--awan, #fffcf7)') + P('M0 0Q-9-1-7-8Q4-3 18-6Q34-2 48-7Q62-2 77-5Q77 0 70 0Z', 'var(--awan2, #d9e4ee)') + '</g>')
