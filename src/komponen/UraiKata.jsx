import { For, Show } from 'solid-js'
import { bagianKata } from '../lib/mufradat/urai.js'
import { Arab, TombolDengar } from './AyatKata.jsx'
import { t } from '../bahasa/index.js'

/**
 * Uraian satu kata di ayat: imbuhan dan kata inti berdampingan (kanan ke kiri), masing-masing dengan artinya.
 * props: kata ({ar, u}), lokasi (untuk bacaan; boleh kosong), tampilUtuh.
 */
export default function UraiKata(props) {
  const bagian = () => bagianKata(props.kata)
  return (
    <Show when={bagian().length > 1 || (props.tampilUtuh && bagian().length === 1)}>
      <div class="rounded-box border-2 border-base-300 p-3 text-center" data-urai>
        <Show when={props.tampilUtuh} fallback={<p class="mb-2 text-xs font-bold opacity-60">{t('Susunan kata ini')}</p>}>
          <p class="mb-2 flex items-center justify-center gap-2 text-sm font-bold"><span class="opacity-60">{t('Di ayat ini:')}</span> <Arab class="text-3xl">{props.kata.ar}</Arab><Show when={props.lokasi}><TombolDengar lokasi={props.lokasi} /></Show></p>
        </Show>
        <div class="flex flex-wrap justify-center gap-2" dir="rtl">
          <For each={bagian()}>{(b) => (
            <div class={`min-w-16 max-w-32 rounded-xl px-3 py-1 ${b.imbuhan ? 'bg-base-200' : 'bg-[color-mix(in_oklab,var(--color-accent)_30%,var(--color-base-200))]'}`}>
              <Arab class="text-2xl">{b.ar}</Arab>
              <p class="text-xs font-bold" dir="ltr">{b.arti ?? '–'}</p>
              <Show when={b.pasif}><p class="text-xs opacity-70" dir="ltr">{t('bentuk pasif (di…)')}</p></Show>
              <Show when={b.pelaku}><p class="text-xs opacity-70" dir="ltr">{t('pelaku: {pelaku}', { pelaku: b.pelaku })}</p></Show>
            </div>
          )}</For>
        </div>
        <p class="mt-2 text-xs opacity-60">{t('Arti tiap bagian disusun dengan bantuan AI, belum diperiksa ahli ilmu.')}</p>
      </div>
    </Show>
  )
}
