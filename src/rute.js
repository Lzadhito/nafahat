// Router hash sederhana: #/jalur/bagian. Tautan masuk (#t=…) ditangani di api.js sebelum router jalan.
import { createSignal } from 'solid-js'

const baca = () => location.hash.replace(/^#/, '').split('?')[0] || '/'
export const [jalur, setJalur] = createSignal(baca())
window.addEventListener('hashchange', () => setJalur(baca()))
export const pergi = (j) => { location.hash = '#' + j }
export const bagianJalur = () => jalur().split('/').filter(Boolean)

/** Menu bawah per peran. Fase berikutnya menambah isinya. */
export const MENU = {
  peserta: [{ j: '/', t: 'Beranda' }, { j: '/setor', t: 'Setor' }, { j: '/latihan', t: 'Latihan' }, { j: '/buku', t: 'Buku Koreksi' }],
  ustadz: [{ j: '/', t: 'Beranda' }, { j: '/ustadz/antrean', t: 'Antrean' }, { j: '/ustadz/penugasan', t: 'Penugasan' }, { j: '/admin/matn', t: 'Matn' }],
  admin: [{ j: '/', t: 'Beranda' }, { j: '/admin/peserta', t: 'Peserta' }, { j: '/admin/matn', t: 'Matn' }, { j: '/ustadz/penugasan', t: 'Pekan' }, { j: '/admin/pesan', t: 'Pesan' }],
}
export const menuUntuk = (peran) => {
  const lihat = new Set(), hasil = []
  for (const p of ['peserta', 'ustadz', 'admin']) if (peran.includes(p)) for (const m of MENU[p]) if (!lihat.has(m.j)) { lihat.add(m.j); hasil.push(m) }
  return [...hasil, { j: '/pengaturan', t: 'Pengaturan' }]
}
