import { createSignal, For, onSettled, Show } from 'solid-js'
import { api } from '../api.js'
import HarakatComposer from '../komponen/Harakat.jsx'
import { pergi } from '../rute.js'
import { tampilLokal } from '../lib/waktu.js'
import { saya } from '../api.js'
import { labelLetak } from '../lib/matn/letak.js'
import { t } from '../bahasa/index.js'

const jam = (ms) => { const d = Math.round((ms ?? 0) / 1000); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}` }

/** Bagian ustadz di tab Matn: antrean setoran, bentuk benar yang menunggu persetujuan, penilaian pekan. */
export default function Antrean() {
  const [antre, setAntre] = createSignal(null)
  const [menunggu, setMenunggu] = createSignal([])
  const [pesan, setPesan] = createSignal(null)
  const [koreksi, setKoreksi] = createSignal(null) // kartu yang sedang dibetulkan
  const [nilai, setNilai] = createSignal(null) // penilaian pekan ini
  const muat = async () => {
    try { setAntre(await api('/api/setoran?semua=1')); setMenunggu(await api('/api/ustadz/menunggu-bentuk')); setNilai((await api('/api/ustadz/penilaian')).nilai) } catch (e) { setPesan(e.message) }
  }
  onSettled(() => { muat() })
  async function koreksiSetoran(s) {
    try { const r = await api(`/api/setoran/${s.id}/koreksi/mulai`, { method: 'POST' }); pergi(`/ustadz/koreksi/${r.id}`) } catch (e) { setPesan(e.message) }
  }
  const setujui = async (k, bentuk) => { try { await api(`/api/kartu/${k.id}/setujui`, { method: 'POST', body: bentuk ? { bentuk } : {} }); setKoreksi(null); await muat() } catch (e) { setPesan(e.message) } }
  const beriNilai = async (n) => { try { setNilai((await api('/api/ustadz/penilaian', { method: 'PUT', body: { nilai: n } })).nilai) } catch (e) { setPesan(e.message) } }
  const menungguKoreksi = () => (antre() ?? []).filter((s) => s.status === 'sudah-setor' || s.status === 'sedang-dikoreksi')
  const selesai = () => (antre() ?? []).filter((s) => !['sudah-setor', 'sedang-dikoreksi'].includes(s.status))
  return (
    <div class="space-y-3">
      <h2 class="text-lg font-bold">{t('Setoran masuk')}</h2>
      <Show when={pesan()}><div role="alert" class="alert alert-error text-sm">{pesan()}</div></Show>
      <Show when={menunggu().length}>
        <div id="persetujuan" class="card scroll-mt-3 border-warning bg-base-100"><div class="card-body gap-2 p-3 text-sm">
          <b>{t('Bentuk benar menunggu persetujuan')}</b>
          <For each={menunggu()}>{(k) => (
            <div class="space-y-1 border-t border-base-200 pt-2">
              <p>{k.peserta} · {labelLetak(k.konteks.letak)}</p>
              <p class="arab text-center" lang="ar">{k.gundul.join(' ')} → {(k.usulan ?? []).join(' ')}</p>
              <div class="flex gap-2">
                <button class="btn btn-sm btn-success" onClick={() => setujui(k)}>{t('Setujui')}</button>
                <button class="btn btn-sm" onClick={() => setKoreksi(koreksi()?.id === k.id ? null : k)}>{t('Betulkan')}</button>
              </div>
              <Show when={koreksi()?.id === k.id}><HarakatComposer gundul={k.gundul} label={t('Simpan bentukku')} onSimpan={(b) => setujui(k, b)} /></Show>
            </div>
          )}</For>
        </div></div>
      </Show>
      <div class="card bg-base-200"><div class="card-body gap-2 p-3 text-sm">
        <b>{t('Pekan ini, mengoreksi di aplikasi terasa … dibanding WhatsApp')}</b>
        <div class="join w-full">
          <For each={[['lebih-ringan', t('Lebih ringan')], ['sama', t('Sama')], ['lebih-berat', t('Lebih berat')]]}>{([n, l]) => <button class={`btn btn-sm join-item h-auto min-h-9 min-w-0 flex-1 px-1 ${nilai() === n ? 'btn-primary' : ''}`} onClick={() => beriNilai(n)}>{l}</button>}</For>
        </div>
      </div></div>
      <Show when={antre()} fallback={<span class="loading loading-dots" />}>
        <For each={menungguKoreksi()} fallback={<p class="text-sm opacity-70">{t('Tidak ada setoran yang menunggu.')}</p>}>{(s) => (
          <div class="card bg-base-200"><div class="card-body gap-1 p-3 text-sm">
            <div class="flex items-center justify-between"><b>{s.nama}</b><span class={`badge ${s.status === 'sedang-dikoreksi' ? 'badge-info' : 'badge-warning'}`}>{s.status === 'sedang-dikoreksi' ? t('sedang dikoreksi') : t('menunggu')}{s.telat ? t(' · telat') : ''}</span></div>
            <p>{t('{kitab} · {halaman} · {durasi} · dikirim {waktu}', { kitab: s.kitab, halaman: s.halaman, durasi: jam(s.durasi_ms), waktu: tampilLokal(s.dikirim, saya().zona) })}</p>
            <button class="btn btn-primary btn-sm w-full" onClick={() => koreksiSetoran(s)}>{s.status === 'sedang-dikoreksi' ? t('Lanjutkan koreksi') : t('Mulai koreksi')}</button>
          </div></div>
        )}</For>
        <Show when={selesai().length}>
          <h3 class="font-semibold">{t('Sudah dikoreksi')}</h3>
          <For each={selesai()}>{(s) => (
            <div class="flex items-center justify-between rounded-box bg-base-200 p-2 text-sm"><span>{s.nama} · {s.halaman} · {s.status === 'sudah-dibuka' ? t('sudah dibuka') : t('belum dibuka')}</span><button class="btn btn-xs" onClick={() => pergi(`/ustadz/koreksi/${s.koreksi_id}`)}>{t('Ubah')}</button></div>
          )}</For>
        </Show>
      </Show>
    </div>
  )
}
