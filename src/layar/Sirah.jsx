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
import { kemajuan } from '../lib/sirah/tujuan.js'
import { waktu } from '../lib/sirah/orang.js'
import JalurSirah from '../komponen/JalurSirah.jsx'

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
  const M = () => kemajuan(keadaan().selesai)
  const [dibuka, setDibuka] = createSignal({}) // bagian di luar bagian sekarang yang sedang dibuka
  const gantiBuka = (i) => setDibuka((d) => ({ ...d, [i]: !d[i] }))
  // Kisah berikutnya: waktunya sebagaimana tertulis di data; bila tidak ada, subjudul perjalanan.
  const subjudul = (p) => { const s = p.daftar[terbuka(p.id)]; return (s && waktu(s.id, 1)?.teks) || p.isi }
  return (
    <div class="space-y-5" ref={(el) => { isi = el }}>
      <Show when={kini()} fallback={
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7"><h2 class="text-2xl">{t('Semua kisah selesai')}</h2><p>{t('Semua kisah sudah kamu buka. Kamu bisa membacanya lagi kapan saja.')}</p></div></div>
      }>{(p) => (
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7">
          <h2 class="text-2xl">{p().judul}</h2>
          <p>{subjudul(p())}</p>
          <div class="flex items-center gap-3" role="img" aria-label={t('{dibuka} dari {jumlah} kisah selesai', { dibuka: terbuka(p().id), jumlah: p().daftar.length })} data-kemajuan-sirah>
            <progress class="progress progress-primary flex-1" value={terbuka(p().id)} max={p().daftar.length} /><b>{terbuka(p().id)}/{p().daftar.length}</b>
          </div>
          <Show when={cukup()} fallback={<button class="btn btn-primary w-full" onClick={() => pergi(`/sirah/${p().id}/${terbuka(p().id) + 1}`)}>{terbuka(p().id) ? t('Lanjut: {nama}', { nama: p().daftar[terbuka(p().id)].nama }) : t('Mulai perjalanan')}</button>}>
            <SirahCukup beranda nama={p().daftar[terbuka(p().id)].nama} lanjut={() => pergi(`/sirah/${p().id}/${terbuka(p().id) + 1}`)} />
          </Show>
        </div></div>
      )}</Show>
      <Show when={M().kini}>
        <section class="card gap-3 bg-base-100 p-4" data-tujuan-sirah>
          <div><p class="text-xs font-extrabold opacity-70">{t('Tujuanmu berikutnya')}</p><h2 class="text-2xl text-primary">{M().kini.tujuan}</h2></div>
          <JalurSirah bagian={M().bagian} kini={M().kini.i} />
          <div class="flex items-center gap-3" role="img" aria-label={t('{dibaca} dari {total} kisah di bagian ini', { dibaca: M().kini.dibaca, total: M().kini.total })}>
            <progress class="progress progress-primary flex-1" value={M().kini.dibaca} max={M().kini.total} /><b>{M().kini.dibaca}/{M().kini.total}</b>
          </div>
          <p class="text-sm"><b>{t('Tinggal {n} kisah lagi', { n: M().kini.sisa })}</b> {t('Kamu sudah membaca {dibaca} dari {total} kisah dalam seluruh sirah.', { dibaca: M().dibaca, total: M().total })}</p>
        </section>
      </Show>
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
      <For each={BAGIAN}>{(b, i) => {
        const g = () => M().bagian[i()]
        const lipat = () => M().kini && M().kini.i !== i() // bagian lain dilipat menjadi satu baris
        const buka = () => !lipat() || Boolean(dibuka()[i()])
        return (
        <section class="space-y-2">
          <Show when={lipat()} fallback={<h3 class="flex items-center justify-between gap-2 text-lg">{b.judul}<Show when={!b.perjalanan.some((x) => x.id)}><span class="sirah-cap sirah-k">{t('Segera hadir')}</span></Show></h3>}>
            <button type="button" class="card flex w-full flex-row items-center justify-between gap-3 bg-base-100 p-3 text-start" aria-expanded={String(buka())} onClick={() => gantiBuka(i())}>
              <b class="text-lg">{b.judul}</b><span class="shrink-0 text-sm font-bold">{g().dibaca}/{g().total}{g().usai ? ' ✓' : ''} <span aria-hidden="true">{buka() ? '⌃' : '⌄'}</span></span>
            </button>
          </Show>
          <Show when={buka()}>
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
          </Show>
        </section>
        )
      }}</For>
      <div class="text-center"><button class="btn btn-ghost btn-sm" onClick={() => pergi('/sirah/sumber')}>{t('Sumber dan arti label')}</button></div>
    </div>
  )
}
