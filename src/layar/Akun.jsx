import { createSignal, Show } from 'solid-js'
import { api, keluar, saya, setSaya } from '../api.js'
import { pasangUkuranArab, ukuranArab } from '../komponen/Arab.jsx'
import PilihBahasa from '../komponen/PilihBahasa.jsx'
import { jamLokal } from '../lib/waktu.js'
import { pergi } from '../rute.js'
import { t, tj } from '../bahasa/index.js'

/** Nama yang tampil di aplikasi. Hanya admin yang boleh mengganti nama. */
function GantiNama() {
  const [nama, setNama] = createSignal(saya().nama)
  const [pesan, setPesan] = createSignal(null)
  const simpan = async (e) => {
    e.preventDefault()
    const baru = nama().trim()
    try {
      await api(`/api/admin/orang/${saya().id}`, { method: 'PATCH', body: { nama: baru } })
      setSaya({ ...saya(), nama: baru })
      setPesan({ ok: true, teks: t('Nama tersimpan.') })
    } catch (err) { setPesan({ ok: false, teks: err.message }) }
  }
  return (
    <form class="card bg-base-200" onSubmit={simpan}><div class="card-body gap-2 p-4">
      <h2 class="card-title text-base">{t('Nama')}</h2>
      <input class="input w-full" maxlength="80" autocomplete="name" aria-label={t('Nama')} value={nama()} onInput={(e) => { setNama(e.currentTarget.value); setPesan(null) }} />
      <button class="btn btn-primary btn-sm self-start" disabled={!nama().trim() || nama().trim() === saya().nama}>{t('Simpan nama')}</button>
      <Show when={pesan()}>{(p) => <p role="status" class={p().ok ? 'text-success text-sm' : 'text-error text-sm'}>{p().teks}</p>}</Show>
    </div></form>
  )
}

/** Lembar akun: nama (admin), bahasa, pengingat, ukuran teks, logout. Dibuka dari nama di kepala layar. */
export default function Akun() {
  const [jam, setJam] = createSignal(saya().jam_ingat)
  const [aktif, setAktif] = createSignal(saya().ingat_aktif)
  const [pesan, setPesan] = createSignal(null)
  const [ukuran, setUkuran] = createSignal(ukuranArab())
  const simpan = async () => {
    try {
      setSaya(await api('/api/saya/pengaturan', { method: 'PATCH', body: { jam_ingat: jam(), ingat_aktif: aktif() } }))
      setPesan({ ok: true, teks: t('Tersimpan.') })
    } catch (e) { setPesan({ ok: false, teks: e.message }) }
  }
  return (
    <div class="space-y-3">
      <Show when={saya().peran.includes('admin')}><GantiNama /></Show>
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <h2 class="card-title text-base">{t('Bahasa')}</h2>
        <PilihBahasa />
      </div></div>
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <h2 class="card-title text-base">{t('Pengingat latihan')}</h2>
        <label class="flex items-center gap-2"><input type="checkbox" class="toggle" checked={aktif()} onChange={(e) => setAktif(e.currentTarget.checked)} /> {t('Ingatkan saya berlatih')}</label>
        <label class="flex items-center gap-2">{t('Jam')} <input type="time" class="input input-sm" value={jam()} onInput={(e) => setJam(e.currentTarget.value)} /> <span class="text-xs opacity-70">{t('jam {zona}; sekarang {sekarang}', { zona: saya().zona, sekarang: jamLokal(Date.now(), saya().zona) })}</span></label>
        <button class="btn btn-primary btn-sm self-start" onClick={simpan}>{t('Simpan')}</button>
        <Show when={pesan()}>{(p) => <p class={p().ok ? 'text-success text-sm' : 'text-error text-sm'}>{p().teks}</p>}</Show>
      </div></div>
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <h2 class="card-title text-base">{t('Ukuran teks Arab')}</h2>
        <input type="range" class="range range-sm" min="1.25" max="3" step="0.125" value={ukuran()} onInput={(e) => { const v = Number(e.currentTarget.value); setUkuran(v); pasangUkuranArab(v) }} />
        <p class="arab text-center" lang="ar">ا ب ت ث ج ح خ</p>
      </div></div>
      <p class="text-sm opacity-70">{tj('Masuk sebagai {nama}', { nama: <b>{saya().nama}</b> })}{saya().email ? ` · ${saya().email}` : ''} ({saya().peran.map((p) => t(p)).join(', ')})</p>
      <button class="btn btn-error" onClick={() => { keluar(); pergi('/') }}>
        <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" /></svg>
        {t('Logout')}
      </button>
    </div>
  )
}
