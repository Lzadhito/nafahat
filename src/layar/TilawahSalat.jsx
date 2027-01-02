// Pesan surah salat: surah pendek yang dibaca saat salat, ayat demi ayat bersama tafsirnya. Dibuka dari Salatku.
import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { bahasa, t } from '../bahasa/index.js'
import SALAT from '../../data/quest/salat.json' with { type: 'json' }
import { Arab } from '../komponen/AyatKata.jsx'
import KutipanTafsir from '../komponen/KutipanTafsir.jsx'
import { BelumDiperiksa, Pilihan } from '../komponen/Quest.jsx'
import { Muat } from './TilawahPilihan.jsx'
import { catatHari } from '../lib/belajar.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { acak, tigaPilihan } from '../lib/quest/inti.js'
import { bawa, catatIngat, muatQuest } from '../lib/quest/toko.js'
import { bukaSurat, muatSurahBanyak, muatTilawah } from '../lib/tilawah/toko.js'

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

/** Satu surah: ayat demi ayat, lalu cocokkan penjelasan dengan ayatnya, lalu pilih satu ayat untuk dibawa. */
export default function TilawahPaham(props) {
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
            <p class="text-center text-lg font-bold" lang={bahasa}>{ayat()[hal()][1]}</p>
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
              <button type="button" class="btn btn-primary w-full" onClick={() => { bawa('tafsir', { s, a: pilih() }); pergi('/kata/shalat') }}>{t('Bawa ayat ini')}</button>
              <p class="text-center text-sm opacity-70">{t('Terjemahan Kemenag RI. Tafsir Al-Mukhtashar, lewat QuranEnc.com.')}</p>
              <BelumDiperiksa />
            </>
          }>
            <Show when={`${giliran()}`} keyed>{(_g) => {
              const a = antre()[0]
              const pilihan = tigaPilihan(a, nomor(ayat())).sort((x, y) => x - y).map((i) => ({ k: i, isi: <Arab class="block text-center text-2xl leading-loose">{ayat()[i][0]}</Arab> }))
              return (
                <div class="space-y-4" data-soal={a}>
                  <h2 class="text-xl">{t('Ayat mana yang dijelaskan?')}</h2>
                  <p class="border-s-4 border-accent ps-3" lang={bahasa}>{ayat()[a][2]}</p>
                  <Pilihan pilihan={pilihan} benar={a} selesai={jawab} />
                  <Show when={tepat() != null}>
                    <p role="status"><b>{tepat() ? t('Tepat.') : t('Belum tepat. Kita temui lagi nanti.')}</b> <span lang={bahasa}>{ayat()[a][1]}</span></p>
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
