import { For } from 'solid-js'
import { bahasa, gantiBahasa, PILIHAN_BAHASA } from '../bahasa/index.js'

// Bendera digambar sendiri: emoji bendera tidak tampil di semua perangkat.
const BENDERA = {
  id: () => <svg viewBox="0 0 60 40" class="h-7 w-auto rounded-md" aria-hidden="true"><path fill="#fff" d="M0 0h60v40H0z" /><path fill="#ce1126" d="M0 0h60v20H0z" /></svg>,
  en: () => (
    <svg viewBox="0 0 60 40" class="h-7 w-auto rounded-md" aria-hidden="true">
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40" />
      <path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M60 0L0 40" />
      <path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60" />
      <path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60" />
    </svg>
  ),
}

/**
 * Dua tombol bahasa. Namanya selalu ditulis dalam bahasanya sendiri. Memilih memuat ulang aplikasi.
 * `bendera`: hanya bendera kecil (layar Masuk); namanya tetap dibacakan pembaca layar.
 */
export default function PilihBahasa(props) {
  return (
    <div class={props.bendera ? 'flex justify-center gap-3' : 'grid grid-cols-2 gap-2'} role="group" aria-label="Bahasa / Language" data-uji="bahasa">
      <For each={PILIHAN_BAHASA}>{(b) => (props.bendera
        ? <button type="button" lang={b.k} aria-label={b.t} title={b.t} class={`grid size-14 cursor-pointer place-items-center rounded-2xl border-2 ${b.k === bahasa ? 'border-primary bg-white/40' : 'border-transparent opacity-60'}`} aria-pressed={b.k === bahasa} onClick={() => gantiBahasa(b.k)}>{BENDERA[b.k]()}</button>
        : <button type="button" lang={b.k} class={`btn pilihan ${b.k === bahasa ? 'pilihan-aktif' : ''}`} aria-pressed={b.k === bahasa} onClick={() => gantiBahasa(b.k)}>{b.t}</button>
      )}</For>
    </div>
  )
}
