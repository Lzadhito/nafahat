// Token uji disimpan di localStorage. Tautan uji berbentuk https://…/#t=TOKEN.
const KUNCI = 'nafahat-token-uji'

export function ambilTokenDariAlamat() {
  const m = location.hash.match(/[#&]t=([^&]+)/)
  if (m) {
    localStorage.setItem(KUNCI, decodeURIComponent(m[1]))
    history.replaceState(null, '', location.pathname + location.search)
  }
  return localStorage.getItem(KUNCI)
}
export const simpanToken = (t) => localStorage.setItem(KUNCI, t.trim())
export const hapusToken = () => localStorage.removeItem(KUNCI)
export const token = () => localStorage.getItem(KUNCI)

export const kirim = (path, init = {}) =>
  fetch(path, { ...init, headers: { ...init.headers, authorization: `Bearer ${token()}` } })

export async function api(path, init) {
  const res = await kirim(path, init)
  if (!res.ok) throw Object.assign(new Error((await res.json().catch(() => null))?.galat ?? `HTTP ${res.status}`), { status: res.status })
  return res.json()
}
