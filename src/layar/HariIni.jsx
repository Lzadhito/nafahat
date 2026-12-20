import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { arahkan, pergi } from '../rute.js'
import { tampilLokal } from '../lib/waktu.js'
import { peranTampil } from '../lib/tampilan.js'
import Antrean from './Antrean.jsx'
import { KotakPesan } from './AdminPesan.jsx'

// Kartu tindakan yang menunjuk ke bagian di layar ini sendiri: gulir ke sana, jangan pindah layar.
const JANGKAR = { antrean: 'antrean', persetujuan: 'persetujuan' }

/**
 * Tab "Hari ini": satu daftar semua yang perlu dikerjakan.
 * Satu tindakan terpenting di atas; di bawahnya antrean ustadz dan kotak pesan admin, langsung di layar ini.
 */
export default function HariIni() {
  const [tindakan, setTindakan] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  const peran = peranTampil
  onSettled(() => { api('/api/beranda').then((d) => setTindakan(d.tindakan)).catch((e) => setGalat(e.message)) })
  function buka(t) {
    const j = arahkan(t.tautan)
    if (j === '/' && JANGKAR[t.jenis]) document.getElementById(JANGKAR[t.jenis])?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else pergi(j)
  }
  return (
    <div class="space-y-4">
      <div class="space-y-3">
        <p>Assalamu'alaikum, <b>{saya().nama}</b>.</p>
        <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
        <Show when={tindakan()} fallback={<span class="loading loading-dots" />}>{(d) => (
          <Show when={d().length} fallback={<div class="card bg-base-200"><div class="card-body p-4 text-sm">Tidak ada yang perlu dikerjakan sekarang. Barakallahu fiik.</div></div>}>
            <For each={d()}>{(t, i) => (
              <button class={`card w-full text-start active:scale-[.99] ${i() === 0 ? 'bg-primary text-primary-content' : 'bg-base-200'}`} onClick={() => buka(t)}>
                <div class="card-body flex-row items-center gap-3 p-4">
                  <div class="flex-1 space-y-1">
                    <h2 class={i() === 0 ? 'text-xl font-bold' : 'font-semibold'}>{t.judul}</h2>
                    <p class="text-sm">{t.teks}</p>
                    <Show when={t.batas}><p class="text-xs opacity-80">Batas: {tampilLokal(t.batas, saya().zona)}</p></Show>
                  </div>
                  <span class="text-2xl opacity-60" aria-hidden="true">›</span>
                </div>
              </button>
            )}</For>
          </Show>
        )}</Show>
      </div>
      <Show when={peran().includes('ustadz')}><section id="antrean" class="scroll-mt-3"><Antrean /></section></Show>
      <Show when={peran().includes('admin')}><section id="pesan" class="scroll-mt-3"><KotakPesan /></section></Show>
    </div>
  )
}
