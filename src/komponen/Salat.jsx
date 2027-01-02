// Potongan "Salatku" yang dipakai di beberapa layar. Tidak ada yang menanyakan atau menghitung salatnya.
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js'
import { Arab } from './AyatKata.jsx'
import KartuKata from './KartuKata.jsx'
import { Pilihan } from './Quest.jsx'
import { t } from '../bahasa/index.js'
import { saya } from '../api.js'
import { pergi } from '../rute.js'
import { catatHari, hariIni } from '../lib/belajar.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { kunciKata } from '../lib/mufradat/kata.js'
import { bacaShalat, keadaanSurah, perluDiingat, pilihanAyat, sesudahPelajaran, simpanShalat } from '../lib/mufradat/shalat.js'
import { daftarSalat, maknaAyat, maknaIndonesia, muatSalat, muatSurahSalat } from '../lib/mufradat/salatku.js'
import { ringkasan } from '../lib/mufradat/toko.js'
import { satuanKata } from '../lib/mufradat/urai.js'
import { tanyaBawa } from '../lib/quest/inti.js'
import { catatIngat, lepasBawa, muatQuest, pindahkanBawaKata } from '../lib/quest/toko.js'

/** Jumlah ayat yang dipahami dari semua surah salat; null bila ada surah yang belum bisa dihitung. */
export function hitungAyat(daftar) {
  if (!daftar?.length || daftar.some((x) => !x.data || x.data.polos)) return null
  const k = daftar.map((x) => keadaanSurah(x.data, ringkasan()?.kata ?? {}))
  return { n: k.reduce((n, x) => n + x.paham.size, 0), jumlah: k.reduce((n, x) => n + x.jumlah, 0) }
}

/** Pintu ke Salatku di tab Bahasa Arab. */
export function KartuSalat() {
  const [daftar, setDaftar] = createSignal(null)
  onSettled(() => { muatSalat().then(setDaftar) })
  const hitung = createMemo(() => hitungAyat(daftar()))
  return (
    <button class="card w-full bg-base-100 text-start" data-kartu-shalat onClick={() => pergi('/kata/shalat')}>
      <div class="card-body flex-row items-center gap-3 p-4"><span class="text-2xl" aria-hidden="true">🤲</span>
        <div class="flex-1"><b>{t('Salatku')}</b>
          <Show when={hitung()} fallback={<p class="text-sm opacity-70">{t('Pahami surah yang kamu baca saat salat')}</p>}>{(h) => <>
            <p class="text-sm opacity-70">{t('Kamu memahami {n} dari {jumlah} ayat yang kamu baca', h())}</p>
            <progress class="progress progress-success" value={h().n} max={h().jumlah} aria-hidden="true" />
          </>}</Show>
        </div><span class="text-2xl opacity-70" aria-hidden="true">›</span></div>
    </button>
  )
}

/** Ayat yang dibawa kemarin: satu pertanyaan artinya, lalu selesai. Tidak tampil bila tidak ada. */
export function TanyaAyat() {
  const [tanya, setTanya] = createSignal(null) // ditetapkan sekali, supaya jawabannya tidak hilang saat catatannya berubah
  const [tepat, setTepat] = createSignal(null)
  onSettled(() => {
    const id = saya()?.id ?? '', sisa = pindahkanBawaKata(bacaShalat(id), ringkasan()?.kata ?? {})
    if (sisa) simpanShalat(id, sisa)
    const b = muatQuest().bawa.tafsir
    if (tanyaBawa(b, hariIni())) muatSurahSalat(b.s).then((data) => { if (data?.ayat[b.a]) setTanya({ ...b, data }) })
  })
  return (
    <Show when={tanya()} keyed>{(b) => {
      const ayat = b.data.ayat[b.a], pilihan = pilihanAyat(b.data, b.a, `${b.s}:${b.a}-${b.hari}`).map((x, i) => ({ k: i, isi: x }))
      return (
        <section class="card gap-3 bg-base-200 p-4" data-tanya>
          <h2 class="font-bold">{t('Ayat yang kamu bawa')}</h2>
          <p class="text-center leading-loose" lang="ar" dir="rtl"><Arab class="text-3xl leading-loose">{ayat.kata.map((k) => k.ar).join(' ')}</Arab></p>
          <p>{t('Apa artinya?')}</p>
          <Pilihan pilihan={pilihan} benar={pilihan.findIndex((x) => x.isi === ayat.terjemah)} selesai={(x) => { setTepat(x); catatIngat(`p${b.s}`, x); catatHari('arab'); lepasBawa('tafsir') }} />
          <Show when={tepat() != null}>
            <p role="status"><b>{tepat() ? t('Kamu masih ingat.') : t('Ini jawabannya.')}</b> {t('{surah} ayat {a}', { surah: namaSurah(b.s), a: b.a + 1 })}</p>
            <button type="button" class="btn w-full" onClick={() => setTanya(null)}>{t('Lanjut')}</button>
          </Show>
        </section>
      )
    }}</Show>
  )
}

/** Kata-kata satu ayat: yang sudah dikenal menyala. `baru` = nomor kata dari pelajaran ini. */
export const AyatMenyala = (props) => (
  <p class="arab-quran mushaf-teks !text-center" dir="rtl" lang="ar">
    <For each={props.ay.kata}>{(k) => {
      const st = props.statusKata(props.ay.a, k), rupa = () => props.baru?.has(k.p) ? 'salat-baru' : props.jatuh && perluDiingat(props.surah, props.ay.a, k, props.jatuh) ? 'mkata-redup' : ''
      return <>
        <Show when={st === 'selesai' && props.ketuk} fallback={<span class={`mkata mkata-${st === 'berikut' ? 'terkunci' : st} ${st === 'selesai' ? rupa() : ''}`}>{k.ar}</span>}>
          <button type="button" class={`mkata mkata-selesai ${rupa()}`} aria-label={t('{ar}: sudah dipahami, artinya {arti}', { ar: k.ar, arti: k.arti })} onClick={() => props.ketuk(k)}>{k.ar}</button>
        </Show>{' '}
      </>
    }}</For>
  </p>
)

/** Semua ayat satu surah. Kata yang menyala membuka kartunya; arti dan makna ayat dibuka dengan ketukan. */
export function AyatSurah(props) {
  const k = () => props.keadaan
  const [buka, setBuka] = createSignal(null) // nomor ayat yang artinya terbuka
  const [makna, setMakna] = createSignal('')
  const [kartu, setKartu] = createSignal(null)
  const ketuk = (a) => (kata) => {
    const dikenal = ringkasan()?.kata ?? {}, satuan = satuanKata(k().surah, a, kata), utuh = kunciKata(kata)
    setKartu({ ...kata, lokasi: `${k().surah}:${a}:${kata.p}`, kunci: utuh in dikenal ? utuh : (satuan.find((x) => !x.imbuhan) ?? satuan[0]).kunci })
  }
  const bukaArti = async (a) => {
    if (buka() === a) { setBuka(null); return }
    setMakna(''); setBuka(a)
    const isi = await maknaAyat(k().surah, a)
    if (buka() === a) setMakna(isi)
  }
  return (
    <div class="space-y-2">
      <For each={k().data.ayat}>{(ay) => (
        <div class="border-b border-base-300 pb-2 last:border-0" data-ayat={`${k().surah}:${ay.a}`} data-paham={k().paham.has(ay.a) ? '' : undefined}>
          <Show when={!k().data.polos} fallback={<p class="text-center leading-loose" lang="ar" dir="rtl"><Arab class="text-3xl leading-loose">{ay.kata[0].ar}</Arab></p>}>
            <AyatMenyala ay={ay} surah={k().surah} statusKata={k().statusKata} jatuh={props.jatuh} ketuk={ketuk(ay.a)} />
          </Show>
          <button type="button" class="btn btn-ghost btn-sm w-full" aria-expanded={buka() === ay.a ? 'true' : 'false'} onClick={() => bukaArti(ay.a)}>{buka() === ay.a ? t('Tutup arti') : t('Arti ayat {a}', { a: ay.a })}</button>
          <Show when={buka() === ay.a}>
            <div class="space-y-2 pt-1" data-arti>
              <p class="text-center font-bold">{ay.terjemah}</p>
              <Show when={makna()}><p class="border-s-4 border-accent ps-3" lang="id">{makna()}</p></Show>
              <Show when={makna() && maknaIndonesia}><p class="text-xs opacity-70">{t('Tafsirnya masih berbahasa Indonesia.')}</p></Show>
            </div>
          </Show>
        </div>
      )}</For>
      <Show when={kartu()} keyed>{(x) => <KartuKata kata={x} tutup={() => setKartu(null)} />}</Show>
    </div>
  )
}

/** Di akhir pelajaran: ayat salat yang katanya baru dikenal. Kosong bila pelajarannya tidak menyentuh surah salat. */
export function SesudahPelajaran(props) {
  const [isi, setIsi] = createSignal(null)
  onSettled(() => {
    if (!props.baru?.length) return
    muatSalat(daftarSalat()).then((d) => setIsi(sesudahPelajaran(d.map((x) => x.data).filter((x) => x && !x.polos), ringkasan()?.kata ?? {}, props.baru)))
  })
  const baca = () => isi()?.ayat.find((x) => x.paham)
  return (
    <Show when={isi()?.ayat.length}>
      <section class="card bg-base-200 text-start" data-sesudah-salat><div class="card-body gap-3 p-4">
        <h3 class="text-lg font-bold">{isi().tuntas.length ? t('Kamu memahami seluruh {surah}', { surah: namaSurah(isi().tuntas[0]) }) : baca() ? t('Satu ayat salatmu kini kamu pahami') : t('Kata barumu ada di surah salatmu')}</h3>
        <For each={isi().ayat}>{(x) => (
          <div>
            <AyatMenyala ay={x.ay} surah={x.surah} statusKata={x.statusKata} baru={x.baru} />
            <p class="text-center text-sm opacity-70">{t('{surah} ayat {a}', { surah: namaSurah(x.surah), a: x.ay.a })}<Show when={x.paham}>{' · '}<b>{t('semua katanya kamu kenal')}</b></Show></p>
          </div>
        )}</For>
        <Show when={isi().tuntas[0]} fallback={<Show when={baca()}>{(x) => <button type="button" class="btn btn-secondary w-full" data-baca-ayat onClick={() => pergi(`/kata/shalat/${x().surah}/${x().ay.a}`)}>{t('Baca tanpa terjemahan')}</button>}</Show>}>
          {(s) => <button type="button" class="btn btn-secondary w-full" data-buka-surat onClick={() => pergi(`/kata/shalat/${s()}`)}>{t('Buka surat {surah}', { surah: namaSurah(s()) })}</button>}
        </Show>
      </div></section>
    </Show>
  )
}
