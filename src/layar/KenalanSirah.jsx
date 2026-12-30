import { createSignal, For, Match, Switch } from 'solid-js'
import { saya } from '../api.js'
import { t } from '../bahasa/index.js'
import Kenalan from '../komponen/Kenalan.jsx'
import { selesaiKenalan } from '../lib/kenalan.js'
import { pemandangan } from '../lib/sirah/gambar.js'
import { BAGIAN, BUKU, JENIS, PERJALANAN } from '../lib/sirah/isi.js'
import { pergi } from '../rute.js'
import { ARTI } from './SirahSumber.jsx'

const AWAL = PERJALANAN[0]
const CARA = [
  { ikon: '✉️', judul: t('Buka satu kisah'), isi: t('Adegannya pendek, satu per layar. Beberapa menit sudah cukup.') },
  { ikon: '💭', judul: t('Tebak kelanjutannya'), isi: t('Kebanyakan kisah ditutup dengan satu pertanyaan. Jawabannya ada di kisah berikutnya.') },
  { segel: AWAL.daftar[0].ar, judul: t('Segel kisahnya'), isi: t('Jalan di peta bertambah panjang, lalu kisah berikutnya terbuka.') },
]

/** Perkenalan Sirah, tampil sekali sesudah mendaftar: apa isinya, cara membacanya, dan dari mana sumbernya. */
export default function KenalanSirah() {
  const [hal, setHal] = createSignal(0)
  const selesai = (tujuan) => { selesaiKenalan(saya().id); window.scrollTo(0, 0); if (tujuan) pergi(tujuan) }
  return (
    <Kenalan nama="sirah" hal={hal()} jumlah={3} pindah={setHal} lanjut={hal() < 2} lewati={hal() < 2 ? () => selesai() : null}>
      <Switch>
        <Match when={hal() === 0}>
          <div class="overflow-hidden rounded-box" aria-hidden="true" innerHTML={pemandangan(AWAL.id, 1, AWAL.daftar[0].gambar, AWAL.daftar[0].benda)} />
          <h2 class="text-3xl text-primary">{t('Kenali Nabi ﷺ, satu kisah setiap kali')}</h2>
          <p class="text-lg">{t('Sirah adalah perjalanan hidup Nabi Muhammad ﷺ. Di sini kamu membacanya sebagai kisah-kisah pendek yang saling menyambung.')}</p>
          <p>{t('Urutannya mengikuti kitab {buku}. {n} dari {semua} perjalanan sudah bisa dibaca, berisi {kisah} kisah.', { buku: BUKU.judul, n: PERJALANAN.length, semua: BAGIAN.flatMap((b) => b.perjalanan).length, kisah: PERJALANAN.reduce((n, p) => n + p.daftar.length, 0) })}</p>
        </Match>
        <Match when={hal() === 1}>
          <h2 class="text-3xl text-primary">{t('Cara membacanya')}</h2>
          <ol class="space-y-3">
            <For each={CARA}>{(c) => (
              <li class="card bg-base-100"><div class="card-body flex-row items-center gap-4 p-4">
                {c.segel ? <span class="sirah-segel shrink-0" lang="ar" aria-hidden="true">{c.segel}</span> : <span class="w-[58px] shrink-0 text-center text-4xl" aria-hidden="true">{c.ikon}</span>}
                <div><b class="text-lg">{c.judul}</b><p>{c.isi}</p></div>
              </div></li>
            )}</For>
          </ol>
        </Match>
        <Match when={hal() === 2}>
          <h2 class="text-3xl text-primary">{t('Setiap adegan menyebut sumbernya')}</h2>
          <p>{t('Labelnya memberi tahu dari mana ceritanya, dan tautannya bisa kamu buka untuk mengecek.')}</p>
          <dl class="space-y-3">
            <For each={Object.keys(JENIS)}>{(j) => <div><dt><span class={`sirah-cap sirah-${j}`}>{JENIS[j]}</span></dt><dd class="mt-1 text-sm">{ARTI[j]}</dd></div>}</For>
          </dl>
          <p role="note" class="alert alert-warning text-sm">{t('Ceritanya ditulis ulang dengan bantuan AI dan belum diperiksa ahli ilmu.')}</p>
          <div class="grid gap-2">
            <button class="btn btn-primary h-auto min-h-12 py-2" onClick={() => selesai(`/sirah/${AWAL.id}`)}>{t('Mulai dari awal: {judul}', { judul: AWAL.judul })}</button>
            <button class="btn" onClick={() => selesai()}>{t('Lihat semua perjalanan')}</button>
          </div>
        </Match>
      </Switch>
    </Kenalan>
  )
}
