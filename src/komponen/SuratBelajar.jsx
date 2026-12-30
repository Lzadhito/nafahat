import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'

/** Thaha: 114, bagian akhirnya. Doa umum meminta ilmu; jangan diberi label "doa sebelum belajar". */
export const DOA = 'وَقُل رَّبِّ زِدۡنِي عِلۡمٗا'
const PUDAR = 300 // sama dengan .surat-belajar.usai di styles.css

/**
 * Persiapan sebelum belajar: surat bersegel, lalu suratnya terbuka dan kertasnya membesar menjadi doa, lalu pelajarannya.
 * props: judul, ket, segel (Arab); mulai(quran) dipanggil saat pelajaran boleh tampil, kembali() saat batal.
 * halaman: jumlah halaman Al-Qur'an yang bisa dibaca dulu (khusus tafsir). Bila ada, orang memilih: membacanya (quran = true) atau langsung belajar.
 */
export default function SuratBelajar(props) {
  const [tahap, setTahap] = createSignal('surat') // surat → doa → usai → habis
  let tombolSurat, tombolDoa, jeda
  onSettled(() => {
    tombolSurat?.focus({ preventScroll: true })
    return () => clearTimeout(jeda)
  })
  const buka = () => { setTahap('doa'); requestAnimationFrame(() => tombolDoa?.focus({ preventScroll: true })) }
  const mulai = (quran) => { setTahap('usai'); props.mulai(quran); jeda = setTimeout(() => setTahap('habis'), PUDAR) }
  return (
    <Show when={tahap() !== 'habis'}>
      <div class={`surat-belajar ${tahap() === 'surat' ? '' : 'terbuka'} ${tahap() === 'usai' ? 'usai' : ''}`} data-surat-belajar={tahap()}>
        <div class="muka" inert={tahap() !== 'surat'}>
          <p class="font-extrabold">{t('Untukmu, hari ini')}</p>
          <h2 class="text-3xl">{props.judul}</h2>
          <div class="amplop-surat" aria-hidden="true">
            <div class="isi" /><div class="depan" /><div class="tutup" />
            <span class={`sirah-segel ${props.segel.length > 7 ? 'panjang' : ''}`} lang="ar">{props.segel}</span>
          </div>
          <p>{props.ket}</p>
          <button ref={(el) => { tombolSurat = el }} type="button" class="btn btn-primary mt-6 w-full" onClick={buka}>{t('Bismillah, buka suratnya')}</button>
          <button type="button" class="btn btn-ghost" onClick={() => props.kembali()}>{t('Ke menu')}</button>
        </div>
        <Show when={tahap() !== 'surat'}>
          <div class="doa kertas">
            <div class="isi-doa">
              <p class="arab-quran text-4xl leading-loose text-primary" lang="ar">… {DOA}</p>
              <p class="text-lg">{t('“… dan katakanlah, ‘Ya Tuhanku, tambahkanlah ilmu kepadaku.’”')}</p>
              <p class="text-sm">{t('QS. Thaha: 114')} · {t('Terjemahan: Kemenag RI')}</p>
              <button ref={(el) => { tombolDoa = el }} type="button" class="btn btn-primary mt-8 w-full" disabled={tahap() === 'usai'} onClick={() => mulai(Boolean(props.halaman))}>{!props.halaman ? t('Mulai belajar') : props.halaman === 1 ? t('Baca Al-Qur\'an dulu, 1 halaman') : t('Baca Al-Qur\'an dulu, {n} halaman', { n: props.halaman })}</button>
              <Show when={props.halaman}><button type="button" class="btn w-full" disabled={tahap() === 'usai'} onClick={() => mulai(false)}>{t('Langsung ke tafsir')}</button></Show>
            </div>
          </div>
        </Show>
      </div>
    </Show>
  )
}
