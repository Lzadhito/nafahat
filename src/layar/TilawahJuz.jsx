import { createSignal, For, onSettled, Show } from 'solid-js'
import { KartuIstiqamah } from '../komponen/Istiqamah.jsx'
import GambarTafsir from '../komponen/GambarTafsir.jsx'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import { jumlahSegel } from '../lib/tilawah/perjalanan.js'
import { ambilBaru, dibuka, muatTilawah } from '../lib/tilawah/toko.js'
import { ayatJuz, ayatSinggahan } from './Tilawah.jsx'

/** Peta satu juz: singgahan yang sudah disegel meninggalkan satu kalimat bukunya, sehingga peta yang penuh menjadi ringkasan juz. */
export default function TilawahJuz(props) {
  const j = props.juz, N = j.daftar.length
  const [cap, setCap] = createSignal(null)
  const n = () => jumlahSegel(j.no, dibuka())
  const buka = (x) => pergi(`/tilawah/juz/${j.no}/${x.no}`)
  let daftar
  onSettled(() => {
    setCap(ambilBaru(j.no))
    muatTilawah()
    requestAnimationFrame(() => { if (n() > 1 && n() < N) daftar?.querySelector('.kini')?.scrollIntoView({ block: 'center' }) })
  })
  return (
    <div class="space-y-4 p-1">
      <Show when={n() === N} fallback={<p>{ayatJuz(j)}. {t('Urutannya mengikuti cara buku menuturkan juz ini.')}</p>}>
        <section class="space-y-2" data-tamat-juz>
          <h2 class="text-3xl text-primary">{t('Juz {no} selesai dijelajahi', { no: j.no })}</h2>
          <p>{t('Inilah juz ini dalam {n} kalimat, dari awal sampai akhir.', { n: N })}</p>
        </section>
      </Show>
      <ol class="sirah-jalan tafsir-jalan" ref={(el) => { daftar = el }}>
        <For each={j.daftar}>{(x) => {
          const usai = () => x.no <= n(), kini = () => x.no === n() + 1
          return (
            <li class={usai() ? 'usai' : kini() ? 'kini' : ''} style={{ '--i': x.no }} data-singgahan={x.id}>
              <span class={cap() === x.no ? 'cap' : ''}><span class={usai() ? 'sirah-segel sirah-segel-kecil' : 'sirah-titik'} aria-hidden="true">{usai() ? '✓' : x.no}</span></span>
              <button class="card w-full min-w-0 bg-base-100 p-3 text-start break-words" disabled={!usai() && !kini()} aria-label={usai() ? t('{nama}, sudah dibuka', { nama: x.nama }) : kini() ? t('{nama}, buka singgahan', { nama: x.nama }) : t('{nama}, belum terbuka', { nama: x.nama })} onClick={() => buka(x)}>
                <span class="flex items-center gap-3"><GambarTafsir id={x.id} diam tahap={usai() ? x.bacaan.length : 0} class={`kecil ${cap() === x.no ? 'baru' : ''}`} /><span class="min-w-0"><b lang="id">{x.nama}</b><span class="block text-sm opacity-80">{ayatSinggahan(x)}</span></span></span>
                <Show when={usai()}><span class="mt-2 block border-t-2 border-base-300 pt-2 text-sm" lang="id">{x.inti.kutip} <span class="opacity-70">({t('hlm. {hlm}', { hlm: x.inti.hlm })})</span></span></Show>
              </button>
            </li>
          )
        }}</For>
      </ol>
      <Show when={n() < N} fallback={
        <>
          <button class="btn btn-primary w-full" onClick={() => pergi('/tilawah')}>{t('Lihat tiga puluh juz')}</button>
          <KartuIstiqamah judul={t('Baca Quran setiap hari')} isi={t('Jadikan kebiasaan, lalu catat harinya di Istiqamah bersama shalat dan dzikirmu.')} />
        </>
      }>
        <div class="sirah-navi tafsir-navi"><button class="btn btn-primary flex-1" onClick={() => buka(j.daftar[n()])}>{n() ? t('Lanjut: {nama}', { nama: j.daftar[n()].nama }) : t('Mulai dari {nama}', { nama: j.daftar[0].nama })}</button></div>
      </Show>
    </div>
  )
}
