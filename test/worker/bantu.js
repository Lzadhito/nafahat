import { SELF } from 'cloudflare:test'

export const BASIS = 'https://nafahat.test'
/** fetch dengan sesi contoh milik orang itu (null = tanpa sesi). */
export const sebagai = (id) => (path, init = {}) =>
  SELF.fetch(BASIS + path, { ...init, headers: { ...init.headers, ...(id ? { authorization: `Bearer sesi-${id}` } : {}) } })
export const dengan = (token) => (path, init = {}) =>
  SELF.fetch(BASIS + path, { ...init, headers: { ...init.headers, authorization: `Bearer ${token}` } })
export const kirimJson = (f, path, metode, isi) => f(path, { method: metode, body: JSON.stringify(isi), headers: { 'content-type': 'application/json' } })
export const acak = (n, benih = 1) => { const b = new Uint8Array(n); let x = benih; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) >>> 0; b[i] = x >>> 24 } return b }
let urut = 0
export const idBaru = () => `uji-${Date.now()}-${urut++}`
