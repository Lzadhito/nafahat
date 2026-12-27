// Fungsi kecil bersama untuk Worker.
import { isikan } from '../src/bahasa/index.js'

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
/** Galat untuk ditampilkan. Bagian yang berubah-ubah ditulis {nama} dan nilainya di `isi`, supaya perangkat bisa menerjemahkan kalimatnya. */
export const galat = (status, pesan, isi) => json(isi ? { galat: isikan(pesan, isi), pola: pesan, isi } : { galat: pesan }, status)
export const heks = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
/** SHA-256 heksadesimal dari teks atau byte. */
export const sha256 = async (data) => heks(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? new TextEncoder().encode(data) : data))
export const ID_SAH = /^[A-Za-z0-9_-]{8,64}$/
export const sekarang = () => new Date().toISOString()

const BASIS64 = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
/** Token rahasia acak (192 bit). */
export const tokenAcak = () => BASIS64(crypto.getRandomValues(new Uint8Array(24)))
/** ID acak pendek untuk baris. */
export const idAcak = (awalan = '') => awalan + [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, '0')).join('')

const ABJAD_KODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // tanpa huruf/angka yang mirip
export const kodeAcak = (n = 8) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => ABJAD_KODE[b % ABJAD_KODE.length]).join('')

export const bacaJson = (request) => request.json().catch(() => null)

export const zonaSah = (z) => {
  if (typeof z !== 'string') return false
  try { new Intl.DateTimeFormat('en', { timeZone: z }); return true } catch { return false }
}
