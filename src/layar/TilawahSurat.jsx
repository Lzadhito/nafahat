import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import { Arab } from '../komponen/AyatKata.jsx'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { ayatSurat, dipilih, idSurat, jalurPilihan, rentang } from '../lib/tilawah/isi.js'
import { bukaSurat, muatSurah, muatTilawah } from '../lib/tilawah/toko.js'
import { Muat } from './TilawahPilihan.jsx'

/** Satu surat: kutipan yang menjawab pertanyaannya, lalu setiap ayat dengan terjemahan dan tafsirnya. */
export default function TilawahSurat(props) {
  const p = props.p, kembali = jalurPilihan(p)
  const [isi, setIsi] = createSignal(null)
  const [gagal, setGagal] = createSignal(false)
  const muat = () => {
    setGagal(false)
    muatSurah(p.s).then((data) => {
      const x = data.surat.find((v) => v.a === props.a)
      if (!x) return pergi(kembali)
      setIsi({ x, ayat: ayatSurat(data, p.s, x) })
      bukaSurat(idSurat(p.s, x))
    }, () => setGagal(true))
  }
  onSettled(() => { muatTilawah(); muat() })
  return (
    <Show when={isi()} fallback={<Muat gagal={gagal()} ulang={muat} />}>{(d) => (
      <article class="space-y-4 p-1">
        <div><p class="font-bold opacity-70">{namaSurah(p.s)} {rentang(d().x.a, d().x.b)}</p><h2 class="text-3xl text-primary">{d().x.judul}</h2></div>
        <div class="tilawah-surat space-y-4">
          <For each={d().x.isi}>{(k) => (
            <figure><blockquote class="text-lg font-bold leading-relaxed">{k.kutip}</blockquote><figcaption class="mt-2 text-sm opacity-80">{k.hlm ? t('Tafsīr Ijmāliyy 30 Juz, Nur Fajri Romadhon, hlm. {hlm}', { hlm: k.hlm }) : t('Al-Mukhtashar fi Tafsir, ayat {ayat}', { ayat: k.ayat })}</figcaption></figure>
          )}</For>
        </div>
        <Show when={d().x.sambung}><p class="rounded-box bg-secondary p-3 font-bold text-white">{d().x.sambung}</p></Show>
        <h2 class="text-2xl text-primary">{t('Ayat dan tafsirnya')}</h2>
        <For each={d().ayat}>{(v) => (
          <section class="border-b-2 border-base-300 pb-3 text-center" data-ayat={`${v.s}:${v.n}`}>
            <p class="leading-loose"><Arab class="text-3xl leading-loose">{v.ar}</Arab></p>
            <p class="mt-2">{v.arti}</p>
            <p class="mt-1 text-sm opacity-80">{namaSurah(v.s)} {v.n}<Show when={!dipilih(p, v.s, v.n)}> · <b>{t('ikut digabungkan')}</b></Show></p>
            <details class="tilawah-tafsir text-start"><summary>{t('Tafsir ayat {n}', { n: v.n })}</summary><p class="whitespace-pre-line rounded-box bg-base-200 p-4">{v.tafsir}</p></details>
          </section>
        )}</For>
        <p class="text-sm opacity-80">{t('Terjemahan: Kementerian Agama RI. Tafsir tiap ayat: Al-Mukhtashar fi Tafsir V1.0.0. Keduanya dari QuranEnc.com.')}</p>
        <button class="btn btn-primary w-full" onClick={() => pergi(kembali)}>{t('Selesai')}</button>
      </article>
    )}</Show>
  )
}
