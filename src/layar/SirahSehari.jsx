// "Sehari bersama sirah": momen dalam satu hari, masing-masing dengan kisah dan pelajarannya. Semua boleh dibuka.
import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import MOMEN from '../../data/quest/momen.json' with { type: 'json' }
import { BelumDiperiksa, Lembar, Pilihan } from '../komponen/Quest.jsx'
import { Sumber } from './SirahIngat.jsx'
import { catatHari, hariIni } from '../lib/belajar.js'
import { meredup, tanyaBawa, tigaPilihan } from '../lib/quest/inti.js'
import { bawa, catatIngat, keadaan, lepasBawa, muatQuest } from '../lib/quest/toko.js'
import { pemandangan } from '../lib/sirah/gambar.js'
import { perjalanan, rujukanPelajaran } from '../lib/sirah/isi.js'
import { keadaan as sirah, muatSirah, segelMomen } from '../lib/sirah/toko.js'

/** Momen beserta kisahnya (teksnya sudah diterjemahkan). */
const satu = (m) => {
  const [p, no] = m.id.split('-'), surat = perjalanan(p).daftar[no - 1]
  return { ...m, p, no: Number(no), surat, momen: t(m.momen), waktu: t(m.waktu), sit: t(m.sit) }
}
const DAFTAR = MOMEN.momen.map(satu)
const cari = (id) => DAFTAR.find((m) => m.id === id)
const paham = (id) => sirah().selesai.includes(`m-${id}`)
const gambar = (m) => pemandangan(m.p, m.no, m.surat.gambar, m.surat.benda)
const pilihanPelajaran = (m) => tigaPilihan(m.id, m.lain).map((k) => ({ k, isi: cari(k).surat.pelajaran.teks }))

function Rujukan(props) {
  return <p class="flex flex-wrap gap-x-3 text-sm"><For each={rujukanPelajaran(props.pelajaran)}>{(r) => <a class="link inline-block py-1.5" href={r.u} target="_blank" rel="noreferrer">{r.t}</a>}</For></p>
}

/** Pertanyaan tentang yang dibawa kemarin. */
function Kemarin(props) {
  const m = cari(props.id), pilihan = pilihanPelajaran(m)
  const [tepat, setTepat] = createSignal(null)
  return (
    <section class="card gap-3 bg-base-200 p-4" data-tanya>
      <h2 class="font-bold">{t('Yang kamu bawa kemarin')}</h2>
      <p>{m.sit} {t('Apa yang kamu ingat dari sirah?')}</p>
      <Pilihan pilihan={pilihan} benar={m.id} selesai={(x) => { setTepat(x); catatIngat(`m-${m.id}`, x); catatHari('sirah') }} />
      <Show when={tepat() != null}>
        <p role="status"><b>{tepat() ? t('Kamu masih ingat.') : t('Ini jawabannya.')}</b></p>
        <button type="button" class="btn w-full" onClick={() => { lepasBawa('sirah'); props.selesai() }}>{t('Lanjut')}</button>
      </Show>
    </section>
  )
}

export default function SirahSehari() {
  const [buka, setBuka] = createSignal(null) // momen yang lembarnya terbuka
  const [ditanya, setDitanya] = createSignal(null) // ditetapkan saat layar dibuka, supaya jawabannya tidak hilang
  onSettled(() => { const b = muatQuest().bawa.sirah; muatSirah(); if (tanyaBawa(b, hariIni()) && cari(b.id)) setDitanya(b.id) })
  const jumlah = () => DAFTAR.filter((m) => paham(m.id)).length
  const dibawa = () => (ditanya() ? null : cari(keadaan().bawa.sirah?.id))
  const redup = (id) => paham(id) && meredup(keadaan().ulang[`m-${id}`], hariIni())
  const ketuk = (m) => (!paham(m.id) || redup(m.id) ? pergi(`/sirah/sehari/${m.id}`) : setBuka(m))
  return (
    <div class="space-y-4 px-1">
      <Show when={ditanya()} keyed>{(id) => <Kemarin id={id} selesai={() => setDitanya(null)} />}</Show>
      <Show when={dibawa()}>{(m) => (
        <section class="card gap-1 bg-base-200 p-4" data-dibawa>
          <h2 class="font-bold">{t('Yang kamu bawa hari ini')}</h2>
          <p class="font-extrabold">{m().momen}</p><p>{m().surat.pelajaran.teks}</p>
        </section>
      )}</Show>
      <div>
        <h2 class="text-2xl">{jumlah() === DAFTAR.length ? t('Satu harimu sudah punya kisahnya') : t('Harimu, dan kisah di baliknya')}</h2>
        <p>{t('{n} dari {jumlah} momen', { n: jumlah(), jumlah: DAFTAR.length })}. {t('Boleh mulai dari mana saja.')}</p>
      </div>
      <ol class="space-y-3">
        <For each={DAFTAR}>{(m) => (
          <li>
            <button type="button" class={`card w-full flex-row overflow-hidden bg-base-100 text-start ${redup(m.id) ? 'border-dashed border-accent' : ''}`} data-momen={m.id} data-paham={paham(m.id) ? '' : undefined} onClick={() => ketuk(m)}>
              <span class={`quest-foto ${paham(m.id) ? '' : 'quest-pudar'}`} innerHTML={gambar(m)} />
              <span class="grid content-center gap-0.5 p-3">
                <small class="opacity-70">{m.waktu}</small><b>{m.momen}</b>
                <span class="text-sm leading-snug">{redup(m.id) ? t('Masih ingat? Ketuk untuk menyegarkan.') : paham(m.id) ? m.surat.pelajaran.teks : t('Kisah: {nama}', { nama: m.surat.nama })}</span>
              </span>
            </button>
          </li>
        )}</For>
      </ol>
      <BelumDiperiksa />
      <Show when={buka()} keyed>{(m) => (
        <Lembar judul={m.momen} tutup={() => setBuka(null)}>
            <p class="text-sm opacity-70">{m.waktu}</p>
            <h2 class="text-2xl text-primary">{m.momen}</h2>
            <p class="border-s-4 border-accent ps-3 text-lg">{m.surat.pelajaran.teks}</p>
            <Rujukan pelajaran={m.surat.pelajaran} />
            <button type="button" class="btn btn-primary w-full" onClick={() => { bawa('sirah', { id: m.id }); setDitanya(null); setBuka(null) }}>{t('Bawa hari ini')}</button>
            <button type="button" class="btn w-full" onClick={() => pergi(`/sirah/sehari/${m.id}`)}>{t('Baca kisahnya lagi')}</button>
            <button type="button" class="btn btn-ghost w-full" onClick={() => setBuka(null)}>{t('Tutup')}</button>
        </Lembar>
      )}</Show>
    </div>
  )
}

/** Satu momen: adegan pilihannya satu per layar, lalu pertanyaan, lalu tawaran membawanya. */
export function SirahMomen(props) {
  const m = cari(props.id), adegan = m.adegan.map((i) => m.surat.adegan[i]), pilihan = pilihanPelajaran(m)
  const [hal, setHal] = createSignal(0)
  const [tepat, setTepat] = createSignal(null)
  onSettled(() => { muatQuest(); muatSirah() })
  const soal = () => hal() >= adegan.length
  const pindah = (n) => { setHal(n); window.scrollTo(0, 0) }
  function jawab(x) {
    setTepat(x); segelMomen(m.id); catatIngat(`m-${m.id}`, x); catatHari('sirah')
  }
  const usai = (dibawa) => { if (dibawa) bawa('sirah', { id: m.id }); pergi('/sirah/sehari') }
  return (
    <div class="space-y-4 px-1">
      <Show when={!soal()} fallback={
        <>
          <div><p class="text-sm font-bold opacity-70">{m.waktu}</p><h2 class="text-2xl">{m.sit}</h2></div>
          <p>{t('Pelajaran sirah mana yang menemanimu di saat ini?')}</p>
          <Pilihan pilihan={pilihan} benar={m.id} selesai={jawab} />
          <Show when={tepat() != null}>
            <p role="status"><b>{tepat() ? t('Kamu masih ingat.') : t('Ini jawabannya.')}</b></p>
            <Rujukan pelajaran={m.surat.pelajaran} />
            <button type="button" class="btn btn-primary w-full" onClick={() => usai(true)}>{t('Bawa hari ini')}</button>
            <button type="button" class="btn w-full" onClick={() => usai(false)}>{t('Simpan saja')}</button>
          </Show>
        </>
      }>
        <div class="-mx-4 -mt-3" innerHTML={gambar(m)} />
        <div><p class="text-sm font-bold opacity-70">{m.momen}</p><h2 class="text-2xl text-primary">{m.surat.nama}</h2></div>
        <div class="sirah-garis" role="img" aria-label={t('Halaman {hal} dari {jumlah}', { hal: hal() + 1, jumlah: adegan.length + 1 })}><For each={Array.from({ length: adegan.length + 1 }, (_, i) => i)}>{(i) => <i class={i <= hal() ? 'ya' : ''} />}</For></div>
        <Show when={adegan[hal()]} keyed>{(a) => (
          <div class="sirah-adegan min-h-48 space-y-4">
            <p class="text-lg leading-relaxed">{a.teks}</p>
            <Show when={a.sabda}><p class="px-2 text-center text-xl font-extrabold text-primary">{a.sabda}</p></Show>
            <Show when={a.ayat}><div class="card bg-base-100 p-4 text-center"><p class="arab-quran text-3xl leading-loose" lang="ar">{a.ayat.ar}</p><p class="mt-2">{a.ayat.arti}</p></div></Show>
            <Show when={a.catatan}><p class="border-s-4 border-base-300 ps-3 text-sm">{a.catatan}</p></Show>
            <Sumber a={a} />
          </div>
        )}</Show>
        <div class="sirah-navi">
          <button class={`btn ${hal() ? '' : 'invisible'}`} onClick={() => pindah(hal() - 1)}>{t('Kembali')}</button>
          <button class="btn btn-primary flex-1" data-lanjut onClick={() => pindah(hal() + 1)}>{t('Lanjut')}</button>
        </div>
      </Show>
    </div>
  )
}
