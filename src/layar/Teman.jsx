// Teman: sepekan hari belajar bersama lingkaran dan yang saling mengikuti, surat berkalimat siap pakai, dan Cari teman.
import { createEffect, createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { lokal, t } from '../bahasa/index.js'
import { bagianJalur, pergi } from '../rute.js'
import { BARIS_SURAT, DOA_TEMAN, ISI_LINGKAR, PANJANG_SURAT } from '../lib/teman.js'
import { teman, ubahTeman } from '../lib/temanData.js'
import { pekan } from '../lib/waktu.js'

const Segel = () => <span class="sirah-segel sirah-segel-kecil" lang="ar" aria-hidden="true">سلام</span>
const namaHari = (d) => new Intl.DateTimeFormat(lokal, { timeZone: 'UTC', weekday: 'narrow' }).format(new Date(`${d}T00:00:00Z`))

/** Jalankan satu tindakan ke server; galatnya ditampilkan di tempat. */
function pakaiTindakan() {
  const [galat, setGalat] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  let jalan = false
  const lakukan = async (f) => {
    if (jalan) return false
    jalan = true; setSibuk(true); setGalat(null)
    try { await f(); return true } catch (e) { setGalat(e.message); return false } finally { jalan = false; setSibuk(false) }
  }
  const Galat = () => <Show when={galat()}><p class="alert alert-error text-sm" role="alert">{galat()}</p></Show>
  return { lakukan, sibuk, Galat }
}

/** Tombol yang meminta satu ketukan lagi sebelum berjalan. */
function Yakin(props) {
  const [tanya, setTanya] = createSignal(false)
  return (
    <button type="button" class={`btn btn-sm ${tanya() ? 'btn-error' : props.class ?? 'btn-ghost'}`} onClick={() => { if (!tanya()) return setTanya(true); setTanya(false); props.lanjut() }}>
      {tanya() ? props.ulang ?? t('Ketuk lagi untuk memastikan') : props.children}
    </button>
  )
}

const kunciTanya = () => `nafahat-teman-tanya-${saya().id}`
const catatTanya = () => { try { localStorage.setItem(kunciTanya(), String(Date.now())) } catch { /* penyimpanan ditutup */ } }
const waktunyaTanya = () => { try { return Date.now() - Number(localStorage.getItem(kunciTanya()) ?? 0) > 30 * 86400000 } catch { return false } }
const ujiNiat = () => t('Bersama orang saleh membuatmu bersemangat? Bayangkan amal yang sama saat mereka tidak bisa melihatnya. Kalau kamu tetap bersemangat, itu karena Allah.')

/** Yang dilihat dan tidak dilihat teman, sebelum membuat atau bergabung ke lingkaran. */
function Janji() {
  return (
    <ul class="space-y-2 text-sm">
      <li>✓ {t('Temanmu melihat nama depanmu dan hari apa saja kamu belajar pekan ini.')}</li>
      <li>✕ {t('Tidak pernah: apa yang kamu pelajari, berapa banyak, pekan-pekan lalu, atau doamu.')}</li>
      <li>✉︎ {t('Surat berisi kalimat siap pakai, atau tulisan temanmu sendiri.')}</li>
      <li>☾ {t('Kamu bisa menyembunyikan harimu dan tetap berteman.')}</li>
    </ul>
  )
}

/** Untuk yang belum masuk. */
function BelumMasuk(props) {
  return (
    <div class="card bg-base-100"><div class="card-body gap-4 p-5">
      <h2 class="text-2xl text-primary">{props.judul}</h2>
      <Janji />
      <button class="btn btn-primary w-full" onClick={() => pergi(props.masuk)}>{t('Masuk untuk berteman')}</button>
    </div></div>
  )
}

/** Surat yang datang: amplop, lalu kalimatnya. Dihapus di server begitu dibuka. */
function BacaSurat(props) {
  const [buka, setBuka] = createSignal(false)
  const [doa, setDoa] = createSignal(null)
  const bukaSurat = () => { setBuka(true); api(`/api/teman/surat/${props.surat.id}/buka`, { method: 'POST' }).catch(() => {}) }
  return (
    <div class={`surat-belajar ${buka() ? 'terbuka' : ''}`} role="dialog" aria-modal="true" aria-label={t('Surat dari {nama}', { nama: props.surat.nama })} data-baca-surat>
      <div class="muka">
        <p class="font-extrabold">{t('Surat untukmu')}</p>
        <h2 class="text-3xl">{t('Dari {nama}', { nama: props.surat.nama })}</h2>
        <div class="amplop-surat" aria-hidden="true"><div class="isi" /><div class="depan" /><div class="tutup" /><span class="sirah-segel" lang="ar">سلام</span></div>
        <div class="bawah-surat">
          <div class="sebelum" inert={buka()}>
            <button type="button" class="btn btn-primary mt-6 w-full" onClick={bukaSurat}>{t('Buka suratnya')}</button>
            <button type="button" class="btn btn-ghost" onClick={() => props.tutup(false)}>{t('Nanti saja')}</button>
          </div>
          <Show when={buka()}>
            <div class="doa kertas">
              <p class={`font-bold break-words whitespace-pre-line text-primary ${props.surat.teks ? 'text-xl' : 'text-2xl'}`} data-isi-surat>{props.surat.teks ?? BARIS_SURAT[props.surat.baris]?.()}</p>
              <button type="button" class="btn btn-primary mt-4 w-full" onClick={() => { props.tutup(true); pergi('/sirah') }}>{t('Lanjut belajar')}</button>
              <button type="button" class="btn w-full" onClick={() => { props.tutup(true); pergi(`/teman/tulis/${props.surat.dari}`) }}>{t('Balas')}</button>
              <Show when={doa()} fallback={<button type="button" class="btn btn-ghost" onClick={() => setDoa(DOA_TEMAN[Math.floor(Math.random() * DOA_TEMAN.length)])}>🤲 {t('Doakan {nama}', { nama: props.surat.nama })}</button>}>{(d) => <Doa doa={d()} />}</Show>
              <button type="button" class="btn btn-ghost" onClick={() => props.tutup(true)}>{t('Tutup')}</button>
            </div>
          </Show>
        </div>
      </div>
    </div>
  )
}

function Doa(props) {
  return (
    <div class="space-y-2 text-center" data-doa-teman>
      <p class="arab-quran text-2xl leading-loose text-primary" lang="ar">{props.doa.arab}</p>
      <p>{props.doa.arti()}</p>
      <p class="text-sm opacity-70">{props.doa.sumber()} · {t('Tidak disimpan, dan temanmu tidak diberi tahu.')}</p>
    </div>
  )
}

/** Titik sepekan. Nama berurutan abjad; tanpa jumlah, runtun, atau peringkat. */
function Sepekan() {
  const hari = () => pekan(teman().senin)
  const kolom = 'grid-template-columns:minmax(0,1fr) repeat(7,1.55rem)'
  return (
    <div class="card bg-base-100" data-sepekan><div class="card-body gap-0 p-4">
      <h2 class="text-xl text-primary">{t('Pekan ini')}</h2>
      <div class="mt-2 grid gap-1 text-center text-xs font-bold opacity-70" style={kolom} aria-hidden="true"><span /><For each={hari()}>{(d) => <span>{namaHari(d)}</span>}</For></div>
      <ul>
        <For each={teman().teman}>{(x) => (
          <li class="grid min-h-11 items-center gap-1 py-1" style={kolom} data-teman={x.id}>
            <Show when={!x.saya} fallback={<b class="truncate">{t('{nama} (kamu)', { nama: x.nama })}</b>}>
              <button type="button" class="link link-hover truncate text-start font-bold" onClick={() => pergi(`/teman/tulis/${x.id}`)} aria-label={t('Tulis surat untuk {nama}', { nama: x.nama })}>{x.nama} ✎</button>
            </Show>
            <Show when={x.hari} fallback={<span class="col-span-7 text-center text-sm opacity-60">{t('harinya disembunyikan')}</span>}>
              <For each={hari()}>{(d) => {
                const ya = () => x.hari.includes(d)
                return <span class={`mx-auto block size-5 rounded-full ${ya() ? 'bg-success' : 'border-2 border-base-300'}`} role="img" aria-label={`${x.nama}, ${namaHari(d)}: ${ya() ? t('belajar') : t('belum belajar')}`} />
              }}</For>
            </Show>
          </li>
        )}</For>
      </ul>
      <p class="mt-1 text-xs opacity-70">{t('Titik berarti belajar hari itu, sebentar atau lama. Pekan baru mulai setiap Senin.')}</p>
    </div></div>
  )
}

/** Satu orang yang belum saling mengikuti, atau pilihan lain tentang orang: blokir dan lapor. */
function Orang(props) {
  const [lain, setLain] = createSignal(false)
  return (
    <div class="card bg-base-100" data-orang={props.id}><div class="card-body gap-2 p-3">
      <div class="flex items-center gap-3">
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-lg font-black" aria-hidden="true">{props.nama[0]}</span>
        <div class="min-w-0 flex-1"><b class="block truncate">{props.nama}</b><Show when={props.ket}><span class="text-sm opacity-70">{props.ket}</span></Show></div>
        {props.children}
        <button type="button" class="btn btn-ghost btn-circle btn-sm" aria-label={t('Pilihan untuk {nama}', { nama: props.nama })} aria-expanded={String(lain())} onClick={() => setLain(!lain())}>⋯</button>
      </div>
      <Show when={lain()}>
        <div class="flex flex-wrap justify-end gap-2">
          <Yakin lanjut={() => props.blokir(false)}>{t('Blokir')}</Yakin>
          <Yakin lanjut={() => props.blokir(true)}>{t('Blokir dan laporkan')}</Yakin>
        </div>
      </Show>
    </div></div>
  )
}
const blokir = (id, lapor) => ubahTeman(`/blokir/${id}`, { method: 'PUT', body: { lapor } })
const ikuti = (id, ya = true) => ubahTeman(`/ikuti/${id}`, { method: ya ? 'PUT' : 'DELETE' })

const tautanUndangan = (kode) => `${location.origin}/#/teman/gabung/${kode}`
function Undang(props) {
  const [disalin, setDisalin] = createSignal(false)
  const bagikan = async () => {
    const url = tautanUndangan(props.kode)
    try {
      if (navigator.share) await navigator.share({ text: t('Belajar bareng aku di Nafahat, yuk.'), url })
      else { await navigator.clipboard.writeText(url); setDisalin(true) }
    } catch { /* dibatalkan, atau papan klip ditutup: tautannya tetap bisa disalin dari layar */ }
  }
  return (
    <div class="space-y-1">
      <button type="button" class="btn w-full" onClick={bagikan}>{disalin() ? t('Tautan tersalin ✓') : t('Undang lewat tautan')}</button>
      <p class="break-all text-center text-xs opacity-60 select-all" data-tautan-undangan>{tautanUndangan(props.kode)}</p>
    </div>
  )
}

/** Membuat lingkaran atau bergabung: dua tombol, dengan atau tanpa memperlihatkan hari. */
function Setuju(props) {
  return (
    <>
      <Janji />
      <p class="rounded-box bg-base-200 p-3 text-sm">{ujiNiat()}</p>
      <button class="btn btn-primary w-full" disabled={props.sibuk} onClick={() => props.lanjut(false)}>{props.tombol}</button>
      <button class="btn btn-ghost btn-sm" disabled={props.sibuk} onClick={() => props.lanjut(true)}>{t('Lanjut tanpa memperlihatkan hariku')}</button>
    </>
  )
}

function Gabung(props) {
  const [info, setInfo] = createSignal(null)
  const a = pakaiTindakan()
  onSettled(() => { a.lakukan(async () => setInfo(await api('/api/teman/undangan', { method: 'POST', body: { kode: props.kode } }))) })
  const gabung = (sembunyi) => a.lakukan(async () => { await ubahTeman('/gabung', { method: 'POST', body: { kode: props.kode, sembunyi } }); catatTanya(); pergi('/teman') })
  return (
    <div class="space-y-3">
      <a.Galat />
      <Show when={info()}>{(i) => (
        <div class="card bg-base-100" data-undangan><div class="card-body gap-4 p-5">
          <h2 class="text-2xl text-primary">{t('Undangan ke lingkaran')}</h2>
          <p>{t('Di dalamnya: {nama}.', { nama: i().anggota.join(', ') })}</p>
          <Show when={!i().sudah && !i().penuh} fallback={<p class="font-bold">{i().sudah === 'ini' ? t('Kamu sudah ada di lingkaran ini.') : i().sudah ? t('Kamu sudah ada di lingkaran lain. Keluar dulu untuk bergabung ke sini.') : t('Lingkaran ini sudah penuh.')}</p>}>
            <Setuju tombol={t('Gabung')} sibuk={a.sibuk()} lanjut={gabung} />
          </Show>
        </div></div>
      )}</Show>
      <button class="btn btn-ghost w-full" onClick={() => pergi('/teman')}>{t('Ke halaman Teman')}</button>
    </div>
  )
}

function Utama() {
  const a = pakaiTindakan()
  const [dibaca, setDibaca] = createSignal(null)
  const [tanya, setTanya] = createSignal(waktunyaTanya())
  onSettled(() => { a.lakukan(() => ubahTeman()) })
  const d = teman
  const ubah = (f) => a.lakukan(f)
  const sendiri = () => d().teman.length < 2
  const aku = () => d().teman.find((x) => x.saya)
  const giliran = () => d().teman.find((x) => x.id === d().giliran)
  const minta = () => d().teman.filter((x) => x.minta && !x.saya)
  const tutupSurat = (dibukaSudah) => { setDibaca(null); if (dibukaSudah) ubah(() => ubahTeman()) }
  const buat = (sembunyi) => ubah(async () => { await ubahTeman('/lingkar', { method: 'POST', body: { sembunyi } }); catatTanya(); setTanya(false) })
  const tutupTanya = () => { catatTanya(); setTanya(false) }
  const sembunyikan = (sembunyi) => ubah(() => ubahTeman('/saya', { method: 'PUT', body: { sembunyi } }))
  return (
    <div class="space-y-3">
      <a.Galat />
      <Show when={d()} fallback={<Show when={!a.sibuk()} fallback={<div class="p-8 text-center"><span class="loading loading-dots" /></div>}><button class="btn w-full" onClick={() => ubah(() => ubahTeman())}>{t('Coba lagi')}</button></Show>}>
        <For each={d().surat}>{(s) => (
          <div class="card bg-base-100" data-surat><div class="card-body flex-row items-center gap-3 p-4">
            <Segel />
            <div class="min-w-0 flex-1"><b class="block">{t('Surat dari {nama}', { nama: s.nama })}</b><span class="text-sm opacity-70">{t('Masih tersegel')}</span></div>
            <button class="btn btn-primary btn-sm" onClick={() => setDibaca(s)}>{t('Buka')}</button>
          </div></div>
        )}</For>

        <For each={d().pengikut}>{(x) => (
          <Orang id={x.id} nama={x.nama} ket={t('Mengikutimu')} blokir={(lapor) => ubah(() => blokir(x.id, lapor))}>
            <Show when={d().profil.jelajah} fallback={<button class="btn btn-sm" onClick={() => pergi('/teman/jelajah')}>{t('Lihat')}</button>}>
              <button class="btn btn-primary btn-sm" onClick={() => ubah(() => ikuti(x.id))}>{t('Ikuti balik')}</button>
            </Show>
          </Orang>
        )}</For>

        <For each={minta()}>{(x) => (
          <button class="card w-full bg-base-100 text-start" onClick={() => pergi(`/teman/tulis/${x.id}`)}><div class="card-body flex-row items-center gap-3 p-4">
            <Segel /><b class="flex-1">{t('{nama} ingin sekali dikirimi surat', { nama: x.nama })}</b><span class="text-2xl opacity-70" aria-hidden="true">›</span>
          </div></button>
        )}</For>

        <Show when={!d().lingkar && sendiri()} fallback={
          <>
            <Sepekan />
            <Show when={giliran()}>{(x) => <button class="btn btn-primary w-full" onClick={() => pergi(`/teman/tulis/${x().id}`)}>{t('Tulis surat untuk {nama}', { nama: x().nama })}</button>}</Show>
          </>
        }>
          <div class="card bg-base-100" data-ajak-lingkaran><div class="card-body gap-4 p-5">
            <h2 class="text-2xl text-primary">{t('Belajar bersama teman')}</h2>
            <p>{t('Buat lingkaran kecil, 2 sampai {n} orang, lalu kirim tautannya ke temanmu. Saling kirim surat dan doa.', { n: ISI_LINGKAR })}</p>
            <Setuju tombol={t('Buat lingkaran')} sibuk={a.sibuk()} lanjut={buat} />
          </div></div>
        </Show>

        <button class="btn w-full" onClick={() => pergi('/teman/jelajah')}>{t('Cari teman baru')}</button>

        <Show when={d().lingkar}>{(l) => (
          <Show when={l().jumlah < ISI_LINGKAR}><Undang kode={l().kode} /></Show>
        )}</Show>
        <Show when={!d().lingkar && !sendiri()}>
          <button class="btn w-full" disabled={a.sibuk()} onClick={() => buat(aku().sembunyi)}>{t('Buat lingkaran dengan tautan undangan')}</button>
        </Show>

        <Show when={d().lingkar || !sendiri()}>
          <Show when={tanya() && !d().profil.sembunyi}>
            <div class="card bg-base-200" data-tanya-niat><div class="card-body gap-2 p-4">
              <p class="text-sm">{ujiNiat()}</p>
              <div class="flex gap-2"><button class="btn btn-sm" onClick={() => { tutupTanya(); sembunyikan(true) }}>{t('Sembunyikan hariku')}</button><button class="btn btn-ghost btn-sm" onClick={tutupTanya}>{t('Tutup')}</button></div>
            </div></div>
          </Show>
          <div class="flex flex-wrap justify-center gap-2">
            <button class="btn btn-ghost btn-sm" onClick={() => ubah(() => ubahTeman('/saya', { method: 'PUT', body: { minta: !aku().minta } }))}>{aku().minta ? t('Batal minta surat') : t('Aku ingin disurati')}</button>
            <button class="btn btn-ghost btn-sm" onClick={() => sembunyikan(!d().profil.sembunyi)}>{d().profil.sembunyi ? t('Perlihatkan hariku') : t('Sembunyikan hariku')}</button>
          </div>
        </Show>
        <Show when={aku()?.minta}><p class="text-center text-sm opacity-70" role="status">{t('Temanmu sekarang tahu. Alasannya tidak ikut terkirim.')}</p></Show>

        <Show when={d().lingkar || !sendiri() || d().menunggu.length || d().diblokir.length}>
          <details class="collapse-arrow collapse bg-base-100" data-atur-teman>
            <summary class="collapse-title font-bold">{t('Atur teman')}</summary>
            <div class="collapse-content space-y-2">
              <For each={d().teman.filter((x) => !x.saya)}>{(x) => (
                <Orang id={x.id} nama={x.nama} ket={x.diLingkar ? t('Di lingkaranmu') : t('Saling mengikuti')} blokir={(lapor) => ubah(() => blokir(x.id, lapor))}>
                  <Show when={x.diikuti}><Yakin lanjut={() => ubah(() => ikuti(x.id, false))}>{t('Berhenti ikuti')}</Yakin></Show>
                  <Show when={x.diLingkar && d().lingkar?.pembuat}><Yakin lanjut={() => ubah(() => ubahTeman(`/lingkar/${x.id}`, { method: 'DELETE' }))}>{t('Keluarkan')}</Yakin></Show>
                </Orang>
              )}</For>
              <For each={d().menunggu}>{(x) => (
                <Orang id={x.id} nama={x.nama} ket={t('Kamu ikuti, belum mengikutimu')} blokir={(lapor) => ubah(() => blokir(x.id, lapor))}>
                  <button class="btn btn-ghost btn-sm" onClick={() => ubah(() => ikuti(x.id, false))}>{t('Berhenti ikuti')}</button>
                </Orang>
              )}</For>
              <For each={d().diblokir}>{(x) => (
                <div class="flex items-center justify-between gap-2"><span>{t('{nama} (diblokir)', { nama: x.nama })}</span><button class="btn btn-ghost btn-sm" onClick={() => ubah(() => ubahTeman(`/blokir/${x.id}`, { method: 'DELETE' }))}>{t('Buka blokir')}</button></div>
              )}</For>
              <Show when={d().lingkar}><Yakin class="btn-ghost w-full" lanjut={() => ubah(() => ubahTeman('/lingkar', { method: 'DELETE' }))}>{t('Keluar dari lingkaran')}</Yakin></Show>
            </div>
          </details>
        </Show>
      </Show>
      <Show when={dibaca()}>{(s) => <BacaSurat surat={s()} tutup={tutupSurat} />}</Show>
    </div>
  )
}

/** Halaman Teman (tab-like): /teman, /teman/gabung/<kode>. Akhiran /masuk menampilkan layar masuk bila belum masuk. */
export default function Teman() {
  const kode = () => (bagianJalur()[1] === 'gabung' ? bagianJalur()[2] : null)
  return (
    <Show when={saya()} fallback={<BelumMasuk judul={kode() ? t('Undangan ke lingkaran') : t('Belajar bersama teman')} masuk={kode() ? `/teman/gabung/${kode()}/masuk` : '/teman/masuk'} />}>
      <Show when={kode()} keyed fallback={<Utama />}>{(k) => <Gabung kode={k} />}</Show>
    </Show>
  )
}

/** Lembar /teman/tulis/<id>. */
export function TulisSurat(props) {
  const a = pakaiTindakan()
  const [baris, setBaris] = createSignal('mudah')
  // Kalimat siap pakai adalah jalan utama; menulis sendiri hanya pilihan kecil di bawahnya.
  const [sendiri, setSendiri] = createSignal(false)
  const [teks, setTeks] = createSignal('')
  const [terkirim, setTerkirim] = createSignal(false)
  const [doa, setDoa] = createSignal(null)
  onSettled(() => { a.lakukan(() => ubahTeman()) })
  const untuk = () => teman()?.teman.find((x) => x.id === props.id && !x.saya)
  // Bukan (lagi) teman: kembali ke halaman Teman.
  createEffect(() => !!teman() && !untuk(), (asing) => { if (asing) pergi('/teman') })
  const kirim = () => a.lakukan(async () => { await ubahTeman('/surat', { method: 'POST', body: { untuk: props.id, ...(sendiri() ? { teks: teks() } : { baris: baris() }) } }); setTerkirim(true) })
  return (
    <Show when={untuk()}>{(x) => (
      <div class="space-y-3">
        <a.Galat />
        <Show when={!terkirim()} fallback={
          <div class="space-y-4 py-10 text-center" role="status" data-terkirim>
            <div class="flex justify-center"><span class="sirah-segel" lang="ar" aria-hidden="true">سلام</span></div>
            <h2 class="text-2xl text-primary">{t('Suratmu sampai ke {nama}', { nama: x().nama })}</h2>
            <p class="text-sm opacity-70">{t('Terlihat saat temanmu membuka aplikasinya.')}</p>
            <button class="btn btn-primary w-full" onClick={() => pergi('/teman')}>{t('Selesai')}</button>
          </div>
        }>
          <h2 class="text-2xl text-primary">{t('Surat untuk {nama}', { nama: x().nama })}</h2>
          <Show when={sendiri()} fallback={
            <div class="space-y-2" role="radiogroup" aria-label={t('Pilih kalimatnya')}>
              <For each={Object.entries(BARIS_SURAT)}>{([k, isi]) => (
                <button type="button" role="radio" aria-checked={String(baris() === k)} class={`pilihan block w-full rounded-box p-3 text-start ${baris() === k ? 'pilihan-aktif' : ''}`} onClick={() => setBaris(k)}>{isi()}</button>
              )}</For>
            </div>
          }>
            <div class="space-y-1">
              <textarea class="textarea h-40 w-full text-lg" maxlength={PANJANG_SURAT} aria-label={t('Tulisanmu')} value={teks()} onInput={(e) => setTeks(e.currentTarget.value)} />
              <p class="text-end text-xs opacity-70">{teks().length} / {PANJANG_SURAT}</p>
            </div>
          </Show>
          <button class="btn btn-primary btn-lg w-full" disabled={a.sibuk() || (sendiri() && !teks().trim())} onClick={kirim}>{t('Segel dan kirim')}</button>
          <button type="button" class="btn btn-link btn-sm mx-auto flex font-normal opacity-70" data-ganti-tulisan onClick={() => setSendiri(!sendiri())}>{sendiri() ? t('Kembali ke kalimat siap pakai') : t('Tulis sendiri')}</button>
        </Show>
        <Show when={doa()} fallback={<button class="btn btn-ghost w-full" onClick={() => setDoa(DOA_TEMAN[Math.floor(Math.random() * DOA_TEMAN.length)])}>🤲 {t('Doakan {nama}', { nama: x().nama })}</button>}>{(d) => <Doa doa={d()} />}</Show>
        <p class="text-center text-xs opacity-60">{t('Kalimat surat dan pilihan doanya belum diperiksa ustadz.')}</p>
      </div>
    )}</Show>
  )
}
