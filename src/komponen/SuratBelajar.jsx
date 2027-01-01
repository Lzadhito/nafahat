import { createSignal, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { doaAcak } from '../lib/doa.js'

const PUDAR = 300 // sama dengan .surat-belajar.usai di styles.css
const JAGA = 600 // ketukan ganda pada "buka suratnya" tidak boleh langsung melewati doanya

/**
 * Persiapan sebelum belajar: surat bersegel, lalu suratnya terbuka sambil menampilkan satu doa, lalu pelajarannya.
 * Pelajarannya terbuka sendiri; ketukan di mana saja mempercepatnya.
 * props: judul, ket, segel (Arab); mulai() dipanggil saat pelajaran boleh tampil, kembali() saat batal.
 */
export default function SuratBelajar(props) {
  const [tahap, setTahap] = createSignal('surat') // surat → doa → usai → habis
  const [doa, setDoa] = createSignal(null)
  const [siap, setSiap] = createSignal(false)
  let tombolSurat, tombolLanjut, jaga, jeda
  onSettled(() => {
    tombolSurat?.focus({ preventScroll: true })
    return () => { clearTimeout(jaga); clearTimeout(jeda) }
  })
  const mulai = () => {
    clearTimeout(jeda)
    setTahap('usai'); props.mulai(); jeda = setTimeout(() => setTahap('habis'), PUDAR)
  }
  const buka = () => {
    const d = doaAcak()
    setDoa(d); setTahap('doa')
    jaga = setTimeout(() => { setSiap(true); requestAnimationFrame(() => tombolLanjut?.focus({ preventScroll: true })) }, JAGA)
    jeda = setTimeout(mulai, d.lama)
  }
  const ketuk = () => { if (tahap() === 'doa' && siap()) mulai() }
  return (
    <Show when={tahap() !== 'habis'}>
      <div class={`surat-belajar ${tahap() === 'surat' ? '' : 'terbuka'} ${tahap() === 'usai' ? 'usai' : ''}`} data-surat-belajar={tahap()} onClick={ketuk}>
        <div class="muka">
          <p class="font-extrabold">{t('Untukmu, hari ini')}</p>
          <h2 class="text-3xl">{props.judul}</h2>
          <div class="amplop-surat" aria-hidden="true">
            <div class="isi" /><div class="depan" /><div class="tutup" />
            <span class={`sirah-segel ${props.segel.length > 7 ? 'panjang' : ''}`} lang="ar">{props.segel}</span>
          </div>
          {/* Keterangan dan doa menempati kotak yang sama, jadi amplopnya tidak bergeser saat dibuka. */}
          <div class="bawah-surat">
            <div class="sebelum" inert={tahap() !== 'surat'}>
              <p>{props.ket}</p>
              <button ref={(el) => { tombolSurat = el }} type="button" class="btn btn-primary mt-6 w-full" onClick={buka}>{t('Bismillah, buka suratnya')}</button>
              <button type="button" class="btn btn-ghost" onClick={() => props.kembali()}>{t('Ke menu')}</button>
            </div>
            <Show when={doa()}>{(d) => (
              <div class="doa kertas" data-doa>
                <p class="arab-quran text-3xl leading-loose text-primary" lang="ar">{d().arab}</p>
                <p class="text-lg">{d().arti()}</p>
                <p class="text-sm">{d().sumber()}</p>
                <button ref={(el) => { tombolLanjut = el }} type="button" class="btn btn-ghost" disabled={!siap() || tahap() === 'usai'}>{t('Lanjut ke pelajaran')}</button>
              </div>
            )}</Show>
          </div>
        </div>
      </div>
    </Show>
  )
}
