import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import { t } from '../bahasa/index.js'

// Satu pilihan per akun. Admin juga murid; ustadz bukan murid.
const PILIHAN = { murid: ['peserta'], ustadz: ['ustadz'], admin: ['peserta', 'admin'] }
const pilihanDari = (peran) => peran.includes('admin') ? 'admin' : peran.includes('ustadz') ? 'ustadz' : 'murid'

function PilihPeran(props) {
  return (
    <select class="select select-sm w-full" value={props.value} onChange={(e) => props.onPilih(e.currentTarget.value)} aria-label={props.label}>
      <option value="murid">{t('Murid')}</option>
      <option value="ustadz">{t('Ustadz')}</option>
      <option value="admin">{t('Admin')}</option>
    </select>
  )
}

export default function AdminPeserta() {
  const [daftar, setDaftar] = createSignal([])
  const [baru, setBaru] = createSignal({ nama: '', email: '', peran: ['peserta'], zona: 'Asia/Jakarta', wa: '' })
  const [pesan, setPesan] = createSignal(null)
  const muat = async () => { try { setDaftar(await api('/api/admin/orang')) } catch (e) { setPesan(e.message) } }
  onSettled(() => { muat() })

  async function tambah(e) {
    e.preventDefault()
    try {
      await api('/api/admin/orang', { method: 'POST', body: baru() })
      setBaru({ nama: '', email: '', peran: ['peserta'], zona: 'Asia/Jakarta', wa: '' })
      setPesan(null)
      muat()
    } catch (err) { setPesan(err.message) }
  }
  // Muat ulang juga saat gagal, supaya pilihan kembali ke nilai tersimpan.
  const ubah = async (o, sebagian) => { try { await api(`/api/admin/orang/${o.id}`, { method: 'PATCH', body: sebagian }); setPesan(null) } catch (e) { setPesan(e.message) } muat() }

  return (
    <div class="space-y-3">
      <h2 class="text-lg font-bold">{t('Pengguna')}</h2>
      <p class="text-sm opacity-70">{t('Setiap akun baru otomatis menjadi murid. Ubah perannya lewat pilihan di tiap akun.')}</p>
      <Show when={pesan()}><div role="alert" class="alert alert-error text-sm">{pesan()}</div></Show>
      <For each={daftar()} fallback={<p class="text-sm opacity-70">{t('Belum ada orang.')}</p>}>{(o) => (
        <div class="card bg-base-200"><div class="card-body gap-2 p-4 text-sm">
          <div class="flex items-center justify-between gap-2">
            <b class="truncate">{o.nama}</b>
            <Show when={!o.aktif}><span class="badge badge-ghost">{t('nonaktif')}</span></Show>
          </div>
          <PilihPeran value={pilihanDari(o.peran)} label={t('Peran {nama}', { nama: o.nama })} onPilih={(v) => ubah(o, { peran: PILIHAN[v] })} />
          <input class="input input-sm w-full" type="email" placeholder={t('Email Google')} autocapitalize="off" value={o.email ?? ''} onChange={(e) => ubah(o, { email: e.currentTarget.value })} aria-label={t('Email Google {nama}', { nama: o.nama })} />
          <button class="btn btn-sm btn-ghost self-start" onClick={() => ubah(o, { aktif: !o.aktif })}>{o.aktif ? t('Nonaktifkan') : t('Aktifkan')}</button>
        </div></div>
      )}</For>

      <form class="card bg-base-100" onSubmit={tambah}><div class="card-body gap-2 p-4 text-sm">
        <h3 class="card-title text-base">{t('Tambah orang')}</h3>
        <input class="input input-sm w-full" placeholder={t('Nama')} value={baru().nama} onInput={(e) => setBaru({ ...baru(), nama: e.currentTarget.value })} />
        <input class="input input-sm w-full" type="email" placeholder={t('Email Google')} autocapitalize="off" value={baru().email} onInput={(e) => setBaru({ ...baru(), email: e.currentTarget.value })} />
        <input class="input input-sm w-full" placeholder={t('Nomor WhatsApp (62812…)')} inputmode="tel" value={baru().wa} onInput={(e) => setBaru({ ...baru(), wa: e.currentTarget.value })} />
        <select class="select select-sm w-full" value={baru().zona} onChange={(e) => setBaru({ ...baru(), zona: e.currentTarget.value })}>
          <option value="Asia/Jakarta">{t('WIB (Asia/Jakarta)')}</option>
          <option value="Asia/Seoul">{t('Korea Selatan (Asia/Seoul)')}</option>
          <option value="Asia/Makassar">{t('WITA')}</option>
          <option value="Asia/Jayapura">{t('WIT')}</option>
        </select>
        <PilihPeran value={pilihanDari(baru().peran)} label={t('Peran orang baru')} onPilih={(v) => setBaru({ ...baru(), peran: PILIHAN[v] })} />
        <button class="btn btn-primary btn-sm self-start" disabled={!baru().nama.trim() || !baru().email.trim()}>{t('Tambah')}</button>
      </div></form>
    </div>
  )
}
