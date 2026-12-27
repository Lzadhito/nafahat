import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'

export default function AdminMatn() {
  const [kitab, setKitab] = createSignal([])
  const [pesan, setPesan] = createSignal(null)
  const [baruKitab, setBaruKitab] = createSignal({ judul: '', muhaqqiq: '', turath_buku: '' })
  const [impor, setImpor] = createSignal({}) // per kitab: {web, sibuk}
  const muat = async () => { try { setKitab(await api('/api/matn/kitab')) } catch (e) { setPesan(e.message) } }
  onSettled(() => { muat() })
  async function tambahKitab(e) {
    e.preventDefault()
    try { await api('/api/matn/kitab', { method: 'POST', body: baruKitab() }); setBaruKitab({ judul: '', muhaqqiq: '', turath_buku: '' }); muat() } catch (err) { setPesan(err.message) }
  }
  async function imporHalaman(k) {
    const web = (impor()[k.id]?.web ?? '').split(/[,\s]+/).filter(Boolean).map(Number)
    setImpor({ ...impor(), [k.id]: { ...impor()[k.id], sibuk: true } })
    setPesan(null)
    try {
      const r = await api('/api/matn/halaman', { method: 'POST', body: { kitab_id: k.id, halaman_web: web } })
      await muat()
      pergi(`/kelas/matn/${r.id}`)
    } catch (err) { setPesan(err.message) } finally { setImpor({ ...impor(), [k.id]: { ...impor()[k.id], sibuk: false } }) }
  }
  return (
    <div class="space-y-3">

      <Show when={pesan()}><div role="alert" class="alert alert-error text-sm">{pesan()}</div></Show>
      <For each={kitab()} fallback={<p class="text-sm opacity-70">{t('Belum ada kitab.')}</p>}>{(k) => (
        <div class="card bg-base-200"><div class="card-body gap-2 p-4 text-sm">
          <b>{k.judul}</b>
          <p class="opacity-70">{k.muhaqqiq ? t('Muhaqqiq: {m} · ', { m: k.muhaqqiq }) : ''}{k.turath_buku ? t('turath.io buku {n}', { n: k.turath_buku }) : t('tanpa turath')}</p>
          <For each={k.halaman}>{(h) => (
            <button class="btn btn-sm justify-between" onClick={() => pergi(`/kelas/matn/${h.id}`)}><span>{h.label}</span><span class={`badge ${h.status === 'siap' ? 'badge-success' : 'badge-warning'}`}>{h.status}</span></button>
          )}</For>
          <Show when={k.turath_buku && saya().peran.includes('admin')}>
            <div class="join w-full">
              <input class="input input-sm join-item w-full" inputmode="numeric" placeholder={t('Nomor halaman web turath, mis. 9,10')} value={impor()[k.id]?.web ?? ''} onInput={(e) => setImpor({ ...impor(), [k.id]: { ...impor()[k.id], web: e.currentTarget.value } })} />
              <button class="btn btn-sm btn-primary join-item" disabled={impor()[k.id]?.sibuk || !(impor()[k.id]?.web ?? '').trim()} onClick={() => imporHalaman(k)}>{impor()[k.id]?.sibuk ? t('Mengambil…') : t('Ambil & cocokkan')}</button>
            </div>
            <p class="text-xs opacity-60">{t('Nomor halaman web berbeda dari nomor cetak. Beberapa halaman web yang bersambung (kutipan terpotong) dimasukkan sekaligus.')}</p>
          </Show>
        </div></div>
      )}</For>
      <Show when={saya().peran.includes('admin')}>
      <form class="card bg-base-100" onSubmit={tambahKitab}><div class="card-body gap-2 p-4 text-sm">
        <h3 class="card-title text-base">{t('Tambah kitab')}</h3>
        <input class="input input-sm w-full" placeholder={t('Judul')} value={baruKitab().judul} onInput={(e) => setBaruKitab({ ...baruKitab(), judul: e.currentTarget.value })} />
        <input class="input input-sm w-full" placeholder={t('Muhaqqiq')} value={baruKitab().muhaqqiq} onInput={(e) => setBaruKitab({ ...baruKitab(), muhaqqiq: e.currentTarget.value })} />
        <input class="input input-sm w-full" inputmode="numeric" placeholder={t('Nomor buku di turath.io (mis. 22665)')} value={baruKitab().turath_buku} onInput={(e) => setBaruKitab({ ...baruKitab(), turath_buku: e.currentTarget.value })} />
        <button class="btn btn-primary btn-sm self-start" disabled={!baruKitab().judul.trim()}>{t('Tambah')}</button>
      </div></form>
      </Show>
    </div>
  )
}
