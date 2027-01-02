import { keluar, saya } from '../api.js'
import PilihBahasa from '../komponen/PilihBahasa.jsx'
import { pergi, setJalur } from '../rute.js'
import { t, tj } from '../bahasa/index.js'
import { BarisIstiqamah } from '../komponen/Istiqamah.jsx'
import SakelarTeman from '../komponen/SakelarTeman.jsx'

/** Lembar akun: teman, bahasa, dan logout. Dibuka dari nama di kepala layar. */
export default function Akun() {
  return (
    <div class="space-y-3">
      <SakelarTeman />
      <div class="card bg-base-200"><div class="card-body gap-2 p-4">
        <h2 class="card-title text-base">{t('Bahasa')}</h2>
        <PilihBahasa />
      </div></div>
      <BarisIstiqamah />
      <p class="text-sm opacity-70">{tj('Masuk sebagai {nama}', { nama: <b>{saya().nama}</b> })}{saya().email ? ` · ${saya().email}` : ''}</p>
      <button class="btn btn-error" onClick={() => { setJalur('/sirah'); keluar(); pergi('/sirah') }}>
        <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" /></svg>
        {t('Logout')}
      </button>
      <a class="btn btn-ghost btn-sm" href="#/tentang">{t('Tentang Nafahat')}</a>
    </div>
  )
}
