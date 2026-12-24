import { For, Show } from 'solid-js'
import { Arab } from './AyatKata.jsx'
import KataMirip from './KataMirip.jsx'

/** Soal E9: pilih kata yang dimaksud kutipan tafsir. Perkenalan dan umpan balik menampilkan kedua kata beserta kutipannya. */
export default function SoalMirip(props) {
  return (
    <div class="space-y-4 text-center">
      <Show when={!props.soal.perkenalan}>
        <p class="py-4 text-xl font-bold" data-kutipan-e9>“{props.soal.kutipan}”</p>
        <div class="grid grid-cols-2 gap-2" role="radiogroup">
          <For each={props.soal.pilihan}>{(o) => (
            <button type="button" role="radio" aria-checked={props.jawab === o.lokasi} disabled={props.diperiksa} class={`btn pilihan h-auto min-h-16 ${props.kelas(o.lokasi)}`} onClick={() => props.pilih(o.lokasi)}><Arab class="text-3xl">{o.ar}</Arab></button>
          )}</For>
        </div>
      </Show>
      <Show when={props.soal.perkenalan || props.diperiksa}><KataMirip pasangan={[props.soal.pasangan]} /></Show>
    </div>
  )
}
