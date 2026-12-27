import { createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { arahkan, pergi } from '../rute.js'
import { tampilLokal } from '../lib/waktu.js'
import { peranTampil } from '../lib/tampilan.js'
import Antrean from './Antrean.jsx'
import { KotakPesan } from './AdminPesan.jsx'
import { t, tj } from '../bahasa/index.js'

// Kartu tindakan yang menunjuk ke bagian di layar ini sendiri: gulir ke sana, jangan pindah layar.
const JANGKAR = { antrean: 'antrean', persetujuan: 'persetujuan' }

/** Pintu ke lembar yang jarang dibuka; tidak menjadi tab agar tab bawah tetap dua. */
function Pintu(props) {
  return (
    <li><button class="list-row w-full items-center text-start" onClick={() => pergi(props.ke)}>
      <span class="list-col-grow"><b>{props.judul}</b><span class="block text-xs opacity-70">{props.teks}</span></span>
      <span class="opacity-50" aria-hidden="true">›</span>
    </button></li>
  )
}

/**
 * Tab "Matn": semua urusan setoran matn dalam satu layar.
 * Satu tindakan terpenting di atas; lalu pintu ke Buku koreksi / Kelola kelas; di bawahnya antrean ustadz
 * dan kotak pesan admin, langsung di layar ini.
 */
export default function HariIni() {
  const [tindakan, setTindakan] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  const peran = peranTampil
  const staf = () => peran().some((p) => p === 'ustadz' || p === 'admin')
  onSettled(() => { api('/api/beranda').then((d) => setTindakan(d.tindakan)).catch((e) => setGalat(e.message)) })
  function buka(x) {
    const j = arahkan(x.tautan)
    if (j === '/' && JANGKAR[x.jenis]) document.getElementById(JANGKAR[x.jenis])?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else pergi(j)
  }
  return (
    <div class="space-y-4">
      <div class="space-y-3">
        <p>{tj("Assalamu'alaikum, {nama}.", { nama: <b>{saya().nama}</b> })}</p>
        <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
        <Show when={tindakan()} fallback={<span class="loading loading-dots" />}>{(d) => (
          <Show when={d().length} fallback={<div class="card bg-base-200"><div class="card-body p-4 text-sm">{t('Tidak ada yang perlu dikerjakan sekarang. Barakallahu fiik.')}</div></div>}>
            <For each={d()}>{(x, i) => (
              <button class={`card w-full text-start active:scale-[.99] ${i() === 0 ? 'amplop' : 'bg-base-200'}`} onClick={() => buka(x)}>
                <div class={`card-body flex-row items-center gap-3 p-4 ${i() === 0 ? 'tutup-amplop pb-7' : ''}`}>
                  <div class="flex-1 space-y-1">
                    <h2 class={i() === 0 ? 'text-xl font-bold' : 'font-semibold'}>{t(x.judul)}</h2>
                    <p class="text-sm">{t(x.teks, x.isi)}</p>
                    <Show when={x.batas}><p class="text-xs opacity-80">{t('Batas: {waktu}', { waktu: tampilLokal(x.batas, saya().zona) })}</p></Show>
                  </div>
                  <span class="text-2xl opacity-60" aria-hidden="true">›</span>
                </div>
              </button>
            )}</For>
          </Show>
        )}</Show>
      </div>
      <Show when={peran().includes('peserta') || staf()}>
        <ul class="list rounded-box bg-base-200">
          <Show when={peran().includes('peserta')}><Pintu ke="/koreksi" judul={t('Buku koreksi')} teks={t('Semua koreksi dan kartu dari ustadz')} /></Show>
          <Show when={staf()}><Pintu ke="/kelas" judul={t('Kelola kelas')} teks={peran().includes('admin') ? t('Penugasan pekan, orang, matn, laporan') : t('Penugasan pekan dan matn')} /></Show>
        </ul>
      </Show>
      <Show when={peran().includes('ustadz')}><section id="antrean" class="scroll-mt-3"><Antrean /></section></Show>
      <Show when={peran().includes('admin')}><section id="pesan" class="scroll-mt-3"><KotakPesan /></section></Show>
    </div>
  )
}
