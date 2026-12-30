import { createSignal, For, onSettled, Show } from 'solid-js'
import { TINGKAT } from '../lib/mufradat/jadwal.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { kunciKata } from '../lib/mufradat/kata.js'
import { muatKartu, ringkasan } from '../lib/mufradat/toko.js'
import GambarKata from './GambarKata.jsx'
import KataMirip from './KataMirip.jsx'
import UraiKata from './UraiKata.jsx'
import { Arab, KonteksAyat, TombolDengar } from './AyatKata.jsx'
import { t } from '../bahasa/index.js'

/**
 * Kartu Kata: arti, ayat asal, akar, beda dengan kata yang mirip (bila ada), dan sampai 3 contoh di ayat lain. Lembar bawah di atas layar yang sedang terbuka.
 * props.kata = {ar, arti, lokasi, kunci}; props.tutup(). Tanpa `kunci` (dari ayat di Sirah) kata dan artinya diambil dari data kartu;
 * `arti` yang tetap diisi di sana adalah arti menurut tafsir, jadi uraian per bagian tidak ditampilkan.
 */
export default function KartuKata(props) {
  const [isi, setIsi] = createSignal(null)
  const [galat, setGalat] = createSignal(null)
  let dialog
  const muat = () => { setGalat(null); return muatKartu(props.kata.lokasi).then(setIsi).catch((e) => setGalat(e.message)) }
  onSettled(() => { dialog.showModal(); muat() })
  const dariAyat = !props.kata.kunci
  const arti = () => props.kata.arti ?? isi()?.arti
  const kunci = () => props.kata.kunci ?? (isi() && kunciKata(isi()))
  const tingkat = () => ringkasan()?.kata[kunci()]?.t
  return (
    <dialog ref={dialog} class="modal modal-bottom" aria-label={t('Kartu kata {arti}', { arti: arti() ?? props.kata.ar })} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
      <div class="modal-box mx-auto max-h-[88dvh] max-w-xl space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <button type="button" class="btn btn-ghost btn-circle btn-sm absolute end-3 top-3" aria-label={t('Tutup kartu kata')} onClick={() => dialog.close()}>✕</button>
        <GambarKata kunci={kunci()} />
        <div class="flex items-center justify-center gap-3"><Arab class="text-5xl leading-relaxed">{props.kata.ar}</Arab><TombolDengar lokasi={props.kata.lokasi} /></div>
        <Show when={arti()}><p class="text-2xl font-bold" data-arti-kata>{arti()}</p></Show>
        <Show when={dariAyat && props.kata.arti}><p class="text-sm opacity-80">{t('Arti di ayat ini mengikuti tafsirnya, Al-Mukhtashar.')}</p></Show>
        <Show when={tingkat()}><span class="badge badge-success">{TINGKAT[tingkat()]}</span></Show>
        <Show when={galat()}><div role="alert" class="alert alert-warning text-sm">{galat()}<button type="button" class="btn btn-xs" onClick={muat}>{t('Coba lagi')}</button></div></Show>
        <Show when={isi()} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>{(k) => (
          <div class="space-y-3">
            <Show when={!dariAyat || !props.kata.arti}><UraiKata kata={k()} tampilUtuh={props.kata.satuan} /></Show>
            <KonteksAyat ayat={k()} p={k().p} namaSurah={namaSurah(k().surah)} />
            <Show when={k().akar} fallback={<p class="text-sm opacity-70">{t('Kata ini tidak punya data akar kata, jadi belum ada contoh di ayat lain.')}</p>}>
              <p class="font-bold">{t('Akar')} <Arab class="text-2xl">{[...k().akar].join(' ')}</Arab> · {t('{n} kali di Al-Qur\'an', { n: k().jumlah })}</p>
              <KataMirip pasangan={k().mirip} />
              <Show when={k().contoh.length > 0} fallback={
                <Show when={!k().kurang}><p class="text-sm opacity-70">{t('Akar kata ini tidak dipakai di ayat lain.')}</p></Show>
              }>
                <h2 class="text-start text-lg font-extrabold">{t('Contoh di ayat lain')}</h2>
                <For each={k().contoh}>{(c) => (
                  <KonteksAyat ayat={c} p={c.p} namaSurah={namaSurah(c.surah)}>
                    <Show when={c.arti}><p class="mt-2 text-sm font-bold" data-arti-contoh><Arab class="text-xl">{c.ar}</Arab> · {c.arti}</p></Show>
                  </KonteksAyat>
                )}</For>
              </Show>
              <Show when={k().kurang}><div class="alert alert-warning text-sm">{t('Sebagian contoh belum bisa dimuat.')}<button type="button" class="btn btn-xs" onClick={muat}>{t('Coba lagi')}</button></div></Show>
            </Show>
            <p class="text-xs opacity-60">{t('Arti per kata: Quran Foundation · Terjemahan: Kemenag RI · Akar: Quranic Arabic Corpus')}</p>
          </div>
        )}</Show>
      </div>
    </dialog>
  )
}
