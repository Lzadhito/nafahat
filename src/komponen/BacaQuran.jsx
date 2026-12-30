import { createSignal, For, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { namaSurah, namaSurahArab } from '../lib/mufradat/jalur.js'
import { ayatHalaman, idHalaman, JUMLAH_HALAMAN, jumlahDibaca } from '../lib/tilawah/mushaf.js'
import { bacaHalaman, dibuka } from '../lib/tilawah/toko.js'
import { Arab } from './AyatKata.jsx'

const angka = (n) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x660 + Number(d)))

/**
 * Bacaan Qur'an sebelum pelajaran tafsir: halaman mushaf yang memuat ayatnya, satu per satu. Ayat yang akan dipelajari
 * tidak ditandai, karena itulah jawaban tebakannya. props: juz, halaman (nomor), surah (Map surah → data), selesai().
 */
export default function BacaQuran(props) {
  const belum = props.halaman.findIndex((h) => !dibuka().includes(idHalaman(h)))
  const [n, setN] = createSignal(Math.max(0, belum))
  let atas
  onSettled(() => { atas?.scrollIntoView({ block: 'start' }) })
  const no = () => props.halaman[n()], akhir = () => n() === props.halaman.length - 1
  /** Ayat halaman itu, terkumpul per surah. */
  const isi = () => ayatHalaman(no()).reduce((r, [s, a]) => { if (r.at(-1)?.s !== s) r.push({ s, ayat: [] }); r.at(-1).ayat.push(a); return r }, [])
  const pindah = (k) => { setN(k); atas?.scrollIntoView({ block: 'start' }) }
  const lanjut = () => { bacaHalaman(no()); if (akhir()) props.selesai(); else pindah(n() + 1) }
  const basmalah = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'
  return (
    <article class="scroll-mt-20 space-y-3 px-1" ref={(el) => { atas = el }} data-baca-quran={no()}>
      <div class="flex justify-end"><button type="button" class="btn btn-sm" data-lewati onClick={() => props.selesai()}>{t('Lewati, langsung ke tafsir')} <span aria-hidden="true">›</span></button></div>
      <div>
        <h2 class="text-2xl text-primary">{t('Baca Al-Qur\'annya dulu')}</h2>
        <p class="text-sm">{props.halaman.length > 1 ? t('Halaman {n} dari {jumlah} sebelum tafsirnya.', { n: n() + 1, jumlah: props.halaman.length }) : t('Satu halaman sebelum tafsirnya.')}</p>
      </div>
      <section class="halaman-quran">
        <header><span>{t('Juz {no}', { no: props.juz })}</span><span>{isi().map((x) => namaSurah(x.s)).join(' · ')}</span></header>
        <For each={isi()}>{(x) => (
          <>
            <Show when={x.ayat[0] === 1}>
              <h3 class="arab-quran" lang="ar">{namaSurahArab(x.s)}</h3>
              <Show when={x.s !== 1 && x.s !== 9}><p class="basmalah" lang="ar" dir="rtl"><Arab>{basmalah}</Arab></p></Show>
            </Show>
            <p class="teks" lang="ar" dir="rtl"><For each={x.ayat}>{(a) => <><Arab><span data-ayat={`${x.s}:${a}`}>{props.surah.get(x.s).ayat[a - 1][0]}{'\u00a0'}<span class="nomor">{angka(a)}</span></span></Arab>{' '}</>}</For></p>
          </>
        )}</For>
        <footer>{no()}</footer>
      </section>
      <p class="text-center text-sm opacity-80" data-khatam>{t('Khatam: {n} dari {jumlah} halaman sudah dibaca', { n: jumlahDibaca(dibuka()), jumlah: JUMLAH_HALAMAN })}</p>
      <div class="sirah-navi tafsir-navi">
        <button type="button" class={`btn ${n() ? '' : 'invisible'}`} onClick={() => pindah(n() - 1)}>{t('Kembali')}</button>
        <button type="button" class="btn btn-primary flex-1" onClick={lanjut}>{akhir() ? t('Sudah dibaca, mulai tafsirnya') : t('Sudah dibaca, lanjut')}</button>
      </div>
    </article>
  )
}
