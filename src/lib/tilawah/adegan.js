// Perakit pemandangan dari satu baris teks di data juz ("gambar"). Hanya tempat, benda, tumbuhan, dan langit:
// tanpa makhluk bernyawa, dan tidak menggambarkan perkara gaib.
//   "latar>2:latar2 | 1:benda@x ; -3:benda@x,skala"
// Angka di depan benda = halaman bacaan saat ia muncul (0 = sejak awal), "-n" = hilang sejak halaman n. "@x,skala,y" boleh dihilangkan.
import { awan, batu, benteng, g, gunung, kurma, P, rumah, T, tenda } from '../sirah/gambar.js'

export const G = (kelas, isi, jeda = 0) => `<g class="${kelas}"${jeda ? ` style="--d:${jeda}s"` : ''}>${isi}</g>`
const garis = (d, w = 3, f = 'var(--garis)', s = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${s}/>`
const bulat = (x, y, r, f, s = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s}/>`
const kotak = (x, y, w, h, f, s = g) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${s}/>`
const oval = (x, y, rx, ry, f, s = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${s}/>`
export const sinar = (x, y, r, f = '#fff3d6', o = 0.5) => G('g-denyut', bulat(x, y, r, f, `opacity="${o}"`))
const bintang = [[34, 30], [80, 58], [124, 22], [170, 48], [226, 20], [262, 60], [318, 34], [366, 66], [350, 18]].map(([x, y], i) => G('g-kedip', bulat(x, y, i % 3 ? 1.7 : 2.8, '#fff3d6'), i * 0.37)).join('')
const awanDua = G('g-apung', awan(60, 46, 0.6) + awan(260, 32, 0.45))

/* ---- Latar: langit, gunung jauh, dan tanah ---- */
const latarDasar = (langit, isi, tanah, jauh = true) => kotak(0, 0, 400, 190, langit, '') + isi + (jauh ? gunung(80, 140, 230, 56, 'bukit2') + gunung(318, 140, 240, 66) : '') + P('M0 138Q200 124 400 140V190H0Z', tanah)
const LATAR = {
  siang: () => latarDasar('#cfdfec', awanDua, 'var(--pasir2)'),
  pagi: () => latarDasar('#f6e2bd', awanDua, 'var(--pasir)'),
  fajar: () => latarDasar('#eab98a', sinar(200, 108, 46) + bulat(200, 108, 24, '#fff3d6'), 'var(--pasir2)'),
  senja: () => latarDasar('#e59f6d', sinar(318, 104, 40) + bulat(318, 104, 22, '#fff3d6'), '#d3a878'),
  malam: () => latarDasar('#2f4c69', bintang, '#58463f'),
  badai: () => latarDasar('#5b6b7b', '', '#8a7462'),
  hijau: () => latarDasar('#cfdfec', awanDua, '#b9bd84'),
  laut: () => kotak(0, 0, 400, 190, '#cfdfec', '') + awanDua + P('M0 116H400V190H0Z', 'var(--laut)') + G('g-ombak', [[30, 136], [120, 164], [230, 142], [330, 170], [70, 182], [290, 130]].map(([x, y]) => garis(`M${x} ${y}q9-8 18 0t18 0`, 3, 'var(--ombak)')).join('')),
  // Tanpa gunung jauh: untuk gambar kata, supaya hanya benda yang dimaksud yang menonjol.
  datarsiang: () => latarDasar('#cfdfec', awanDua, 'var(--pasir2)', false),
  datarpagi: () => latarDasar('#f6e2bd', '', 'var(--pasir)', false),
  datarhijau: () => latarDasar('#cfdfec', awanDua, '#b9bd84', false),
  datarmalam: () => latarDasar('#2f4c69', bintang, '#58463f', false),
  dalam: () => kotak(0, 0, 400, 190, '#e9d3ac', '') + [34, 366].map((x) => kotak(x - 9, 34, 18, 122, 'var(--rumah)') + kotak(x - 15, 26, 30, 9, 'var(--teduh)') + kotak(x - 15, 154, 30, 9, 'var(--teduh)')).join('') + P('M0 0H400V18Q350 38 300 18T200 18T100 18T0 18Z', '#a94236', g) + P('M0 158H400V190H0Z', '#a98f70'),
}

/* ---- Benda: digambar di titik alasnya (0, 0), lalu digeser. [gambar, y bawaan, cara tampil] ---- */
const mushaf = `<g ${g}><path d="M-34 0L20-30M34 0L-20-30" stroke="var(--batang)" stroke-width="8"/><path d="M0-32Q-24-46-50-36V-64Q-24-74 0-60Z" fill="#fffcf7"/><path d="M0-32Q24-46 50-36V-64Q24-74 0-60Z" fill="#fbf1de"/>${garis('M-42-57q18-6 34 2M-42-49q18-6 34 2M8-55q18-8 34-2M8-47q18-8 34-2', 2, '#d9a95b')}</g>`
const daunan = (x, y, r, f = 'var(--daun)') => bulat(x, y, r, f, g)
const pohon = (buah) => P('M-6 0L-3-34H4L7 0Z', 'var(--batang)', g) + daunan(-18, -44, 18) + daunan(18, -44, 18) + daunan(0, -58, 22) + (buah ? [[-18, -46], [-6, -62], [8, -52], [20, -40], [2, -40]].map(([x, y]) => bulat(x, y, 4, buah)).join('') : '')
const tunas = P('M-2 0Q0-14 -2-26L2-26Q4-14 2 0Z', 'var(--daun)') + P('M0-20Q-18-34-22-18Q-12-12 0-20ZM0-24Q16-40 22-24Q12-16 0-24Z', 'var(--daun)')
const bulir = [-14, 0, 14].map((x, i) => garis(`M${x} 0q${i - 1}-18 ${(i - 1) * 6}-34`, 2.5, '#b98a3a') + [0, 7, 14].map((d) => oval(x + (i - 1) * 6, -34 + d, 4, 5, '#d9a95b')).join('')).join('')
const api = G('g-api', P('M-22 0Q-32-26-10-44Q-10-28 2-62Q8-38 20-42Q32-18 20 0Z', '#d9702f') + P('M-12 0Q-18-18-4-28Q0-18 6-38Q18-14 11 0Z', '#f6c35b'))
const kayu = `<g ${g}><path d="M-28 4l54-12M28 4l-54-12" stroke="var(--batang)" stroke-width="8"/></g>`
const asap = [0, 1.1, 2.2].map((d) => G('g-asap', bulat(0, -10, 9, '#cfc6bb'), d)).join('')
const panji = (f) => garis('M0 0V-66', 3) + G('g-ayun', P('M0-64h26l-6 8 6 8H0z', f, g))
const gulungan = `<g ${g}><path d="M-30-2q-5-28 0-54q30-6 60 0q-5 26 0 54q-30 6-60 0z" fill="#fbf1de"/>${garis('M-18-42h36M-18-31h32M-18-20h36M-18-11h22', 2.5, '#4a3327')}</g>`
const awanGelap = G('g-apung', [[-60, 0, 32], [-20, -8, 40], [28, 2, 42], [68, -4, 30]].map(([x, y, r]) => oval(x, y, r, r * 0.55, '#3d4854')).join(''))
const hujan = [-60, -36, -12, 12, 36, 60].map((x, i) => G('g-hujan', garis(`M${x} 0l-5 16`, 3, '#bfd2e5'), (i * 0.31) % 1.1)).join('')
const BENDA = {
  mushaf: [mushaf, 176], rumah: [rumah(-22, 0, 40, 34), 166, 'naik'], desa: [rumah(-64, -6, 36, 30) + rumah(-16, 2, 42, 36) + rumah(36, -4, 32, 28), 166, 'naik'],
  benteng: [benteng(0, 0, 1.5), 164, 'naik'],
  kota: [benteng(-66, 0, 1.3) + benteng(66, 0, 1.3) + `<g ${g}><path d="M-48 0v-44h96v44z" fill="var(--rumah)"/><path d="M-20 0v-22q20-22 40 0v22z" fill="var(--gelap)"/></g>`, 164, 'naik'],
  kabah: [`<g ${g}><path d="M-26 0v-48h46v48z" fill="#3b2a22"/><path d="M20-48l12-8v48L20 0zM-26-48l12-8h46l-12 8z" fill="#5b4a43"/><path d="M-26-34h46l12-8" fill="none" stroke="#d9a95b" stroke-width="4"/><path d="M2 0v-20h11v20z" fill="#d9a95b"/></g>`, 162, 'naik'],
  masjid: [`<g ${g}><path d="M-64 0v-44h128v44z" fill="var(--rumah)"/><path d="M-36-44q36-46 72 0z" fill="#5f8a66"/>${[-44, 0, 44].map((x) => `<path d="M${x - 14} 0v-22q14-18 28 0v22z" fill="var(--gelap)"/>`).join('')}<path d="M68 0v-74h12V0z" fill="var(--teduh)"/><path d="M66-74l8-14 8 14z" fill="#5f8a66"/></g>`, 164, 'naik'],
  istana: [`<g ${g}><path d="M-80 0v-52h160V0z" fill="var(--rumah)"/><path d="M-86-52h172l-10-12h-152z" fill="var(--teduh)"/><path d="M-32-64v-22h64v22z" fill="var(--rumah)"/><path d="M-36-86q36-34 72 0z" fill="#d9a95b"/>${[-52, 0, 52].map((x) => `<path d="M${x - 14} 0v-28q14-20 28 0v28z" fill="var(--gelap)"/>`).join('')}</g>`, 164, 'naik'],
  tenda: [tenda(0, 0, 1.1), 170], kemah: [tenda(-40, 0, 1) + tenda(8, -6, 0.75, 'var(--teduh)') + tenda(50, 4, 0.9), 170],
  takhta: [`<g ${g}><path d="M-46 0h92v-12h-92z" fill="var(--teduh)"/><path d="M-30-12v-90q30-26 60 0v90z" fill="#a94236"/><path d="M-36-42h72v30h-72zM-40-60h12v48h-12zM28-60h12v48H28z" fill="#d9a95b"/></g>`, 174, 'naik'],
  pilar: [kotak(-9, -70, 18, 70, 'var(--rumah)') + kotak(-15, -79, 30, 9, 'var(--teduh)') + kotak(-15, -2, 30, 9, 'var(--teduh)'), 164, 'naik'],
  tembok: [[0, 1, 2].map((r) => [0, 1, 2, 3].map((k) => kotak(-48 + k * 24 + (r % 2) * 10, -14 - r * 14, 24, 14, '#8a7462')).join('')).join(''), 170, 'naik'],
  reruntuhan: [`<g ${g}><path d="M-60 0v-44l12-8 8 14 14-24 8 30V0zM4 0v-30l10-14 12 18 8-6V0zM40 0v-14l14-8 8 22z" fill="var(--teduh)"/></g>` + batu(-10, 4, 1) + batu(32, 8, 0.8) + batu(-72, 8, 0.7), 164],
  gerbang: [`<g ${g}><path d="M-44 0v-76h88V0H24v-38q-24-30-48 0V0z" fill="var(--rumah)"/><path d="M-50-76h100v-10H-50z" fill="var(--teduh)"/></g>`, 164, 'naik'],
  pintu: [`<g ${g}><path d="M-24 0v-56q24-30 48 0V0z" fill="#8a6146"/><path d="M0-72V0"/></g>` + bulat(-7, -30, 3, '#d9a95b') + bulat(7, -30, 3, '#d9a95b'), 166, 'naik'],
  pintubuka: [`<g ${g}><path d="M-24 0v-56q24-30 48 0V0z" fill="#ffe2a0"/><path d="M-24 0v-56l-20 8v56zM24 0v-56l20 8v56z" fill="#8a6146"/></g>`, 166],
  tangga: [[0, 1, 2, 3, 4].map((i) => kotak(-50 + i * 20, -(i + 1) * 13, 20, (i + 1) * 13, 'var(--teduh)')).join(''), 172, 'tumbuh'],
  jembatan: [`<g ${g}><path d="M-80 0q80-58 160 0h-22q-58-36-116 0z" fill="var(--batu)"/></g>` + garis('M-70-14v-16M-35-28v-16M0-33v-16M35-28v-16M70-14v-16M-70-30q70-42 140 0', 3), 168],
  sumur: [`<g ${g}><path d="M-30 0v-22h60V0q-30 12-60 0z" fill="var(--batu)"/>${oval(0, -22, 30, 8, '#7d9ab5')}<path d="M-25-20v-42M25-20v-42M-31-62h62" stroke="var(--batang)" stroke-width="5"/></g>` + garis('M0-60v28', 2), 172],
  mataair: [[-54, -18, 18, 54].map((x, i) => oval(x, 0, 15, 6, '#7d9ab5', g) + G('g-timbul', garis(`M${x} -4q-8-16-12-4M${x} -4q8-16 12-4M${x} -4v-18`, 2.5, '#bfd2e5'), i * 0.3)).join(''), 174, 'tumbuh'],
  sungai: [P('M-210-12Q-90-30 0-14T210-22V14Q90 26 0 14T-210 28Z', 'var(--laut)', 'stroke="var(--ombak)" stroke-width="4"') + G('g-apung', [-150, -60, 30, 120].map((x) => garis(`M${x} 2q9-7 18 0t18 0`, 3, 'var(--ombak)')).join('')), 160],
  laut: [P('M-210-20H210V60H-210Z', 'var(--laut)') + G('g-ombak', [[-170, 0], [-80, 14], [20, -2], [110, 18], [160, -4], [-30, 28]].map(([x, y]) => garis(`M${x} ${y}q9-8 18 0t18 0`, 3, 'var(--ombak)')).join('')), 150],
  belah: [P('M-210-24H-14L-64 60H-210ZM210-24H14L64 60H210Z', 'var(--laut)', 'stroke="var(--ombak)" stroke-width="5"'), 150],
  kapal: [G('g-ombak', P('M-44-12H44Q34 12 18 12H-20Q-38 8-44-12Z', 'var(--batang)', g) + garis('M0-12V-76', 3) + P('M4-74Q42-54 38-22H4ZM-4-66Q-34-48-30-22H-4Z', '#fffcf7', g)), 158],
  bahtera: [G('g-ombak', P('M-70-26H70Q56 12 30 12H-34Q-60 8-70-26Z', 'var(--batang)', g) + kotak(-38, -52, 76, 26, '#b98760') + P('M-46-52L0-72L46-52Z', 'var(--batang)', g) + [-22, 0, 22].map((x) => kotak(x - 5, -46, 10, 12, 'var(--gelap)')).join('')), 158],
  kurma: [G('g-ayun', kurma(0, 0, 1.15)), 166, 'tumbuh'], pohon: [G('g-ayun', pohon()), 168, 'tumbuh'], buahpohon: [G('g-ayun', pohon('#d9702f')), 168, 'tumbuh'],
  zaitun: [G('g-ayun', pohon('#4a5a3a')), 168, 'tumbuh'], anggur: [garis('M-40 0v-44M40 0v-44M-48-44h96', 5, 'var(--batang)') + [-30, -8, 14, 34].map((x) => daunan(x, -46, 10) + [[0, 0], [5, 0], [-5, 0], [2, 7], [-2, 7], [0, 13]].map(([a, b]) => bulat(x + a, -32 + b, 3.6, '#6b4a78')).join('')).join(''), 170, 'tumbuh'],
  kering: [garis('M0 0V-40M0-22L-18-42M0-30L16-52M-10-33l-12-1M9-42l12 2', 5, '#6b5142'), 170],
  tumbang: [P('M-44-6L30-18L34-8L-40 6Z', 'var(--batang)', g) + garis('M30-14l20-14M32-12l22 2M20-16l8-18', 4, '#6b5142'), 174],
  tunas: [G('g-ayun', tunas), 170, 'tumbuh'], ladang: [[-90, -54, -18, 18, 54, 90].map((x, i) => `<g transform="translate(${x} ${(i % 2) * 12 - 6})">${G('g-ayun', tunas, i * 0.3)}</g>`).join(''), 174, 'tumbuh'],
  gandum: [[-40, 0, 40].map((x, i) => `<g transform="translate(${x})">${G('g-ayun', bulir, i * 0.4)}</g>`).join(''), 172, 'tumbuh'],
  semak: [daunan(-14, -8, 11) + daunan(12, -9, 12) + daunan(0, -15, 14), 172, 'tumbuh'], duri: [garis('M-20 0q4-22 16-30M0 0q0-20 14-28M14 0q10-10 20-12M-12-18l-10-4M6-18l-8-8M22-8l2-10', 3, '#6b5142'), 172],
  batu: [batu(0, 0, 1.2), 172], bukit: [gunung(0, 0, 170, 70), 150, 'naik'], gunung: [gunung(0, 0, 220, 116), 150, 'naik'],
  gua: [gunung(0, 0, 200, 112) + P('M-22-18q2-36 26-34q24 2 22 34q-24 8-48 0z', 'var(--gelap)', g), 164],
  jalan: [P('M-8-42H20Q-24-16 30 0T2 26H-62Q-6 10-42-8T-8-42Z', '#fbe3a8'), 166, 'tumbuh-atas'],
  jalangelap: [P('M-8-42H20Q-24-16 30 0T2 26H-62Q-6 10-42-8T-8-42Z', '#7a665c'), 166],
  cabang: [P('M-14 24Q6-4-50-20T-118-40H-100Q-30-28-6-12T18 24Z', '#a98f70') + P('M-14 24Q-2-4 54-18T96-42H114Q96-20 64-10T24 24Z', '#fbf1de') + `<g ${g}><path d="M0-4v-56" stroke="var(--batang)" stroke-width="6"/><path d="M2-56h38l11 8-11 8H2zM-2-36h-34l-10 7 10 7h34z" fill="var(--rumah)"/></g>`, 166],
  jejak: [[-70, -42, -14, 14, 42, 70].map((x, i) => oval(x, (i % 2) * 7, 6, 3, '#8a6146')).join(''), 176],
  matahari: [sinar(0, 0, 38) + bulat(0, 0, 22, '#fff3d6'), 48, 'naik'], bulan: [bulat(0, 0, 17, '#fff3d6') + bulat(8, -5, 15, '#2f4c69'), 42, 'naik'],
  belahbulan: [P('M-4-17a17 17 0 0 0 0 34z', '#fff3d6') + P('M6-19a17 17 0 0 1 0 34z', '#fff3d6'), 44],
  bintang: [sinar(0, 0, 16, '#fff3d6', 0.35) + P('M0-13l3.5 9.5L13 0 3.500 3.500 0 13-3.500 3.500-13 0-3.500-3.500z', '#fff3d6'), 40],
  awan: [G('g-apung', awan(-34, 8, 0.9)), 42], mendung: [awanGelap, 36], hujan: [hujan, 58],
  kilat: [G('g-kedip', P('M6-30L-12 8H0L-8 36L18-4H4L14-30Z', '#ffe2a0', g)), 76],
  angin: [G('g-apung', garis('M-60 0h70q16 0 12-12M-40 14h90q14 2 8 14M-70 28h56', 4, '#fffcf7')), 80],
  kabut: [G('g-apung', [[-90, 0, 56], [-20, -18, 66], [60, 6, 62], [130, -8, 48]].map(([x, y, r]) => oval(x, y, r, r * 0.45, '#6f6660', 'opacity=".6"')).join('')), 112],
  cahaya: [sinar(0, 0, 62, '#ffe2a0', 0.5), 118], gelap: [kotak(-400, -200, 800, 400, '#1f2f42', 'opacity=".48"'), 95],
  lentera: [`<g ${g}><path d="M0-90v30" stroke-width="1.5"/><path d="M-9-52l9-9 9 9z" fill="var(--batang)"/><path d="M-10-52h20l-3 24H-7z" fill="#ffe2a0"/></g>` + sinar(0, -40, 26, '#e6b05c', 0.35), 100],
  pelita: [sinar(0, -30, 34, '#e6b05c', 0.4) + `<g ${g}><path d="M-28 0q4-22 28-22T28 0z" fill="var(--batang)"/></g>` + G('g-api', P('M-9-20Q-13-36 0-54Q13-36 9-20Z', '#f6c35b')), 170, 'tumbuh'],
  api: [kayu + api, 172, 'tumbuh'], padam: [kayu + asap, 172], asap: [asap, 130],
  timbangan: [`<g ${g}><path d="M-4 0v-74h8V0zM-26 0h52v-7h-52z" fill="var(--batang)"/><path d="M-54-68h108v-6H-54z" fill="#d9a95b"/></g>` + garis('M-50-68l-16 30M-50-68l16 30M50-68l-16 30M50-68l16 30', 2) + P('M-68-38h36q-2 14-18 14t-18-14zM32-38h36q-2 14-18 14t-18-14z', '#d9a95b', g) + bulat(0, -76, 6, '#d9a95b', g), 172, 'naik'],
  gulungan: [gulungan, 170, 'naik'], lembaran: [[-44, 0, 44].map((x, i) => `<g transform="translate(${x} ${i === 1 ? -10 : 0}) rotate(${(i - 1) * 8})">${gulungan}</g>`).join(''), 170, 'naik'],
  pena: [`<g ${g}><path d="M-30 0L-18-6L26-70L36-62L-8 2Z" fill="#d9a95b"/><path d="M-30 0l12-6 10 8z" fill="#3b2a22"/></g>` + garis('M-34 6q20-8 40 0t36-2', 2.5), 168, 'naik'],
  kunci: [`<g ${g}><path d="M-6-36h12V0H-6zM6-8h14v-8H6zM6-20h10v-8H6z" fill="#d9a95b"/></g>` + garis('M0-36a14 14 0 1 0 0-.1', 7, '#d9a95b'), 166, 'naik'],
  peti: [`<g ${g}><path d="M-36 0v-30h72V0z" fill="var(--batang)"/><path d="M-40-30q40-28 80 0z" fill="#b98760"/></g>` + garis('M-36-15h72M-16-30V0M16-30V0', 4, '#d9a95b'), 172, 'naik'],
  harta: [[[-30, 0], [0, 0], [30, 0], [-15, -10], [15, -10], [0, -20]].map(([x, y]) => oval(x, y - 6, 17, 8, '#d9a95b', g)).join(''), 172, 'tumbuh'],
  kantong: [`<g ${g}><path d="M-22 0q-10-24 14-36l-6-10h28l-6 10q24 12 14 36z" fill="#b98760"/></g>` + garis('M-9-36H9', 4, '#6b4735'), 172, 'naik'],
  keranjang: [[[-18, -28, '#d9702f'], [0, -34, '#a94236'], [18, -28, '#d9a95b'], [-6, -24, '#5f8a66'], [10, -24, '#6b4a78']].map(([x, y, f]) => bulat(x, y, 10, f, g)).join('') + P('M-36-22H36L26 0H-26Z', 'var(--batang)', g), 172, 'naik'],
  bejana: [`<g ${g}><path d="M-30-28h60q-2 28-30 28t-30-28z" fill="var(--batang)"/>${oval(0, -28, 30, 7, '#bfd2e5')}</g>`, 172, 'naik'],
  susu: [[-22, 22].map((x, i) => `<g ${g}><path d="M${x - 14}-36h28l-4 36h-20z" fill="#fbf1de"/>${oval(x, -36, 14, 4, i ? '#d9a95b' : '#fffcf7')}</g>`).join(''), 172, 'naik'],
  hidangan: [oval(0, -6, 54, 10, 'var(--teduh)', g) + P('M-30-10q8-24 30 0zM4-10q14-30 34 0z', '#d9a95b', g) + bulat(-38, -14, 7, '#a94236', g), 172, 'naik'],
  madu: [`<g ${g}><path d="M-20-34h40q10 34-20 34t-20-34z" fill="#d9a95b"/><path d="M-23-40h46v8h-46z" fill="var(--batang)"/></g>` + oval(-6, -20, 4, 9, '#fff3d6'), 172, 'naik'],
  panji: [panji('#5f8a66'), 166, 'naik'], panjigelap: [panji('#3b2a22'), 166, 'naik'],
  barisan: [[-60, -30, 0, 30, 60].map((x, i) => `<g transform="translate(${x} ${(i % 2) * 6})">${panji('#5f8a66')}</g>`).join(''), 166, 'naik'],
  perisai: [`<g ${g}><path d="M-24-52q18-2 24-10q6 8 24 10v24q-6 18-24 28q-18-10-24-28z" fill="#5a758f"/></g>`, 168, 'naik'],
  tongkat: [garis('M-4 0L6-62q2-12-12-10', 6, 'var(--batang)'), 170, 'naik'],
  tali: [G('g-ayun', garis('M0-190V0', 9, '#d9a95b') + garis('M-4-170l8 12M-4-140l8 12M-4-110l8 12M-4-80l8 12M-4-50l8 12M-4-20l8 12', 2.5, '#8a6146')), 164],
  rantai: [[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${-44 + i * 22}" cy="0" rx="15" ry="9" fill="none" stroke="#5b4a43" stroke-width="5"/>`).join(''), 166],
  jala: [garis('M-46-58Q0-34 46-52M-46-42Q0-18 46-36M-46-26Q0-2 46-20M-32-52v34M-16-46v36M0-44v36M16-45v34M32-49v32', 2, '#6b4735') + garis('M-46 0v-60M46 4v-60', 5, 'var(--batang)'), 172],
  sarang: [garis('M0-40L0 40M-40 0H40M-28-28L28 28M28-28L-28 28M0-30L21-21L30 0L21 21L0 30L-21 21L-30 0L-21-21ZM0-17L12-12L17 0L12 12L0 17L-12 12L-17 0L-12-12Z', 1.6, '#fffcf7'), 74],
  jampasir: [`<g ${g}><path d="M-22-64h44v6q-2 18-18 26q16 8 18 26v6h-44v-6q2-18 18-26q-16-8-18-26z" fill="#fbf1de"/><path d="M-28-70h56v7h-56zM-28 0h56v-7h-56z" fill="var(--batang)"/></g>` + P('M-12-48h24L0-34zM-16-8q16-22 32 0z', '#d9a95b'), 170, 'naik'],
  batas: [garis('M0-95V40', 3, '#fffcf7', 'stroke-dasharray="2 10"'), 100],
  pasak: [`<g ${g}><path d="M-6-34L6-34L3 0L0 6L-3 0Z" fill="#b98760"/><path d="M-10-34h20v-8h-20z" fill="var(--batang)"/></g>` + garis('M0-26q-10 4-8 10', 2.5, '#fbf1de'), 174],
  baju: [`<g ${g}><path d="M-22-72L-58-54L-48-30L-32-36V0H32V-36L48-30L58-54L22-72Q0-56-22-72Z" fill="#fffcf7"/><path d="M-10-66Q0-58 10-66M0-61V-34" fill="none"/><path d="M-32-8H32V0H-32Z" fill="#bfd2e5"/></g>`, 172, 'naik'],
  biji: [[[-34, 0], [-17, 0], [0, 0], [17, 0], [34, 0], [-25, -9], [-8, -9], [9, -9], [26, -9], [-16, -18], [1, -18], [17, -18], [-7, -27], [9, -27], [1, -35]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" transform="rotate(${(i * 37) % 50 - 25} ${x} ${y})" fill="${i % 3 ? '#d9a95b' : '#e6c07a'}" ${g}/>`).join(''), 172, 'tumbuh'],
  gundukan: [P('M-62 4Q-40-10-24-32Q-6-48 12-34Q34-8 62 4Z', '#a9825c', g) + [[-30, -6], [-8, -22], [14, -12], [34, -3], [2, -4], [-16, -14]].map(([x, y]) => oval(x, y, 3.5, 2.2, '#6b4735')).join('') + [[-54, 8], [48, 9], [70, 6]].map(([x, y]) => oval(x, y, 5, 3, '#a9825c', g)).join(''), 172],
  jalanjauh: [P('M-9-52H9Q16-34-4-22Q-34-4 78 0H-70Q-62-16-24-28Q-4-36-9-52Z', '#a98f70') + garis('M0-48Q4-34-16-24Q-40-10 0-2', 2.5, '#fffcf7', 'stroke-dasharray="5 7"'), 190],
  tetes: [[52, 34].map((r) => `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.24}" fill="${r > 40 ? '#bfd2e5' : '#7d9ab5'}" ${g}/>`).join('') + G('g-timbul', P('M0-92Q-30-52-30-36A30 30 0 0 0 30-36Q30-52 0-92Z', '#7d9ab5', g) + garis('M-17-36q1 14 13 17', 4, '#fffcf7')), 172],
  buku: [`<g ${g}><path d="M-40-4L-28-72H40L28-4Z" fill="#a94236"/><path d="M-40-4q-8 10 4 12H30L28-4Z" fill="#fbf1de"/><path d="M30 8L42-62L40-72L28-4Z" fill="#8a3329"/></g>` + garis('M-16-58H24M-19-44H12', 4, '#d9a95b') + garis('M-36 2H27', 1.5), 168, 'naik'],
  tanya: [[[-60, 0, 30], [-12, -22, 44], [42, 0, 36]].map(([x, y, s], i) => G('g-timbul', `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="800" fill="#78513d">?</text>`, i * 0.35)).join(''), 84],
}
export const NAMA_BENDA = Object.keys(BENDA)
export const NAMA_LATAR = Object.keys(LATAR)

function benda(teks) {
  const m = teks.match(/^(-?\d):([a-z]+)(?:@(-?\d+)(?:,([\d.]+))?(?:,(\d+))?)?$/)
  if (!m || !BENDA[m[2]]) throw new RangeError(teks)
  const [, tahap, nama, x = 200, s = 1, y] = m
  const [isi, dasar, gaya = ''] = BENDA[nama]
  const n = Math.abs(Number(tahap))
  const kelas = tahap.startsWith('-') ? `h${n}` : n ? `m${n} ${gaya}`.trim() : ''
  const gambar = T(Number(x), Number(y ?? dasar), Number(s), isi)
  return kelas ? G(kelas, gambar) : gambar
}

function latar(teks) {
  const [nama, tahap] = teks.split(':').reverse()
  if (!LATAR[nama]) throw new RangeError(teks)
  return tahap ? G(`m${tahap}`, LATAR[nama]()) : LATAR[nama]()
}

/** Isi <svg> untuk satu baris gambar. */
export function rakit(spek) {
  const [dasar, isi = ''] = spek.split('|')
  return dasar.trim().split('>').map(latar).join('') + isi.split(';').map((x) => x.trim()).filter(Boolean).map(benda).join('')
}
