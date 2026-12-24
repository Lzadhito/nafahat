import { For, Show } from 'solid-js'
import { audioKata } from '../lib/mufradat/kata.js'

export const Arab = (props) => <span class={`arab-quran ${props.class ?? ''}`} lang="ar" dir="rtl">{props.children}</span>

export function TombolDengar(props) {
  let audio
  const putar = () => { audio?.pause(); audio = new Audio(audioKata(props.lokasi)); audio.play().catch(() => {}) }
  return <button type="button" class={`btn btn-secondary btn-square tombol-dengar ${props.besar ? 'size-24 text-4xl' : 'btn-sm'}`} aria-label="Putar bacaan kata" onClick={putar}>🔊</button>
}

/** Ayat ({a, kata, terjemah}) dengan kata nomor `p` ditandai, plus terjemahan Kemenag. */
export function KonteksAyat(props) {
  return (
    <Show when={props.ayat}>{(a) => (
      <div class="rounded-box bg-base-200 p-3 text-center">
        <p class="mb-3 text-xs font-bold opacity-60">QS. {props.namaSurah}: {a().a}</p>
        <p class="leading-loose" dir="rtl" lang="ar"><For each={a().kata}>{(k) => <><Arab class={`text-2xl ${k.p === props.p ? 'rounded bg-accent/40 px-1' : 'opacity-80'}`}>{k.ar}</Arab>{' '}</>}</For></p>
        <Show when={a().terjemah}><p class="mt-1 text-sm opacity-80">{a().terjemah}</p></Show>
        {props.children}
      </div>
    )}</Show>
  )
}
