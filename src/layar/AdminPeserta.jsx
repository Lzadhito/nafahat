import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'

const tautanPenuh = (t) => `${location.origin}/#t=${t}`

/** Label satu kata untuk daftar pengguna. Admin juga murid; ustadz bukan murid. */
export const labelPeran = (peran) => peran.includes('admin') ? 'Admin' : peran.includes('ustadz') ? 'Ustadz' : 'Murid'

export default function AdminPeserta() {
  const [daftar, setDaftar] = createSignal([])
  const [baru, setBaru] = createSignal({ nama: '', email: '', peran: ['peserta'], zona: 'Asia/Jakarta', wa: '' })
  const [tautan, setTautan] = createSignal(null) // {nama, wa, url} sekali tampil
  const [pesan, setPesan] = createSignal(null)
  const muat = async () => { try { setDaftar(await api('/api/admin/orang')) } catch (e) { setPesan(e.message) } }
  onSettled(() => { muat() })

  const tampilkan = (o, token) => setTautan({ nama: o.nama, wa: o.wa, url: tautanPenuh(token) })
  async function tambah(e) {
    e.preventDefault()
    try {
      const r = await api('/api/admin/orang', { method: 'POST', body: baru() })
      tampilkan(baru(), r.tautan)
      setBaru({ nama: '', email: '', peran: ['peserta'], zona: 'Asia/Jakarta', wa: '' })
      muat()
    } catch (err) { setPesan(err.message) }
  }
  const tautanBaru = async (o) => { try { tampilkan(o, (await api(`/api/admin/orang/${o.id}/tautan`, { method: 'POST' })).tautan); muat() } catch (e) { setPesan(e.message) } }
  const cabut = async (o) => { try { await api(`/api/admin/orang/${o.id}/tautan`, { method: 'DELETE' }); muat() } catch (e) { setPesan(e.message) } }
  const ubah = async (o, sebagian) => { try { await api(`/api/admin/orang/${o.id}`, { method: 'PATCH', body: sebagian }); setPesan(null); muat() } catch (e) { setPesan(e.message) } }
  const salin = (t) => navigator.clipboard?.writeText(t)

  return (
    <div class="space-y-3">
      <h2 class="text-lg font-bold">Pengguna</h2>
      <p class="text-sm opacity-70">Setiap akun baru otomatis menjadi murid. Pilih akun yang mengajar lalu jadikan ustadz.</p>
      <Show when={pesan()}><div role="alert" class="alert alert-error text-sm">{pesan()}</div></Show>
      <Show when={tautan()}>{(t) => (
        <div class="card border-warning bg-base-100"><div class="card-body gap-2 p-4 text-sm">
          <p><b>Tautan pribadi {t().nama}</b> (hanya tampil sekali; rahasia):</p>
          <p class="break-all font-mono" data-uji="tautan">{t().url}</p>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-sm" onClick={() => salin(t().url)}>Salin</button>
            <Show when={t().wa}><a class="btn btn-sm" target="_blank" rel="noopener" href={`https://wa.me/${t().wa}?text=${encodeURIComponent('Tautan pribadi Nafahat (jangan dibagikan): ' + t().url)}`}>Buka WhatsApp</a></Show>
            <button class="btn btn-sm btn-ghost" onClick={() => setTautan(null)}>Tutup</button>
          </div>
        </div></div>
      )}</Show>

      <For each={daftar()} fallback={<p class="text-sm opacity-70">Belum ada orang.</p>}>{(o) => (
        <div class="card bg-base-200"><div class="card-body gap-2 p-4 text-sm">
          <div class="flex items-center justify-between gap-2">
            <b class="truncate">{o.nama}</b>
            <span class={`badge ${o.peran.includes('ustadz') ? 'badge-secondary' : o.peran.includes('admin') ? 'badge-accent' : 'badge-ghost'}`} data-uji="peran">{labelPeran(o.peran)}{o.aktif ? '' : ' · nonaktif'}</span>
          </div>
          <Show when={!o.peran.includes('admin')}>
            <Show when={o.peran.includes('ustadz')} fallback={
              <button class="btn btn-sm btn-secondary self-start" onClick={() => ubah(o, { peran: ['ustadz'] })}>Jadikan ustadz</button>
            }>
              <button class="btn btn-sm btn-outline self-start" onClick={() => ubah(o, { peran: ['peserta'] })}>Kembalikan ke murid</button>
            </Show>
          </Show>
          <input class="input input-sm w-full" type="email" placeholder="Email Google" autocapitalize="off" value={o.email ?? ''} onChange={(e) => ubah(o, { email: e.currentTarget.value })} aria-label={`Email Google ${o.nama}`} />
          <p class="opacity-70">Tautan: {o.tautan_aktif ? `aktif (${o.jumlah_sesi} perangkat)` : 'tidak ada / dicabut'}</p>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-sm" onClick={() => tautanBaru(o)}>{o.tautan_aktif ? 'Buat ulang tautan' : 'Buat tautan'}</button>
            <Show when={o.tautan_aktif}><button class="btn btn-sm btn-error btn-outline" onClick={() => cabut(o)}>Cabut</button></Show>
            <button class="btn btn-sm btn-ghost" onClick={() => ubah(o, { aktif: !o.aktif })}>{o.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div>
        </div></div>
      )}</For>

      <form class="card bg-base-100" onSubmit={tambah}><div class="card-body gap-2 p-4 text-sm">
        <h3 class="card-title text-base">Tambah orang</h3>
        <input class="input input-sm w-full" placeholder="Nama" value={baru().nama} onInput={(e) => setBaru({ ...baru(), nama: e.currentTarget.value })} />
        <input class="input input-sm w-full" type="email" placeholder="Email Google (untuk Masuk dengan Google)" autocapitalize="off" value={baru().email} onInput={(e) => setBaru({ ...baru(), email: e.currentTarget.value })} />
        <input class="input input-sm w-full" placeholder="Nomor WhatsApp (62812…)" inputmode="tel" value={baru().wa} onInput={(e) => setBaru({ ...baru(), wa: e.currentTarget.value })} />
        <select class="select select-sm w-full" value={baru().zona} onChange={(e) => setBaru({ ...baru(), zona: e.currentTarget.value })}>
          <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
          <option value="Asia/Seoul">Korea Selatan (Asia/Seoul)</option>
          <option value="Asia/Makassar">WITA</option>
          <option value="Asia/Jayapura">WIT</option>
        </select>
        <div class="flex gap-4">
          <For each={[['peserta', 'Murid'], ['ustadz', 'Ustadz']]}>{([p, t]) => (
            <label class="flex items-center gap-1"><input type="radio" name="peran-baru" class="radio radio-sm" checked={baru().peran[0] === p} onChange={() => setBaru({ ...baru(), peran: [p] })} />{t}</label>
          )}</For>
        </div>
        <button class="btn btn-primary btn-sm self-start" disabled={!baru().nama.trim()}>Tambah</button>
      </div></form>
    </div>
  )
}
