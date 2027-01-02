import { For } from 'solid-js'
import { bahasa, t } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { teksPilihan } from '../lib/tilawah/perjalanan.js'
import { Arab } from './AyatKata.jsx'
import TandaPilih from './TandaPilih.jsx'

/**
 * Satu soal singgahan: kalimat buku, lalu tiga ayat dengan teks Arab dan terjemahannya. props: soal (dari soalSinggahan), surah (Map surah → data), pilih, jawab(nomor),
 * nilai: tampilkan benar atau salahnya sesudah dijawab.
 */
export default function SoalTafsir(props) {
  const rupa = (p) => {
    if (props.pilih == null) return ''
    if (!props.nilai) return props.pilih === p.jawab ? 'pilihan-aktif' : ''
    return p.jawab === props.soal.benar ? 'pilihan-benar' : props.pilih === p.jawab ? 'pilihan-salah' : ''
  }
  return (
    <div class="space-y-3">
      <blockquote class="tilawah-surat text-lg font-bold leading-relaxed" lang={bahasa}>{t(props.soal.kutip)}<span class="mt-2 block text-sm font-normal opacity-80">{t('Tafsīr Ijmāliyy 30 Juz, Nur Fajri Romadhon, hlm. {hlm}', { hlm: props.soal.hlm })}</span></blockquote>
      <h2 class="text-xl">{t('Ayat mana yang dibicarakan kalimat ini?')}</h2>
      <For each={props.soal.pilihan}>{(p, i) => { const x = teksPilihan(p, props.surah.get(p.s).ayat[p.a - 1]); return (
        <button type="button" style={{ '--i': i() }} class={`btn pilihan pilihan-ayat tafsir-pilihan h-auto min-h-14 w-full justify-start py-3 text-start font-semibold leading-snug ${rupa(p)}`} data-jawab={p.jawab} aria-pressed={props.pilih === p.jawab} disabled={props.nilai && props.pilih != null} onClick={() => props.jawab(p.jawab)}>
          <span class="w-full"><span class="mb-1 block font-normal" lang="ar" dir="rtl"><Arab class="text-2xl leading-[1.8]">{x.ar}</Arab></span><span class="block text-sm font-normal leading-normal" lang={bahasa}>{x.arti}</span><span class="mt-1 block text-sm font-bold" data-qs>{t('QS. {surah}: {a}', { surah: namaSurah(p.s), a: p.a })}</span><TandaPilih aktif={props.pilih === p.jawab} teks={props.nilai && props.pilih != null && p.jawab === props.soal.benar ? t('Jawaban yang benar') : undefined} /></span>
        </button>
      ) }}</For>
    </div>
  )
}
