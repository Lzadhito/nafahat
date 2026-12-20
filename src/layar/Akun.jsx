import { createSignal, Show } from 'solid-js'
import { api, keluar, saya, setSaya } from '../api.js'
import { pasangUkuranArab, ukuranArab } from '../komponen/Arab.jsx'
import { jamLokal } from '../lib/waktu.js'
import { pergi } from '../rute.js'

/** Lembar akun: pengingat, ukuran teks, keluar. Dibuka dari nama di kepala layar. */
export default function Akun() {
  const [jam, setJam] = createSignal(saya().jam_ingat)
  const [aktif, setAktif] = createSignal(saya().ingat_aktif)
  const [pesan, setPesan] = createSignal(null)
  const [ukuran, setUkuran] = createSignal(ukuranArab())
  const simpan = async () => {
    try {
      setSaya(await api('/api/saya/pengaturan', { method: 'PATCH', body: { jam_ingat: jam(), ingat_aktif: aktif() } }))
      setPesan({ ok: true, teks: 'Tersimpan.' })
    } catch (e) { setPesan({ ok: false, teks: e.message }) }
  }
  return (
    <div class="space-y-3">
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <h2 class="card-title text-base">Pengingat latihan</h2>
        <label class="flex items-center gap-2"><input type="checkbox" class="toggle" checked={aktif()} onChange={(e) => setAktif(e.currentTarget.checked)} /> Ingatkan saya berlatih</label>
        <label class="flex items-center gap-2">Jam <input type="time" class="input input-sm" value={jam()} onInput={(e) => setJam(e.currentTarget.value)} /> <span class="text-xs opacity-70">jam {saya().zona}; sekarang {jamLokal(Date.now(), saya().zona)}</span></label>
        <button class="btn btn-primary btn-sm self-start" onClick={simpan}>Simpan</button>
        <Show when={pesan()}>{(p) => <p class={p().ok ? 'text-success text-sm' : 'text-error text-sm'}>{p().teks}</p>}</Show>
      </div></div>
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <h2 class="card-title text-base">Ukuran teks Arab</h2>
        <input type="range" class="range range-sm" min="1.25" max="3" step="0.125" value={ukuran()} onInput={(e) => { const v = Number(e.currentTarget.value); setUkuran(v); pasangUkuranArab(v) }} />
        <p class="arab text-center" lang="ar">ا ب ت ث ج ح خ</p>
      </div></div>
      <p class="text-sm opacity-70">Masuk sebagai <b>{saya().nama}</b>{saya().email ? ` · ${saya().email}` : ''} ({saya().peran.join(', ')})</p>
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-ghost btn-sm" onClick={() => { keluar(); pergi('/') }}>Keluar dari perangkat ini</button>
        <button class="btn btn-ghost btn-sm" onClick={() => pergi('/uji')}>Halaman uji rekam (fase 0)</button>
      </div>
    </div>
  )
}
