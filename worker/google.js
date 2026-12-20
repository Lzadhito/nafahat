// Verifikasi ID token "Masuk dengan Google" (Google Identity Services) tanpa pustaka:
// RS256 dengan kunci publik Google (JWKS), lalu periksa aud, iss, exp, dan email_verified.
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
let simpanan = { kunci: null, sampai: 0 }

export async function ambilKunciGoogle() {
  if (simpanan.kunci && Date.now() < simpanan.sampai) return simpanan.kunci
  const res = await fetch(JWKS_URL)
  if (!res.ok) throw new Error(`JWKS Google: HTTP ${res.status}`)
  const umur = Number((res.headers.get('cache-control') ?? '').match(/max-age=(\d+)/)?.[1] ?? 3600)
  simpanan = { kunci: (await res.json()).keys, sampai: Date.now() + umur * 1000 }
  return simpanan.kunci
}

const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))
const teks = (s) => JSON.parse(new TextDecoder().decode(b64url(s)))

/** Email (huruf kecil) bila token sah untuk clientId, selain itu null. */
export const emailDariTokenGoogle = async (...a) => (await akunDariTokenGoogle(...a))?.email ?? null

/**
 * { email (huruf kecil), nama } bila token sah untuk clientId, selain itu null.
 * `ambilKunci` dapat diganti di uji.
 */
export async function akunDariTokenGoogle(token, clientId, ambilKunci = ambilKunciGoogle, kini = Date.now()) {
  if (typeof token !== 'string' || !clientId) return null
  const bagian = token.split('.')
  if (bagian.length !== 3) return null
  let kepala, isi
  try { kepala = teks(bagian[0]); isi = teks(bagian[1]) } catch { return null }
  if (kepala.alg !== 'RS256') return null
  const jwk = (await ambilKunci()).find((k) => k.kid === kepala.kid)
  if (!jwk) return null
  const kunci = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  const sah = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', kunci, b64url(bagian[2]), new TextEncoder().encode(`${bagian[0]}.${bagian[1]}`))
  if (!sah) return null
  if (isi.aud !== clientId) return null
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(isi.iss)) return null
  if (typeof isi.exp !== 'number' || isi.exp * 1000 < kini) return null
  if (isi.email_verified !== true || typeof isi.email !== 'string') return null
  const nama = typeof isi.name === 'string' ? isi.name.trim().slice(0, 80) : ''
  return { email: isi.email.toLowerCase(), nama }
}
