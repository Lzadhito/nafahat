// Membuat ikon PNG dari berkas SVG di public/ memakai Chromium (Playwright yang sudah terpasang).
// iOS dan ikon "maskable" Android memotong sudutnya sendiri, jadi sumbernya berlatar penuh tanpa sudut transparan.
import { chromium } from './pw.mjs'
import { readFileSync } from 'node:fs'
const b = await chromium.launch()
for (const [sumber, nama, n] of [
  ['ikon', 'ikon-192', 192],
  ['ikon', 'ikon-512', 512],
  ['ikon-penuh', 'ikon-180', 180],
  ['ikon-maskable', 'ikon-maskable-512', 512],
]) {
  const svg = readFileSync(new URL(`../public/${sumber}.svg`, import.meta.url), 'utf8')
  const p = await b.newPage({ viewport: { width: n, height: n } })
  await p.setContent(`<style>*{margin:0}</style>${svg.replace('<svg ', `<svg width="${n}" height="${n}" `)}`)
  await p.screenshot({ path: new URL(`../public/${nama}.png`, import.meta.url).pathname, omitBackground: true })
}
await b.close()
