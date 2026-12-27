import { For, Show } from 'solid-js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { Arab } from './AyatKata.jsx'
import { t } from '../bahasa/index.js'

/** Kata ini dan kata yang artinya mirip, berdampingan, dengan kutipan Tafsir Al-Mukhtashar. props.pasangan dari pasanganMirip(). */
export default function KataMirip(props) {
  return (
    <Show when={props.pasangan?.length}>
      <section class="space-y-3" data-kata-mirip>
        <h2 class="text-start text-lg font-extrabold">{t('Beda dengan kata yang mirip')}</h2>
        <For each={props.pasangan}>{(p) => (
          <div class="rounded-box bg-base-200 p-3">
            <div class="grid grid-cols-2 gap-3">
              <For each={p}>{(k) => (
                <div>
                  <Arab class="text-3xl leading-relaxed">{k.ar}</Arab>
                  <p class="mb-2 text-xs font-bold opacity-60">QS. {namaSurah(k.surah)}: {k.a}</p>
                  <p class="text-sm">“{k.kutipan}”</p>
                </div>
              )}</For>
            </div>
            <details class="mt-3 text-start text-sm">
              <summary class="cursor-pointer font-bold">{t('Baca tafsir lengkapnya')}</summary>
              <For each={p}>{(k) => <p class="mt-2"><b>QS. {namaSurah(k.surah)}: {k.a}.</b> {k.tafsir}</p>}</For>
            </details>
          </div>
        )}</For>
        <p class="text-xs opacity-60">{t('Kutipan: Tafsir Al-Mukhtashar bahasa Indonesia V1.0.0, QuranEnc.com')}</p>
      </section>
    </Show>
  )
}
