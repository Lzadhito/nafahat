// Teman: satu halaman berisi pencarian, surat, siapa yang belajar, dan orang lain yang juga belajar.
import { createEffect, createSignal, For, onSettled, Show } from 'solid-js'
import { api, saya } from '../api.js'
import { lokal, t } from '../bahasa/index.js'
import { bagianJalur, pergi } from '../rute.js'
import { BARIS_SURAT, DOA_TEMAN, PANJANG_SURAT } from '../lib/teman.js'
import { teman, ubahTeman } from '../lib/temanData.js'
import { tambahHari } from '../lib/waktu.js'

const Segel = () => <span class="sirah-segel sirah-segel-kecil" lang="ar" aria-hidden="true">سلام</span>
const namaHari = (d) => new Intl.DateTimeFormat(lokal, { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${d}T00:00:00Z`))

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

/** Untuk yang belum masuk. */
function BelumMasuk(props) {
  return (
    <div class="card bg-base-100"><div class="card-body gap-4 p-5">
      <h2 class="text-2xl text-primary">{props.judul}</h2>
      <p>{t('Lihat siapa yang juga belajar, dan saling berkirim surat.')}</p>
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

const Kartu = (props) => (
  <div class="card bg-base-100" data-bagian={props.bagian}><div class="card-body gap-0 p-4">
    <Show when={props.judul}><h2 class="mb-1 text-xl text-primary">{props.judul}</h2></Show>
    <ul>{props.children}</ul>
  </div></div>
)

/** Satu orang: tombol utamanya di kanan, pilihan lain (blokir, lapor) di balik ⋯. */
function Orang(props) {
  const [lain, setLain] = createSignal(false)
  return (
    <li class="py-2" data-orang={props.id}>
      <div class="flex items-center gap-2">
        <span class="mr-1 grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-lg font-black" aria-hidden="true">{props.nama[0]}</span>
        <div class="min-w-0 flex-1"><b class="block truncate">{props.nama}</b><Show when={props.ket}><span class="block text-sm opacity-70">{props.ket}</span></Show></div>
        {props.children}
        <button type="button" class="btn btn-ghost btn-circle btn-xs" aria-label={t('Pilihan untuk {nama}', { nama: props.nama })} aria-expanded={String(lain())} onClick={() => setLain(!lain())}>⋯</button>
      </div>
      <Show when={lain()}>
        <div class="mt-2 flex flex-wrap justify-end gap-2">
          {props.lain}
          <Yakin lanjut={() => props.blokir(false)}>{t('Blokir')}</Yakin>
          <Yakin lanjut={() => props.blokir(true)}>{t('Blokir dan laporkan')}</Yakin>
        </div>
      </Show>
    </li>
  )
}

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

function Gabung(props) {
  const [info, setInfo] = createSignal(null)
  const a = pakaiTindakan()
  onSettled(() => { a.lakukan(async () => setInfo(await api('/api/teman/undangan', { method: 'POST', body: { kode: props.kode } }))) })
  const gabung = () => a.lakukan(async () => { await ubahTeman('/gabung', { method: 'POST', body: { kode: props.kode } }); pergi('/teman') })
  return (
    <div class="space-y-3">
      <a.Galat />
      <Show when={info()}>{(i) => (
        <div class="card bg-base-100" data-undangan><div class="card-body gap-4 p-5">
          <h2 class="text-2xl text-primary">{t('Undangan dari {nama}', { nama: i().nama })}</h2>
          <Show when={!i().sudah && !i().sendiri} fallback={<p class="font-bold">{i().sendiri ? t('Ini tautanmu sendiri. Kirimkan ke temanmu.') : t('Kalian sudah berteman.')}</p>}>
            <p>{t('Sekali ketuk, kalian saling mengikuti: bisa melihat hari belajar satu sama lain dan berkirim surat.')}</p>
            <button class="btn btn-primary w-full" disabled={a.sibuk()} onClick={gabung}>{t('Berteman')}</button>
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
  const [kata, setKata] = createSignal('')
  const [daftar, setDaftar] = createSignal(null)
  let urut = 0, jeda
  const muatDaftar = async () => {
    const n = ++urut, dicari = kata()
    const r = await api(`/api/teman/jelajah?q=${encodeURIComponent(dicari)}`)
    if (n === urut) setDaftar({ kata: dicari, orang: r.orang })
  }
  const muat = async () => { await ubahTeman(); await muatDaftar() }
  onSettled(() => { a.lakukan(muat); return () => clearTimeout(jeda) })
  // Pemberitahuan dijawab selagi halaman ini terbuka: daftarnya baru sekarang boleh dilihat.
  createEffect(() => teman()?.profil.tahu, (tahu, dulu) => { if (tahu && dulu === false) muatDaftar().catch(() => {}) })
  const ketik = (v) => { setKata(v); clearTimeout(jeda); jeda = setTimeout(() => muatDaftar().catch(() => {}), 300) }
  const d = teman
  const ubah = (path, init) => a.lakukan(async () => { await ubahTeman(path, init); await muatDaftar() })
  const ikuti = (id, ya = true) => ubah(`/ikuti/${id}`, { method: ya ? 'PUT' : 'DELETE' })
  const blokir = (id, lapor) => ubah(`/blokir/${id}`, { method: 'PUT', body: { lapor } })
  const tulis = (id) => pergi(`/teman/tulis/${id}`)
  const tutupSurat = (dibukaSudah) => { setDibaca(null); if (dibukaSudah) ubah('') }

  const cari = () => kata().trim() !== ''
  const ada = (id) => d().teman.some((x) => x.id === id)
  // Tanpa kata cari: yang belum berteman. Yang mengikutimu sudah punya kartu sendiri di atas.
  const saran = () => (daftar()?.orang ?? []).filter((x) => !ada(x.id) && !x.mengikuti)
  const kelompok = () => {
    const ini = d().hariIni, kemarin = tambahHari(ini, -1)
    const belajar = d().teman.filter((x) => x.terakhir).toSorted((p, q) => q.terakhir.localeCompare(p.terakhir))
    return [
      { k: 'ini', judul: t('Hari ini'), orang: belajar.filter((x) => x.terakhir >= ini), ket: () => t('Belajar hari ini') },
      { k: 'kemarin', judul: t('Kemarin'), orang: belajar.filter((x) => x.terakhir === kemarin), ket: () => t('Belajar kemarin') },
      { k: 'lalu', judul: t('Sepekan ini'), orang: belajar.filter((x) => x.terakhir < kemarin), ket: (x) => t('Belajar hari {hari}', { hari: namaHari(x.terakhir) }) },
    ].filter((g) => g.orang.length)
  }
  const Tulis = (props) => <button type="button" class="btn btn-sm" aria-label={t('Tulis surat untuk {nama}', { nama: props.x.nama })} onClick={() => tulis(props.x.id)}>✉︎ {t('Tulis')}</button>
  const Berhenti = (props) => <Yakin lanjut={() => ikuti(props.id, false)}>{t('Berhenti ikuti')}</Yakin>
  const Calon = (props) => {
    const x = () => props.x
    const teman = () => ada(x().id)
    return (
      <Orang id={x().id} nama={x().nama} blokir={(lapor) => blokir(x().id, lapor)}
        ket={teman() ? t('Saling mengikuti') : x().mengikuti ? t('Mengikutimu') : x().lewat ? t('Teman {nama}', { nama: x().lewat }) : null}>
        <Show when={!teman()} fallback={<Tulis x={x()} />}>
          <button type="button" class={`btn btn-sm ${x().diikuti ? '' : 'btn-primary'}`} aria-pressed={String(x().diikuti)} onClick={() => ikuti(x().id, !x().diikuti)}>
            {x().diikuti ? t('Diikuti ✓') : x().mengikuti ? t('Ikuti balik') : t('Ikuti')}
          </button>
        </Show>
      </Orang>
    )
  }

  return (
    <div class="space-y-3">
      <a.Galat />
      <Show when={d()} fallback={<Show when={!a.sibuk()} fallback={<div class="p-8 text-center"><span class="loading loading-dots" /></div>}><button class="btn w-full" onClick={() => a.lakukan(muat)}>{t('Coba lagi')}</button></Show>}>
        <Show when={d().profil.cari} fallback={
          <div class="card bg-base-200" data-tersembunyi><div class="card-body gap-2 p-4">
            <p class="text-sm">{t('Kamu disembunyikan, jadi daftar orang lain juga tidak tampil. Kamu tetap bisa berteman lewat tautan.')}</p>
            <button class="btn btn-sm self-start" onClick={() => pergi('/akun')}>{t('Ubah di Akun')}</button>
          </div></div>
        }>
          <input type="search" class="input w-full rounded-full bg-base-100" placeholder={t('Cari nama depan')} aria-label={t('Cari nama depan')} value={kata()} onInput={(e) => ketik(e.currentTarget.value)} />
        </Show>

        <Show when={!cari()} fallback={
          <Show when={daftar()?.kata === kata()} fallback={<div class="p-4 text-center"><span class="loading loading-dots" /></div>}>
            <Show when={daftar().orang.length} fallback={<p class="p-4 text-center opacity-70">{t('Tidak ada nama itu.')}</p>}>
              <Kartu bagian="hasil"><For each={daftar().orang}>{(x) => <Calon x={x} />}</For></Kartu>
            </Show>
          </Show>
        }>
          <For each={d().surat}>{(s) => (
            <div class="card bg-base-100" data-surat><div class="card-body flex-row items-center gap-3 p-4">
              <Segel />
              <div class="min-w-0 flex-1"><b class="block">{t('Surat dari {nama}', { nama: s.nama })}</b><span class="text-sm opacity-70">{t('Masih tersegel')}</span></div>
              <button class="btn btn-primary btn-sm" onClick={() => setDibaca(s)}>{t('Buka')}</button>
            </div></div>
          )}</For>

          <For each={d().pengikut}>{(x) => (
            <Kartu bagian="pengikut">
              <Orang id={x.id} nama={x.nama} ket={t('Mengikutimu')} blokir={(lapor) => blokir(x.id, lapor)}>
                <button class="btn btn-primary btn-sm" onClick={() => ikuti(x.id)}>{t('Ikuti balik')}</button>
              </Orang>
            </Kartu>
          )}</For>

          <For each={d().teman.filter((x) => x.minta)}>{(x) => (
            <button class="card w-full bg-base-100 text-start" onClick={() => tulis(x.id)}><div class="card-body flex-row items-center gap-3 p-4">
              <Segel /><b class="flex-1">{t('{nama} ingin sekali dikirimi surat', { nama: x.nama })}</b><span class="text-2xl opacity-70" aria-hidden="true">›</span>
            </div></button>
          )}</For>

          <For each={kelompok()} keyed={false}>{(g) => (
            <Kartu bagian={g().k} judul={g().judul}>
              <For each={g().orang}>{(x) => (
                <Orang id={x.id} nama={x.nama} ket={g().ket(x)} blokir={(lapor) => blokir(x.id, lapor)} lain={<Berhenti id={x.id} />}><Tulis x={x} /></Orang>
              )}</For>
            </Kartu>
          )}</For>

          <Show when={saran().length}>
            <Kartu bagian="saran" judul={t('Yang juga belajar')}><For each={saran()}>{(x) => <Calon x={x} />}</For></Kartu>
          </Show>

          <Undang kode={d().kode} />

          <Show when={d().teman.length || d().menunggu.length || d().diblokir.length}>
            <details class="collapse-arrow collapse bg-base-100" data-atur-teman>
              <summary class="collapse-title font-bold">{t('Semua teman')}</summary>
              <div class="collapse-content">
                <ul>
                  <For each={d().teman}>{(x) => (
                    <Orang id={x.id} nama={x.nama} blokir={(lapor) => blokir(x.id, lapor)} lain={<Berhenti id={x.id} />}><Tulis x={x} /></Orang>
                  )}</For>
                  <For each={d().menunggu}>{(x) => (
                    <Orang id={x.id} nama={x.nama} ket={t('Kamu ikuti, belum mengikutimu')} blokir={(lapor) => blokir(x.id, lapor)}>
                      <button class="btn btn-ghost btn-sm" onClick={() => ikuti(x.id, false)}>{t('Berhenti ikuti')}</button>
                    </Orang>
                  )}</For>
                </ul>
                <For each={d().diblokir}>{(x) => (
                  <div class="flex items-center justify-between gap-2"><span>{t('{nama} (diblokir)', { nama: x.nama })}</span><button class="btn btn-ghost btn-sm" onClick={() => ubah(`/blokir/${x.id}`, { method: 'DELETE' })}>{t('Buka blokir')}</button></div>
                )}</For>
                <Show when={d().teman.length}>
                  <button class="btn btn-ghost btn-sm mt-2 w-full" onClick={() => ubah('/saya', { method: 'PUT', body: { minta: !d().profil.minta } })}>{d().profil.minta ? t('Batal minta surat') : t('Aku ingin disurati')}</button>
                  <Show when={d().profil.minta}><p class="text-center text-sm opacity-70" role="status">{t('Temanmu sekarang tahu. Alasannya tidak ikut terkirim.')}</p></Show>
                </Show>
              </div>
            </details>
          </Show>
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
    <Show when={saya()} fallback={<BelumMasuk judul={kode() ? t('Undangan berteman') : t('Belajar bersama teman')} masuk={kode() ? `/teman/gabung/${kode()}/masuk` : '/teman/masuk'} />}>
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
  const untuk = () => teman()?.teman.find((x) => x.id === props.id)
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
