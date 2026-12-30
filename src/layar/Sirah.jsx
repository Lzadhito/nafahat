import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import { BAGIAN, berikutnya, BUKU, perjalanan } from '../lib/sirah/isi.js'
import { saya } from '../api.js'
import { perluKenalan } from '../lib/kenalan.js'
import KenalanSirah from './KenalanSirah.jsx'
import { cukup, keadaan, muatSirah, terbuka } from '../lib/sirah/toko.js'
import { SirahCukup } from './SirahCukup.jsx'
import { munculSaatTerlihat } from '../lib/gerak.js'
import { catatHari } from '../lib/belajar.js'
import Ingat, { soalWajib } from './SirahIngat.jsx'

/** Tab Sirah. Sesudah mendaftar, perkenalannya tampil lebih dulu. */
export default function Sirah() {
  return <Show when={!perluKenalan(saya()?.id)} fallback={<KenalanSirah />}><DaftarSirah /></Show>
}

/** Ajakan melanjutkan, lalu seluruh sirah sebagai satu jalan berisi 30 perjalanan. */
function DaftarSirah() {
  const [ingat, setIngat] = createSignal(null) // sesudah semua kisah dibaca, "Ingat lagi" ada di sini
  onSettled(() => { muatSirah().then(() => { if (!berikutnya(keadaan().selesai)) setIngat(soalWajib()) }) })
  let isi
  onSettled(() => munculSaatTerlihat(isi.querySelectorAll('.sirah-jalan > li')))
  const kini = () => berikutnya(keadaan().selesai)
  const jumlah = (id) => perjalanan(id).daftar.length
  const rupa = (id) => (!id ? '' : terbuka(id) === jumlah(id) ? 'usai' : id === kini()?.id ? 'kini' : 'buka')
  return (
    <div class="space-y-5" ref={(el) => { isi = el }}>
      <Show when={kini()} fallback={
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7"><h2 class="text-2xl">{t('Semua kisah selesai')}</h2><p>{t('Semua kisah sudah kamu buka. Kamu bisa membacanya lagi kapan saja.')}</p></div></div>
      }>{(p) => (
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7">
          <h2 class="text-2xl">{p().judul}</h2>
          <p>{p().isi}</p>
          <div class="flex items-center gap-3" role="img" aria-label={t('{dibuka} dari {jumlah} kisah selesai', { dibuka: terbuka(p().id), jumlah: p().daftar.length })} data-kemajuan-sirah>
            <progress class="progress progress-primary flex-1" value={terbuka(p().id)} max={p().daftar.length} /><b>{terbuka(p().id)}/{p().daftar.length}</b>
          </div>
          <Show when={cukup()} fallback={<button class="btn btn-primary w-full" onClick={() => pergi(`/sirah/${p().id}/${terbuka(p().id) + 1}`)}>{terbuka(p().id) ? t('Lanjut: {nama}', { nama: p().daftar[terbuka(p().id)].nama }) : t('Mulai perjalanan')}</button>}>
            <SirahCukup beranda nama={p().daftar[terbuka(p().id)].nama} lanjut={() => pergi(`/sirah/${p().id}/${terbuka(p().id) + 1}`)} />
          </Show>
        </div></div>
      )}</Show>
      <button class="card w-full flex-row items-center justify-between gap-3 bg-base-100 p-3 text-start" data-quest-sirah onClick={() => pergi('/sirah/sehari')}>
        <span><b>{t('Sehari bersama sirah')}</b><span class="block text-sm">{t('Kisah untuk saat-saat yang kamu alami hari ini')}</span></span><b aria-hidden="true">›</b>
      </button>
      <Show when={ingat()}>
        <div class="card bg-base-100"><div class="card-body p-4"><Ingat id={ingat()} dijawab={() => catatHari('sirah')} lanjut={() => setIngat(null)} /></div></div>
      </Show>
      <div>
        <h2 class="text-xl">{t('Seluruh sirah')}</h2>
        <p class="text-sm opacity-70">{t('30 perjalanan, urut mengikuti {buku}. Boleh mulai dari mana saja.', { buku: BUKU.judul })}</p>
      </div>
      <For each={BAGIAN}>{(b) => (
        <section class="space-y-2">
          <h3 class="flex items-center justify-between gap-2 text-lg">{b.judul}<Show when={!b.perjalanan.some((x) => x.id)}><span class="sirah-cap sirah-k">{t('Segera hadir')}</span></Show></h3>
          <ol class="sirah-jalan">
            <For each={b.perjalanan}>{(x) => (
              <li class={rupa(x.id)}>
                <span class="sirah-titik" aria-hidden="true">{x.no}</span>
                <Show when={x.id} fallback={<div class="px-1 py-1"><b>{x.judul}</b><Show when={b.perjalanan.some((y) => y.id)}> <span class="sirah-cap sirah-k">{t('Segera hadir')}</span></Show><p class="text-sm opacity-70">{x.isi}</p></div>}>
                  <button class="card w-full bg-base-100 p-3 text-start" onClick={() => pergi(`/sirah/${x.id}`)}>
                    <span class="flex justify-between gap-2"><b>{x.judul}</b><span class="shrink-0 text-sm font-bold">{terbuka(x.id)}/{jumlah(x.id)}</span></span>
                    <p class="text-sm">{x.isi}</p>
                  </button>
                </Show>
              </li>
            )}</For>
          </ol>
        </section>
      )}</For>
      <div class="text-center"><button class="btn btn-ghost btn-sm" onClick={() => pergi('/sirah/sumber')}>{t('Sumber dan arti label')}</button></div>
    </div>
  )
}
