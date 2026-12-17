import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { pergi } from '../rute.js'
import { tampilLokal } from '../lib/waktu.js'

// Satu tindakan terpenting di atas; sisanya lebih kecil di bawahnya.
export default function Beranda() {
  const [tindakan, setTindakan] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  onSettled(() => { api('/api/beranda').then((d) => setTindakan(d.tindakan)).catch((e) => setGalat(e.message)) })
  return (
    <div class="space-y-3">
      <p>Assalamu'alaikum, <b>{saya().nama}</b>.</p>
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={tindakan()} fallback={<span class="loading loading-dots" />}>{(d) => (
        <Show when={d().length} fallback={<div class="card bg-base-200"><div class="card-body p-4 text-sm">Tidak ada yang perlu dikerjakan sekarang. Barakallahu fiik.</div></div>}>
          <For each={d()}>{(t, i) => (
            <button class={`card text-start ${i() === 0 ? 'bg-primary text-primary-content' : 'bg-base-200'}`} onClick={() => pergi(t.tautan)}>
              <div class="card-body gap-1 p-4">
                <h2 class={i() === 0 ? 'text-xl font-bold' : 'font-semibold'}>{t.judul}</h2>
                <p class="text-sm">{t.teks}</p>
                <Show when={t.batas}><p class="text-xs opacity-80">Batas: {tampilLokal(t.batas, saya().zona)}</p></Show>
              </div>
            </button>
          )}</For>
        </Show>
      )}</Show>
      <button class="btn btn-ghost btn-xs" onClick={() => pergi('/uji')}>Halaman uji rekam (fase 0)</button>
    </div>
  )
}
