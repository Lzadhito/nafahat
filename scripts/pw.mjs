// Memuat Playwright: dari proyek bila terpasang, kalau tidak dari instalasi global.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
let pw
try { pw = createRequire(import.meta.url)('playwright') } catch {
  pw = createRequire(join(execSync('npm root -g').toString().trim(), 'noop.js'))('playwright')
}
export const { chromium } = pw
