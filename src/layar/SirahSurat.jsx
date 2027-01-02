import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi, titipan, titipkan } from '../rute.js'
import SuratBelajar from '../komponen/SuratBelajar.jsx'
import { t } from '../bahasa/index.js'
import KartuOrang from '../komponen/KartuOrang.jsx'
import { bunyikan } from '../lib/bunyi.js'
import { waktuAdegan } from '../lib/sirah/suasana.js'
import { gelap, pemandangan } from '../lib/sirah/gambar.js'
import { perjalanan, rujukanPelajaran } from '../lib/sirah/isi.js'
import { bagianBaruTamat, bagianDari, bagianSirah, kemajuan } from '../lib/sirah/tujuan.js'
import JalurSirah from '../komponen/JalurSirah.jsx'
import LembarBagian from '../komponen/LembarBagian.jsx'
import Ingat, { soalWajib, Sumber } from './SirahIngat.jsx'
import { tandai, waktu } from '../lib/sirah/orang.js'
import { saya } from '../api.js'
import { keadaan, muatSirah, PANJANG_CATATAN, segel, simpanCatatan, simpanTebakan, terbuka } from '../lib/sirah/toko.js'
import LembarAyat from '../komponen/LembarAyat.jsx'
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
          <button type="button" class="btn btn-secondary btn-sm mx-auto mt-3" onClick={() => props.bukaAyat(a.ayat)}>{t('Makna dan tafsir')}</button>
        </div>
      </Show>
      <Show when={a.catatan}><p class="border-s-4 border-base-300 ps-3 text-sm">{a.catatan}</p></Show>
      <Sumber a={a} />
    </div>
  )
}

const AJAK_DITUTUP = 'nafahat-ajak-daftar'
const ajakDitutup = () => { try { return Boolean(localStorage.getItem(AJAK_DITUTUP)) } catch { return false } }

/** Satu baris untuk yang belum masuk, saat progresnya baru terasa sayang kalau hilang. Sekali ditutup, tidak muncul lagi. */
function AjakDaftar() {
  const [tutup, setTutup] = createSignal(ajakDitutup())
  const lewati = () => { setTutup(true); try { localStorage.setItem(AJAK_DITUTUP, '1') } catch { /* penyimpanan ditutup: tersembunyi sampai layarnya ditutup */ } }
  return (
    <Show when={!saya() && !tutup()}>
      <p class="flex items-center gap-1 text-sm" data-ajak-daftar>
        <button type="button" class="link min-h-11 flex-1 text-start font-bold text-primary" onClick={() => pergi('/masuk')}>{t('Daftar supaya progres belajarmu tersimpan')}</button>
        <button type="button" class="btn btn-ghost btn-circle btn-sm" aria-label={t('Nanti saja')} onClick={lewati}>✕</button>
      </p>
    </Show>
  )
}

/** Halaman sesudah kisah disegel: satu pelajaran bersumber, lalu catatan pribadi yang boleh dilewati. */
function Tersegel(props) {
  const s = props.surat
  const awal = keadaan().catatan[s.id] ?? ''
  const [buka, setBuka] = createSignal(Boolean(awal))
  let kotak
  const tulis = () => { setBuka(true); requestAnimationFrame(() => { kotak?.focus({ preventScroll: true }); kotak?.scrollIntoView({ block: 'center' }) }) }
  // Jalan dan jarak hanya untuk kisah yang baru disegel; saat dibaca ulang tidak tampil.
  const M = () => kemajuan(keadaan().selesai)
  const bi = () => bagianDari(props.id)
  const perjalananIni = () => perjalanan(props.id)
  const sisaJalan = () => perjalananIni().daftar.filter((k) => !keadaan().selesai.includes(k.id)).length
  return (
    <div class="sirah-adegan space-y-3" data-tersegel>
      <div class="flex items-center gap-3">
        <span class="cap"><span class="sirah-segel sirah-segel-kecil" lang="ar" aria-hidden="true">{s.ar}</span></span>
        <div><p class="text-sm font-bold opacity-70">{s.nama}</p><h2 class="text-xl text-primary">{t('Kisah ini tersegel')}</h2></div>
      </div>
      <Show when={props.baru && bi() >= 0}>
        <div class="card gap-2 bg-base-100 p-3" data-jalan-tersegel>
          <JalurSirah bagian={M().bagian} kini={M().kini?.i ?? -1} />
          <div class="flex items-center gap-3" role="img" aria-label={t('Bagian ini: {dibaca} dari {total} kisah', { dibaca: M().bagian[bi()].dibaca, total: M().bagian[bi()].total })}>
            <progress class="progress progress-primary flex-1" value={M().bagian[bi()].dibaca} max={M().bagian[bi()].total} /><b>{M().bagian[bi()].dibaca}/{M().bagian[bi()].total}</b>
          </div>
          <p class="text-sm">{sisaJalan() ? t('Tinggal {n} kisah lagi untuk menyelesaikan {judul}', { n: sisaJalan(), judul: perjalananIni().judul }) : t('{judul} sudah selesai', { judul: perjalananIni().judul })}</p>
        </div>
      </Show>
      <div class="card gap-1 bg-base-100 p-3">
        <h3 class="text-xs font-extrabold opacity-70">{t('Pelajaran kisah ini')}</h3>
        <p class="text-base leading-normal">{s.pelajaran.teks}</p>
        <p class="flex flex-wrap gap-x-3 text-xs"><For each={rujukanPelajaran(s.pelajaran)}>{(r) => <a class="link inline-block py-1.5" href={r.u} target="_blank" rel="noreferrer">{r.t}</a>}</For></p>
      </div>
      <Show when={buka()} fallback={<button type="button" class="btn btn-ghost btn-sm px-1" onClick={tulis}>+ {t('Apa yang sudah kamu pelajari?')}</button>}>
        <label class="block space-y-1 pb-2">
          <span class="block text-sm font-extrabold">{t('Apa yang sudah kamu pelajari?')}</span>
          <span class="block text-xs opacity-70">{t('Opsional. Hanya tersimpan di perangkat ini.')}</span>
          <textarea ref={(el) => { kotak = el }} class="textarea w-full scroll-mb-24 text-base" rows="3" maxlength={PANJANG_CATATAN} value={awal} onInput={(e) => simpanCatatan(s.id, e.currentTarget.value)} />
        </label>
      </Show>
    </div>
  )
}

/** Satu surat dari satu perjalanan: adegan pendek satu per layar, lalu satu tebakan yang dijawab surat berikutnya. Sesudah disegel, "Ingat lagi" bila jatuh tempo. props.hal: adegan yang dituju saat kembali dari Tafsir. */
export default function SirahSurat(props) {
  const no = props.no, id = props.id
  const daftar = perjalanan(id).daftar
  const surat = daftar[no - 1]
  const peta = `/sirah/${id}`
  const [siap, setSiap] = createSignal(false)
  const [lama, setLama] = createSignal(false) // sudah pernah disegel: dibaca ulang
  const [hal, setHal] = createSignal(surat?.adegan[props.hal - 1] ? props.hal - 1 : 0)
  const [lembar, setLembar] = createSignal(null) // ayat yang makna dan tafsirnya sedang dibuka
  const [tersegel, setTersegel] = createSignal(false)
  const [mulai, setMulai] = createSignal(false) // surat dan doa sebelum kisah baru sudah dilewati
  const [ingat, setIngat] = createSignal(null) // kisah lama yang ditanyakan sesudah kisah baru ini disegel
  const [tanya, setTanya] = createSignal(false) // pertanyaan itu sedang tampil
  onSettled(() => {
    const selesai = muatSirah()
    const buka = () => {
      if (!surat || no > terbuka(id) + 1) return pergi(peta)
      const dibaca = no <= terbuka(id)
      setLama(dibaca)
      if (dibaca || props.hal) setMulai(true)
      if (!dibaca) setIngat(soalWajib()) // dipilih sebelum disegel: sesudahnya tidak ada lagi yang wajib hari ini
      setSiap(true)
    }
    // Tautan langsung di perangkat baru: tunggu server sebelum menilai terkunci.
    queueMicrotask(() => (surat && no <= terbuka(id) + 1 ? buka() : selesai.then(() => queueMicrotask(buka))))
  })
  const sebelum = surat && daftar[no - 2]
  const tebakLalu = () => sebelum && keadaan().tebak[sebelum.id]
  const tepat = () => tebakLalu() === sebelum.tebak.benar
  const diJawab = () => tebakLalu() != null && hal() + 1 === sebelum.tebak.adegan // adegan yang menjawab tebakan kisah sebelumnya
  const jumlah = () => surat.adegan.length + (surat.tebak && !lama() ? 1 : 0)
  const diTebak = () => hal() >= surat.adegan.length
  const pilihan = () => keadaan().tebak[surat.id]
  const [orang, setOrang] = createSignal(null) // kartu nama yang sedang terbuka
  const keterangan = () => waktu(surat.id, Math.min(hal(), surat.adegan.length - 1) + 1)
  // Kamera bergerak mengikuti adegan, dan cahayanya mengikuti waktu yang disebut teksnya.
  const BIDIK = [[1, '0%'], [1.16, '-4%'], [1.1, '4%'], [1.24, '0%']]
  const bidik = () => (tersegel() || diTebak() ? BIDIK[0] : BIDIK[hal() % BIDIK.length])
  const suasana = () => (tersegel() || diTebak() || gelap(id, no, surat.gambar) ? undefined : waktuAdegan(surat.adegan[hal()]?.teks) ?? undefined)
  let atas
  const [arah, setArah] = createSignal(1) // -1 saat mundur, supaya adegannya masuk dari kiri
  const pindah = (n) => { setArah(n < hal() ? -1 : 1); setHal(n); atas?.scrollIntoView({ block: 'nearest' }) }
  const [tamat, setTamat] = createSignal(-1) // bagian yang baru tamat karena kisah ini
  const [lembarBagian, setLembarBagian] = createSignal(false) // lembar sesudah bagian tamat sedang tampil
  function lanjut() {
    if (hal() < jumlah() - 1) return pindah(hal() + 1)
    if (!lama()) {
      const sebelum = keadaan().selesai
      segel(id, no)
      bunyikan('selesai')
      setTamat(bagianBaruTamat(id, sebelum, keadaan().selesai))
    }
    catatHari('sirah') // membaca ulang juga dihitung
    setTersegel(true)
    atas?.scrollIntoView({ block: 'nearest' })
  }
  // Setelah pelajaran dan "Ingat lagi": bila kisah ini melengkapi bagian, lembarnya dulu; selain itu kembali ke peta.
  function keluar() {
    if (tamat() >= 0 && !lembarBagian()) { setTanya(false); setLembarBagian(true); return }
    pergi(titipan()?.jalur ?? peta)
  }
  const tulisan = () => (hal() < jumlah() - 1 ? (surat.tebak && !lama() && hal() === surat.adegan.length - 1 ? t('Tebak kelanjutannya') : t('Lanjut')) : lama() ? t('Lihat pelajaran') : diTebak() && pilihan() == null ? t('Pilih tebakanmu') : t('Segel kisah ini'))
  return (
    <Show when={siap()} fallback={<span class="loading loading-dots" />}>
      <Show when={!lama() && !props.hal}>
        <SuratBelajar judul={surat.judul} ket={t('{judul} · kisah {no} dari {jumlah}', { judul: perjalanan(id).judul, no, jumlah: daftar.length })} segel={surat.ar} mulai={() => setMulai(true)} kembali={() => pergi('/sirah')} />
      </Show>
      <Show when={mulai()}>
      <Show when={!tanya()} fallback={<div ref={(el) => requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }))} class="card bg-base-100"><div class="card-body p-4"><Ingat id={ingat()} lewati={keluar} lanjut={keluar} /></div></div>}>
      <div class="sirah-layar -mx-3 -mt-3" data-suasana={suasana()} style={{ '--z': bidik()[0], '--gx': bidik()[1] }} innerHTML={pemandangan(id, no, surat.gambar, surat.benda)} />
      <Show when={lembarBagian()} fallback={<article class="kertas surat sirah-surat relative -mx-3 -mt-5 space-y-4 px-4 pt-5" style={{ '--arah': arah() }} ref={(el) => { atas = el }}>
        <Show when={!tersegel()} fallback={
          <>
            <Tersegel surat={surat} id={id} baru={!lama()} />
            <AjakDaftar />
            <div class="sirah-navi"><button class="btn btn-primary flex-1" onClick={() => (ingat() ? setTanya(true) : keluar())}>{ingat() ? t('Lanjut') : titipan() ? t('Kembali ke kisahmu') : t('Kembali ke peta')}</button></div>
          </>
        }>
          <div><p class="font-bold opacity-70">{surat.nama}</p><h2 class="text-3xl text-primary">{surat.judul}</h2><Show when={keterangan()}><p class="mt-1 text-sm opacity-80" data-waktu>{keterangan().teks}</p></Show></div>
          <div class="sirah-garis" role="img" aria-label={t('Halaman {hal} dari {jumlah}', { hal: hal() + 1, jumlah: jumlah() })}><For each={Array.from({ length: jumlah() }, (_, i) => i)}>{(i) => <i class={i <= hal() ? 'ya' : ''} />}</For></div>
          <div class="min-h-56 space-y-4" aria-live="polite">
            <Show when={hal() === 0 && tebakLalu() != null && !diJawab()}>
              <div class="border-s-4 border-secondary ps-3 text-sm" data-tebakan-lalu><p class="opacity-80">{t('Kisah sebelumnya bertanya:')} {sebelum.tebak.tanya}</p><p class="mt-1">{t('Tebakanmu:')} <b>{sebelum.tebak.pilihan[tebakLalu()]}</b></p></div>
            </Show>
            <Show when={diTebak()} fallback={<Show when={surat.adegan[hal()]} keyed>{(a) => <Adegan a={a} kisah={surat.id} no={hal() + 1} buka={setOrang} bukaAyat={setLembar} />}</Show>}>
              <div class="grid gap-2">
                <h2 class="text-xl">{surat.tebak.tanya}</h2>
                <For each={surat.tebak.pilihan}>{(o, i) => (
                  <button type="button" class={`btn pilihan h-auto min-h-14 w-full justify-start text-start ${pilihan() === i() ? 'pilihan-aktif' : ''}`} aria-pressed={pilihan() === i()} onClick={() => simpanTebakan(surat.id, i())}>{o}</button>
                )}</For>
              </div>
            </Show>
            <Show when={!diTebak() && diJawab()}>
              <div class="border-s-4 border-secondary ps-3 text-sm" data-hasil-tebakan>
                <Show when={hal() === 0}><p class="mb-1 opacity-80">{t('Kisah sebelumnya bertanya:')} {sebelum.tebak.tanya}</p></Show>
                <b class="block text-base text-primary">{tepat() ? t('Tebakanmu tepat.') : t('Ternyata bukan itu.')}</b>
                <p>{t('Tebakanmu:')} {sebelum.tebak.pilihan[tebakLalu()]}</p>
                <Show when={!tepat()}><p class="mt-1 font-bold">{sebelum.tebak.jawab}</p></Show>
              </div>
            </Show>
          </div>
          <div class="sirah-navi flex-wrap">
            <Show when={titipan()}>{(x) => (
              <button type="button" class="btn btn-secondary w-full min-w-0" data-kembali-rujukan onClick={() => pergi(x().jalur)}><span class="truncate">↩ {t('Kembali ke “{judul}”', { judul: x().judul })}</span></button>
            )}</Show>
            <button class={`btn ${hal() ? '' : 'invisible'}`} onClick={() => pindah(hal() - 1)}>{t('Kembali')}</button>
            <button class="btn btn-primary flex-1" disabled={diTebak() && pilihan() == null} onClick={lanjut}>{tulisan()}</button>
          </div>
        </Show>
      </article>}>
        <LembarBagian i={tamat()} selesai={keadaan().selesai} catatan={keadaan().catatan} lanjut={() => pergi(peta)} />
      </Show>
      <Show when={orang()} keyed>{(o) => <KartuOrang orang={o} kisah={surat.id} rujuk={() => titipkan(`/sirah/${id}/${no}/${hal() + 1}`, surat.judul)} tutup={() => setOrang(null)} />}</Show>
      <Show when={lembar()} keyed>{(ayat) => <LembarAyat ayat={ayat} asal={{ id, no, hal: hal() + 1 }} tutup={() => setLembar(null)} />}</Show>
      </Show>
      </Show>
    </Show>
  )
}
