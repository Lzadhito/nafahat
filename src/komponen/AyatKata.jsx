import { For, Show } from 'solid-js'
import { audioKata } from '../lib/mufradat/kata.js'
import { t } from '../bahasa/index.js'

export const Arab = (props) => <span class={`arab-quran ${props.class ?? ''}`} lang="ar" dir="rtl">{props.children}</span>

export function TombolDengar(props) {
  let audio
  const putar = () => { audio?.pause(); audio = new Audio(audioKata(props.lokasi)); audio.play().catch(() => {}) }
  return <button type="button" class={`btn btn-secondary btn-square tombol-dengar ${props.besar ? 'size-24 text-4xl' : 'btn-sm'}`} aria-label={t('Putar bacaan kata')} onClick={putar}>🔊</button>
}

/**
 * Ayat ({a, kata, terjemah}) dengan kata nomor `p` ditandai, plus terjemahan Kemenag. Bila `potongan` (teks tiap bagian
 * kata itu) dan `ditandai` (nomor bagiannya) diisi, hanya bagian itu yang ditandai. Tanpa jarak di antara potongan
 * supaya huruf Arabnya tetap bersambung.
 */
export function KonteksAyat(props) {
  return (
    <Show when={props.ayat}>{(a) => (
      <div class="rounded-box bg-base-200 p-3 text-center">
        <p class="mb-3 text-xs font-bold opacity-60">{t('QS. {surah}: {a}', { surah: props.namaSurah, a: a().a })}</p>
        <p class="leading-loose" dir="rtl" lang="ar"><For each={a().kata}>{(k) => <>{k.p === props.p && props.potongan
          ? <Arab class="text-2xl"><For each={props.potongan}>{(t, i) => <span class={i() === props.ditandai ? 'bg-accent/40' : undefined} data-ditandai={i() === props.ditandai ? '' : undefined}>{t}</span>}</For></Arab>
          : <Arab class={`text-2xl ${k.p === props.p ? 'rounded bg-accent/40 px-1' : 'opacity-80'}`}>{k.ar}</Arab>}{' '}</>}</For></p>
        <Show when={a().terjemah}><p class="mt-1 text-sm opacity-80">{a().terjemah}</p></Show>
        {props.children}
      </div>
    )}</Show>
  )
}
