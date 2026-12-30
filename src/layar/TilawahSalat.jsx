// "Memahami surah salatku": surah pendek yang dibaca saat salat. Ayat menyala saat isinya dipahami. Semua boleh dibaca.
import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import SALAT from '../../data/quest/salat.json' with { type: 'json' }
import { Arab } from '../komponen/AyatKata.jsx'
import KutipanTafsir from '../komponen/KutipanTafsir.jsx'
import { BelumDiperiksa, Lembar, Pilihan } from '../komponen/Quest.jsx'
import { Muat } from './TilawahPilihan.jsx'
import { catatHari, hariIni } from '../lib/belajar.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { acak, meredup, tanyaBawa, tigaPilihan } from '../lib/quest/inti.js'
import { bawa, catatIngat, keadaan, lepasBawa, muatQuest, simpanRakaat } from '../lib/quest/toko.js'
import { bukaSurat, dibuka, muatSurahBanyak, muatTilawah } from '../lib/tilawah/toko.js'

const paham = (s) => dibuka().includes(`p${s}`)
const nomor = (ayat) => ayat.map((_, i) => i)

/** Muat progres dan isi surah yang diperlukan. Mengembalikan [isi, gagal, ulang]. */
function pakaiSurah(daftar) {
  const [isi, setIsi] = createSignal(null)
  const [gagal, setGagal] = createSignal(false)
  const muat = () => { setGagal(false); muatSurahBanyak(daftar).then((x) => setIsi(x), () => setGagal(true)) }
  onSettled(() => { muatQuest(); muatTilawah(); muat() })
  return [isi, gagal, muat]
}

const Ayat = (props) => <p class={`text-center leading-loose ${props.class ?? ''}`} lang="ar" dir="rtl"><Arab class="text-3xl leading-loose">{props.ar}</Arab></p>

/** Ayat yang dibawa kemarin: mana penjelasannya? */
function Kemarin(props) {
  const { s, a } = props.bawa, ayat = props.ayat
  const pilihan = tigaPilihan(a, nomor(ayat)).map((i) => ({ k: i, isi: ayat[i][2] }))
  const [tepat, setTepat] = createSignal(null)
  return (
    <section class="card gap-3 bg-base-200 p-4" data-tanya>
      <h2 class="font-bold">{t('Ayat yang kamu bawa kemarin')}</h2>
      <Ayat ar={ayat[a][0]} />
      <p>{t('Mana penjelasannya?')}</p>
      <Pilihan pilihan={pilihan} benar={a} selesai={(x) => { setTepat(x); catatIngat(`p${s}`, x); catatHari('tafsir') }} />
      <Show when={tepat() != null}>
        <p role="status"><b>{tepat() ? t('Kamu masih ingat.') : t('Ini jawabannya.')}</b> {t('{surah} ayat {a}', { surah: namaSurah(s), a: a + 1 })}</p>
        <button type="button" class="btn w-full" onClick={() => { lepasBawa('tafsir'); props.selesai() }}>{t('Lanjut')}</button>
      </Show>
    </section>
  )
}

export default function TilawahSalat() {
  const [isi, gagal, ulang] = pakaiSurah(SALAT.surah)
  const [ditanya, setDitanya] = createSignal(null) // ditetapkan saat layar dibuka, supaya jawabannya tidak hilang
  const [kartu, setKartu] = createSignal(null) // ayat yang penjelasannya sedang dibuka
  onSettled(() => { const b = muatQuest().bawa.tafsir; if (tanyaBawa(b, hariIni()) && SALAT.surah.includes(b.s)) setDitanya(b) })
  const jumlah = () => SALAT.surah.filter(paham).length
  const redup = (s) => paham(s) && meredup(keadaan().ulang[`p${s}`], hariIni())
  return (
    <Show when={isi()} fallback={<Muat gagal={gagal()} ulang={ulang} />}>{(d) => (
      <div class="space-y-4 px-1">
        <Show when={ditanya()} keyed>{(b) => <Kemarin bawa={b} ayat={d().get(b.s).ayat} selesai={() => setDitanya(null)} />}</Show>
        <Show when={!ditanya() && keadaan().bawa.tafsir}>{(b) => (
          <section class="card gap-1 bg-base-200 p-4" data-dibawa>
            <h2 class="font-bold">{t('Ayat yang kamu bawa ke salat')}</h2>
            <Ayat ar={d().get(b().s).ayat[b().a][0]} />
            <p class="text-center" lang="id">{d().get(b().s).ayat[b().a][1]}</p>
          </section>
        )}</Show>
        <section class="card gap-2 bg-base-100 p-4">
          <h2 class="text-xl">{t('Mau salat sebentar lagi?')}</h2>
          <p>{t('Pilih surahnya, lalu ingat lagi isinya sebelum mulai.')}</p>
          <button type="button" class="btn btn-primary w-full" data-bekal onClick={() => pergi('/tilawah/salat/bekal')}>{t('Siapkan bacaan')}</button>
        </section>
        <div><h2 class="text-xl">{t('Surah yang sering dibaca')}</h2><p class="text-sm">{t('{n} dari {jumlah} surah sudah dipahami. Ayat menyala saat kamu memahami isinya.', { n: jumlah(), jumlah: SALAT.surah.length })}</p></div>
        <For each={SALAT.surah}>{(s) => (
          <section class={`card gap-1 bg-base-100 p-3 ${redup(s) ? 'border-dashed border-accent' : ''}`} data-surah={s} data-paham={paham(s) ? '' : undefined}>
            <h3 class="font-bold">{namaSurah(s)}</h3>
            <For each={d().get(s).ayat}>{(y, i) => (
              <Show when={paham(s)} fallback={<Ayat ar={y[0]} class="opacity-60" />}>
                <button type="button" class={`quest-ayat ${redup(s) ? 'quest-redup' : ''}`} aria-haspopup="dialog" onClick={() => setKartu({ s, a: i(), y })}><Arab class="text-3xl leading-loose">{y[0]}</Arab></button>
              </Show>
            )}</For>
            <button type="button" class={`btn mt-2 w-full ${paham(s) && !redup(s) ? 'btn-ghost' : ''}`} data-pahami={s} onClick={() => pergi(`/tilawah/salat/${s}`)}>{redup(s) ? t('Segarkan surah ini') : paham(s) ? t('Baca lagi') : t('Pahami {surah}', { surah: namaSurah(s) })}</button>
          </section>
        )}</For>
        <p class="text-center text-sm opacity-70">{t('Terjemahan Kemenag RI. Tafsir Al-Mukhtashar, lewat QuranEnc.com.')}</p>
        <BelumDiperiksa />
        <Show when={kartu()} keyed>{(k) => (
          <Lembar judul={t('{surah} ayat {a}', { surah: namaSurah(k.s), a: k.a + 1 })} tutup={() => setKartu(null)}>
              <p class="text-sm opacity-70">{t('{surah} ayat {a}', { surah: namaSurah(k.s), a: k.a + 1 })}</p>
              <Ayat ar={k.y[0]} />
              <p class="font-bold" lang="id">{k.y[1]}</p>
              <p class="border-s-4 border-accent ps-3" lang="id">{k.y[2]}</p>
              <button type="button" class="btn w-full" onClick={() => setKartu(null)}>{t('Tutup')}</button>
          </Lembar>
        )}</Show>
      </div>
    )}</Show>
  )
}

/** Satu surah: ayat demi ayat, lalu cocokkan penjelasan dengan ayatnya, lalu pilih satu ayat untuk dibawa. */
export function TilawahPaham(props) {
  const s = props.no
  const [isi, gagal, ulang] = pakaiSurah([s])
  const [hal, setHal] = createSignal(0)
  const [antre, setAntre] = createSignal(null) // ayat yang masih ditanyakan; null selagi membaca
  const [giliran, setGiliran] = createSignal(0)
  const [tepat, setTepat] = createSignal(null)
  const [salah, setSalah] = createSignal(false)
  const [pilih, setPilih] = createSignal(0)
  const atas = () => window.scrollTo(0, 0)
  const ayat = () => isi().get(s).ayat
  const mulaiSoal = () => { setAntre(acak(nomor(ayat()))); atas() }
  function lanjutSoal() {
    const [kini, ...sisa] = antre()
    setAntre(tepat() ? sisa : [...sisa, kini])
    setTepat(null); setGiliran((n) => n + 1); atas()
  }
  function selesai() {
    catatIngat(`p${s}`, !salah()); bukaSurat(`p${s}`); catatHari('tafsir')
  }
  const jawab = (x) => { setTepat(x); if (!x) setSalah(true); if (x && antre().length === 1) selesai() }
  const habis = () => antre() && !antre().length
  return (
    <Show when={isi()} fallback={<Muat gagal={gagal()} ulang={ulang} />}>
      <div class="space-y-4 px-1">
        <Show when={antre()} fallback={
          <>
            <p class="text-sm font-bold opacity-70">{t('{surah} ayat {a}', { surah: namaSurah(s), a: hal() + 1 })}</p>
            <Show when={hal() === 0 && SALAT.pengantar[s]}><div class="tilawah-surat"><KutipanTafsir k={SALAT.pengantar[s]} /></div></Show>
            <Ayat ar={ayat()[hal()][0]} />
            <p class="text-center text-lg font-bold" lang="id">{ayat()[hal()][1]}</p>
            <div class="tilawah-surat"><KutipanTafsir k={{ kutip: ayat()[hal()][2], ayat: hal() + 1 }} /></div>
            <div class="sirah-navi tafsir-navi">
              <button class={`btn ${hal() ? '' : 'invisible'}`} onClick={() => { setHal(hal() - 1); atas() }}>{t('Kembali')}</button>
              <button class="btn btn-primary flex-1" data-lanjut onClick={() => (hal() < ayat().length - 1 ? (setHal(hal() + 1), atas()) : mulaiSoal())}>{hal() < ayat().length - 1 ? t('Ayat berikutnya') : t('Coba ingat')}</button>
            </div>
          </>
        }>
          <Show when={!habis()} fallback={
            <>
              <div><h2 class="text-2xl">{t('Surah ini sudah kamu pelajari')}</h2><p>{t('Pilih satu ayat untuk kamu ingat saat membacanya di salat berikutnya.')}</p></div>
              <div class="grid gap-2">
                <For each={ayat()}>{(y, i) => (
                  <button type="button" class={`btn pilihan h-auto min-h-14 w-full py-2 ${pilih() === i() ? 'pilihan-aktif' : ''}`} aria-pressed={pilih() === i()} data-bawa={i()} onClick={() => setPilih(i())}><Arab class="text-2xl leading-loose">{y[0]}</Arab></button>
                )}</For>
              </div>
              <button type="button" class="btn btn-primary w-full" onClick={() => { bawa('tafsir', { s, a: pilih() }); pergi('/tilawah/salat') }}>{t('Bawa ayat ini')}</button>
            </>
          }>
            <Show when={`${giliran()}`} keyed>{(_g) => {
              const a = antre()[0]
              const pilihan = tigaPilihan(a, nomor(ayat())).sort((x, y) => x - y).map((i) => ({ k: i, isi: <Arab class="block text-center text-2xl leading-loose">{ayat()[i][0]}</Arab> }))
              return (
                <div class="space-y-4" data-soal={a}>
                  <h2 class="text-xl">{t('Ayat mana yang dijelaskan?')}</h2>
                  <p class="border-s-4 border-accent ps-3" lang="id">{ayat()[a][2]}</p>
                  <Pilihan pilihan={pilihan} benar={a} selesai={jawab} />
                  <Show when={tepat() != null}>
                    <p role="status"><b>{tepat() ? t('Tepat.') : t('Belum tepat. Kita temui lagi nanti.')}</b> <span lang="id">{ayat()[a][1]}</span></p>
                    <button type="button" class="btn btn-primary w-full" data-lanjut onClick={lanjutSoal}>{t('Lanjut')}</button>
                  </Show>
                </div>
              )
            }}</Show>
          </Show>
        </Show>
      </div>
    </Show>
  )
}

/** Sebelum salat: pilih surah untuk dua rakaat, lalu baca lagi artinya. */
export function TilawahBekal() {
  const [isi, gagal, ulang] = pakaiSurah(SALAT.surah)
  const [baca, setBaca] = createSignal(false)
  const surah = SALAT.surah.filter((s) => s !== 1)
  const pilih = (r, s) => simpanRakaat(keadaan().rakaat.map((x, i) => (i === r ? s : x)))
  return (
    <Show when={isi()} fallback={<Muat gagal={gagal()} ulang={ulang} />}>{(d) => (
      <div class="space-y-4 px-1">
        <Show when={baca()} fallback={
          <>
            <p>{t('Semua surah boleh dipilih, juga yang belum kamu pelajari.')}</p>
            <For each={[0, 1]}>{(r) => (
              <section class="card gap-2 bg-base-100 p-3">
                <h2 class="font-bold">{t('Sesudah Al-Fatihah, rakaat {n}', { n: r + 1 })}</h2>
                <div class="flex flex-wrap gap-2">
                  <For each={surah}>{(s) => <button type="button" class={`btn btn-sm h-11 pilihan ${keadaan().rakaat[r] === s ? 'pilihan-aktif' : ''}`} aria-pressed={keadaan().rakaat[r] === s} data-rakaat={`${r}-${s}`} onClick={() => pilih(r, s)}>{namaSurah(s)}</button>}</For>
                </div>
              </section>
            )}</For>
            <button type="button" class="btn btn-primary w-full" data-lanjut onClick={() => { setBaca(true); window.scrollTo(0, 0) }}>{t('Ingat isinya')}</button>
          </>
        }>
          <For each={keadaan().rakaat}>{(s, r) => (
            <section class="card gap-2 bg-base-100 p-4" data-bacaan={s}>
              <p class="text-sm opacity-70">{t('Rakaat {n}', { n: r() + 1 })}</p>
              <h2 class="text-xl">{namaSurah(s)}</h2>
              <For each={d().get(s).ayat}>{(y) => <div><Ayat ar={y[0]} /><p class="text-center" lang="id">{y[1]}</p></div>}</For>
            </section>
          )}</For>
          <p class="text-center text-sm opacity-70">{t('Terjemahan Kemenag RI')}</p>
          <p class="text-center font-bold">{t('Letakkan HP-mu. Selamat salat.')}</p>
          <button type="button" class="btn btn-primary w-full" onClick={() => pergi('/tilawah/salat')}>{t('Tutup')}</button>
        </Show>
      </div>
    )}</Show>
  )
}
