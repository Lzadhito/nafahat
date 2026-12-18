// Penyejajaran kata kutipan matn ke kata ayat rujukan (design.md keputusan 8).
// Kutipan boleh sebagian, dari tengah ayat, lintas ayat, atau melompati bagian ayat.
import { kunciKetat, kunciLonggar } from './kunci.js'

const BOBOT_KETAT = 1000
const BOBOT_LONGGAR = 300
const MINUS = -Infinity

/**
 * @param {string[]} matn kata-kata kutipan (bentuk turath)
 * @param {{teks:string}[]} ayat kata-kata ayat (bentuk mushaf)
 * @returns {{status:'cocok'|'cocok-longgar'|'tidak-cocok', j:number|null, pembanding:number[]}[]}
 *   j = indeks kata ayat yang dipasangkan; pembanding = indeks kata ayat di celah yang sama (untuk kata tidak cocok)
 */
export function sejajarkan(matn, ayat) {
  const n = matn.length, k = ayat.length
  const km = matn.map(kunciKetat), lm = matn.map(kunciLonggar)
  const ka = ayat.map((a) => kunciKetat(a.teks)), la = ayat.map((a) => kunciLonggar(a.teks))
  const bobot = (i, j) => (km[i] === ka[j] ? BOBOT_KETAT : lm[i] === la[j] ? BOBOT_LONGGAR : 0)

  // g: belum ada pasangan (lompatan ayat gratis); f: sudah mulai (lompatan ayat di dalam = -1)
  const g = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0))
  const f = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(MINUS))
  const dari = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(null))
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= k; j++) {
      if (i === 0 && j === 0) continue
      if (i > 0 || j > 0) g[i][j] = Math.max(i > 0 ? g[i - 1][j] : MINUS, j > 0 ? g[i][j - 1] : MINUS)
      let terbaik = MINUS, langkah = null
      if (i > 0 && f[i - 1][j] > terbaik) { terbaik = f[i - 1][j]; langkah = 'lewati-matn' }
      if (j > 0 && f[i][j - 1] - 1 > terbaik) { terbaik = f[i][j - 1] - 1; langkah = 'lewati-ayat' }
      if (i > 0 && j > 0) {
        const w = bobot(i - 1, j - 1)
        if (w > 0) {
          const sebelum = Math.max(f[i - 1][j - 1], g[i - 1][j - 1])
          if (sebelum + w >= terbaik) { terbaik = sebelum + w; langkah = f[i - 1][j - 1] >= g[i - 1][j - 1] ? 'pasang-f' : 'pasang-g' }
        }
      }
      f[i][j] = terbaik
      dari[i][j] = langkah
    }
  }
  // Ujung: lompatan ayat sesudah pasangan terakhir gratis.
  let akhirJ = -1, skor = 0
  for (let j = 0; j <= k; j++) if (f[n][j] > skor) { skor = f[n][j]; akhirJ = j }

  const pasangan = new Array(n).fill(null)
  if (akhirJ >= 0) {
    let i = n, j = akhirJ, keadaan = 'f'
    while (i > 0 && keadaan === 'f') {
      const l = dari[i][j]
      if (l === 'lewati-matn') i--
      else if (l === 'lewati-ayat') j--
      else { pasangan[i - 1] = j - 1; keadaan = l === 'pasang-f' ? 'f' : 'g'; i--; j-- }
    }
  }

  return matn.map((_, i) => {
    const j = pasangan[i]
    if (j != null) return { status: km[i] === ka[j] ? 'cocok' : 'cocok-longgar', j, pembanding: [] }
    // Celah: kata ayat di antara pasangan sebelum dan sesudahnya.
    let kiri = -1, kanan = k
    for (let a = i - 1; a >= 0; a--) if (pasangan[a] != null) { kiri = pasangan[a]; break }
    for (let a = i + 1; a < n; a++) if (pasangan[a] != null) { kanan = pasangan[a]; break }
    const celah = []
    for (let j2 = kiri + 1; j2 < kanan && celah.length < 3; j2++) celah.push(j2)
    return { status: 'tidak-cocok', j: null, pembanding: kanan - kiri - 1 <= 3 ? celah : [] }
  })
}
