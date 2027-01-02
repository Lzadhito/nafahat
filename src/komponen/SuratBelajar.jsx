import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { doaAcak } from '../lib/doa.js'

const BUKA = 900 // lama amplop terbuka sebelum pelajarannya tampil sendiri; doanya sudah terbaca di layar tertutup

/**
 * Persiapan sebelum belajar: surat bersegel dengan satu doa di bawahnya, lalu suratnya dibuka dan pelajarannya tampil.
 * Pelajarannya terbuka sendiri; ketukan di mana saja mempercepatnya.
 * props: judul, ket, segel (Arab); mulai() dipanggil saat pelajaran boleh tampil, kembali() saat batal.
 */
export default function SuratBelajar(props) {
  const [tahap, setTahap] = createSignal('surat') // surat → terbuka → usai → habis
  const doa = doaAcak()
  let tombolSurat, jeda
  onSettled(() => {
    tombolSurat?.focus({ preventScroll: true })
    return () => clearTimeout(jeda)
  })
  const mulai = () => {
    clearTimeout(jeda)
    setTahap('usai'); props.mulai(); jeda = setTimeout(() => setTahap('habis'), 300)
  }
  const buka = () => {
    setTahap('terbuka')
    jeda = setTimeout(mulai, BUKA)
  }
  const ketuk = () => { if (tahap() === 'terbuka') mulai() }
  return (
    <Show when={tahap() !== 'habis'}>
      <div class={`surat-belajar ${tahap() === 'surat' ? '' : 'terbuka'} ${tahap() === 'usai' ? 'usai' : ''}`} data-surat-belajar={tahap()} onClick={ketuk}>
        <div class="muka">
          <p class="font-extrabold">{t('Untukmu, hari ini')}</p>
          <h2 class="text-3xl">{props.judul}</h2>
          <div class="amplop-ruang" aria-hidden="true">
            <div class="amplop-surat">
              <div class="isi" /><div class="depan" /><div class="tutup" />
              <span class={`sirah-segel ${props.segel.length > 7 ? 'panjang' : ''}`} lang="ar">{props.segel}</span>
            </div>
          </div>
          {/* Doa dan tombol buka berada di kotak yang sama, jadi amplopnya tidak bergeser saat dibuka. */}
          <div class="bawah-surat">
            <div class="sebelum" inert={tahap() !== 'surat'}>
              <p>{props.ket}</p>
              <div class="doa kertas" data-doa>
                <p class="arab-quran text-primary" lang="ar">{doa.arab}</p>
                <p class="arti">{doa.arti()}</p>
                <p class="text-xs">{doa.sumber()}</p>
              </div>
              <button ref={(el) => { tombolSurat = el }} type="button" class="btn btn-primary mt-[min(1rem,1.5dvh)] w-full" onClick={buka}>{t('Bismillah, buka suratnya')}</button>
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => props.kembali()}>{t('Ke menu')}</button>
            </div>
          </div>
        </div>
      </div>
    </Show>
  )
}
