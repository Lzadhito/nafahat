// Perakit pemandangan dari satu baris teks di data juz ("gambar"). Hanya tempat, benda, tumbuhan, dan langit:
// tanpa makhluk bernyawa, dan tidak menggambarkan perkara gaib.
//   "langit>2:langit2 | 1:benda@x ; -3:benda@x,skala"
// Angka di depan benda = halaman bacaan saat ia muncul (0 = sejak awal), "-n" = hilang sejak halaman n, "n-k" = tampil di halaman n lalu hilang sejak halaman k. "@x,skala,y" boleh dihilangkan.
// Bentuknya sama dengan gambar Sirah (benda.js, barang.js): cahaya dari kiri, garis cokelat, bayangan jatuh ke kanan.
// Urutan tampil diatur di sini (LAPIS), bukan oleh urutan di baris teksnya, jadi cahaya selalu di belakang benda dan jalan selalu di bawahnya.
import { barang } from '../sirah/barang.js'
import { acak, awan, batu, bayang, benteng, bulat, g, garis, gentong, gunung, kerikil, kurma, oval, P, rumah, rumahJauh, rumput, T, tenda } from '../sirah/benda.js'
import { kabah, kapal, matahari, punggung, TENGARA } from '../sirah/gambar.js'

export const G = (kelas, isi, jeda = 0) => `<g${kelas ? ` class="${kelas}"` : ''}${jeda ? ` style="--d:${jeda}s"` : ''}>${isi}</g>`
const kotak = (x, y, w, h, f, s = g) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${s}/>`
const teduh = (d, o = 0.25) => P(d, 'var(--garis)', `opacity="${o}"`)
const kilap = (d, w = 1.4, o = 0.7) => garis(d, w, '#fffcf7', `opacity="${o}"`)
const KERTAS = '#fbf1de', EMAS = '#d9a95b', NYALA = '#f6c35b'
const ayun = (isi, jeda = 0) => G('g-ayun', isi, jeda)

/* ---- Langit, tanah, dan rona ---- */
/** Tiga warna langit dari atas ke cakrawala, lalu rona [warna, kepekatan] yang menyelimuti seluruh pemandangan. */
const LANGIT = {
  siang: { langit: ['#a3c5e0', '#cfe0ea', '#f6ead2'] },
  hijau: { langit: ['#a3c5e0', '#cfe0ea', '#eef0d8'] },
  pagi: { langit: ['#efcb95', '#f7e0b6', '#fdf1d6'] },
  fajar: { langit: ['#9fb4cc', '#f0c39a', '#fbdfae'], rona: ['#e08a4a', 0.07] },
  senja: { langit: ['#d98a5f', '#eeb488', '#fadcae'], rona: ['#a8452c', 0.07] },
  malam: { langit: ['#2b4767', '#456788', '#8a97a3'], rona: ['#12294a', 0.54] },
  badai: { langit: ['#66788a', '#93a1ab', '#c3c2b8'], rona: ['#2b3a4a', 0.34] },
}
const BINTANG = [[34, 26], [80, 44], [112, 14], [152, 34], [190, 12], [226, 28], [262, 46], [300, 16], [340, 36], [376, 18], [18, 52], [134, 54], [284, 60], [366, 58], [58, 12]]
let hitung = 0 // setiap gambar punya id gradasi sendiri di halaman

/** Kelas tahap untuk rentang [dari, sampai). */
const kelasTahap = (dari, sampai) => [dari && `m${dari}`, sampai && `h${sampai}`].filter(Boolean).join(' ')
/** Daftar langit [[nama, tahap], …] menjadi rentang yang menyatakan kapan masing-masing berlaku. */
const rentang = (daftar) => daftar.map(([nama, dari], i) => ({ nama, dari, sampai: daftar[i + 1]?.[1] }))

/** Daratan: bukit berlapis di kejauhan, lalu tiga lapis pasir. Bentuknya berbeda di setiap gambar, tetapi tetap di tempatnya saat langitnya berganti. */
function daratan(r, gunungnya, hijau, belakang) {
  const a = r() * 6 - 3, kiri = r() < 0.5, x1 = kiri ? 30 + r() * 60 : 310 + r() * 60, x2 = kiri ? 300 + r() * 80 : 20 + r() * 80
  const tanah = (f1, f2, f3) => P(`M0 ${139 + a}Q100 ${129 - a} 210 ${136}T400 ${137 - a}V190H0Z`, f1) + garis(`M0 ${139 + a}Q100 ${129 - a} 210 136T400 ${137 - a}`, 1.6, 'var(--terang)', 'opacity=".6"') + P(`M0 ${160 - a}Q120 ${149 + a} 250 ${158}T400 ${155 + a}V190H0Z`, f2) + P(`M0 ${179 + a}Q90 ${171} 190 ${178}T400 ${173 - a}V190H0Z`, f3, 'opacity=".45"')
  return punggung(r, 142, 58, 'var(--bukit)', 0.38) + punggung(r, 146, 36, 'var(--bukit2)', 0.4)
    + (gunungnya ? gunung(Math.round(x1), 145, Math.round(170 + r() * 60), Math.round(56 + r() * 26), 'bukit2') + (r() < 0.75 ? gunung(Math.round(x2), 146, Math.round(150 + r() * 60), Math.round(38 + r() * 22)) : '') : '')
    + belakang + tanah('var(--pasir)', 'var(--pasir2)', 'var(--bukit)') + hijau.map(({ dari, sampai }) => G(kelasTahap(dari, sampai), tanah('#cdd09a', '#b7c084', '#8fa568'))).join('')
    + garis(Array.from({ length: 5 }, (_, i) => `M${Math.round(14 + i * 78 + r() * 30)} ${Math.round(160 + r() * 20)}q8-4 16 0t16 0`).join(''), 1.5, 'var(--bukit)', 'opacity=".5"')
}

/**
 * Menyusun satu gambar utuh.
 * langit: [[nama, tahap], …]. isi: benda di atas tanah. lampu: yang bercahaya sendiri, jadi tidak ikut gelap di malam hari.
 * opsi: gunung (bukit bergaris di belakang), surya (x matahari terbit atau terbenam, null = tanpa), awan, bintangDi (saring bintang yang tertutup benda), atas (benda di langit), belakang (gunung di balik pasir).
 */
export function susun(id, langit, isi, lampu = '', { gunung: adaGunung = true, surya = 300, awan: adaAwan = true, bintangDi = () => true, atas = '', belakang = '' } = {}) {
  const no = ++hitung, r = acak(id), masa = rentang(langit)
  const gradasi = masa.map(({ nama }, i) => `<linearGradient id="tl${no}-${i}" x2="0" y2=".78">${LANGIT[nama].langit.map((f, k) => `<stop offset="${k / 2}" stop-color="${f}"/>`).join('')}</linearGradient>`).join('')
  const pudar = [['c', '#fff1c4', 0.95], ['k', '#7d7672', 0.8]].map(([k, f, o]) => `<radialGradient id="t${k}${no}"><stop offset="0" stop-color="${f}" stop-opacity="${o}"/><stop offset=".45" stop-color="${f}" stop-opacity="${o * 0.62}"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient>`).join('')
  const awanAwal = [40 + r() * 70, 26 + r() * 16, 250 + r() * 70, 40 + r() * 18].map(Math.round)
  const isiLangit = masa.map(({ nama, dari }, i) => G(dari ? `m${dari}` : '', `<rect width="400" height="190" fill="url(#tl${no}-${i})"/>`
    + ((nama === 'fajar' || nama === 'senja') && surya !== null ? matahari(surya, nama === 'fajar' ? 116 : 104, 20) : '')
    + (adaAwan && nama !== 'malam' && nama !== 'badai' ? G('g-apung', awan(awanAwal[0], awanAwal[1], 0.62, 0.9) + awan(awanAwal[2], awanAwal[3], 0.42, 0.75)) : '')
    + (nama === 'badai' ? G('g-apung', awanGelap(70, 30, 1) + awanGelap(300, 26, 1.1), 1) : ''))).join('')
  const rona = masa.map(({ nama, dari, sampai }) => LANGIT[nama].rona && G(kelasTahap(dari, sampai), `<rect width="400" height="190" fill="${LANGIT[nama].rona[0]}" opacity="${LANGIT[nama].rona[1]}"/>`)).filter(Boolean).join('')
  const bintangMalam = masa.filter((m) => m.nama === 'malam').map((m) => G(kelasTahap(m.dari, m.sampai), BINTANG.filter(([x, y]) => bintangDi(x, y)).map(([x, y], i) => (i % 3 ? bulat(x, y, 1.3, '#fff3d6') : G('g-kedip', bulat(x, y, 2.1, '#fff3d6'), i * 0.37))).join(''))).join('')
  const ganti = (s) => s.replaceAll('url(#cahaya)', `url(#tc${no})`).replaceAll('url(#kabut)', `url(#tk${no})`)
  return `<defs>${gradasi}${pudar}</defs>` + isiLangit + ganti(atas) + daratan(r, adaGunung, masa.filter((m) => m.nama === 'hijau'), belakang) + ganti(isi) + rona + bintangMalam + ganti(lampu)
}

/* ---- Bentuk ---- */
/** Cahaya lembut yang memudar ke tepinya. */
export const pendar = (x, y, r, o = 1) => G('g-denyut', `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#cahaya)" opacity="${o}"/>`)
const berkas = P(Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6 + 0.13, t = (d, j) => `${Math.round(Math.cos(a + d) * j)} ${Math.round(Math.sin(a + d) * j)}`; return `M${t(-0.05, 26)}L${t(-0.09, i % 2 ? 78 : 96)}L${t(0.09, i % 2 ? 78 : 96)}L${t(0.05, 26)}Z` }).join(''), 'url(#cahaya)', 'opacity=".5"')
const awanGelap = (x, y, s) => T(x, y, s, '<g opacity=".95">' + P('M-66 14Q-84 12-80-2Q-76-14-60-12Q-54-32-32-28Q-20-44 4-38Q24-46 38-28Q58-32 64-14Q84-14 84 2Q82 14 68 14Z', '#54636f') + P('M-66 14Q-84 12-80-2Q-60 6-40 0Q-14 8 8 0Q34 8 54-2Q70 4 84 0Q84 14 68 14Z', '#3f4c58') + '</g>')
export const mushaf = bayang(2, 0, 84, 5) + `<g ${g}><path d="M-36-2L-29-6L25-34L20-39L-36-9ZM36-2L29-6L-25-34L-20-39L36-9Z" fill="var(--batang)"/></g>` + teduh('M36-2L29-6L4-19L9-24L36-9Z', 0.22) + garis('M-31-6L18-32M-14-14l3-5M-24-9l3-5', 1, 'var(--emasp)', 'opacity=".9"')
  + P('M0-28Q-26-42-56-32V-66Q-26-76 0-60Q26-76 56-66V-32Q26-42 0-28Z', '#47705a', g) + P('M0-31Q-25-45-52-35.500V-37L-52-66Q-25-75 0-60ZM0-31Q25-45 52-35.500V-66Q25-75 0-60Z', '#e6d3ae', g) + P('M0-34Q-25-48-50-39V-68Q-25-77 0-62Z', '#fffcf7', g) + P('M0-34Q25-48 50-39V-68Q25-77 0-62Z', '#fbf1de', g) + teduh('M0-34Q6-39 13-41V-69Q6-67 0-62Z', 0.14)
  + garis('M-45-43V-65Q-24-71-5-60V-41Q-24-51-45-43ZM45-43V-65Q24-71 5-60V-41Q24-51 45-43Z', 1, EMAS) + garis('M-40-61q16-4 30 3M-40-56q16-4 30 3M-40-51q16-4 30 3M10-58q14-7 30-3M10-53q14-7 30-3M10-48q14-7 30-3', 1.7, '#4a3327', 'stroke-dasharray="7 2 11 2 5 2"') + bulat(-25, -46.500, 1.6, EMAS) + bulat(25, -46.500, 1.6, EMAS) + garis('M0-61Q2-46 0-34Q-3-27 1-22', 2, 'var(--merah)')
const panji = (f, s = 1) => T(0, 0, s, bayang(0, 0, 20, 3) + garis('M0 0V-70', 4) + garis('M0 0V-70', 2, '#a5764f') + bulat(0, -72, 2.6, EMAS, 'stroke="var(--garis)" stroke-width="1"') + ayun(P('M1-68q9-5 17 0t16 0l-6 10l6 10q-8 5-16 0t-17 0z', f, g) + teduh('M18-68q8 5 16 0l-6 10l6 10q-8 5-16 0z', 0.18) + kilap('M4-64q7-3 13 0', 1.2, 0.4)))
const lengkung = (x, w, h, y = 0) => `<path d="M${x - w / 2} ${y}v-${h}q${w / 2}-${w * 0.8} ${w} 0v${h}z" fill="var(--gelap)" ${g}/>` + P(`M${x - w / 2 + 2} ${y}v-${h - 1}q${w * 0.15}-${w * 0.27} ${w * 0.32}-${w * 0.35}q-3 6-3 ${h * 0.6}V${y}z`, 'var(--garis)', 'opacity=".65"')
const nyala = (x, y, w, h) => P(`M${x} ${y}v${-h}q${w / 2} ${-w * 0.8} ${w} 0v${h}z`, '#f3bd62') + bulat(x + w / 2, y - h / 2, w * 1.7, 'url(#cahaya)', 'opacity=".5"')
/** Jendela menyala untuk rumah dari benda.js; letaknya mengikuti jendelanya di sana. */
const jendela = (x, y, w, h) => { const a = y - h, jw = Math.min(5, w * 0.12), ky = a + h * 0.48; return [x + w * 0.13, x + w * 0.87 - jw * 2].map((k) => nyala(k, ky, jw * 2, h * 0.13) + garis(`M${k + jw} ${ky}v${-h * 0.13 - 2}`, 0.9)).join('') }
const deretRumah = (daftar) => [daftar.map((a) => rumah(...a)).join(''), daftar.filter((a) => a[2] > 33).map((a) => jendela(...a)).join('')]
const susunBata = (x, y, kolom, baris, f = '#b98f6a', w = 22, h = 11) => { const r = acak(`${x}${kolom}`); return Array.from({ length: baris }, (_, b) => Array.from({ length: kolom + 1 }, (_, k) => { const kx = Math.max(x, x + k * w - (b % 2 ? w / 2 : 0)), ax = Math.min(x + kolom * w, x + (k + 1) * w - (b % 2 ? w / 2 : 0)); return ax - kx < 2 ? '' : kotak(kx, y - (b + 1) * h, ax - kx, h, r() < 0.3 ? '#a67c5a' : r() < 0.4 ? '#c9a27c' : f, 'stroke="var(--garis)" stroke-width="1.3"') }).join('')).join('') }
const daunGerombol = (f, f2, f3) => P('M-46-34Q-54-46-39-51Q-38-65-21-62Q-10-74 5-66Q21-72 30-60Q47-60 47-48Q56-38 42-32Q32-27 21-33Q9-26-3-33Q-15-26-26-32Q-38-27-46-34Z', f, g) + P('M-46-34Q-36-31-28-39Q-15-31-3-39Q11-31 23-40Q35-33 50-42Q51-36 42-32Q32-27 21-33Q9-26-3-33Q-15-26-26-32Q-38-27-46-34Z', f2) + garis('M-34-48q5-5 10-1M-16-57q5-5 10 0M6-60q5-5 10 0M26-52q5-5 10 0M-7-46q5-5 10 0M13-46q5-5 10 0', 1.8, f3)
const batangPohon = bayang(5, 0, 74, 5) + P('M-7 1Q-3-12-6-23L-20-34L-17-37L-4-28L-2-43H3L4-30L18-40L21-37L8-22Q5-10 9 1Z', 'var(--batang)', g) + teduh('M3-30L18-40L21-37L8-22Q5-10 9 1H3Q1-12 3-30Z', 0.28) + garis('M-2-3q3-10 0-20', 1)
const pohon = (buah, warna = ['var(--daun)', 'var(--daun2)', 'var(--daun3)']) => batangPohon + daunGerombol(...warna) + (buah ? [[-35, -41], [-20, -50], [-5, -55], [13, -52], [30, -46], [-12, -39], [8, -41], [38, -38]].map(([x, y]) => bulat(x, y, 3.7, buah, 'stroke="var(--garis)" stroke-width="1.1"') + bulat(x - 1.1, y - 1.2, 1, '#fff3d6', 'opacity=".8"')).join('') : '')
const helai = (s = 1) => T(0, 0, s, garis('M0 0Q2-14 0-27', 4.4, 'var(--garis)') + garis('M0 0Q2-14 0-27', 2.4, 'var(--daun)') + P('M0-14Q-16-28-23-14Q-13-6 0-14Z', 'var(--daun)', g) + P('M0-14Q-12-14-23-14Q-13-6 0-14Z', 'var(--daun2)') + P('M0-19Q14-35 23-20Q13-11 0-19Z', 'var(--daun)', g) + P('M0-19Q12-18 23-20Q13-11 0-19Z', 'var(--daun2)') + P('M0-26Q-7-35 0-42Q7-35 0-26Z', 'var(--daun3)', g))
const gundukan = P('M-24 2q8-10 24-10t24 10q-24 6-48 0z', 'var(--bukit2)', g) + kilap('M-14-3q6-3 12-3', 1.2, 0.35)
const tunas = (s = 1) => T(0, 0, s, bayang(3, 1, 50, 4) + gundukan) + T(0, -6 * s, s, ayun(helai()))
const bulir = [-20, -10, 0, 10, 20].map((x, i) => { const u = (i - 2) * 5, y = -46 + Math.abs(i - 2) * 4; return garis(`M${x * 0.5} 0Q${x * 0.6} -20 ${x + u} ${y}`, 2.2, '#a87c34') + garis(`M${x * 0.55} -8q${u + 3}-4 ${u + 8}-12`, 1.6, '#c29a4a') + [0, 6, 12].map((d) => oval(x + u - 2.6 - u * d * 0.02, y + d, 2.7, 4, '#e0b04f', 'stroke="#8a6146" stroke-width="1"') + oval(x + u + 2.6 - u * d * 0.02, y + d, 2.7, 4, '#cf9c40', 'stroke="#8a6146" stroke-width="1"')).join('') + garis(`M${x + u} ${y - 3}l-3-9M${x + u} ${y - 3}v-10M${x + u} ${y - 3}l3-9`, 0.9, '#a87c34') }).join('')
const api = (s = 1) => T(0, 0, s, G('g-api', P('M-22 0Q-34-24-14-42Q-12-28-2-64Q8-40 18-46Q34-20 21 0Z', '#d9702f', 'stroke="#a94a22" stroke-width="1.6" stroke-linejoin="round"') + P('M-14 0Q-22-18-8-30Q-5-18 1-44Q9-26 14-28Q23-12 13 0Z', '#eb9a3e') + P('M-7 0Q-11-11-3-17Q0-10 3-24Q11-11 7 0Z', '#fbdc95')))
const kayu = bayang(0, 2, 80, 5) + [[-34, 4, 26, -10], [34, 4, -26, -10]].map(([a, b, c, d]) => garis(`M${a} ${b}L${c} ${d}`, 11) + garis(`M${a} ${b}L${c} ${d}`, 7.6, 'var(--batang)') + garis(`M${a * 0.7} ${b - 3}L${c * 0.5} ${d + 2}`, 1, '#c9a27c')).join('') + batu(-40, 6, 0.55) + batu(40, 6, 0.55) + batu(0, 9, 0.5)
const asap = [[0, -8, 7], [5, -24, 9], [-2, -42, 11]].map(([x, y, r], i) => G('g-asap', oval(x, y, r * 1.2, r, '#cfc6bb', 'opacity=".85"') + oval(x - 2, y - 2, r * 0.7, r * 0.55, '#e9e3db'), i * 1.1)).join('')
const kusen = `<g ${g}><path d="M-32 0v-62q32-38 64 0V0z" fill="var(--rumah)"/></g>` + teduh('M22 0v-66q7 4 10 8V0z', 0.16) + garis('M-30-16h6M-30-32h6M-29-48h6M24-16h6M24-32h6M23-48h6M-20-72l3 6M20-72l-3 6M0-81v7', 1.1, 'var(--garis)', 'opacity=".5"')
const daunPintu = P('M-22 0v-56q22-27 44 0V0z', 'var(--batang)', g) + garis('M0 0v-69M-11 0v-64M11 0v-64', 1.1) + garis('M-20-18h18M2-18h18M-20-46h18M2-46h18', 3.4, '#5e4231') + [-17, -11, -5, 5, 11, 17].map((x) => bulat(x, -18, 1, EMAS) + bulat(x, -46, 1, EMAS)).join('') + bulat(-4, -32, 2.6, EMAS, 'stroke="var(--garis)" stroke-width="1"') + bulat(4, -32, 2.6, EMAS, 'stroke="var(--garis)" stroke-width="1"')
const ambang = P('M-36 0h72l5 5h-82z', 'var(--teduh)', g)
const jalan = (f, tepi) => P('M-7-29H9Q-20-14 24-4T-14 34H-84Q-28 12-28 0T-7-29Z', tepi) + P('M-4-29H7Q-26-12 17-3T-24 34H-74Q-18 12-19 0T-4-29Z', f)
const ombak = (titik, w = 2.4) => garis(titik.map(([x, y]) => `M${x} ${y}q8-7 16 0t16 0`).join(''), w, 'var(--ombak)')
const segelas = (x, isi) => T(x, 0, 1, barang('susu', 0, 0, 1) + oval(0, -15.500, 20, 4.2, isi))
const gulung = barang('gulungan', 0, 0, 1.5)
const mataPanah = (f, f2) => `<g ${g}><path d="M-3 2v-62h6V2z" fill="var(--batang)"/><path d="M3-57h36l10 8-10 8H3z" fill="${f}"/><path d="M-3-37h-32l-10 7.500 10 7.500h32z" fill="${f2}"/></g>` + garis('M9-49h26M-10-29.500h-22', 1, 'var(--garis)', 'opacity=".5"') + batu(-5, 4, 0.5)

const masjid = bayang(8, 0, 178, 6) + `<g ${g}><path d="M78 0v-82h15V0z" fill="var(--rumah)"/><path d="M75-82h21v-5H75zM75-46h21v-5H75z" fill="var(--teduh)"/><path d="M80-87v-13h11v13z" fill="var(--rumah)"/><path d="M78-100q7.500-15 15 0z" fill="#5f8a66"/></g>` + teduh('M87-1v-44h5v44zM87-52v-29h5v29z', 0.18) + garis('M85.500-108v-8', 1.8) + bulat(85.5, -117, 1.8, EMAS) + P('M83-62v-7q2.500-4 5 0v7zM83-20v-7q2.500-4 5 0v7z', 'var(--gelap)')
  + `<g ${g}><path d="M-40-52q-7-42 40-52q47 10 40 52z" fill="#5f8a66"/><path d="M-44-46h88v-7h-88z" fill="var(--teduh)"/><path d="M-72 0v-46h144V0z" fill="var(--rumah)"/><path d="M-76-46h152v-5h-152z" fill="var(--teduh)"/></g>` + teduh('M8-102q40 12 32 49H18Q26-82 8-102z', 0.26) + garis('M-14-54q-6-28 12-48M0-54v-49', 1, 'var(--daun2)') + kilap('M-30-62q-2-18 12-29', 2.6, 0.35) + garis('M0-104v-9', 2) + bulat(0, -115, 2.4, EMAS, 'stroke="var(--garis)" stroke-width="1"')
  + garis(Array.from({ length: 9 }, (_, i) => `M${-68 + i * 17}-51v-4`).join(''), 5, 'var(--garis)') + garis(Array.from({ length: 9 }, (_, i) => `M${-68 + i * 17}-51v-4`).join(''), 2.6, 'var(--teduh)') + teduh('M60-45h11V-1H60z', 0.13) + garis('M-70-41h140', 1.6, EMAS, 'stroke-dasharray="2 4"') + [-48, -16, 16, 48].map((x) => lengkung(x, 21, 21)).join('') + [-32, 0, 32].map((x) => garis(`M${x} 0v-26`, 5) + garis(`M${x} 0v-26`, 2.8, 'var(--teduh)') + garis(`M${x - 3}-27h6`, 3, EMAS)).join('') + P('M-76 0h152l5 5H-81z', 'var(--teduh)', g)
const masjidNyala = [-48, -16, 16, 48].map((x) => P(`M${x - 8} 0v-20q8-15 16 0V0z`, '#f3bd62', 'opacity=".85"') + bulat(x, -10, 20, 'url(#cahaya)', 'opacity=".45"')).join('')
const kota = bayang(6, 0, 196, 6) + [[-52, -34, 26, 26], [-22, -34, 30, 34], [12, -34, 24, 24], [36, -34, 24, 30]].map((a) => rumahJauh(...a)).join('') + `<g ${g}><path d="M-74 0v-44h148V0z" fill="var(--rumah)"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${-71 + i * 16.4}-44v-7h9v7z" fill="var(--rumah)"/>`).join('')}</g>` + teduh('M-73-44h146v6h-146z', 0.13) + garis('M-64-30h9m-3-5h9M-44-14h9M-60-12h7M40-30h9m-2-5h8M52-13h8M34-10h6M-34-34h8', 1, 'var(--garis)', 'opacity=".45"')
  + `<path d="M-23 0v-52h46V0z" fill="var(--teduh)" ${g}/>` + P('M-23-52v-7h9v4h9v-4h10v4h9v-4h9v7z', 'var(--rumah)', g) + lengkung(0, 27, 24) + garis('M-13.500-8h27M-13.500-17h27M-6 0v-30M6 0v-30', 1.6, 'var(--batang)') + benteng(-76, 2, 1.25) + benteng(76, 2, 1.25)
const kotaNyala = [[-47, -50, 5], [-15, -58, 5], [18, -48, 5], [42, -54, 5]].map(([x, y]) => nyala(x, y + 6, 5, 4)).join('') + [-76, 76].map((x) => nyala(x - 3, -29, 6, 9)).join('')
const takhta = bayang(4, 0, 116, 6) + `<g ${g}><path d="M-54 0h108v-9H-54zM-44-9h88v-8h-88z" fill="var(--teduh)"/></g>` + teduh('M30-17h14v8h10v9H34z', 0.18) + garis('M-50-9h100M-40-17h80', 1.2, KERTAS) + `<g ${g}><path d="M-30-17v-74q30-34 60 0v74z" fill="${EMAS}"/><path d="M-23-17v-70q23-25 46 0v70z" fill="var(--merah)"/></g>` + teduh('M8-99q9 4 15 12v70H8z', 0.22) + garis('M-13-82l8 8 8-8 8 8 6-6M-15-66l8 8 8-8 8 8 6-6', 1.2, '#d98a7c') + bulat(0, -104, 5, '#7d9ab5', g) + bulat(-30, -92, 3.6, EMAS, g) + bulat(30, -92, 3.6, EMAS, g)
  + `<g ${g}><path d="M-33-38h66v-9q-33-7-66 0z" fill="#c25a4b"/><path d="M-36-17v-21h72v21z" fill="${EMAS}"/><path d="M-42-17v-42h11v42zM31-17v-42h11v42z" fill="#c89545"/></g>` + bulat(-36.500, -61, 5, EMAS, g) + bulat(36.500, -61, 5, EMAS, g) + garis('M-26-22h52M-26-33h52M-20-27.500h40', 1.2, '#8a6146', 'stroke-dasharray="4 3"')
const reruntuhan = bayang(4, 2, 164, 6) + P('M-74 0v-38l10-9 6 9 9-20 12 7 5 22 8 5V0z', 'var(--teduh)', g) + teduh('M-37-51l5 22 8 5V0h-16z', 0.2) + P('M-60 0v-15q9-12 18 0V0z', 'var(--gelap)', g) + garis('M-70-26h11m-5-5h9M-66-12h5M-46-34h9M-38-14h9', 1.1, 'var(--garis)', 'opacity=".55"') + P('M-6 0v-60l4-6h10l3 7-2 11 3 8V0z', 'var(--rumah)', g) + teduh('M5-66h3l3 7-2 11 3 8V0H6z', 0.22) + garis('M-5-20h15M-5-40h14', 1.2) + P('M32 0v-27l12-11 7 13 10-5 7 16 8 4V0z', 'var(--teduh)', g) + garis('M38-15h9m4 6h9M42-25h6', 1.1, 'var(--garis)', 'opacity=".55"') + T(22, 3, 1, P('M-10-1l3-9 20 3-2 9z', 'var(--rumah)', g)) + batu(-84, 4, 0.7) + batu(-18, 6, 0.85) + batu(30, 8, 0.6) + batu(62, 7, 0.8) + kerikil(0, 9) + rumput(-34, 5, 0.55)
const mataair = bayang(4, 6, 124, 6) + P('M-58 2Q-40-12-8-9T52-6Q68 2 46 9T-20 12T-58 2Z', 'var(--laut)', g) + P('M-46 2Q-26-6 0-4T40-2Q48 3 32 6T-20 7T-46 2Z', '#9db9d1') + [[-26, 0], [2, 0.3], [28, 0.6]].map(([x, d], i) => T(x, 0, i === 1 ? 1.25 : 0.95, G('g-timbul', garis('M0 0V-22M0-18Q-3-30-12-24Q-17-18-17-5M0-18Q3-30 12-24Q17-18 17-5', 4, 'var(--ombak)') + garis('M0-2V-20M-3-23Q-11-24-14-12M3-23Q11-24 14-12', 1.6, '#fffcf7') + oval(-17, -3, 4, 1.4, '#fffcf7') + oval(17, -3, 4, 1.4, '#fffcf7'), d))).join('') + batu(-60, 6, 0.85) + batu(-44, 12, 0.55) + batu(60, 7, 0.95) + rumput(46, 13, 0.7) + rumput(-70, 8, 0.6)
const bahtera = G('g-ombak', `<g ${g}><path d="M-40-46h80v-24h-80z" fill="#c9a27c"/><path d="M-50-68L0-90L50-68Z" fill="var(--batang)"/></g>` + teduh('M14-84L50-68H22zM22-68h18v22H22z', 0.24) + garis('M-34-72q34-14 68 0M-18-79q18-7 36 0', 1.1) + [-24, 0, 24].map((x) => P(`M${x - 6}-50v-9q6-7 12 0v9z`, 'var(--jendela)', g)).join('') + P('M-92-46Q-70-34 0-34T92-48Q86-8 54 4H-56Q-84-8-92-46Z', 'var(--batang)', g) + teduh('M40-37Q74-40 92-48Q86-8 54 4H24Q42-10 40-37Z', 0.26) + garis('M-88-34Q-50-22 0-22T88-36M-80-20Q-44-10 0-10T80-22M-66-8Q-34-2 0-2T66-10', 1.3) + garis('M-52-33v12M-20-33v11M16-34v12M50-36v12M-36-20v10M0-22v12M34-21v11', 1) + garis('M-90-44Q-70-32 0-32T90-46', 2, EMAS)) + ombak([[-108, 2], [-60, 8], [-8, 4], [40, 9], [84, 2]], 3)
const gua = gunung(0, 0, 236, 128, 'bukit', 1) + batu(-58, 2, 1.1) + P('M-36 2Q-38-42-8-50Q34-52 36 1Q8 10-36 2z', 'var(--batu)', g) + P('M-27 1q0-37 26-40q28 0 27 39q-26 7-53 1z', '#231812') + garis('M-35-20l8 1M-20-44l5 7M24-40l-6 6M34-16l-8 2', 1.4) + batu(48, 4, 0.8) + rumput(-42, 6, 0.8) + kerikil(20, 9)
const jembatan = bayang(0, 6, 180, 6) + P('M-86 12Q-40-2 0 4T86 4V22Q30 30-10 24T-86 24Z', 'var(--laut)', g) + garis('M-58 14h18M-8 16h22M34 12h16', 1.6, '#e3eef6') + P('M-90 6V-14Q-44-44 0-44T90-14V6H62Q52-24 0-26T-62 6Z', 'var(--batu)', g) + P('M-90-8Q-44-38 0-38T90-8V-14Q44-44 0-44T-90-14Z', 'var(--teduh)', g) + garis('M-74-6l-6 11M-58-18l-4 10M-38-28l-3 10M-14-34l-1 9M14-34l1 9M38-28l3 10M58-18l4 10M74-6l6 11', 1.2, 'var(--terang)', 'opacity=".4"') + garis('M-84-17v-14M-56-32v-13M-28-41v-13M0-44v-13M28-41v-13M56-32v-13M84-17v-14', 4.4) + garis('M-84-17v-14M-56-32v-13M-28-41v-13M0-44v-13M28-41v-13M56-32v-13M84-17v-14', 2.2, 'var(--batang)') + garis('M-84-31Q-42-57 0-57T84-31', 4.6) + garis('M-84-31Q-42-57 0-57T84-31', 2.4, 'var(--batang)')
const jampasir = bayang(3, 0, 66, 5) + `<g ${g}><path d="M-20-66q-3 20 14 31q3 3 0 6q-17 11-14 27h40q3-16-14-27q-3-3 0-6q17-11 14-31z" fill="#e8f0f2"/><path d="M-27-75h54v9h-54zM-27-2h54v8h-54z" fill="var(--batang)"/></g>` + P('M-14-55h28q-2 10-12 18h-4q-10-8-12-18zM-15-2q4-14 15-17q11 3 15 17z', EMAS) + garis('M0-38v20', 1.6, EMAS) + garis('M-24-66V-2M24-66V-2', 4.4) + garis('M-24-66V-2M24-66V-2', 2.2, '#a5764f') + kilap('M-14-60q-1 10 5 17M-12-6q1-7 5-11', 2, 0.9) + garis('M-23-71h46M-23 2h46', 1, '#c9a27c')
const pena = bayang(4, 2, 78, 4) + P('M-46-4q46-9 88 0l5 8q-48 8-98 0z', KERTAS, g) + garis('M-34 0h24m5 1h16', 1.6, '#4a3327', 'stroke-dasharray="7 2 10 2"') + `<g ${g}><path d="M30 0v-14l4-5h12l4 5V0z" fill="var(--kain)"/><ellipse cx="40" cy="-19" rx="6" ry="2" fill="#231812"/></g>` + kilap('M34-12v8', 1.6, 0.4) + `<g transform="translate(-6 -2) rotate(24)">` + P('M0 0L-4-11V-66L0-71L4-66V-11Z', '#d9a565', g) + teduh('M1-2L4-11V-66L1-70Z', 0.25) + P('M0 0L-4-11H4Z', '#231812') + garis('M-4-28h8M-4-46h8', 1.2, '#8a6146') + '</g>'
const tangga = bayang(6, 0, 136, 6) + [0, 1, 2, 3, 4].map((i) => { const x = -60 + i * 23, h = (i + 1) * 13; return `<g ${g}><path d="M${x} 0v-${h}h23V0z" fill="var(--rumah)"/><path d="M${x} -${h}l7-6h23l-7 6z" fill="${KERTAS}"/></g>` + teduh(`M${x} -${h}h23v3h-23z`, 0.2) + garis(`M${x + 5} -${h - 9}h7m-3 5h7`, 1, 'var(--garis)', 'opacity=".4"') }).join('') + P('M55 0v-65l7-6V-6z', 'var(--teduh)', g)
const timbangan = barang('timbangan', 0, 0, 1.45)
const harta = barang('koin', -34, 0, 1.05) + barang('peti', 14, 2, 1.15) + [[-6, 7], [4, 9], [40, 7], [48, 5]].map(([x, y]) => oval(x, y, 6, 3, '#e6bd55', 'stroke="#8a6146" stroke-width="1.3"') + oval(x, y - 0.5, 3, 1.4, '#f6dd94')).join('')
const hidangan = P('M-66 2Q0-14 66 2Q50 14 0 14T-66 2Z', 'var(--merah)', g) + garis('M-56 3Q0-9 56 3Q42 11 0 11T-56 3Z', 1.2, '#f1e2c8', 'stroke-dasharray="4 3"') + barang('roti', -26, 4, 0.95) + barang('kurma', 26, 4, 0.9) + gentong(0, 3, 0.95)
const ladang = [[-96, -14, 0.42], [-64, -14, 0.42], [-32, -14, 0.42], [0, -14, 0.42], [32, -14, 0.42], [64, -14, 0.42], [96, -14, 0.42], [-88, 0, 0.62], [-44, 0, 0.62], [0, 0, 0.62], [44, 0, 0.62], [88, 0, 0.62]]
const petak = P('M-112-10Q0-24 112-10L124 8Q0-6-124 8Z', 'var(--bukit2)', 'opacity=".5"') + garis('M-108-8Q0-22 108-8M-118 4Q0-10 118 4', 2, 'var(--batang)', 'opacity=".45"')
const pelita = bayang(3, 0, 58, 4) + P('M-20-2Q-32-16-13-21H8Q22-22 33-17Q32-9 20-7Q12-2 8-2Z', '#c08f5c', g) + teduh('M4-21h6Q22-22 33-17Q32-9 20-7Q12-2 4-2Q10-10 4-21Z', 0.22) + P('M-13-2h17l5 5h-27z', 'var(--batang)', g) + garis('M-20-17q-15-4-13 6q3 8 14 4', 5) + garis('M-20-17q-15-4-13 6q3 8 14 4', 2.4, '#c08f5c') + oval(-3, -21, 8, 2.6, 'var(--gelap)', g) + garis('M-14-12h22', 1.4, EMAS, 'stroke-dasharray="3 2"')
const apiPelita = T(30, -17, 1, G('g-api', P('M-6 0Q-10-12 1-28Q11-13 6 0Z', '#eb9a3e') + P('M-3 0Q-5-8 1-17Q7-9 3 0Z', '#fff1c4')))
const lentera = garis('M0-120V-62', 1.8) + bulat(0, -60, 4, 'none', 'stroke="var(--garis)" stroke-width="2"') + P('M-13-46Q-10-56 0-58Q10-56 13-46Z', EMAS, g) + P('M-13-46H13L9-14H-9Z', '#5a758f', g) + P('M-10-14h20l3 6h-26z', EMAS, g)
const lenteraNyala = P('M-11-44.500H11L8-15.500H-8Z', '#ffdf98') + P('M-3-16Q-7-26 0-37Q7-26 3-16Z', '#fffcf7') + garis('M-5-45l1.500 30M5-45l-1.500 30M-12-34h24', 1.4)
const sarang = garis('M-40-46L-6-6M40-46L6-6M0-58V46M-48 0H48M-36 36L36-36M-36-36L36 36M0-34L24-24L34 0L24 24L0 34L-24 24L-34 0L-24-24ZM0-20L14-14L20 0L14 14L0 20L-14 14L-20 0L-14-14Z', 1.6, '#fffcf7')

/* Lapisan, dari belakang ke depan. */
const LAPIS = ['langit', 'jauh', 'cahaya', 'lantai', 'tengah', 'depan', 'udara']
/** nama: [isi, lapisan, y bawaan, cara tampil, bagian yang bercahaya (selalu), bagian yang bercahaya hanya di malam hari] */
const [isiRumah, rumahNyala] = deretRumah([[-28, 0, 56, 50]]), [isiDesa, desaNyala] = deretRumah([[-80, -7, 38, 34], [38, -6, 36, 32], [-30, 0, 52, 46]])
const BENDA = {
  mushaf: [T(0, 0, 1.05, mushaf), 'depan', 180, 'naik', '', pendar(0, -44, 84, 0.6) + T(0, 0, 1.05, mushaf)],
  rumah: [isiRumah + gentong(-36, 5, 0.75), 'tengah', 166, 'naik', '', rumahNyala], desa: [kurma(-92, -4, 0.85) + isiDesa + gentong(-40, 4, 0.65) + rumput(82, 3, 0.55), 'tengah', 165, 'naik', '', desaNyala],
  benteng: [benteng(0, 0, 1.7), 'tengah', 164, 'naik', '', nyala(-4, -42, 8, 12)], kota: [T(0, 0, 0.95, kota), 'tengah', 164, 'naik', '', T(0, 0, 0.95, kotaNyala)],
  kabah: [T(0, 0, 1.4, `<g style="--tg:1.6">${kabah}</g>`), 'tengah', 166, 'naik'], masjid: [T(0, 0, 0.95, masjid), 'tengah', 164, 'naik', '', T(0, 0, 0.95, masjidNyala)],
  istana: [T(0, 0, 1.12, TENGARA.istana()), 'tengah', 164, 'naik', '', T(0, 0, 1.12, [-34, 0, 34].map((x) => bulat(x, -14, 20, 'url(#cahaya)', 'opacity=".5"') + P(`M${x - (x ? 6 : 10)} 0v-${x ? 21 : 25}q${x ? 6 : 10}-${x ? 10 : 15} ${x ? 12 : 20} 0V0z`, '#f3bd62', 'opacity=".85"')).join(''))],
  tenda: [tenda(0, 0, 1.4), 'tengah', 170, 'naik'], kemah: [tenda(-6, -10, 0.85, 'var(--teduh)') + tenda(-44, 0, 1.12) + tenda(42, 2, 1.05, '#c9a27c') + gentong(0, 5, 0.7), 'tengah', 170, 'naik'],
  takhta: [T(0, 0, 0.95, takhta), 'tengah', 176, 'naik'], pilar: [bayang(3, 0, 48, 5) + `<g ${g}><path d="M-11-6v-74h22v74z" fill="var(--rumah)"/><path d="M-18-80h36v-9h-36zM-18 0h36v-8h-36z" fill="var(--teduh)"/></g>` + teduh('M3-79h8v71H3z', 0.17) + garis('M-5-76v66M1-76v66', 1, 'var(--garis)', 'opacity=".4"'), 'tengah', 166, 'naik'],
  tembok: [bayang(4, 0, 128, 5) + susunBata(-55, 0, 5, 4) + P('M-58-44h116l6-6h-116z', '#d9bd95', g) + P('M55 0v-44l8-6V-5z', '#8a6146', g), 'tengah', 168, 'naik'],
  reruntuhan: [reruntuhan, 'tengah', 166], gerbang: [bayang(4, 0, 124, 5) + `<g ${g}><path d="M-52 0v-82H52V0H26v-40q-26-34-52 0V0z" fill="var(--rumah)"/><path d="M-58-82H58v-10H-58z" fill="var(--teduh)"/><path d="M-26 0v-40l-15 6V6zM26 0v-40l15 6V6z" fill="var(--batang)"/></g>` + teduh('M42-81h9V-1H42z', 0.16) + garis('M-34-6v-28M34-6v-28M-40-14l12-4M40-14l-12-4', 1.2) + garis('M-52-76H52', 1.8, EMAS, 'stroke-dasharray="3 4"') + garis('M-30-42q30-38 60 0', 3.4, 'var(--teduh)'), 'tengah', 164, 'naik'],
  pintu: [bayang(4, 0, 84, 5) + kusen + daunPintu + ambang, 'tengah', 170, 'naik'],
  pintubuka: [bayang(4, 0, 96, 5) + kusen + P('M-22 0v-56q22-27 44 0V0z', '#f3bd62', g) + P('M-12 0v-52q12-16 24 0V0z', '#fff1c4') + ambang + P('M-22 0v-56l-17-5V7zM22 0v-56l17-5V7z', 'var(--batang)', g) + garis('M-28 2v-60M-33 4v-63M28 2v-60M33 4v-63', 1) + garis('M-23-18l15 0', 0) + P('M-20 5h40l16 16h-72z', '#fff1c4', 'opacity=".6"'), 'tengah', 168, '', P('M-20-2v-53q20-24 40 0v53z', '#f8cf7c') + P('M-12-2v-49q12-16 24 0v49z', '#fff1c4') + bulat(0, -28, 62, 'url(#cahaya)', 'opacity=".5"')],
  tangga: [tangga, 'tengah', 172, 'naik'], jembatan: [T(0, 0, 0.95, jembatan), 'tengah', 166, 'naik'], sumur: [T(0, 0, 0.95, TENGARA.sumur()), 'tengah', 170, 'naik'],
  mataair: [mataair, 'depan', 172, 'tumbuh'],
  sungai: [P('M-240-16Q-110-28 0-16T240-26V12Q100 26 0 14T-240 26Z', '#c9a679') + P('M-240-12Q-110-24 0-12T240-22V8Q100 22 0 10T-240 22Z', 'var(--laut)', g) + P('M-240-10Q-110-22 0-10T240-20V-10Q100 4 0-3T-240 0Z', '#a9c2d8', 'opacity=".7"') + G('g-apung', garis([[-160, 6], [-96, -4], [-30, 4], [36, -4], [104, 4], [160, -8]].map(([x, y]) => `M${x} ${y}h20m6 0h7`).join(''), 1.9, '#eef5fa')) + batu(-128, 24, 0.6) + batu(120, 20, 0.7) + rumput(-76, 22, 0.7) + rumput(70, 21, 0.65), 'lantai', 160],
  laut: [P('M-240-18Q-120-23 0-18T240-20V60H-240Z', 'var(--laut)') + garis('M-240-18Q-120-23 0-18T240-20', 1.8, '#dfeaf3') + P('M-240 4Q-120-4 0 4T240 1V60H-240Z', '#6d8cab') + garis([[-168, -9], [-96, -12], [-10, -8], [60, -12], [140, -9]].map(([x, y]) => `M${x} ${y}h20m6 0h7`).join(''), 1.6, 'var(--ombak)', 'opacity=".85"') + G('g-ombak', ombak([[-176, 10], [-104, 20], [-30, 12], [48, 21], [116, 11], [164, 22], [-60, 30], [84, 32]], 2.8)), 'lantai', 150],
  pantai: [P('M-240 6Q-150-6-60 3T90-1T240 4V60H-240Z', '#fffcf7', 'opacity=".85"') + P('M-240 10Q-150-2-60 7T90 3T240 8V60H-240Z', 'var(--pasir)') + P('M-240 26Q-120 16 0 24T240 20V60H-240Z', 'var(--pasir2)') + kerikil(-60, 20) + kerikil(90, 24), 'lantai', 154],
  belah: [P('M-240-26H-22L-78 64H-240ZM240-26H22L78 64H240Z', 'var(--laut)', g) + P('M-22-26L-78 64H-52L-14-20ZM22-26L78 64H52L14-20Z', '#5b7a98', g) + P('M-14-20L-52 64H52L14-20Z', 'var(--pasir2)') + garis('M-30-24Q-46 8-82 40M-44-24Q-70 6-108 34M30-24Q46 8 82 40M44-24Q70 6 108 34', 2, '#a9c2d8') + G('g-ombak', garis('M-240-26q9-9 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0M24-26q9-9 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0', 4, '#fffcf7')) + kerikil(-8, 12) + kerikil(6, 28), 'lantai', 146],
  kapal: [T(0, 0, 1.15, kapal(0, 0, 1)) + ombak([[-46, 8], [-6, 10], [28, 6]], 2.8), 'tengah', 160], bahtera: [T(0, 0, 0.92, bahtera), 'tengah', 160],
  kurma: [ayun(kurma(0, 0, 1.35)) + rumput(-14, 3, 0.55), 'tengah', 170, 'tumbuh'], pohon: [ayun(T(0, 0, 1.12, pohon())), 'tengah', 170, 'tumbuh'], buahpohon: [ayun(T(0, 0, 1.12, pohon('#d9702f'))) + [[-24, 5], [20, 7]].map(([x, y]) => bulat(x, y, 3.8, '#d9702f', 'stroke="var(--garis)" stroke-width="1.1"')).join(''), 'tengah', 170, 'tumbuh'],
  zaitun: [ayun(T(0, 0, 1.05, pohon('#3f4a2c', ['#7d8f62', '#5f7150', '#a9b88a']))), 'tengah', 170, 'tumbuh'], anggur: [T(0, 0, 0.88, TENGARA.kebun()), 'tengah', 168, 'tumbuh'],
  kering: [bayang(4, 0, 56, 4) + P('M-7 1Q-2-18-5-30L-25-48L-22-51L-5-38L-7-60L-3-61L1-40L16-60L20-58L7-34L27-42L28-38L6-25Q4-10 8 1Z', '#7d6250', g) + teduh('M2-28L7-34L27-42L28-38L6-25Q4-10 8 1H3Q0-12 2-28Z', 0.3) + garis('M-17-43l-10 1M12-54l1-9M20-39l8 5M-6-52l-7-6', 2.2) + garis('M-30 5l12-3 8 4M12 5l10-3 9 4', 1.3, 'var(--garis)', 'opacity=".6"'), 'tengah', 172],
  tumbang: [bayang(0, 4, 118, 5) + P('M-50-6Q-52-16-42-17L22-20L36-34L39-31L30-19L50-22L51-18L30-10L40 0L36 3L20-7L-42 0Z', 'var(--batang)', g) + teduh('M-46-5L20-11L36 0L36 3L20-7L-42 0Z', 0.28) + oval(-46, -9, 5, 8, '#d9b27c', g) + oval(-46, -9, 2, 4, 'none', 'stroke="#8a6146" stroke-width="1"') + garis('M-34-10h16M-10-13h18', 1), 'depan', 176],
  tunas: [tunas(1.15), 'depan', 176, 'tumbuh'], ladang: [petak + ladang.map(([x, y, s], i) => T(x, y + 6 + Math.abs(x) * 0.06, s, ayun(helai(1.1), (i % 4) * 0.3))).join(''), 'depan', 172, 'tumbuh'],
  gandum: [bayang(2, 0, 96, 4) + [-30, 30, 0].map((x, i) => T(x, i === 2 ? 5 : -2, i === 2 ? 1.05 : 0.9, ayun(bulir, i * 0.4))).join(''), 'depan', 174, 'tumbuh'],
  semak: [bayang(3, 0, 58, 4) + P('M-27 0Q-35-12-22-17Q-18-30-3-25Q10-33 18-20Q32-18 27 0Z', 'var(--daun)', g) + P('M-27 0Q-31-6-29-10Q-18-4-8-10Q4-4 14-11Q22-6 29-10Q29-4 27 0Z', 'var(--daun2)') + garis('M-16-16q4-4 8 0M2-19q4-4 8 0M-3-11q4-4 8 0', 1.6, 'var(--daun3)'), 'depan', 176, 'tumbuh'],
  duri: [bayang(0, 0, 56, 3) + garis('M-20 0q4-22 16-30M0 0q0-20 14-28M14 0q10-10 20-12M-12-18l-10-4M6-18l-8-8M22-8l2-10M-16-10l7-5M2-10l7-3', 3, '#6b5142'), 'depan', 176],
  batu: [batu(-22, 1, 1) + batu(3, 0, 1.75) + batu(30, 4, 0.8) + kerikil(-6, 8), 'depan', 174, 'naik'], bukit: [gunung(0, 0, 190, 78), 'jauh', 150, 'naik'], gunung: [gunung(0, 0, 232, 116, 'bukit') + kerikil(-60, 6), 'jauh', 152, 'naik'], gua: [gua, 'tengah', 158],
  jalan: [jalan('#fff3d0', '#e3c08a') + batu(-34, 8, 0.4) + batu(38, 2, 0.4) + kerikil(28, 18), 'lantai', 166, 'tumbuh-atas'], jalangelap: [jalan('#7a665c', '#5b4a43') + batu(34, 6, 0.6) + batu(-40, 6, 0.5), 'lantai', 166],
  cabang: [P('M-20 24Q0-4-56-18T-132-30H-114Q-34-24-6-12T22 24Z', '#8a7365', 'stroke="#6b5142" stroke-width="1.6"') + P('M-20 24Q-4-2 54-14T118-30H136Q104-14 68-6T28 24Z', '#fff3d0', 'stroke="#d3a878" stroke-width="1.6"') + mataPanah('var(--rumah)', 'var(--teduh)'), 'lantai', 166],
  jejak: [[-70, -46, -20, 6, 32, 58].map((x, i) => T(x, (i % 2) * 8 - i * 0.8, 1, `<g transform="rotate(${i % 2 ? 96 : 84})">` + P('M-3-7Q0-10 3-7Q4-2 2 1Q4 5 1 8Q-2 9-3 5Q-1 1-3-2Z', '#8a6146', 'opacity=".8"') + '</g>')).join(''), 'depan', 176],
  matahari: [matahari(0, 0, 19), 'langit', 46, 'naik'], bulan: ['', 'langit', 40, 'naik', bulat(0, 0, 32, '#fff3d6', 'opacity=".12"') + bulat(0, 0, 24, '#fff3d6', 'opacity=".14"') + T(0, 0, 0.74, P('M5-23A24 24 0 1 0 23 8A20 20 0 0 1 5-23Z', '#fff3d6'))],
  belahbulan: ['', 'langit', 44, '', bulat(0, 0, 34, '#fff3d6', 'opacity=".14"') + P('M-5-18a18 18 0 0 0 0 36l3-8-4-9 5-9z', '#fff3d6') + P('M9-19a18 18 0 0 1 0 36l-4-9 5-8-5-9z', '#fff3d6')],
  bintang: ['', 'langit', 40, '', bulat(0, 0, 26, 'url(#cahaya)', 'opacity=".7"') + [[0, 0, 13], [-34, 12, 5.5], [32, -9, 6.5]].map(([x, y, s], i) => T(x, y, s / 13, G('g-kedip', P('M0-13Q1.500-2.500 13 0Q1.500 2.500 0 13Q-1.500 2.500-13 0Q-1.500-2.500 0-13Z', '#fff8e6'), i * 0.6))).join('')],
  awan: [G('g-apung', awan(-52, 14, 1.35)), 'langit', 40], mendung: [G('g-apung', awanGelap(0, 0, 1)), 'langit', 36],
  hujan: [G('g-apung', awanGelap(-88, -26, 1.05) + awanGelap(76, -30, 1.15) + awanGelap(0, -34, 0.9)) + Array.from({ length: 15 }, (_, i) => G('g-hujan', garis(`M${-126 + i * 18} ${(i % 3) * 12}l-4 13`, 2, i % 2 ? '#a9c2d8' : '#7d9ab5'), (i * 0.31) % 1.1)).join(''), 'udara', 58],
  kilat: ['', 'udara', 74, '', G('g-kedip', bulat(2, 4, 46, 'url(#cahaya)', 'opacity=".55"') + P('M8-34L-14 8H-1L-10 40L20-4H6L18-34Z', '#ffdf98', 'stroke="#d9a95b" stroke-width="1.8" stroke-linejoin="round"'))],
  angin: [G('g-apung', garis('M-78 0H16q18-1 14-13q-6-9-15-2M-50 15H60q16 2 10 15q-7 8-14 0M-92 30H-8M8 31h18M-34-13h26', 3.6, '#fffcf7', 'opacity=".9"') + P('M-16-26q8-7 14 0q-7 6-14 0zM44-8q8-6 13 1q-8 5-13-1zM-60 21q7-6 12 1q-7 5-12-1z', 'var(--daun3)', 'stroke="var(--daun2)" stroke-width="1"')), 'udara', 84],
  kabut: [G('g-apung', [[-104, 6, 78], [-30, -14, 92], [54, 4, 88], [122, -8, 70], [0, 20, 96]].map(([x, y, r]) => oval(x, y, r, r * 0.36, 'url(#kabut)')).join('')) + garis('M-112 10q12-7 24 0t24 0M-20-10q12-7 24 0t24 0M60 14q12-7 24 0t24 0', 2.4, '#efe9e2', 'opacity=".4"'), 'udara', 116],
  cahaya: [pendar(0, 0, 92) + berkas, 'cahaya', 112], gelap: [kotak(-400, -200, 800, 400, '#14263d', 'opacity=".55"'), 'udara', 95],
  lentera: [lentera, 'tengah', 108, '', lenteraNyala + pendar(0, -30, 40, 0.75)], pelita: [T(-12, 0, 1.3, pelita), 'depan', 178, 'tumbuh', T(-12, 0, 1.3, pendar(30, -26, 44, 0.8) + apiPelita)],
  api: [kayu, 'depan', 176, 'tumbuh', pendar(0, -26, 76, 0.75) + T(0, -4, 1, api(0.95))], padam: [kayu + asap, 'depan', 176], asap: [asap, 'udara', 134],
  timbangan: [timbangan, 'depan', 178, 'naik'], gulungan: [gulung, 'depan', 176, 'naik'], lembaran: [[[-46, 2, -9], [46, 2, 9], [0, 8, 0]].map(([x, y, d]) => `<g transform="translate(${x} ${y}) rotate(${d})">${barang('gulungan', 0, 0, 1.25)}</g>`).join(''), 'depan', 170, 'naik'],
  pena: [pena, 'depan', 176, 'naik'], kunci: [barang('kunci', 0, 0, 1.4), 'depan', 176, 'naik'], peti: [barang('peti', 0, 0, 1.45), 'depan', 178, 'naik'], harta: [harta, 'depan', 176, 'tumbuh'],
  kantong: [barang('kantong', 0, 0, 1.35), 'depan', 178, 'naik'], keranjang: [barang('keranjang', 0, 0, 1.4), 'depan', 178, 'naik'], bejana: [gentong(-26, -2, 1.5) + barang('bejana', 10, 2, 1.35), 'depan', 176, 'naik'],
  ciduk: [barang('bejana', 0, 0, 1.7), 'depan', 180, 'naik'], masjidaqsa: [T(0, 0, 0.95, TENGARA.aqsa()), 'tengah', 164, 'naik'],
  susu: [T(0, 0, 1.3, segelas(0, '#fffcf7')) + gentong(-40, 0, 1.4), 'depan', 176, 'naik'], hidangan: [hidangan, 'depan', 172, 'naik'],
  madu: [bayang(3, 0, 56, 4) + P('M-18-2Q-32-20-17-34H17Q32-20 18-2Q0 4-18-2Z', EMAS, g) + teduh('M6 0Q22-16 10-34H17Q32-20 18-2Q12 0 6 0Z', 0.2) + P('M-19-42h38v8h-38z', '#a5764f', g) + kilap('M-19-24q-2 8 3 15', 2.4) + P('M-12-34h24q1 9-4 9q-4 0-4 5q-1 4-4 0q0-6-5-6q-7 0-7-8z', '#c4862f') + garis('M8-42L24-62', 4.4) + garis('M8-42L24-62', 2.2, '#c9a27c'), 'depan', 176, 'naik'],
  panji: [panji('#5f8a66', 1.05), 'tengah', 170, 'naik'], panjigelap: [panji('#3b2a22', 1.05), 'tengah', 170, 'naik'], barisan: [[-64, -32, 0, 32, 64].map((x, i) => T(x, (i % 2) * 7 - 4, i % 2 ? 0.92 : 0.8, panji('#5f8a66'))).join(''), 'tengah', 170, 'naik'],
  perisai: [barang('perisai', 0, 0, 1.45), 'depan', 178, 'naik'], tongkat: [bayang(6, 0, 34, 3) + `<g transform="rotate(8)">` + garis('M0 0Q3-30 0-62Q0-76-10-74', 7) + garis('M0 0Q3-30 0-62Q0-76-10-74', 4, '#a5764f') + garis('M1-20l-2-3M1-42l-2-3', 1.2) + '</g>' + batu(8, 3, 0.55), 'depan', 176, 'naik'],
  tali: [ayun(garis('M0-190V0', 12, 'var(--garis)') + garis('M0-190V0', 8.4, '#e0b670') + garis(Array.from({ length: 20 }, (_, i) => `M-4-${188 - i * 9.6}q3 5 8 6`).join(''), 1.4, '#8a6146') + P('M-7-6h14l3 12-4-2-3 5-3-5-3 5-3-5-4 2z', '#e0b670', g) + garis('M-7-8h14', 4, 'var(--merah)')), 'depan', 158],
  rantai: [barang('rantai', 0, 0, 1.6), 'depan', 176], jala: [`<g ${g}><path d="M-52 4v-66h6V4zM46 8v-66h6V8z" fill="var(--batang)"/></g>` + ayun(garis('M-46-58Q0-34 46-54M-46-46Q0-22 46-42M-46-34Q0-10 46-30M-46-22Q0 2 46-18M-34-53v35M-22-49v37M-10-46v38M2-45v38M14-46v37M26-48v36M38-51v36', 1.4, '#6b4735')) + [-34, -10, 14, 38].map((x) => bulat(x, -52 + (34 - Math.abs(x)) * 0.16, 2.4, EMAS, 'stroke="var(--garis)" stroke-width="1"')).join(''), 'tengah', 170],
  sarang: [sarang, 'depan', 74], jampasir: [T(0, 0, 0.95, jampasir), 'depan', 176, 'naik'], batas: [garis('M0-95V40', 3, '#fffcf7', 'stroke-dasharray="2 10"'), 'depan', 100],
  tanya: [[[-60, 0, 30], [-12, -22, 44], [42, 0, 36]].map(([x, y, s], i) => G('g-timbul', `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="800" fill="#78513d">?</text>`, i * 0.35)).join(''), 'udara', 84],
}

/** Satu benda sebagai [isi, lampu], untuk gambar yang disusun tangan (gambar.js). */
export const benda = (nama, x, s = 1, y = BENDA[nama][2]) => [T(x, y, s, BENDA[nama][0]), T(x, y, s, BENDA[nama][4] ?? ''), T(x, y, s, BENDA[nama][5] ?? '')]

function urai(teks) {
  const m = teks.match(/^(\d-\d|-?\d):([a-z]+)(?:@(-?\d+)(?:,([\d.]+))?(?:,(\d+))?)?$/)
  if (!m || !BENDA[m[2]]) throw new RangeError(teks)
  const [, tahap, nama, x = 200, s = 1, y] = m, [dari, sampai] = tahap.split('-').map(Number)
  return { nama, dari, sampai, x: Number(x), s: Number(s), y: Number(y ?? BENDA[nama][2]), lapis: LAPIS.indexOf(BENDA[nama][1]) }
}
const GELAP = new Set(['malam', 'badai'])
/** Matahari tidak menetap saat langitnya sudah gelap, dan bulan, bintang, atau hujan badai tidak menetap saat langitnya sudah terang. */
function batasLangit(b, masa) {
  if (b.sampai) return b.sampai
  const kini = masa.findLast((m) => m.dari <= b.dari).nama
  const usai = b.nama === 'matahari' ? (n) => GELAP.has(n) : kini === 'malam' && ['bulan', 'bintang'].includes(b.nama) ? (n) => n !== 'malam' : kini === 'badai' && ['hujan', 'mendung', 'kilat', 'angin'].includes(b.nama) ? (n) => !GELAP.has(n) : null
  return usai ? masa.find((m) => m.dari > b.dari && usai(m.nama))?.dari : undefined
}

/** Isi <svg> untuk satu baris gambar. `id` menentukan bentuk bukit dan letak isiannya. */
export function rakit(spek, id = spek) {
  const [dasar, isi = ''] = spek.split('|')
  const langit = dasar.trim().split('>').map((t) => { const [nama, tahap = 0] = t.split(':').reverse(); if (!LANGIT[nama]) throw new RangeError(t); return [nama, Number(tahap)] })
  const masa = rentang(langit), daftar = isi.split(';').map((x) => x.trim()).filter(Boolean).map(urai)
  for (const b of daftar) b.sampai = batasLangit(b, masa)
  // Laut yang ditemani benda darat diberi pantai, supaya bendanya tidak berdiri di atas air.
  const laut = daftar.find((b) => b.nama === 'laut'), diAir = (b) => ['kapal', 'bahtera'].includes(b.nama)
  if (laut && daftar.some((b) => ['tengah', 'depan'].includes(LAPIS[b.lapis]) && !diAir(b))) {
    daftar.splice(daftar.indexOf(laut) + 1, 0, { ...urai('0:pantai'), dari: laut.dari, sampai: laut.sampai })
    for (const b of daftar) if (diAir(b)) b.y = 148
  }
  daftar.sort((a, b) => a.lapis - b.lapis || (a.lapis >= 4 ? a.y - b.y : 0))
  const gambar = (b, k) => { const [, , , gaya = ''] = BENDA[b.nama]; const i = BENDA[b.nama][k]; if (!i) return ''; const kelas = kelasTahap(b.dari, b.sampai); return G(kelas && b.dari ? `${kelas} ${gaya}`.trim() : kelas, T(b.x, b.y, b.s, i)) }
  const r = acak(`${id}-isian`), ada = (...n) => daftar.some((b) => n.includes(b.nama)), gunungBesar = daftar.filter((b) => ['gunung', 'gua', 'bukit'].includes(b.nama))
  const sesak = daftar.filter((b) => ['tengah', 'depan'].includes(LAPIS[b.lapis]) && !['tali', 'gua'].includes(b.nama)), air = ada('laut', 'belah')
  // Tempat kosong untuk isian: semak dan batu di depan, dan matahari terbit di antara benda-benda.
  const lega = (x) => Math.min(400, ...sesak.map((b) => Math.abs(b.x - x))), calon = [18, 66, 134, 200, 266, 336, 384]
  const isian = air ? '' : calon.filter((x) => lega(x) > 62 || ((x < 30 || x > 370) && lega(x) > 40)).slice(0, 4).map((x) => { const k = Math.round(x + r() * 14 - 7), y = 176 + Math.round(r() * 8); return r() < 0.55 ? rumput(k, y, 0.9) + kerikil(k + 16, y + 3) : batu(k, y, 0.8) + rumput(k + 17, y + 3, 0.6) }).join('')
  const kota = ada('rumah', 'desa', 'kota', 'masjid', 'kabah', 'istana', 'benteng'), kebun = ada('kurma', 'pohon', 'buahpohon', 'sungai', 'mataair', 'ladang', 'sumur', 'anggur')
  const jauh = air || !(kota || kebun) ? '' : `<g opacity=".8" style="--tg:3;--td:2">${Array.from({ length: 8 }, (_, i) => { const x = Math.round(10 + i * 49 + r() * 18), y = 143 + Math.round(r() * 3); return r() < 0.3 ? '' : kota && r() < 0.55 ? rumahJauh(x, y, 15 + Math.round(r() * 8), 10 + Math.round(r() * 8)) : kurma(x, y, 0.3 + r() * 0.1) }).join('')}</g>`
  const surya = ada('matahari', 'cahaya') ? null : [330, 70, 200, 265, 135].sort((a, b) => Math.min(120, lega(b)) - Math.min(120, lega(a)))[0]
  const lapisan = (n) => daftar.filter((b) => LAPIS[b.lapis] === n).map((b) => gambar(b, 0)).join('')
  const nyalaMalam = masa.filter((m) => m.nama === 'malam').map((m) => G(kelasTahap(m.dari, m.sampai), daftar.map((b) => gambar(b, 5)).join(''))).join('')
  return susun(id, langit, jauh + lapisan('cahaya') + lapisan('lantai') + lapisan('tengah') + isian + lapisan('depan') + lapisan('udara'), nyalaMalam + daftar.map((b) => gambar(b, 4)).join(''), {
    gunung: !gunungBesar.length && !air, surya, awan: !ada('awan', 'hujan', 'mendung'), atas: lapisan('langit'), belakang: lapisan('jauh'),
    bintangDi: (x, y) => gunungBesar.every((b) => Math.abs(x - b.x) > 70 * b.s || y < 30) && sesak.every((b) => Math.abs(x - b.x) > 36 || y < 40),
  })
}
