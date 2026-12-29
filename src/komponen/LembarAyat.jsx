import { createSignal, For, onSettled, Show } from 'solid-js'
import { bahasa, t } from '../bahasa/index.js'
import { pergi } from '../rute.js'
import { jalurTafsir, kataAyat, rentangAyat, suratAyat, tanpaWaqaf } from '../lib/sirah/ayat.js'
import { rentang } from '../lib/tilawah/isi.js'
import { muatSurah } from '../lib/tilawah/toko.js'
import { Muat } from '../layar/TilawahPilihan.jsx'
import { Arab } from './AyatKata.jsx'
import KartuKata from './KartuKata.jsx'
import KutipanTafsir from './KutipanTafsir.jsx'

/**
 * Makna dan tafsir ayat yang dikutip satu adegan sirah, sebagai lembar bawah di atas kisahnya. Ayat selalu ditampilkan utuh;
 * bagian yang dikutip ditandai. Membukanya tidak dihitung sebagai membuka surat tafsir.
 * props: ayat (dari adegan), asal ({id, no, hal}), tutup().
 */
export default function LembarAyat(props) {
  const y = props.ayat, asal = props.asal, r = rentangAyat(y)
  const [isi, setIsi] = createSignal(null)
  const [gagal, setGagal] = createSignal(false)
  const [kata, setKata] = createSignal(null)
  let dialog
  const muat = () => { setGagal(false); muatSurah(r.s).then((d) => setIsi({ x: suratAyat(d, r), ayat: d.ayat.slice(r.a - 1, r.b) }), () => setGagal(true)) }
  onSettled(() => { dialog.showModal(); muat() })
  return (
    <>
      <dialog ref={dialog} class="modal modal-bottom" aria-label={t('Makna dan tafsir {surah} {rentang}', { surah: y.nama, rentang: rentang(r.a, r.b) })} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
        <div class="modal-box mx-auto max-h-[88dvh] max-w-xl space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <button type="button" class="btn btn-ghost btn-circle btn-sm absolute end-3 top-3" aria-label={t('Tutup')} onClick={() => dialog.close()}>✕</button>
          <div class="pe-10"><h2 class="text-2xl text-primary">{y.nama} {rentang(r.a, r.b)}</h2><p class="mt-1 text-sm opacity-80">{t('Ketuk satu kata untuk melihat artinya.')}</p></div>
          <Show when={isi()} fallback={<Muat gagal={gagal()} ulang={muat} />}>{(d) => (
            <>
              <Show when={bahasa !== 'id' && (r.a !== r.b || y.potongan)}><p class="text-center" data-arti-kutipan>{y.arti}</p></Show>
              <For each={d().ayat}>{([ar, arti, tafsir], i) => (
                <section class="space-y-2 border-b-2 border-base-300 pb-4" data-ayat-sirah={`${r.s}:${r.a + i()}`}>
                  <p class="text-center leading-loose" lang="ar" dir="rtl"><For each={kataAyat(r.s, r.a + i(), ar, y.potongan && y.ar)}>{(k) => <><button type="button" class={`kata-ketuk ${k.dikutip ? 'dikutip' : ''}`} data-kata={k.lokasi} onClick={() => setKata({ ...k, ar: tanpaWaqaf(k.ar) })}><Arab class="text-3xl leading-loose">{k.ar}</Arab></button>{' '}</>}</For></p>
                  <Show when={bahasa === 'id'} fallback={<Show when={r.a === r.b && !y.potongan}><p class="text-center">{y.arti}</p></Show>}><p class="text-center">{arti}</p></Show>
                  <div class="rounded-box bg-base-200 p-3"><h3 class="text-sm font-bold opacity-80">{t('Tafsir ayat {n}', { n: r.a + i() })}</h3><p class="mt-1 whitespace-pre-line" lang="id">{tafsir}</p></div>
                </section>
              )}</For>
              <For each={d().x.isi.filter((k) => k.hlm)}>{(k) => <KutipanTafsir k={k} />}</For>
              <p class="text-sm opacity-80">{bahasa === 'id' ? t('Terjemahan: Kementerian Agama RI. Tafsir tiap ayat: Al-Mukhtashar fi Tafsir V1.0.0. Keduanya dari QuranEnc.com.') : t('Tafsirnya masih berbahasa Indonesia: Al-Mukhtashar fi Tafsir V1.0.0, dari QuranEnc.com.')}</p>
              <button type="button" class="btn h-auto min-h-12 w-full" onClick={() => pergi(jalurTafsir(r, d().x, asal.id, asal.no, asal.hal))}>{t('Baca bersama ayat sekitarnya di Tafsir')}</button>
            </>
          )}</Show>
        </div>
      </dialog>
      <Show when={kata()} keyed>{(k) => <KartuKata kata={k} tutup={() => setKata(null)} />}</Show>
    </>
  )
}
