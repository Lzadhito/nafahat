import { beforeAll, expect, it } from 'vitest'
import { akunDariTokenGoogle, emailDariTokenGoogle } from '../../worker/google.js'

const CLIENT = 'klien-uji.apps.googleusercontent.com'
const b64 = (u8) => Buffer.from(u8).toString('base64url')
const enc = (o) => b64(new TextEncoder().encode(JSON.stringify(o)))
let kunci, jwks
beforeAll(async () => {
  kunci = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])
  jwks = [{ ...(await crypto.subtle.exportKey('jwk', kunci.publicKey)), kid: 'k1' }]
})
async function token(isi, kid = 'k1', pk = kunci.privateKey) {
  const kepala = enc({ alg: 'RS256', kid, typ: 'JWT' }), badan = enc(isi)
  const ttd = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pk, new TextEncoder().encode(`${kepala}.${badan}`)))
  return `${kepala}.${badan}.${b64(ttd)}`
}
const isiSah = () => ({ iss: 'https://accounts.google.com', aud: CLIENT, exp: Math.floor(Date.now() / 1000) + 600, email: 'Dito@Contoh.ID', email_verified: true })
const ambil = async () => jwks

it('token Google yang sah menghasilkan email huruf kecil', async () => {
  expect(await emailDariTokenGoogle(await token(isiSah()), CLIENT, ambil)).toBe('dito@contoh.id')
})
it('nama dari token ikut dikembalikan untuk pendaftaran otomatis', async () => {
  expect(await akunDariTokenGoogle(await token({ ...isiSah(), name: '  Dito Salto ' }), CLIENT, ambil)).toEqual({ email: 'dito@contoh.id', nama: 'Dito Salto' })
  expect((await akunDariTokenGoogle(await token(isiSah()), CLIENT, ambil)).nama).toBe('')
})
it('menolak aud lain, kedaluwarsa, email belum terverifikasi, kid asing, dan tanda tangan palsu', async () => {
  expect(await emailDariTokenGoogle(await token({ ...isiSah(), aud: 'lain' }), CLIENT, ambil)).toBeNull()
  expect(await emailDariTokenGoogle(await token({ ...isiSah(), exp: 1 }), CLIENT, ambil)).toBeNull()
  expect(await emailDariTokenGoogle(await token({ ...isiSah(), email_verified: false }), CLIENT, ambil)).toBeNull()
  expect(await emailDariTokenGoogle(await token({ ...isiSah(), iss: 'evil.com' }), CLIENT, ambil)).toBeNull()
  expect(await emailDariTokenGoogle(await token(isiSah(), 'k9'), CLIENT, ambil)).toBeNull()
  const lain = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign'])
  expect(await emailDariTokenGoogle(await token(isiSah(), 'k1', lain.privateKey), CLIENT, ambil)).toBeNull()
  expect(await emailDariTokenGoogle('bukan.token', CLIENT, ambil)).toBeNull()
})
