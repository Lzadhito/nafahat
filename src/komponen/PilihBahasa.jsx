import { For, onSettled } from 'solid-js'
import { bahasa, gantiBahasa, PILIHAN_BAHASA } from '../bahasa/index.js'
import { TANYA } from '../bahasa/tanya.js'

// Bendera digambar sendiri: emoji bendera tidak tampil di semua perangkat.
const BENDERA = {
  id: (tinggi) => <svg viewBox="0 0 60 40" class={`${tinggi} w-auto rounded-md`} aria-hidden="true"><path fill="#fff" d="M0 0h60v40H0z" /><path fill="#ce1126" d="M0 0h60v20H0z" /></svg>,
  en: (tinggi) => (
    <svg viewBox="0 0 60 40" class={`${tinggi} w-auto rounded-md`} aria-hidden="true">
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40" />
      <path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M60 0L0 40" />
      <path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60" />
      <path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60" />
    </svg>
  ),
}

/**
 * Dua tombol bendera. Namanya tidak ditulis, tetapi tetap dibacakan pembaca layar (dalam bahasanya sendiri).
 * Memilih memuat ulang aplikasi. `kecil`: untuk kepala halaman depan.
 */
export default function PilihBahasa(props) {
  return (
    <div class={`flex justify-center ${props.kecil ? 'gap-1' : 'gap-3'}`} role="group" aria-label="Bahasa / Language" data-uji="bahasa">
      <For each={PILIHAN_BAHASA}>{(b) => (
        <button type="button" lang={b.k} aria-label={b.t} title={b.t} class={`grid cursor-pointer place-items-center border-2 ${props.kecil ? 'size-11 rounded-xl' : 'size-14 rounded-2xl'} ${b.k === bahasa ? 'border-primary bg-white/40' : 'border-transparent opacity-60'}`} aria-pressed={b.k === bahasa} onClick={() => gantiBahasa(b.k)}>{BENDERA[b.k](props.kecil ? 'h-5' : 'h-7')}</button>
      )}</For>
    </div>
  )
}

/**
 * Pertanyaan sekali saat mulai dari halaman depan. Ditulis dalam dua bahasa karena bahasanya belum dipilih.
 * `pilih(kode)` dipanggil bila memilih; `tutup()` bila dibatalkan.
 */
export function TanyaBahasa(props) {
  let dialog
  onSettled(() => { dialog.showModal() })
  return (
    <dialog ref={(el) => { dialog = el }} class="modal modal-bottom sm:modal-middle" aria-labelledby="tanya-bahasa" onClose={() => props.tutup()} data-tanya-bahasa>
      <div class="modal-box space-y-4 text-center">
        <h2 id="tanya-bahasa" class="text-xl text-primary"><span class="block" lang="en">{TANYA.judul.en}</span><span class="block" lang="id">{TANYA.judul.id}</span></h2>
        <div class="grid grid-cols-2 gap-3">
          <For each={[...PILIHAN_BAHASA].reverse()}>{(b) => (
            <button type="button" lang={b.k} class="btn h-auto flex-col gap-2 py-4" onClick={() => props.pilih(b.k)}>{BENDERA[b.k]('h-10')}{b.t}</button>
          )}</For>
        </div>
        <p class="text-sm opacity-70"><span class="block" lang="en">{TANYA.catatan.en}</span><span class="block" lang="id">{TANYA.catatan.id}</span></p>
      </div>
      <form method="dialog" class="modal-backdrop"><button aria-label={TANYA.tutup}>✕</button></form>
    </dialog>
  )
}
