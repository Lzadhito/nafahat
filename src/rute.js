// Router hash sederhana: #/jalur/bagian. Tautan masuk (#t=…) ditangani di api.js sebelum router jalan.
// Tanpa akun hanya Mufradat dan Sirah yang tampil, dengan Mufradat sebagai layar awal.
// Aplikasi hanya untuk HP. Tiga tab untuk semua peran, satu per fitur utama: Matn (setoran), Mufradat, dan Sirah.
// Tab keempat, Tilawah, hanya untuk ustadz dan admin selama isinya belum diperiksa.
// Sisanya lembar layar penuh (tanpa tab): kerja fokus, arsip (Buku koreksi), dan pengelolaan (Kelola kelas).
import { createSignal } from 'solid-js'
import { t } from './bahasa/index.js'
import { namaSurah } from './lib/mufradat/jalur.js'
import { perjalanan } from './lib/sirah/isi.js'
import { bacaPilihan, jalurPilihan, rentang } from './lib/tilawah/isi.js'

/** Jalur lama (tautan di pesan pengingat yang sudah terkirim) diarahkan ke jalur baru. */
const ALIAS = [
  [/^\/buku$/, '/koreksi'],
  [/^\/ustadz\/antrean$/, '/'],
  [/^\/admin\/pesan$/, '/'],
  [/^\/ustadz\/penugasan$/, '/kelas/pekan'],
  [/^\/admin\/peserta$/, '/kelas/orang'],
  [/^\/admin\/matn$/, '/kelas/matn'],
  [/^\/admin\/matn\/(.+)$/, '/kelas/matn/$1'],
  [/^\/pengaturan$/, '/akun'],
  [/^\/uji$/, '/akun'],
  [/^\/kata\/belajar\/murajaah$/, '/kata/belajar/lanjut'],
]
/** Pilihan ayat pada jalur /tilawah/<surah>/<dari>-<sampai>[/<ayat pertama surat>]. */
export const pilihanJalur = (j) => { const [, tab, s, ayat] = j.split('/'); return tab === 'tilawah' ? bacaPilihan(s, ayat) : null }
export const arahkan = (j) => {
  for (const [re, ke] of ALIAS) if (re.test(j)) return j.replace(re, ke)
  // Ayat yang tidak ada di mushaf kembali ke pemilihnya.
  if (/^\/tilawah\/./.test(j) && j !== '/tilawah/sumber' && !pilihanJalur(j)) return '/tilawah'
  // Perjalanan sirah yang belum berisi atau tidak dikenal kembali ke daftarnya.
  const sirah = j.match(/^\/sirah\/([^/]+)/)?.[1]
  return sirah && sirah !== 'sumber' && !perjalanan(sirah) ? '/sirah' : j
}

const baca = () => {
  const mentah = location.hash.replace(/^#/, '').split('?')[0] || '/'
  const baru = arahkan(mentah)
  if (baru !== mentah) history.replaceState(null, '', location.pathname + location.search + '#' + baru)
  return baru
}
export const [jalur, setJalur] = createSignal(baca())
window.addEventListener('hashchange', () => { setJalur(baca()); window.scrollTo(0, 0) })
export const pergi = (j) => { location.hash = '#' + arahkan(j) }
export const bagianJalur = () => jalur().split('/').filter(Boolean)

/** Lembar layar penuh: judul dan jalur induk (tujuan tombol ✕). Null bila jalur adalah tab. */
export function lembar(j) {
  const b = j.split('/').filter(Boolean)
  if (j === '/setor') return { judul: t('Setor bacaan'), induk: '/' }
  if (b[0] === 'cek' && b[1]) return { judul: t('Cek bacaanmu'), induk: '/setor' }
  if (j === '/latihan') return { judul: t('Latihan harian'), induk: '/' }
  if (j === '/akun') return { judul: t('Akun'), induk: '/' }
  if (b[0] === 'kata' && b[1] === 'belajar' && b[2]) return { judul: b[2] === 'lanjut' ? t('Belajar') : b[2] === 'penempatan' ? t('Tes penempatan') : t('Pelajaran'), induk: '/kata' }
  if (j === '/kata/pilih') return { judul: t('Pilih surah atau juz'), induk: '/kata' }
  if (j === '/kata/kenal') return { judul: t('Kata yang kukenal'), induk: '/kata' }
  if (j === '/kata/atur') return { judul: t('Pengaturan belajar'), induk: '/kata' }
  if (j === '/kata/sumber') return { judul: t('Sumber dan atribusi'), induk: '/kata' }
  if (j === '/sirah/sumber') return { judul: t('Sumber sirah'), induk: '/sirah' }
  const sirah = b[0] === 'sirah' && b[1] && perjalanan(b[1])
  if (sirah) return b[2] ? { judul: t('Surat {nomor}', { nomor: b[2] }), induk: `/sirah/${b[1]}` } : { judul: sirah.judul, induk: '/sirah' }
  if (j === '/tilawah/sumber') return { judul: t('Sumber tafsir'), induk: '/tilawah' }
  const ayat = pilihanJalur(j)
  if (ayat) return { judul: `${namaSurah(ayat.s)} ${rentang(ayat.a, ayat.b)}`, induk: b[3] ? jalurPilihan(ayat) : '/tilawah' }
  if (j === '/koreksi') return { judul: t('Buku koreksi'), induk: '/' }
  if (b[0] === 'koreksi' && b[1]) return { judul: t('Hasil koreksi'), induk: '/koreksi' }
  if (b[0] === 'ustadz' && b[1] === 'koreksi' && b[2]) return { judul: t('Koreksi setoran'), induk: '/' }
  if (b[0] === 'kelas' && b[1] === 'matn' && b[2]) return { judul: t('Periksa matn'), induk: '/kelas/matn' }
  if (b[0] === 'kelas') return { judul: t('Kelola kelas'), induk: '/' }
  return null
}

/** Tilawah dibuka untuk murid sesudah ustadz memeriksa judul, pertanyaan, dan pengelompokan ayatnya. */
export const bolehTilawah = (peran) => peran.some((x) => x === 'admin' || x === 'ustadz')

/** Layar yang tetap butuh akun: kelas matn dan akun. Mufradat, Sirah, dan Tilawah terbuka tanpa masuk. */
export const perluMasuk = (j) => !/^\/($|(kata|sirah|tilawah)(\/|$))/.test(j)

/** Tab bawah: satu per fitur utama. `peran` null = tanpa akun. Peran hanya mengubah isi tab Matn dan menampilkan Tilawah. */
export const tabUntuk = (peran) => [
  ...(peran ? [{ j: '/', t: t('Matn') }] : []),
  { j: '/kata', t: t('Mufradat') },
  { j: '/sirah', t: t('Sirah') },
  ...(peran && bolehTilawah(peran) ? [{ j: '/tilawah', t: t('Tilawah') }] : []),
]
export const tabAktif = (j, tab) => (tab === '/' ? j === '/' : j === tab || j.startsWith(tab + '/'))

/** Segmen di lembar Kelola kelas. */
export const segmenKelas = (peran) => {
  const admin = peran.includes('admin')
  return [
    { k: 'pekan', t: t('Pekan') },
    ...(admin ? [{ k: 'orang', t: t('Orang') }] : []),
    { k: 'matn', t: t('Matn') },
    ...(admin ? [{ k: 'laporan', t: t('Laporan') }] : []),
  ]
}
