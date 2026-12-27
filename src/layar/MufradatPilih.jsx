import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { AL_FATIHAH, artiNamaSurah, bagianJuz, URUTAN_JUZ } from '../lib/mufradat/jalur.js'
import { adaInti } from '../lib/mufradat/urai.js'
import { muatRingkasan, ringkasan, simpanProfil } from '../lib/mufradat/toko.js'

/** Pilih surah atau juz yang ingin dipelajari. Jalur bawaan tetap tersimpan. */
export default function MufradatPilih() {
  const [galat, setGalat] = createSignal(null)
  onSettled(() => { if (!ringkasan()) muatRingkasan().catch((e) => setGalat(e.message)) })
  const tuntas = () => new Set(ringkasan()?.tuntas ?? [])
  /** Bagian tuntas yang bisa dipelajari lagi per kata inti (mungkin dulu dituntaskan per kata utuh). */
  const perInti = (b) => tuntas().has(b.id) && adaInti(b.surah)
  async function pilih(id) {
    setGalat(null)
    const p = ringkasan()?.profil
    try { await simpanProfil({ target: p?.target ?? 'rutin', dengar: p?.dengar ?? false, pilihan: id }); pergi('/kata') } catch (e) { setGalat(e.message) }
  }
  const Baris = (props) => (
    <li>
      <button class={`flex w-full items-center gap-3 rounded-box px-3 py-2 text-start ${ringkasan()?.profil?.pilihan === props.b.id ? 'border-2 border-[#84d8ff] bg-[#ddf4ff] text-[var(--biru-gelap)]' : 'hover:bg-base-200'}`} onClick={() => (perInti(props.b) ? pergi(`/kata/belajar/${props.b.id}`) : pilih(props.b.id))}>
        <span class="w-8 text-center text-sm opacity-60">{props.b.surah}</span>
        <span class="flex-1"><b>{props.b.judul}</b> <span class="text-sm opacity-70">{props.b.rentang ?? artiNamaSurah(props.b.surah)}</span><Show when={perInti(props.b)}><span class="block text-sm font-bold text-primary">Pelajari lagi per kata inti</span></Show></span>
        <Show when={tuntas().has(props.b.id)}><span class="text-success" aria-label="tuntas">✓</span></Show>
      </button>
    </li>
  )
  return (
    <div class="mufradat space-y-3">
      <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
      <Show when={ringkasan()?.profil?.pilihan}>
        <button class="btn btn-outline w-full" onClick={() => pilih(null)}>Kembali ke jalur bawaan</button>
      </Show>
      <p class="text-sm opacity-70">Jalur bawaan: Al-Fatihah, lalu Juz 30, 29, dan seterusnya. Pilihanmu tidak menghapus progres jalur bawaan.</p>
      <ul><Baris b={AL_FATIHAH} /></ul>
      <For each={URUTAN_JUZ}>{(j) => (
        <details class="collapse collapse-arrow bg-base-100" open={j === 30}>
          <summary class="collapse-title font-bold">Juz {j}</summary>
          <ul class="collapse-content">
            <For each={bagianJuz(j).filter((b) => b.id !== AL_FATIHAH.id)}>{(b) => <Baris b={b} />}</For>
          </ul>
        </details>
      )}</For>
    </div>
  )
}
