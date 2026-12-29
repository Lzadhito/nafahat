// Pemandangan bergerak untuk singgahan tafsir. Hanya tempat, benda, tumbuhan, dan langit: tanpa makhluk bernyawa, dan tidak menggambarkan perkara gaib.
// Satu gambar berubah mengikuti halaman yang dibaca. Kelas di dalamnya (diatur di styles.css, "Gambar tafsir"):
//   m1–m4 = tampil sejak halaman bacaan ke-n; h1–h4 = hilang sejak halaman ke-n; naik/tumbuh = cara tampilnya; g-* = gerakan yang berulang.
// Kelas gerak dipasang pada <g> tersendiri karena transform CSS menimpa atribut transform.
import { awan, batu, benteng, g, gunung, kurma, P, rumah, T, tenda } from '../sirah/gambar.js'

const G = (kelas, isi, jeda = 0) => `<g class="${kelas}"${jeda ? ` style="--d:${jeda}s"` : ''}>${isi}</g>`
const langit = (f, k = '') => `<rect class="${k}" width="400" height="190" fill="${f}"/>`
const tanah = (f, y = 150) => P(`M0 ${y}Q200 ${y - 14} 400 ${y + 2}V190H0Z`, f)
const matahari = (x, y, r = 24) => G('g-denyut', `<circle cx="${x}" cy="${y}" r="${r + 14}" fill="#fff3d6" opacity=".45"/>`) + `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff3d6"/>`
const bintang = [[34, 30], [80, 58], [124, 22], [170, 48], [226, 20], [262, 60], [318, 34], [366, 66], [350, 18]].map(([x, y], i) => G('g-kedip', `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.7 : 2.8}" fill="#fff3d6"/>`, i * 0.37)).join('')
const bulan = (x, y, l) => `<circle cx="${x}" cy="${y}" r="17" fill="#fff3d6"/><circle cx="${x + 8}" cy="${y - 5}" r="15" fill="${l}"/>`
const arak = (y, s = 0.6, d = 0) => G('g-apung', awan(60, y, s) + awan(250, y - 16, s * 0.8), d)
const ayun = (i, d = 0) => G('g-ayun', i, d)
const mushaf = (x, y, s) => T(x, y, s, `<g ${g}><path d="M-34 26L20-4M34 26L-20-4" stroke="var(--batang)" stroke-width="8"/><path d="M0-6Q-24-20-50-10V-38Q-24-48 0-34Z" fill="#fffcf7"/><path d="M0-6Q24-20 50-10V-38Q24-48 0-34Z" fill="#fbf1de"/><path d="M-42-31q18-6 34 2M-42-23q18-6 34 2M8-29q18-8 34-2M8-21q18-8 34-2" fill="none" stroke="#d9a95b"/></g>`)
const lentera = (x, y, menyala) => `<g ${g}><path d="M${x} 0V${y - 20}" stroke-width="1.5"/><path d="M${x - 9} ${y - 12}l9-9 9 9z" fill="var(--batang)"/><path d="M${x - 10} ${y - 12}h20l-3 24h-14z" fill="#5a758f"/></g>` + G(`${menyala} tumbuh`, G('g-denyut', `<circle cx="${x}" cy="${y}" r="25" fill="#e6b05c" opacity=".35"/>`) + `<path d="M${x - 8} ${y - 10}h16l-3 20h-10z" fill="#ffe2a0"/>`)
const api = (x, y, s) => T(x, y, s, G('g-api', P('M-22 0Q-32-26-10-44Q-10-28 2-62Q8-38 20-42Q32-18 20 0Z', '#d9702f') + P('M-12 0Q-18-18-4-28Q0-18 6-38Q18-14 11 0Z', '#f6c35b')))
const kayu = (x, y) => `<g ${g}><path d="M${x - 28} ${y}l54-12M${x + 28} ${y}l-54-12" stroke="var(--batang)" stroke-width="8"/></g>` + batu(x - 38, y + 4, 0.6) + batu(x + 38, y + 4, 0.6)
const asap = (x, y, f = '#cfc6bb') => [0, 1.1, 2.2].map((d) => G('g-asap', `<circle cx="${x}" cy="${y}" r="9" fill="${f}"/>`, d)).join('')
const rumput = (x, y) => `<path d="M${x} ${y}q-2-8-6-10M${x} ${y}v-12M${x} ${y}q2-8 6-10" fill="none" stroke="var(--daun)" stroke-width="2.5" stroke-linecap="round"/>`
const tunas = (x, y, s) => T(x, y, s, `<path d="M0 0Q2-14 0-26" fill="none" stroke="var(--daun)" stroke-width="4" stroke-linecap="round"/>` + P('M0-20Q-18-34-22-18Q-12-12 0-20ZM0-24Q16-40 22-24Q12-16 0-24Z', 'var(--daun)'))
const kotak = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`

const ADEGAN = {
  // Tiga lentera menyala satu per satu: tiga kandungan besar Al-Qur'an.
  'j1-1': () => langit('#2f4c69') + bintang + tanah('#58463f', 160) + G('m1', G('g-denyut', '<ellipse cx="200" cy="112" rx="108" ry="58" fill="#e6b05c" opacity=".28"/>')) + mushaf(200, 146, 1.15)
    + lentera(80, 62, 'm2') + lentera(200, 42, 'm3') + lentera(320, 62, 'm4'),
  // Jalan gelap yang menjadi terang.
  'j1-2': () => langit('#2f4c69') + bintang + langit('#eab98a', 'm3') + G('m3 naik', matahari(200, 96, 28)) + gunung(70, 134, 220, 74, 'bukit2') + gunung(340, 134, 220, 64) + tanah('#58463f', 128) + G('m3', tanah('var(--pasir2)', 128))
    + P('M190 124Q176 146 214 158T150 190H262Q286 162 230 148T204 124Z', '#7a665c') + G('m2 tumbuh-atas', P('M190 124Q176 146 214 158T150 190H262Q286 162 230 148T204 124Z', '#fbe3a8'))
    + G('m1', G('g-denyut', '<circle cx="86" cy="140" r="44" fill="#e6b05c" opacity=".35"/>')) + mushaf(86, 158, 0.72),
  // Bumi yang kosong, lalu hujan dan tumbuhan.
  'j1-3': () => langit('#2f4c69') + bintang + langit('#cfdfec', 'm1') + G('m1', arak(52, 0.75)) + G('m1 naik', matahari(330, 44, 20)) + gunung(90, 140, 230, 72, 'bukit2') + gunung(300, 142, 240, 60) + tanah('var(--pasir2)', 138)
    + G('m2', [70, 96, 122, 262, 288, 314].map((x, i) => G('g-hujan', `<path d="M${x} 58l-4 14" stroke="#5a758f" stroke-width="3" stroke-linecap="round"/>`, i * 0.23)).join(''))
    + [[60, 170, 1], [118, 178, 1.3], [200, 172, 1.7], [276, 180, 1.2], [340, 170, 1]].map(([x, y, s], i) => G('m2 tumbuh', ayun(tunas(x, y, s), i * 0.3), i * 0.18)).join('') + batu(30, 182, 0.7) + batu(372, 184, 0.8),
  // Dua jalan: petunjuk yang diikuti menjadi terang.
  'j1-4': () => langit('#f6e2bd') + arak(48, 0.6) + G('m2 naik', matahari(306, 62, 26)) + gunung(306, 122, 230, 48) + gunung(80, 122, 220, 70, 'bukit2') + tanah('var(--pasir)', 118)
    + P('M176 190Q196 158 150 144T70 118H84Q178 128 206 150T224 190Z', '#a98f70') + P('M176 190Q204 158 250 146T306 116H320Q306 146 262 158T224 190Z', '#a98f70') + G('m1 tumbuh-atas', P('M176 190Q204 158 250 146T306 116H320Q306 146 262 158T224 190Z', '#fffcf7'))
    + G('m2', P('M0 104H150Q200 130 130 160T0 190Z', '#3b2a22', 'opacity=".28"')) + kurma(352, 160, 0.9) + batu(92, 160, 0.9) + batu(52, 148, 0.7)
    + `<g ${g}><path d="M200 146V84" stroke="var(--batang)" stroke-width="6"/><path d="M202 90h42l12 9-12 9h-42z" fill="var(--rumah)"/><path d="M198 112h-36l-10 8 10 8h36z" fill="var(--teduh)"/></g>` + G('m1', G('g-denyut', '<circle cx="226" cy="99" r="26" fill="#e6b05c" opacity=".4"/>')),
  // Menyeberangi laut, gerbang kota, lalu pantai dengan jala.
  'j1-5': () => langit('#f3dfb8') + matahari(330, 46, 20) + G('h2', gunung(210, 120, 420, 58, 'bukit2') + tanah('var(--pasir)', 112) + P('M0 116Q90 104 172 118Q160 150 104 190H0Z', 'var(--laut)') + P('M400 116Q310 104 232 118Q246 150 300 190H400Z', 'var(--laut)') + G('g-ombak', [[20, 138], [70, 160], [30, 178], [300, 140], [340, 164], [334, 182]].map(([x, y]) => `<path d="M${x} ${y}q9-8 18 0t18 0" fill="none" stroke="var(--ombak)" stroke-width="3" stroke-linecap="round"/>`).join('')))
    + G('m2 h3', gunung(210, 130, 420, 70, 'bukit2') + tanah('var(--pasir2)', 128) + benteng(110, 150, 1.5) + benteng(290, 150, 1.5) + `<g ${g}><path d="M130 150V94h140v56z" fill="var(--rumah)"/><path d="M130 94v-9h14v5h14v-5h14v5h14v-5h14v5h14v-5h14v5h14v-5h14v9z" fill="var(--rumah)"/><path d="M174 150v-28q26-30 52 0v28z" fill="var(--gelap)"/></g>` + P('M176 150h48l26 40H150Z', '#fbf1de') + kurma(54, 164, 1) + kurma(352, 166, 1.1))
    + G('m3', langit('#cfdfec') + arak(46, 0.6) + P('M0 92H400V160H0Z', 'var(--laut)') + G('g-ombak', [[40, 108], [120, 126], [210, 106], [290, 124], [350, 108]].map(([x, y]) => `<path d="M${x} ${y}q9-8 18 0t18 0" fill="none" stroke="var(--ombak)" stroke-width="3" stroke-linecap="round"/>`).join('')) + tanah('var(--pasir)', 148)
      + `<g ${g}><path d="M232 172V112M324 176V116" stroke="var(--batang)" stroke-width="5"/></g>` + ayun('<path d="M232 118Q278 142 324 122M232 134Q278 160 324 138M232 150Q278 176 324 154M246 124v34M262 130v36M278 132v38M294 131v36M310 127v34" fill="none" stroke="#6b4735" stroke-width="2"/>') + rumah(58, 172, 40, 34) + rumah(116, 176, 32, 26) + kurma(36, 176, 0.9)),
  // Pertanyaan yang tidak habis-habis, lalu malam yang tersingkap.
  'j1-6': () => langit('#f6e2bd') + arak(44, 0.6) + gunung(90, 128, 220, 56, 'bukit2') + gunung(310, 128, 230, 66) + tanah('#cbb98a', 122) + [[60, 178], [140, 170], [216, 182], [330, 176], [286, 166]].map(([x, y], i) => ayun(rumput(x, y), i * 0.4)).join('')
    + `<g ${g}><path d="M28 164v-34M92 160v-34M156 158v-34M244 158v-34M308 160v-34M372 164v-34" stroke="var(--batang)" stroke-width="6"/><path d="M28 140Q90 132 156 134M28 154Q90 146 156 148M244 134Q308 134 372 142M244 148Q308 148 372 156" fill="none" stroke="var(--batang)" stroke-width="4"/></g>`
    + G('m1 h2', [[104, 88, 34], [168, 62, 46], [232, 84, 38], [292, 56, 30]].map(([x, y, s], i) => G('m1 tumbuh', G('g-timbul', `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="800" fill="#78513d">?</text>`, i * 0.35), i * 0.25)).join(''))
    + G('m2', langit('#2f4c69') + bintang + bulan(330, 40, '#2f4c69') + tanah('#58463f', 136) + rumah(52, 160, 62, 50) + rumah(150, 154, 50, 42) + rumah(236, 158, 66, 54) + rumah(334, 160, 40, 34) + [[62, 124], [92, 124], [160, 126], [248, 118], [284, 118]].map(([x, y], i) => G('m2', G('g-denyut', `<circle cx="${x + 5}" cy="${y + 6}" r="15" fill="#e6b05c" opacity=".45"/>`) + kotak(x, y, 10, 12, '#ffe2a0'), 0.5 + i * 0.35)).join('')),
  // Kabut yang menutupi istana perlahan tersingkap.
  'j1-7': () => langit('#cfdfec') + G('m3 naik', matahari(330, 44, 22)) + gunung(80, 146, 230, 70, 'bukit2') + gunung(330, 146, 220, 58) + tanah('var(--pasir2)', 142)
    + `<g ${g}><path d="M112 160V92h176v68z" fill="var(--rumah)"/><path d="M104 92h192l-12-14H116z" fill="var(--teduh)"/><path d="M164 78V52h72v26z" fill="var(--rumah)"/><path d="M158 52q42-40 84 0z" fill="#d9a95b"/><path d="M200 32V18"/><path d="M90 160V76h22v84zM288 160V76h22v84z" fill="var(--teduh)"/><path d="M86 76l15-20 15 20zM284 76l15-20 15 20z" fill="#d9a95b"/>${[134, 184, 234].map((x) => `<path d="M${x} 160v-34q16-20 32 0v34z" fill="var(--gelap)"/>`).join('')}</g>` + kurma(56, 170, 1) + kurma(348, 172, 1.1)
    + G('h3', G('g-apung', [[90, 120, 46], [160, 90, 54], [240, 104, 58], [310, 126, 48], [200, 140, 52]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r * 0.6}" fill="#6f6660" opacity=".62"/>`).join('')))
    + G('h2', G('g-apung', [[60, 90, 50], [200, 60, 60], [330, 84, 54], [130, 150, 50], [270, 156, 50]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r * 0.6}" fill="#4d4642" opacity=".6"/>`).join(''), 1.5)) + G('m3', G('g-kedip', '<path d="M200 8l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff3d6"/>')),
  // Kiri runtuh, kanan dibangun selapis demi selapis.
  'j1-8': () => langit('#eab98a') + arak(42, 0.6) + gunung(80, 134, 220, 58, 'bukit2') + gunung(320, 134, 220, 70) + tanah('var(--pasir2)', 132)
    + P('M0 0H196L176 190H0Z', '#4d4642', 'opacity=".34"') + `<g ${g}><path d="M26 164v-60l12-8 8 14 14-24 8 30v48z" fill="var(--teduh)"/><path d="M88 164v-34l10-14 12 18 8-6v36z" fill="var(--teduh)"/><path d="M126 164v-16l14-8 8 24z" fill="var(--teduh)"/></g>` + batu(76, 172, 0.9) + batu(112, 176, 1.1) + batu(150, 170, 0.7) + batu(44, 176, 0.8) + G('m1', asap(66, 108, '#8b7f76') + asap(132, 138, '#8b7f76'))
    + G('m3', G('g-denyut', '<circle cx="304" cy="118" r="62" fill="#fff3d6" opacity=".55"/>'), 0.6) + `<g ${g}><path d="M252 168h96l12-9h-96z" fill="#a98f70"/></g>` + [0, 1, 2, 3].map((i) => G(i < 2 ? 'm2 naik' : 'm3 naik', `<g ${g}><rect x="266" y="${146 - i * 20}" width="64" height="20" fill="#8a7462"/><path d="M330 ${146 - i * 20}l14-10v20l-14 10z" fill="#6f5a4b"/><path d="M${i % 2 ? 288 : 298} ${146 - i * 20}v20${i % 2 ? `M310 ${146 - i * 20}v20` : ''}"/></g>`, (i % 2) * 0.5)).join('')
    + G('m3 naik', `<path d="M266 86l14-10h64l-14 10z" fill="#a98f70" ${g}/>`, 0.8),
  // Satu hari penuh: matahari terbit, meninggi, lalu terbenam di atas pohon yang sama.
  'j1-9': () => langit('#f3c79a') + langit('#cfdfec', 'm1') + langit('#e59f6d', 'm2') + '<path d="M82 150A118 118 0 0 1 318 150" fill="none" stroke="#fffcf7" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/>' + `<g class="g-surya">${matahari(82, 150, 18)}</g>` + arak(56, 0.55) + gunung(70, 152, 220, 44, 'bukit2') + gunung(330, 152, 230, 52) + tanah('var(--pasir2)', 146)
    + ayun(kurma(200, 172, 1.7)) + ayun(kurma(160, 176, 0.9), 0.6) + rumah(262, 172, 44, 36) + tenda(108, 176, 0.8),
  // Api unggun yang menyala, lalu padam; sesudah itu fajar dan jalan ke depan.
  'j1-10': () => langit('#2f4c69') + bintang + bulan(62, 40, '#2f4c69') + langit('#eab98a', 'm4') + G('m4 naik', matahari(300, 98, 26)) + P('M0 140L60 96L120 130L210 86L300 134L350 104L400 134V190H0Z', '#58463f') + tanah('#463733', 138) + G('m4', tanah('var(--pasir2)', 138) + P('M286 134Q270 152 306 164T262 190H346Q356 168 324 154T298 134Z', '#fbf1de'))
    + tenda(76, 168, 1, 'var(--teduh)') + tenda(128, 162, 0.7) + G('m2 h3', G('g-denyut', '<ellipse cx="206" cy="154" rx="96" ry="52" fill="#e6b05c" opacity=".38"/>')) + kayu(206, 176) + G('m2 h3 tumbuh', api(206, 170, 1.1)) + G('m3 h4', asap(206, 158)) + batu(344, 176, 0.9),
}

/** SVG singgahan `id`, atau null bila singgahannya belum bergambar. Tahapnya dipilih lewat atribut data-t di pembungkusnya (GambarTafsir.jsx). */
export const gambarTafsir = (id) => { const f = ADEGAN[id]; return f ? `<svg class="sirah-warna" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${f()}</svg>` : null }
