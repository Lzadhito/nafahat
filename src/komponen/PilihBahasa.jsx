import { For } from 'solid-js'
import { bahasa, gantiBahasa, PILIHAN_BAHASA } from '../bahasa/index.js'

/** Dua tombol bahasa. Namanya selalu ditulis dalam bahasanya sendiri. Memilih memuat ulang aplikasi. */
export default function PilihBahasa() {
  return (
    <div class="grid grid-cols-2 gap-2" role="group" aria-label="Bahasa / Language" data-uji="bahasa">
      <For each={PILIHAN_BAHASA}>{(b) => (
        <button type="button" lang={b.k} class={`btn pilihan ${b.k === bahasa ? 'pilihan-aktif' : ''}`} aria-pressed={b.k === bahasa} onClick={() => gantiBahasa(b.k)}>{b.t}</button>
      )}</For>
    </div>
  )
}
