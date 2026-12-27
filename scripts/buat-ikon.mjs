// Membuat ikon PNG dari public/ikon.svg memakai Chromium (Playwright yang sudah terpasang).
import { chromium } from './pw.mjs'
import { readFileSync } from 'node:fs'
const svg = readFileSync(new URL('../public/ikon.svg', import.meta.url), 'utf8')
// iOS dan ikon "maskable" Android memotong sudutnya sendiri, jadi latarnya harus penuh tanpa sudut transparan.
const penuh = svg.replace(/(<rect[^>]*?) rx="\d+"/, '$1')
const b = await chromium.launch()
for (const [nama, n, isi] of [['ikon-180', 180, penuh], ['ikon-192', 192, svg], ['ikon-512', 512, svg], ['ikon-penuh-512', 512, penuh]]) {
  const p = await b.newPage({ viewport: { width: n, height: n } })
  await p.setContent(`<style>*{margin:0}</style>${isi.replace('<svg ', `<svg width="${n}" height="${n}" `)}`)
  await p.screenshot({ path: new URL(`../public/${nama}.png`, import.meta.url).pathname, omitBackground: true })
}
await b.close()
