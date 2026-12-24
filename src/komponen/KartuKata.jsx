import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { TINGKAT } from '../lib/mufradat/jadwal.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { muatKartu, ringkasan } from '../lib/mufradat/toko.js'
import KataMirip from './KataMirip.jsx'
import { Arab, KonteksAyat, TombolDengar } from './AyatKata.jsx'

/**
 * Kartu Kata: arti, ayat asal, akar, beda dengan kata yang mirip (bila ada), dan sampai 3 contoh di ayat lain. Lembar bawah di atas layar yang sedang terbuka.
 * props.kata = {ar, arti, lokasi, kunci}; props.pelajaran = id pelajaran untuk diulang (opsional); props.tutup().
 */
export default function KartuKata(props) {
  const [isi, setIsi] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  let dialog
  const muat = () => { setGalat(null); return muatKartu(props.kata.lokasi).then(setIsi).catch((e) => setGalat(e.message)) }
  onSettled(() => { dialog.showModal(); muat() })
  const tingkat = () => ringkasan()?.kata[props.kata.kunci]?.t
  return (
    <dialog ref={dialog} class="modal modal-bottom" aria-label={`Kartu kata ${props.kata.arti}`} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
      <div class="modal-box mx-auto max-h-[88dvh] max-w-xl space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <button type="button" class="btn btn-ghost btn-circle btn-sm absolute end-3 top-3" aria-label="Tutup kartu kata" onClick={() => dialog.close()}>✕</button>
        <div class="flex items-center justify-center gap-3"><Arab class="text-5xl leading-relaxed">{props.kata.ar}</Arab><TombolDengar lokasi={props.kata.lokasi} /></div>
        <p class="text-2xl font-bold">{props.kata.arti}</p>
        <Show when={tingkat()}><span class="badge badge-success">{TINGKAT[tingkat()]}</span></Show>
        <Show when={galat()}><div role="alert" class="alert alert-warning text-sm">{galat()}<button type="button" class="btn btn-xs" onClick={muat}>Coba lagi</button></div></Show>
        <Show when={isi()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>{(k) => (
          <div class="space-y-3">
            <KonteksAyat ayat={k()} p={k().p} namaSurah={namaSurah(k().surah)} />
            <Show when={k().akar} fallback={<p class="text-sm opacity-70">Kata ini tidak punya data akar kata, jadi belum ada contoh di ayat lain.</p>}>
              <p class="font-bold">Akar <Arab class="text-2xl">{[...k().akar].join(' ')}</Arab> · {k().jumlah} kali di Al-Qur'an</p>
              <KataMirip pasangan={k().mirip} />
              <Show when={k().contoh.length > 0} fallback={
                <Show when={!k().kurang}><p class="text-sm opacity-70">Akar kata ini tidak dipakai di ayat lain.</p></Show>
              }>
                <h2 class="text-start text-lg font-extrabold">Contoh di ayat lain</h2>
                <For each={k().contoh}>{(c) => (
                  <KonteksAyat ayat={c} p={c.p} namaSurah={namaSurah(c.surah)}>
                    <Show when={c.arti}><p class="mt-2 text-sm font-bold" data-arti-contoh><Arab class="text-xl">{c.ar}</Arab> · {c.arti}</p></Show>
                  </KonteksAyat>
                )}</For>
              </Show>
              <Show when={k().kurang}><div class="alert alert-warning text-sm">Sebagian contoh belum bisa dimuat.<button type="button" class="btn btn-xs" onClick={muat}>Coba lagi</button></div></Show>
            </Show>
            <p class="text-xs opacity-60">Arti per kata: Quran Foundation · Terjemahan: Kemenag RI · Akar: Quranic Arabic Corpus</p>
          </div>
        )}</Show>
        <Show when={props.pelajaran}><button type="button" class="btn w-full" onClick={() => pergi(`/kata/belajar/${props.pelajaran}`)}>Ulangi pelajaran ini</button></Show>
      </div>
    </dialog>
  )
}
