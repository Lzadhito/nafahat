// Membuat ikon PNG dari public/ikon.svg memakai Chromium (Playwright yang sudah terpasang).
import { chromium } from './pw.mjs'
import { readFileSync } from 'node:fs'
const svg = readFileSync(new URL('../public/ikon.svg', import.meta.url), 'utf8')
const b = await chromium.launch()
for (const n of [180, 192, 512]) {
  const p = await b.newPage({ viewport: { width: n, height: n } })
  await p.setContent(`<style>*{margin:0}</style>${svg.replace('<svg ', `<svg width="${n}" height="${n}" `)}`)
  await p.screenshot({ path: new URL(`../public/ikon-${n}.png`, import.meta.url).pathname, omitBackground: true })
}
await b.close()
