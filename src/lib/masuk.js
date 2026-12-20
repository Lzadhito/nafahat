/**
 * Tebak isi kotak masuk: tautan pribadi (utuh atau tokennya saja) atau kode masuk 8 karakter.
 * Mengembalikan { jenis: 'tautan', token } | { jenis: 'kode', kode } | null bila belum cukup.
 */
export function bacaIsianMasuk(teks) {
  const s = String(teks ?? '').trim()
  if (!s) return null
  const m = s.match(/[#&?]t=([^&\s]+)/)
  if (m) return { jenis: 'tautan', token: decodeURIComponent(m[1]) }
  const polos = s.toUpperCase().replace(/[^A-Z0-9]/g, '')
  // Kode masuk: 8 karakter, boleh diketik dengan tanda hubung/spasi (ABCD-2345).
  if (polos.length === 8 && /^[A-Z0-9\s-]+$/i.test(s)) return { jenis: 'kode', kode: polos }
  if (/^[A-Za-z0-9_-]{16,}$/.test(s)) return { jenis: 'tautan', token: s }
  return null
}
