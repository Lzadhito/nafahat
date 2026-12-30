// "Memahami shalatku": jalan shalat, kata yang dibawa, dan membaca ayat tanpa terjemahan.
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js'
import KartuKata from '../komponen/KartuKata.jsx'
import { Arab } from '../komponen/AyatKata.jsx'
import Taburan from '../komponen/Taburan.jsx'
import { t } from '../bahasa/index.js'
import { saya } from '../api.js'
import { pergi } from '../rute.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { kunciKata } from '../lib/mufradat/kata.js'
import { keadaanBagian } from '../lib/mufradat/pelajaran.js'
import { satuanKata, satuanSurah } from '../lib/mufradat/urai.js'
import { kirimTertunda, muatRingkasan, muatSurah, ringkasan } from '../lib/mufradat/toko.js'
import { ayatSiap, BAGIAN_SHALAT, bacaShalat, idAyat, jatuhTempoKata, lupakanDariShalat, perluDiingat, pilihanBawaan, simpanShalat, susunArti, tandaiDariShalat } from '../lib/mufradat/shalat.js'

const angkaArab = (n) => n.toLocaleString('ar-EG')

export default function Shalat() {
  const milik = saya()?.id ?? ''
  const [catatan, setCatatan] = createSignal(bacaShalat(milik))
  const ubah = (x) => { const k = { ...catatan(), ...x }; simpanShalat(milik, k); setCatatan(k) }
  const [surah, setSurah] = createSignal(null) // [{ bagian, data }]; data null bila gagal dimuat
  const [galat, setGalat] = createSignal(null)
  const [kartu, setKartu] = createSignal(null)
  const [tantang, setTantang] = createSignal(null) // { bagian, data, ayat }
  const [tamat, setTamat] = createSignal(false)

  async function muat() {
    setGalat(null)
    await kirimTertunda()
    if (!(await muatRingkasan().catch(() => ringkasan()))) throw new Error(t('Data belajar belum bisa dimuat. Periksa sambungan, lalu coba lagi.'))
    const hasil = await Promise.allSettled(BAGIAN_SHALAT.map((b) => muatSurah(b.surah)))
    setSurah(BAGIAN_SHALAT.map((bagian, i) => ({ bagian, data: hasil[i].value ?? null })))
    if (hasil[0].status === 'rejected') setGalat(hasil[0].reason.message)
  }
  const mulai = () => muat().catch((e) => setGalat(e.message))
  onSettled(() => { lupakanDariShalat(); mulai() })

  const kata = () => ringkasan()?.kata ?? {}
  const hariIni = () => ringkasan()?.hari_ini
  const daftar = createMemo(() => (surah() && ringkasan() ? surah().map((s) => {
    if (!s.data) return { ...s, keadaan: null }
    const keadaan = keadaanBagian(s.data, s.bagian, kata())
    return { ...s, keadaan, jatuh: jatuhTempoKata(s.data, s.bagian.surah, kata(), hariIni()), siap: ayatSiap(s.data, keadaan, catatan().baca) }
  }) : []))
  const fatihah = () => daftar()[0]
  const lengkap = () => !!fatihah()?.data && fatihah().data.ayat.every((a) => catatan().baca.includes(idAyat(1, a.a)))
  const jumlahSegar = () => daftar().reduce((n, s) => n + (s.jatuh?.size ?? 0), 0)

  // Kata yang baru dipelajari dari sini ditawarkan untuk dibawa, sesudah benar-benar tersimpan.
  const tawaran = () => catatan().tawar?.filter((k) => k.kunci in kata()) ?? []
  const artiLain = () => daftar().flatMap((s) => (s.data ? satuanSurah(s.data).filter((x) => x.kunci in kata()).map((x) => x.arti) : []))
  const [jawabBawa, setJawabBawa] = createSignal(null)
  const bawa = () => catatan().bawa
  const ditanya = () => bawa() && bawa().tanggal < hariIni()

  function belajar(s) {
    const berikut = s.keadaan.berikut
    // Imbuhan (بِ, ال) tidak bisa didengarkan sendiri, jadi tidak ditawarkan untuk dibawa.
    ubah({ tawar: berikut.kata.filter((k) => !k.imbuhan).map((k) => ({ kunci: k.kunci, ar: k.ar, arti: k.arti })) })
    tandaiDariShalat()
    pergi(`/kata/belajar/${berikut.id}`)
  }
  const segarkan = () => { tandaiDariShalat(); pergi('/kata/belajar/ulang') }

  return (
    <div class="shalat mufradat space-y-4">
      <Show when={galat()}><div role="alert" class="alert alert-warning text-sm">{galat()}<button class="btn btn-xs" onClick={mulai}>{t('Coba lagi')}</button></div></Show>
      <Show when={daftar().length} fallback={<Show when={!galat()}><span class="loading loading-dots" /></Show>}>
        <Show when={!tantang()} fallback={<Tantangan t={tantang()} selesai={(id) => { ubah({ baca: [...catatan().baca, id] }); setTantang(null); if (id.startsWith('1:') && lengkap()) setTamat(true) }} batal={() => setTantang(null)} />}>
          <Show when={!tamat()} fallback={<Tamat data={fatihah().data} tutup={() => setTamat(false)} />}>
            <Show when={tawaran().length > 0}>
              <section class="card bg-base-100" data-tawar><div class="card-body gap-3 p-4">
                <h2 class="text-lg font-extrabold">{t('Pilih satu kata untuk dibawa ke shalatmu berikutnya')}</h2>
                <p class="text-sm opacity-70">{t('Dengarkan kata itu saat kamu membacanya. Besok kami tanyakan artinya.')}</p>
                <div class="grid gap-2">
                  <For each={tawaran()}>{(k) => (
                    <button type="button" class="btn pilihan h-auto min-h-14 justify-between" onClick={() => ubah({ bawa: { ...k, tanggal: hariIni() }, tawar: null })}>
                      <span class="text-start">{k.arti}</span><Arab class="text-3xl">{k.ar}</Arab>
                    </button>
                  )}</For>
                </div>
              </div></section>
            </Show>
            <Show when={!tawaran().length && bawa()} keyed>{(b) => (
              <section class="card bg-secondary text-secondary-content" data-bawa><div class="card-body gap-2 p-4">
                <Show when={ditanya()} fallback={
                  <div class="flex items-center justify-between gap-3"><p><b class="block">{t('Kata bawaanmu')}</b>{t('Dengarkan di shalatmu berikutnya: “{arti}”.', { arti: b.arti })}</p><Arab class="text-3xl">{b.ar}</Arab></div>
                }>
                  <b>{t('Kata yang kamu bawa kemarin')}</b>
                  <p class="text-center"><Arab class="text-5xl leading-relaxed">{b.ar}</Arab></p>
                  <p>{t('Apa artinya?')}</p>
                  <div class="grid gap-2">
                    <For each={pilihanBawaan(b, artiLain(), `${b.kunci}-${hariIni()}`)}>{(a) => (
                      <button type="button" class={`btn pilihan h-auto min-h-12 ${jawabBawa() ? (a === b.arti ? 'pilihan-benar' : jawabBawa() === a ? 'pilihan-salah' : 'pilihan-padam') : ''}`} disabled={!!jawabBawa()} onClick={() => setJawabBawa(a)}>{a}</button>
                    )}</For>
                  </div>
                  <Show when={jawabBawa()}>
                    <p role="status"><b>{jawabBawa() === b.arti ? t('Kamu masih ingat.') : t('Ini artinya: {arti}.', { arti: b.arti })}</b></p>
                    <button class="btn" onClick={() => { setJawabBawa(null); ubah({ bawa: null }) }}>{t('Lanjut')}</button>
                  </Show>
                </Show>
              </div></section>
            )}</Show>

            <ol class="shalat-jalan space-y-6">
              <For each={daftar()}>{(s, i) => {
                const usai = () => !!s.data && s.data.ayat.every((a) => catatan().baca.includes(idAyat(s.bagian.surah, a.a)))
                return (
                  <li class="space-y-2">
                    <div class="flex items-start gap-3">
                      <span class={`sirah-titik shrink-0 ${usai() ? 'bg-secondary' : ''}`} aria-hidden="true">{usai() ? '✓' : i() + 1}</span>
                      <div class="min-w-0">
                        <h2 class="text-xl">{namaSurah(s.bagian.surah)}</h2>
                        <p class="text-sm opacity-70">{i() === 0 ? t('Kamu membacanya di setiap rakaat.') : t('Surah pendek untuk shalatmu.')} <Show when={s.keadaan}>{t('{dikenal} dari {jumlah} kata sudah kamu pahami', { dikenal: s.keadaan.dikenal.length, jumlah: s.keadaan.jumlah })}</Show></p>
                      </div>
                    </div>
                      <Show when={s.data} fallback={<p class="text-sm">{t('Belum bisa dimuat.')}</p>}>
                        <div class="mushaf" data-mushaf={s.bagian.surah}>
                          <p class="arab-quran mushaf-teks">
                            <For each={s.data.ayat}>{(ay) => (
                              <>
                                <For each={ay.kata}>{(k) => {
                                  const st = s.keadaan.statusKata(ay.a, k)
                                  const redup = st === 'selesai' && perluDiingat(s.bagian.surah, ay.a, k, s.jatuh)
                                  return (
                                    <>
                                      <Show when={st === 'selesai'} fallback={<span class={`mkata mkata-${st}`}>{k.ar}</span>}>
                                        <button type="button" class={`mkata mkata-selesai ${redup ? 'mkata-redup' : ''}`} aria-label={t('{ar}: sudah dipahami, artinya {arti}', { ar: k.ar, arti: k.arti })}
                                          onClick={() => {
                                            const satuan = satuanKata(s.bagian.surah, ay.a, k), utuh = kunciKata(k)
                                            setKartu({ ...k, lokasi: `${s.bagian.surah}:${ay.a}:${k.p}`, kunci: utuh in kata() ? utuh : (satuan.find((x) => !x.imbuhan) ?? satuan[0]).kunci })
                                          }}>{k.ar}</button>
                                      </Show>{' '}
                                    </>
                                  )
                                }}</For>
                                <span class="nomor-ayat" aria-label={t('ayat {a}', { a: ay.a })}>{angkaArab(ay.a)}</span>{' '}
                              </>
                            )}</For>
                          </p>
                        </div>
                        <div class="grid gap-2">
                          <Show when={s.siap}>{(a) => <button class="btn btn-primary w-full" onClick={() => setTantang({ bagian: s.bagian, data: s.data, ayat: a() })}>{t('Baca ayat {a} tanpa terjemahan', { a: a().a })}</button>}</Show>
                          <Show when={s.keadaan.berikut}>{(b) => <button class={`btn w-full ${s.siap ? '' : 'btn-primary'}`} onClick={() => belajar(s)}>{t('Pelajari {n} kata berikutnya', { n: b().kata.length })}</button>}</Show>
                        </div>
                      </Show>
                  </li>
                )
              }}</For>
              <For each={[t('Ruku’'), t('Sujud'), t('Tasyahud')]}>{(nama, i) => (
                <li class="flex items-center gap-3 opacity-70"><span class="sirah-titik shrink-0" aria-hidden="true">{i() + 3}</span><div><b>{nama}</b><p class="text-sm">{t('Segera hadir')}</p></div></li>
              )}</For>
            </ol>
            <Show when={jumlahSegar()}>{(n) => <button class="btn btn-secondary w-full" onClick={segarkan}>{t('Segarkan {n} kata', { n: n() })}</button>}</Show>
            <Show when={lengkap()}><button class="btn w-full" onClick={() => setTamat(true)}>{t('Baca lagi Al-Fatihah tanpa terjemahan')}</button></Show>
          </Show>
        </Show>
      </Show>
      <Show when={kartu()} keyed>{(k) => <KartuKata kata={k} tutup={() => setKartu(null)} />}</Show>
    </div>
  )
}

/** Satu ayat tanpa terjemahan: susun artinya kata demi kata. */
function Tantangan(props) {
  const { bagian, data, ayat } = props.t
  const { benar, ubin } = susunArti(ayat, `${bagian.id}-${ayat.a}`)
  const [isi, setIsi] = createSignal([]) // indeks ubin yang sudah dipilih
  const [cek, setCek] = createSignal(null)
  onSettled(() => { window.scrollTo(0, 0) })
  return (
    <div class="space-y-4" data-tantangan>
      <div>
        <h2 class="text-2xl">{t('Baca tanpa terjemahan')}</h2>
        <p class="text-sm">{t('Semua kata ayat ini sudah kamu kenal. Susun artinya, kata demi kata.')}</p>
      </div>
      <p class="text-center leading-loose" dir="rtl" lang="ar"><For each={ayat.kata}>{(k) => <><Arab class="text-3xl">{k.ar}</Arab>{' '}</>}</For></p>
      <Show when={cek() !== 'benar'} fallback={
        <section class="card bg-base-100" role="status"><div class="card-body gap-2 p-4">
          <b>{t('Kamu memahaminya sendiri.')}</b>
          <p>{ayat.terjemah}</p>
          <p class="text-xs opacity-60">{t('Terjemahan: Kemenag RI')}</p>
          <button class="btn btn-primary w-full" onClick={() => props.selesai(idAyat(data.surah, ayat.a))}>{t('Lanjut')}</button>
        </div></section>
      }>
        <div class="jawaban-susun flex min-h-28 flex-wrap content-start gap-2 rounded-box border-2 border-dashed border-base-300 p-2" aria-label={t('Jawabanmu')}>
          <For each={isi()}>{(x, i) => <button type="button" class="ubin" onClick={() => { setIsi(isi().filter((_, j) => j !== i())); setCek(null) }}>{ubin[x]}</button>}</For>
        </div>
        <Show when={cek() === 'salah'}><p role="status"><b>{t('Belum tepat.')}</b> {t('Ketuk satu arti untuk memindahkannya.')}</p></Show>
        <div class="flex flex-wrap justify-center gap-2" data-ubin>
          <For each={ubin}>{(u, i) => <button type="button" class={`ubin ${isi().includes(i()) ? 'ubin-terpakai' : ''}`} disabled={isi().includes(i())} onClick={() => setIsi([...isi(), i()])}>{u}</button>}</For>
        </div>
        <button class="btn btn-primary w-full" disabled={isi().length < ubin.length} onClick={() => setCek(isi().every((x, i) => ubin[x] === benar[i]) ? 'benar' : 'salah')}>{t('Periksa')}</button>
        <button class="btn btn-ghost w-full" onClick={props.batal}>{t('Kembali')}</button>
      </Show>
    </div>
  )
}

/** Seluruh Al-Fatihah tanpa terjemahan; ketuk ayat untuk mencocokkan artinya. */
function Tamat(props) {
  const [buka, setBuka] = createSignal(new Set())
  onSettled(() => { window.scrollTo(0, 0) })
  return (
    <div class="space-y-3" data-tamat-shalat>
      <Taburan />
      <h2 class="text-2xl text-primary">{t('Kamu memahami seluruh Al-Fatihah')}</h2>
      <p>{t('Baca pelan-pelan dan pahami sendiri. Ketuk ayat untuk mencocokkan artinya.')}</p>
      <For each={props.data.ayat}>{(a) => (
        <button type="button" class="card w-full bg-base-100 p-3 text-center" aria-expanded={buka().has(a.a)} onClick={() => { const s = new Set(buka()); s.has(a.a) ? s.delete(a.a) : s.add(a.a); setBuka(s) }}>
          <Arab class="block text-2xl leading-loose">{a.kata.map((k) => k.ar).join(' ')}</Arab>
          <Show when={buka().has(a.a)}><span class="block text-sm">{a.terjemah}</span></Show>
        </button>
      )}</For>
      <p class="text-xs opacity-60">{t('Terjemahan: Kemenag RI')}</p>
      <button class="btn btn-primary w-full" onClick={props.tutup}>{t('Kembali ke jalan shalat')}</button>
    </div>
  )
}
