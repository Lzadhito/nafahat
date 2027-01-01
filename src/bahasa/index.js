// Bahasa tampilan. Teks Indonesia di kode adalah kuncinya: t('Simpan') menampilkan teks itu apa adanya, atau padanannya
// di kamus bahasa lain (src/bahasa/<kode>/*.json). Teks yang belum ada di kamus tampil dalam bahasa Indonesia.
// Di browser bahasa bawaannya Inggris. Worker dan uji memakai modul ini juga: di sana tidak ada kamus dan hasilnya selalu
// bahasa Indonesia.
const KUNCI = 'nafahat-bahasa'
export const PILIHAN_BAHASA = [{ k: 'id', t: 'Indonesia' }, { k: 'en', t: 'English' }]

const tersimpan = () => { try { return localStorage.getItem(KUNCI) } catch { return null } }
export const bahasa = PILIHAN_BAHASA.find((b) => b.k === tersimpan())?.k ?? (typeof document === 'undefined' ? 'id' : 'en')
export const lokal = bahasa === 'en' ? 'en-GB' : 'id-ID'

/** Simpan pilihan lalu muat ulang, supaya semua teks dan data yang sudah termuat ikut berganti. */
export function gantiBahasa(k) {
  if (k === bahasa) return
  localStorage.setItem(KUNCI, k)
  muatUlang()
}

/** Belum pernah memilih: yang tampil bahasa bawaan. */
export const belumPilihBahasa = () => tersimpan() === null
/** Jadikan pilihan bawaan orang ini, juga bila sama dengan yang sedang tampil (tanpa muat ulang). */
export function pilihBahasa(k) {
  if (k !== bahasa) return gantiBahasa(k)
  try { localStorage.setItem(KUNCI, k) } catch { /* penyimpanan ditutup: ditanya lagi lain kali */ }
}

function muatUlang() {
  // Muat ulang dari dalam aplikasi, bukan membuka aplikasi: layar pembuka dilewati (index.html).
  try { sessionStorage.setItem('nafahat-lewati-pembuka', '1') } catch { /* penyimpanan ditutup: layar pembuka tampil */ }
  location.reload()
}

let kamus = {}
export const pasangKamus = (k) => { kamus = k }

/** Isi {nama} dari `isi`. {n|word|words} memilih bentuk tunggal bila n = 1. */
const POLA = /\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g
export const isikan = (teks, isi) => (isi ? teks.replace(POLA, (asli, k, satu, banyak) => (!(k in isi) ? asli : satu === undefined ? isi[k] : isi[k] === 1 ? satu : banyak)) : teks)

export const t = (teks, isi) => isikan(kamus[teks] ?? teks, isi)

/** Seperti t(), tetapi isinya boleh elemen JSX: tj('Masuk sebagai {nama}', { nama: <b>…</b> }). Hasilnya larik untuk ditaruh di JSX. */
export function tj(teks, isi) {
  const hasil = [], pola = kamus[teks] ?? teks
  let akhir = 0
  for (const m of pola.matchAll(POLA)) {
    const [asli, k, satu, banyak] = m
    hasil.push(pola.slice(akhir, m.index), !(k in isi) ? asli : satu === undefined ? isi[k] : isi[k] === 1 ? satu : banyak)
    akhir = m.index + asli.length
  }
  return [...hasil, pola.slice(akhir)]
}

/** Galat dari server: {galat} siap tampil dalam bahasa Indonesia, {pola, isi} untuk diterjemahkan bila ada yang disisipkan. */
export const teksGalat = (d, status) => (d?.galat ? t(d.pola ?? d.galat, d.isi) : `HTTP ${status}`)

// Bagian berkas isi (data/*.json) yang bukan teks untuk dibaca.
const BUKAN_TEKS = new Set(['ar', 'id', 'gambar', 'benda', 'jenis', 'tautan', 'bagian', 'hlm', 'muslim'])
/** Terjemahkan semua teks di dalam satu berkas isi. */
export function terjemahkan(x, ganti = t) {
  if (typeof x === 'string') return ganti(x)
  if (Array.isArray(x)) return x.map((v) => terjemahkan(v, ganti))
  if (!x || typeof x !== 'object') return x
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, BUKAN_TEKS.has(k) && typeof v === 'string' ? v : terjemahkan(v, ganti)]))
}
