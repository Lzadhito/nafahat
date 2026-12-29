import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import KartuOrang from '../komponen/KartuOrang.jsx'
import { bunyikan } from '../lib/bunyi.js'
import { pemandangan } from '../lib/sirah/gambar.js'
import { JENIS, perjalanan, rujukan } from '../lib/sirah/isi.js'
import { tandai, waktu } from '../lib/sirah/orang.js'
import { keadaan, muatSirah, segel, simpanTebakan, terbuka } from '../lib/sirah/toko.js'
import { catatHari } from '../lib/belajar.js'

function Adegan(props) {
  const a = props.a
  return (
    <div class="sirah-adegan space-y-4">
      <p class="text-lg leading-relaxed">
        {tandai(a.teks, props.kisah, props.no).map((x) => (typeof x === 'string' ? x : <button type="button" class="sirah-nama" aria-haspopup="dialog" onClick={() => props.buka(x.orang)}>{x.teks}</button>))}
      </p>
      <Show when={a.sabda}><p class="px-2 text-center text-xl font-extrabold text-primary">{a.sabda}</p></Show>
      <Show when={a.ayat}>
        <div class="card bg-base-100 p-4 text-center">
          <p class="arab-quran text-3xl leading-loose" lang="ar">{a.ayat.ar}</p>
          <p class="mt-2">{a.ayat.arti}</p>
        </div>
      </Show>
      <Show when={a.catatan}><p class="border-s-4 border-base-300 ps-3 text-sm">{a.catatan}</p></Show>
      <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span class={`sirah-cap sirah-${a.jenis}`}>{JENIS[a.jenis]}</span>
        <For each={rujukan(a)}>{(r) => <a class="link inline-block py-1.5" href={r.u} target="_blank" rel="noreferrer">{r.t}</a>}</For>
      </p>
    </div>
  )
}

/** Satu surat dari satu perjalanan: adegan pendek satu per layar, lalu satu tebakan yang dijawab surat berikutnya. */
export default function SirahSurat(props) {
  const no = props.no, id = props.id
  const daftar = perjalanan(id).daftar
  const surat = daftar[no - 1]
  const peta = `/sirah/${id}`
  const [siap, setSiap] = createSignal(false)
  const [lama, setLama] = createSignal(false) // sudah pernah disegel: dibaca ulang
  const [hal, setHal] = createSignal(0)
  onSettled(() => {
    const selesai = muatSirah()
    const buka = () => { if (!surat || no > terbuka(id) + 1) return pergi(peta); setLama(no <= terbuka(id)); setSiap(true) }
    // Tautan langsung di perangkat baru: tunggu server sebelum menilai terkunci.
    queueMicrotask(() => (surat && no <= terbuka(id) + 1 ? buka() : selesai.then(() => queueMicrotask(buka))))
  })
  const sebelum = surat && daftar[no - 2]
  const tebakLalu = () => sebelum && keadaan().tebak[sebelum.id]
  const tepat = () => tebakLalu() === sebelum.tebak.benar
  const jumlah = () => surat.adegan.length + (surat.tebak && !lama() ? 1 : 0)
  const diTebak = () => hal() >= surat.adegan.length
  const pilihan = () => keadaan().tebak[surat.id]
  const [orang, setOrang] = createSignal(null) // kartu nama yang sedang terbuka
  const keterangan = () => waktu(surat.id, Math.min(hal(), surat.adegan.length - 1) + 1)
  let atas
  const pindah = (n) => { setHal(n); atas?.scrollIntoView({ block: 'nearest' }) }
  function lanjut() {
    if (hal() < jumlah() - 1) return pindah(hal() + 1)
    if (!lama()) { segel(id, no); bunyikan('selesai') }
    catatHari('sirah') // membaca ulang juga dihitung
    pergi(peta)
  }
  const tulisan = () => (hal() < jumlah() - 1 ? (surat.tebak && !lama() && hal() === surat.adegan.length - 1 ? t('Tebak kelanjutannya') : t('Lanjut')) : lama() ? t('Kembali ke peta') : diTebak() && pilihan() == null ? t('Pilih tebakanmu') : t('Segel kisah ini'))
  return (
    <Show when={siap()} fallback={<span class="loading loading-dots" />}>
      <Show when={!lama()}>
        <div class="sirah-amplop" aria-hidden="true"><div class="sirah-amp"><div class="isi">{surat.ar}</div><div class="depan" /><div class="tutup" /><span class="sirah-segel">{surat.ar}</span></div></div>
      </Show>
      <div class="-mx-3 -mt-3" innerHTML={pemandangan(id, no, surat.gambar)} />
      <article class="kertas surat sirah-surat relative -mx-3 -mt-5 space-y-4 px-4 pt-5" ref={(el) => { atas = el }}>
        <div><p class="font-bold opacity-70">{surat.nama}</p><h2 class="text-3xl text-primary">{surat.judul}</h2><Show when={keterangan()}><p class="mt-1 text-sm opacity-80" data-waktu>{keterangan().teks}</p></Show></div>
        <div class="sirah-garis" role="img" aria-label={t('Halaman {hal} dari {jumlah}', { hal: hal() + 1, jumlah: jumlah() })}><For each={Array.from({ length: jumlah() }, (_, i) => i)}>{(i) => <i class={i <= hal() ? 'ya' : ''} />}</For></div>
        <div class="min-h-56 space-y-4" aria-live="polite">
          <Show when={hal() === 0 && tebakLalu() != null}>
            <div class={`rounded-box p-3 ${tepat() ? 'bg-success text-white' : 'bg-secondary text-secondary-content'}`} data-hasil-tebakan><b class="block">{tepat() ? t('Tebakanmu tepat.') : t('Ternyata bukan itu.')}</b>{sebelum.tebak.jawab}</div>
          </Show>
          <Show when={diTebak()} fallback={<Show when={surat.adegan[hal()]} keyed>{(a) => <Adegan a={a} kisah={surat.id} no={hal() + 1} buka={setOrang} />}</Show>}>
            <div class="grid gap-2">
              <h2 class="text-xl">{surat.tebak.tanya}</h2>
              <For each={surat.tebak.pilihan}>{(o, i) => (
                <button type="button" class={`btn pilihan h-auto min-h-14 w-full justify-start text-start ${pilihan() === i() ? 'pilihan-aktif' : ''}`} aria-pressed={pilihan() === i()} onClick={() => simpanTebakan(surat.id, i())}>{o}</button>
              )}</For>
            </div>
          </Show>
        </div>
        <div class="sirah-navi">
          <button class={`btn ${hal() ? '' : 'invisible'}`} onClick={() => pindah(hal() - 1)}>{t('Kembali')}</button>
          <button class="btn btn-primary flex-1" disabled={diTebak() && pilihan() == null} onClick={lanjut}>{tulisan()}</button>
        </div>
      </article>
      <Show when={orang()} keyed>{(o) => <KartuOrang orang={o} kisah={surat.id} tutup={() => setOrang(null)} />}</Show>
    </Show>
  )
}
