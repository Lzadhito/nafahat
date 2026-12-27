import { createSignal, For, onSettled, Show } from 'solid-js'
import { awalBagian, petaWaktu, urlAudio } from '../lib/audio.js'
import { t } from '../bahasa/index.js'

const jam = (ms) => { const d = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}` }

/**
 * Pemutar yang menempel di atas layar koreksi. Rekaman bisa terdiri dari beberapa bagian (cara A); waktu dihitung
 * sebagai posisi di seluruh rekaman. `props.kendali(k)` menerima {waktuMs, jeda, mainkan}.
 */
export default function PemutarKoreksi(props) {
  const [urls, setUrls] = createSignal([])
  const [galat, setGalat] = createSignal(null)
  const [laju, setLaju] = createSignal(1)
  const [main, setMain] = createSignal(false)
  const [posisi, setPosisi] = createSignal(0)
  const [bagian, setBagian] = createSignal(0)
  const durasi = () => props.bagian.map((b) => b.durasiMs ?? 0)
  const total = () => durasi().reduce((n, d) => n + d, 0)
  const els = []
  const elAktif = () => els[bagian()]
  const waktuMs = () => awalBagian(durasi(), bagian()) + (elAktif()?.currentTime ?? 0) * 1000
  onSettled(async () => {
    try {
      const u = []
      for (let b = 0; b < props.bagian.length; b++) u.push(await urlAudio(props.rekamanId, b))
      setUrls(u)
    } catch (e) { setGalat(e.message) }
    props.kendali?.({
      waktuMs,
      jeda: () => { elAktif()?.pause(); setMain(false) },
      mainkan: () => { elAktif()?.play(); setMain(true) },
    })
    const t = setInterval(() => setPosisi(waktuMs()), 250)
    return () => clearInterval(t)
  })
  const cari = (ms) => {
    const { bagian: b, detik } = petaWaktu(durasi(), ms)
    const sedangMain = main()
    elAktif()?.pause()
    setBagian(b)
    const el = els[b]
    if (el) { el.currentTime = detik; el.playbackRate = laju(); if (sedangMain) el.play() }
    setPosisi(ms)
  }
  const toggle = () => { const el = elAktif(); if (!el) return; if (main()) { el.pause(); setMain(false) } else { el.playbackRate = laju(); el.play(); setMain(true) } }
  return (
    <div class="di-bawah-kepala sticky z-20 space-y-1 rounded-box border border-base-300 bg-base-100 p-2 shadow">
      <Show when={galat()}><p class="text-error text-sm">{galat()}</p></Show>
      <For each={urls()}>{(u, i) => (
        <audio preload="auto" src={u} class="hidden" ref={(el) => { els[i()] = el }}
          onEnded={() => { if (els[i() + 1]) { setBagian(i() + 1); els[i() + 1].playbackRate = laju(); els[i() + 1].play() } else setMain(false) }} />
      )}</For>
      <div class="flex flex-wrap items-center gap-2">
        <button class="btn btn-circle btn-primary" disabled={!urls().length} onClick={toggle} aria-label={main() ? t('Jeda') : t('Putar')}>{main() ? '❚❚' : '▶'}</button>
        <button class="btn btn-sm" disabled={!urls().length} onClick={() => cari(waktuMs() - 5000)}>{t('↺ 5 dtk')}</button>
        <select class="select select-sm" value={laju()} onChange={(e) => { const v = Number(e.currentTarget.value); setLaju(v); els.forEach((el) => { if (el) el.playbackRate = v }) }}>
          <For each={[0.75, 1, 1.25, 1.5]}>{(v) => <option value={v}>{v}x</option>}</For>
        </select>
        <span class="ms-auto whitespace-nowrap font-mono text-sm" dir="ltr">{jam(posisi())} / {jam(total())}</span>
      </div>
      <input type="range" class="range range-xs" min="0" max={total()} value={Math.min(posisi(), total())} onInput={(e) => cari(Number(e.currentTarget.value))} />
    </div>
  )
}
