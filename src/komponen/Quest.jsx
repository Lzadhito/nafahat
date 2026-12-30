// Potongan bersama layar quest: pilihan jawaban yang langsung dinilai, dan catatan bahwa isinya belum diperiksa.
import { createSignal, For, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { bunyikan } from '../lib/bunyi.js'

/** props: pilihan [{ k, isi }], benar (kunci), selesai(tepat). Salah tidak dihukum: jawabannya langsung ditunjukkan. */
export function Pilihan(props) {
  const [pilih, setPilih] = createSignal(null)
  const jawab = (k) => {
    if (pilih() != null) return
    setPilih(k)
    bunyikan(k === props.benar ? 'benar' : 'salah')
    props.selesai(k === props.benar)
  }
  const rupa = (k) => (pilih() == null ? '' : k === props.benar ? 'pilihan-benar' : k === pilih() ? 'pilihan-salah' : '')
  return (
    <div class="grid gap-2">
      <For each={props.pilihan}>{(p) => (
        <button type="button" class={`btn pilihan h-auto min-h-14 w-full justify-start py-2 text-start leading-snug ${rupa(p.k)}`} data-pilih={p.k} disabled={pilih() != null} onClick={() => jawab(p.k)}>
          <span class="w-full">{p.isi}</span>
          <Show when={pilih() != null && p.k === props.benar}><span class="sr-only">{t('Jawaban yang benar')}</span></Show>
        </button>
      )}</For>
    </div>
  )
}

export const BelumDiperiksa = () => <p class="text-center text-sm opacity-70">{t('Pemilihan isinya dibantu AI dan belum diperiksa ahli ilmu.')}</p>

/** Lembar bawah. props: judul (untuk pembaca layar), tutup(). */
export function Lembar(props) {
  let dialog
  onSettled(() => { dialog.showModal() })
  return (
    <dialog ref={(el) => { dialog = el }} class="modal modal-bottom text-base-content" aria-label={props.judul} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
      <div class="modal-box kertas mx-auto max-h-[88dvh] max-w-xl space-y-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{props.children}</div>
    </dialog>
  )
}
