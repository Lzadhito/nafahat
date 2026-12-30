// Router hash sederhana: #/jalur/bagian. Tautan masuk (#t=…) ditangani di api.js sebelum router jalan.
// Aplikasi hanya untuk HP. Tiga tab untuk semua orang, satu per fitur utama: Sirah (layar awal), Bahasa Arab, dan Tafsir.
// Sisanya lembar layar penuh (tanpa tab) untuk kerja fokus.
import { createSignal } from 'solid-js'
import SALAT from '../data/quest/salat.json' with { type: 'json' }
import MOMEN from '../data/quest/momen.json' with { type: 'json' }
import { t } from './bahasa/index.js'
import { namaSurah } from './lib/mufradat/jalur.js'
import { perjalanan } from './lib/sirah/isi.js'
import { adeganAsal } from './lib/sirah/ayat.js'
import { bacaPilihan, jalurPilihan, rentang } from './lib/tilawah/isi.js'
import { singgahan, juz } from './lib/tilawah/perjalanan.js'

/** Kelas matn pindah ke aplikasi Belajar Islam Perlahan. Tautan lamanya (mis. di pesan WhatsApp) diteruskan dengan jalur yang sama. */
const BIP = 'https://bip.lzadhito.com'
export const tautanKelas = (j) => (/^\/(setor|cek|latihan|buku|koreksi|kelas|ustadz|admin)(\/|$)/.test(j) ? `${BIP}/#${j}` : null)

/** Jalur lama diarahkan ke jalur baru. */
const ALIAS = [
  [/^\/$/, '/sirah'],
  [/^\/pengaturan$/, '/akun'],
  [/^\/uji$/, '/akun'],
  [/^\/kata\/belajar\/murajaah$/, '/kata/belajar/lanjut'],
]
/** Pilihan ayat pada jalur /tilawah/<surah>/<dari>-<sampai>[/<ayat pertama surat>]. */
export const pilihanJalur = (j) => { const [, tab, s, ayat] = j.split('/'); return tab === 'tilawah' ? bacaPilihan(s, ayat) : null }
/** Peta satu juz: /tilawah/juz/<juz>. Satu singgahan: /tilawah/juz/<juz>/<nomor>. Null bila tidak ada. */
export const juzJalur = (j) => juz(j.match(/^\/tilawah\/juz\/(\d+)$/)?.[1])
export const singgahanJalur = (j) => { const m = j.match(/^\/tilawah\/juz\/(\d+)\/(\d+)$/); return m && singgahan(`j${m[1]}-${m[2]}`) }
/** "Memahami surah salatku": /tilawah/salat (null), /tilawah/salat/bekal ('bekal'), /tilawah/salat/<surah> (nomor). undefined bila tidak ada. */
export const salatJalur = (j) => {
  if (j === '/tilawah/salat') return null
  const x = j.match(/^\/tilawah\/salat\/([^/]+)$/)?.[1]
  return x === 'bekal' ? x : SALAT.surah.includes(Number(x)) && String(Number(x)) === x ? Number(x) : undefined
}
/** "Sehari bersama sirah": /sirah/sehari (null), /sirah/sehari/<id surat momen>. undefined bila tidak ada. */
export const momenJalur = (j) => {
  if (j === '/sirah/sehari') return null
  const x = j.match(/^\/sirah\/sehari\/([^/]+)$/)?.[1]
  return MOMEN.momen.some((m) => m.id === x) ? x : undefined
}
export const arahkan = (j) => {
  for (const [re, ke] of ALIAS) if (re.test(j)) return j.replace(re, ke)
  // Ayat yang tidak ada di mushaf kembali ke pemilihnya.
  if (/^\/tilawah\/juz(\/|$)/.test(j)) return singgahanJalur(j) || juzJalur(j) ? j : '/tilawah'
  if (/^\/tilawah\/salat(\/|$)/.test(j)) return salatJalur(j) === undefined ? '/tilawah/salat' : j
  if (/^\/sirah\/sehari(\/|$)/.test(j)) return momenJalur(j) === undefined ? '/sirah/sehari' : j
  if (/^\/tilawah\/./.test(j) && !['/tilawah/sumber', '/tilawah/pilih', '/tilawah/ulang'].includes(j) && !pilihanJalur(j)) return '/tilawah/pilih'
  // Perjalanan sirah yang belum berisi atau tidak dikenal kembali ke daftarnya.
  const sirah = j.match(/^\/sirah\/([^/]+)/)?.[1]
  return sirah && sirah !== 'sumber' && !perjalanan(sirah) ? '/sirah' : j
}

/**
 * Halaman depan tampil di alamat polos hanya untuk yang baru pertama kali datang lewat browser. Siapa pun yang sudah pernah
 * membuka aplikasinya (punya catatan `nafahat-…` selain pilihan bahasa) atau memasangnya di HP langsung ke layar awal.
 */
export const BERANDA = '/tentang'
const PERNAH = 'nafahat-pernah-buka'
export const pengunjungBaru = () => {
  try { return !window.matchMedia('(display-mode: standalone)').matches && !Object.keys(localStorage).some((k) => k.startsWith('nafahat-') && k !== 'nafahat-bahasa') } catch { return false }
}

const baca = () => {
  const mentah = location.hash.replace(/^#/, '').split('?')[0] || '/'
  if (mentah === BERANDA || (mentah === '/' && pengunjungBaru())) return BERANDA
  try { localStorage.setItem(PERNAH, '1') } catch { /* penyimpanan ditutup: halaman depan tidak pernah tampil di alamat polos */ }
  const baru = tautanKelas(mentah) ? '/sirah' : arahkan(mentah)
  const kelas = tautanKelas(mentah)
  if (kelas) location.replace(kelas)
  else if (baru !== mentah) history.replaceState(null, '', location.pathname + location.search + '#' + baru)
  return baru
}
export const [jalur, setJalur] = createSignal(baca())
window.addEventListener('hashchange', () => { setJalur(baca()); window.scrollTo(0, 0) })
export const pergi = (j) => { location.hash = '#' + arahkan(j) }
export const bagianJalur = () => jalur().split('/').filter(Boolean)

/** Lembar layar penuh: judul dan jalur induk (tujuan tombol ✕). Null bila jalur adalah tab. */
export function lembar(j) {
  const b = j.split('/').filter(Boolean)
  if (j === '/akun') return { judul: t('Akun'), induk: '/sirah' }
  if (j === '/kata/belajar/ulang') return { judul: t('Quiz murajaah'), induk: '/kata/kenal' }
  if (b[0] === 'kata' && b[1] === 'belajar' && b[2]) return { judul: b[2] === 'lanjut' ? t('Belajar') : b[2] === 'penempatan' ? t('Tes penempatan') : t('Pelajaran'), induk: '/kata' }
  if (j === '/kata/shalat') return { judul: t('Memahami shalatku'), induk: '/kata' }
  if (j === '/kata/pilih') return { judul: t('Pilih surah atau juz'), induk: '/kata' }
  if (j === '/kata/kenal') return { judul: t('Kata yang kukenal'), induk: '/kata' }
  if (j === '/kata/atur') return { judul: t('Pengaturan belajar'), induk: '/kata' }
  if (j === '/kata/sumber') return { judul: t('Sumber dan atribusi'), induk: '/kata' }
  if (j === '/sirah/sumber') return { judul: t('Sumber sirah'), induk: '/sirah' }
  if (salatJalur(j) !== undefined) return { judul: salatJalur(j) === 'bekal' ? t('Bacaan salatku') : salatJalur(j) ? namaSurah(salatJalur(j)) : t('Surah salatku'), induk: salatJalur(j) ? '/tilawah/salat' : '/tilawah' }
  if (momenJalur(j) !== undefined) return { judul: t('Sehari bersama sirah'), induk: momenJalur(j) ? '/sirah/sehari' : '/sirah' }
  const sirah = b[0] === 'sirah' && b[1] && perjalanan(b[1])
  if (sirah) return b[2] ? { judul: t('Kisah {nomor}', { nomor: b[2] }), induk: `/sirah/${b[1]}` } : { judul: sirah.judul, induk: '/sirah' }
  if (j === '/tilawah/sumber') return { judul: t('Sumber tafsir'), induk: '/tilawah' }
  if (j === '/tilawah/pilih') return { judul: t('Pilih ayat'), induk: '/tilawah' }
  if (j === '/tilawah/ulang') return { judul: t('Ingat lagi'), induk: '/tilawah' }
  const henti = singgahanJalur(j)
  if (henti) return { judul: t('Singgahan {no} dari {jumlah}', { no: henti.no, jumlah: juz(henti.juz).daftar.length }), induk: `/tilawah/juz/${henti.juz}` }
  if (juzJalur(j)) return { judul: t('Juz {no}', { no: juzJalur(j).no }), induk: '/tilawah' }
  const ayat = pilihanJalur(j)
  if (ayat) return { judul: `${namaSurah(ayat.s)} ${rentang(ayat.a, ayat.b)}`, induk: b[4] ? adeganAsal(j) ?? jalurPilihan(ayat) : b[3] ? jalurPilihan(ayat) : '/tilawah/pilih' }
  return null
}

/** Layar yang butuh akun. Selain ini semuanya terbuka tanpa masuk. */
export const perluMasuk = (j) => j === '/masuk' || j === '/akun'

/** Tab bawah: satu per fitur utama, sama untuk semua orang. */
export const tabUntuk = () => [
  { j: '/sirah', t: t('Sirah') },
  { j: '/kata', t: t('Bahasa Arab') },
  { j: '/tilawah', t: t('Tafsir'), beta: true },
]
export const tabAktif = (j, tab) => j === tab || j.startsWith(tab + '/')
