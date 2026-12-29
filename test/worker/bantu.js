import { SELF } from 'cloudflare:test'

export const BASIS = 'https://nafahat.test'
/** fetch dengan sesi contoh milik orang itu (null = tanpa sesi). */
export const sebagai = (id) => (path, init = {}) =>
  SELF.fetch(BASIS + path, { ...init, headers: { ...init.headers, ...(id ? { authorization: `Bearer sesi-${id}` } : {}) } })
export const dengan = (token) => (path, init = {}) =>
  SELF.fetch(BASIS + path, { ...init, headers: { ...init.headers, authorization: `Bearer ${token}` } })
export const kirimJson = (f, path, metode, isi) => f(path, { method: metode, body: JSON.stringify(isi), headers: { 'content-type': 'application/json' } })
let urut = 0
export const idBaru = () => `uji-${Date.now()}-${urut++}`
