import { For, Show } from 'solid-js'
import { Arab } from './AyatKata.jsx'
import { bahasa, t } from '../bahasa/index.js'

/** Bacaan "Pahami Surah": ayat, terjemahannya, dan kutipan tafsir ringkas. */
export function BacaanPahami(props) {
  return (
    <div class="space-y-4">
      <For each={props.soal.bacaan.ayat}>{(a) => (
        <div class="card bg-base-100 p-4 text-center">
          <p class="leading-loose" dir="rtl" lang="ar"><Arab class="text-3xl leading-loose">{a.ar}</Arab></p>
          <p class="mt-2">{a.arti}</p>
          <p class="mt-1 text-sm opacity-70">{t(a.potongan ? 'Potongan {surah} ayat {a}' : '{surah} ayat {a}', { surah: a.surah ?? props.soal.nama, a: a.a })}</p>
        </div>
      )}</For>
      <blockquote class="text-lg font-bold" data-kutipan-pahami>{props.soal.bacaan.kutipan}</blockquote>
      <p class="text-sm opacity-70">{t('Tafsīr Ijmāliyy, Nur Fajri Romadhon, hlm. {hlm}', { hlm: props.soal.bacaan.hlm })}{bahasa !== 'id' && ` ${t('(diterjemahkan dari bahasa Indonesia)')}`}</p>
    </div>
  )
}

/** Penutup sesi: pesan surah dan pengulangan berjaraknya. */
export function HasilPahami(props) {
  return (
    <div class="hasil space-y-4">
      <div class="rounded-box bg-primary p-6 text-center text-primary-content"><h2 class="text-3xl font-black">{t('Pesan {nama}', { nama: props.surah.nama })}</h2></div>
      <ul class="space-y-3">
        <For each={props.surah.pesan}>{(x, i) => <li style={{ '--i': i() }} class="border-b-2 border-base-300 pb-3"><b>{x.ayat}.</b> {x.isi}</li>}</For>
      </ul>
      <p><Show when={props.salah} fallback={<b>{t('Semua soal langsung tepat.')}</b>}><b>{t('{n} soal belum tepat', { n: props.salah })}</b> {t('dan akan lebih sering muncul.')}</Show> {t('Soal ini muncul lagi sendiri di antara latihan bahasa Arab, makin jarang bila kamu makin ingat.')}</p>
      <p class="text-xs opacity-70">{t('Soal dan rangkuman disusun dengan bantuan AI. Kutipan tafsir disalin apa adanya dari bukunya.')}</p>
      <button class="btn btn-primary w-full" onClick={() => props.lanjut()}>{t('Lanjut')}</button>
    </div>
  )
}
