// Router hash sederhana: #/jalur/bagian. Tautan masuk (#t=…) ditangani di api.js sebelum router jalan.
// Aplikasi hanya untuk HP. Tiga tab untuk semua orang, satu per fitur utama: Sirah (layar awal), Bahasa Arab, dan Tafsir.
// Sisanya lembar layar penuh (tanpa tab) untuk kerja fokus.
import { createSignal } from 'solid-js'
import SALAT from '../data/quest/salat.json' with { type: 'json' }
import MOMEN from '../data/quest/momen.json' with { type: 'json' }
import { t } from './bahasa/index.js'
import { jumlahAyat, namaSurah } from './lib/mufradat/jalur.js'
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
  // Cari teman menyatu dengan halaman Teman.
  [/^\/teman\/jelajah$/, '/teman'],
  // Tautan undangan pribadi sudah tidak dipakai.
  [/^\/teman\/gabung(\/.*)?$/, '/teman'],
  [/^\/kata\/belajar\/murajaah$/, '/kata/belajar/lanjut'],
  // Halaman surah salat di tab Tafsir menyatu dengan Salatku.
  [/^\/tilawah\/salat$/, '/kata/shalat'],
  [/^\/tilawah\/salat\/bekal$/, '/kata/shalat/bekal'],
]
/** Pilihan ayat pada jalur /tilawah/<surah>/<dari>-<sampai>[/<ayat pertama surat>]. */
export const pilihanJalur = (j) => { const [, tab, s, ayat] = j.split('/'); return tab === 'tilawah' ? bacaPilihan(s, ayat) : null }
/** Peta satu juz: /tilawah/juz/<juz>. Satu singgahan: /tilawah/juz/<juz>/<nomor>. Null bila tidak ada. */
export const juzJalur = (j) => juz(j.match(/^\/tilawah\/juz\/(\d+)$/)?.[1])
export const singgahanJalur = (j) => { const m = j.match(/^\/tilawah\/juz\/(\d+)\/(\d+)$/); return m && singgahan(`j${m[1]}-${m[2]}`) }
/** Pesan satu surah salat: /tilawah/salat/<surah>. Null bila surahnya tidak disiapkan. */
export const salatJalur = (j) => { const n = Number(j.match(/^\/tilawah\/salat\/([1-9]\d{0,2})$/)?.[1]); return SALAT.surah.includes(n) ? n : null }
/**
 * Salatku: /kata/shalat ({}), /kata/shalat/bekal dan /kata/shalat/pilih ({ layar }), surat satu surah /kata/shalat/<surah> ({ s }),
 * dan membaca satu ayat /kata/shalat/<surah>/<ayat> ({ s, a }). Null bila tidak ada.
 */
export const shalatJalur = (j) => {
  const m = j.match(/^\/kata\/shalat(?:\/(bekal|pilih)|\/([1-9]\d{0,2})(?:\/([1-9]\d{0,2}))?)?$/)
  if (!m) return null
  if (m[1]) return { layar: m[1] }
  if (!m[2]) return {}
  const s = Number(m[2]), a = m[3] && Number(m[3])
  return s > 114 || a > jumlahAyat(s) ? null : a ? { s, a } : { s }
}
/** "Sehari bersama sirah": /sirah/sehari (null), /sirah/sehari/<id surat momen>. undefined bila tidak ada. */
export const momenJalur = (j) => {
  if (j === '/sirah/sehari') return null
  const x = j.match(/^\/sirah\/sehari\/([^/]+)$/)?.[1]
  return MOMEN.momen.some((m) => m.id === x) ? x : undefined
}
/** Halaman Teman: /teman/tulis/<id>. Akhiran /masuk: minta masuk lalu kembali ke sini. */
const TEMAN = /^\/teman\/(masuk|tulis\/[\w-]+)$/
export const arahkan = (j) => {
  for (const [re, ke] of ALIAS) if (re.test(j)) return j.replace(re, ke)
  if (/^\/teman\//.test(j)) return TEMAN.test(j) ? j : '/teman'
  // Ayat yang tidak ada di mushaf kembali ke pemilihnya.
  if (/^\/tilawah\/juz(\/|$)/.test(j)) return singgahanJalur(j) || juzJalur(j) ? j : '/tilawah'
  if (/^\/tilawah\/salat(\/|$)/.test(j)) return salatJalur(j) ? j : '/kata/shalat'
  if (/^\/kata\/shalat(\/|$)/.test(j)) return shalatJalur(j) ? j : '/kata/shalat'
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
/**
 * Kisah yang ditinggalkan untuk membuka rujukan dari kartu nama: { jalur: '/sirah/<p>/<no>/<adegan>', judul }, atau null.
 * Berlaku selama pembaca masih di kisah lain atau di Tafsir; lepas begitu ia sampai kembali atau pindah ke layar lain.
 */
export const [titipan, setTitipan] = createSignal(null)
const masihMerujuk = (j, asal) => !j.startsWith(asal.replace(/\d+$/, '')) && /^\/(sirah\/[^/]+\/\d+|tilawah\/[^/]+\/)/.test(j)
/** Panggil tepat sebelum tautan rujukan dibuka. Rujukan berantai tetap mengingat kisah pertama. */
export function titipkan(asal, judul) {
  // Tombol kembali HP pun mendarat di adegan yang sama, bukan di awal kisah.
  history.replaceState(null, '', location.pathname + location.search + '#' + asal)
  if (!titip) { titip = asal; setTitipan({ jalur: asal, judul }) }
}
let titip = null // salinan yang terbaca seketika di luar reaktivitas
window.addEventListener('hashchange', () => {
  const j = baca()
  if (titip && !masihMerujuk(j, titip)) { titip = null; setTitipan(null) }
  setJalur(j); window.scrollTo(0, 0)
})
export const pergi = (j) => { location.hash = '#' + arahkan(j) }
export const bagianJalur = () => jalur().split('/').filter(Boolean)

/** Lembar layar penuh: judul dan jalur induk (tujuan tombol ✕). Null bila jalur adalah tab. */
export function lembar(j) {
  const b = j.split('/').filter(Boolean)
  if (j === '/akun') return { judul: t('Akun'), induk: '/sirah' }
  if (b[0] === 'teman' && b[1] === 'tulis') return { judul: t('Tulis surat'), induk: '/teman' }
  if (j === '/kata/belajar/ulang') return { judul: t('Quiz murajaah'), induk: '/kata/kenal' }
  if (b[0] === 'kata' && b[1] === 'belajar' && b[2]) return { judul: b[2] === 'lanjut' ? t('Belajar') : b[2] === 'penempatan' ? t('Tes penempatan') : t('Pelajaran'), induk: '/kata' }
  const salat = shalatJalur(j)
  if (salat) {
    const judul = salat.a ? t('{surah} ayat {a}', { surah: namaSurah(salat.s), a: salat.a }) : salat.s ? namaSurah(salat.s) : { bekal: t('Bacaan salatku'), pilih: t('Pilih surah salatmu') }[salat.layar] ?? t('Salatku')
    return { judul, induk: j === '/kata/shalat' ? '/kata' : '/kata/shalat' }
  }
  if (j === '/kata/pilih') return { judul: t('Pilih surah atau juz'), induk: '/kata' }
  if (j === '/kata/kenal') return { judul: t('Kata yang kukenal'), induk: '/kata' }
  if (j === '/kata/atur') return { judul: t('Pengaturan belajar'), induk: '/kata' }
  if (j === '/kata/sumber') return { judul: t('Sumber dan atribusi'), induk: '/kata' }
  if (j === '/sirah/sumber') return { judul: t('Sumber sirah'), induk: '/sirah' }
  if (salatJalur(j)) return { judul: namaSurah(salatJalur(j)), induk: '/kata/shalat' }
  if (momenJalur(j) !== undefined) return { judul: t('Sehari bersama sirah'), induk: momenJalur(j) ? '/sirah/sehari' : '/sirah' }
  const sirah = b[0] === 'sirah' && b[1] && perjalanan(b[1])
  if (sirah) return b[2] ? { judul: t('Kisah {nomor}', { nomor: b[2] }), induk: titipan()?.jalur ?? `/sirah/${b[1]}` } : { judul: sirah.judul, induk: '/sirah' }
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
export const perluMasuk = (j) => j === '/masuk' || j === '/akun' || /^\/teman\/(tulis\/|masuk$)/.test(j)

/** Tab bawah: satu per fitur utama, sama untuk semua orang. */
export const tabUntuk = () => [
  { j: '/sirah', t: t('Sirah') },
  { j: '/kata', t: t('Bahasa Arab') },
  { j: '/tilawah', t: t('Tafsir'), beta: true },
]
export const tabAktif = (j, tab) => j === tab || j.startsWith(tab + '/')
