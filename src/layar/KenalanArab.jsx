import { createSignal, For, Match, Show, Switch } from 'solid-js'
import ISI from '../../data/beranda.json'
import { t } from '../bahasa/index.js'
import AyatPerKata from '../komponen/AyatPerKata.jsx'
import Kenalan from '../komponen/Kenalan.jsx'
import { ATURAN_MUFRADAT } from '../lib/mufradat/jadwal.js'
import { simpanProfil } from '../lib/mufradat/toko.js'
import { pergi } from '../rute.js'
import { AturMufradat } from './Mufradat.jsx'

const CONTOH = ['selesai', 'berikut', 'terkunci'] // rupa tiap kata di contoh mushaf
const TARGET = 2 // langkah memilih target; tidak bisa dilewati
const MULAI = [
  { ke: '/kata/belajar/lanjut', ikon: '🌱', judul: t('Dari awal'), isi: t('Pelajaran pertama: kata-kata Al-Fatihah.') },
  { ke: '/kata/belajar/penempatan', ikon: '🎯', judul: t('Aku sudah paham arti Al-Fatihah'), isi: t('Jawab {soal} soal. Benar {lulus} atau lebih, kamu langsung lanjut ke Juz 30.', { soal: ATURAN_MUFRADAT.penempatan.soal, lulus: ATURAN_MUFRADAT.penempatan.lulus }) },
  { ke: '/kata/pilih', ikon: '📖', judul: t('Pilih surah sendiri'), isi: t('Mulai dari surah atau juz yang sering kamu baca.') },
]

/** Perkenalan Bahasa Arab, tampil saat tabnya dibuka selama belum ada target belajar. Selesai begitu targetnya tersimpan. */
export default function KenalanArab() {
  const [hal, setHal] = createSignal(0)
  const [atur, setAtur] = createSignal(null) // pilihan target, disimpan bersama titik mulainya
  const [galat, setGalat] = createSignal(null)
  const [sibuk, setSibuk] = createSignal(false)
  const buka = (n) => { setGalat(null); setHal(n); window.scrollTo(0, 0) }
  async function mulai(ke) {
    setSibuk(true); setGalat(null)
    try { await simpanProfil(atur()); pergi(ke) } catch (e) { setGalat(e.message) } finally { setSibuk(false) }
  }
  return (
    <Kenalan nama="arab" hal={hal()} jumlah={4} pindah={buka} lanjut={hal() < TARGET} lewati={hal() < TARGET ? () => buka(TARGET) : null}>
      <Switch>
        <Match when={hal() === 0}>
          <h2 class="text-3xl text-primary">{t("Pahami bacaan Al-Qur'an, kata demi kata.")}</h2>
          <AyatPerKata />
          <p class="text-lg">{t('Mulai dari Al-Fatihah yang kamu baca setiap hari, lalu Juz 30, 29, dan seterusnya. Kamu juga bisa memilih surah sendiri.')}</p>
        </Match>
        <Match when={hal() === 1}>
          <h2 class="text-3xl text-primary">{t('Kata yang kamu pahami menyala')}</h2>
          <div class="mushaf"><p class="arab-quran mushaf-teks" lang="ar"><For each={ISI.kata.ar}>{(ar, i) => <><span class={`mkata mkata-${CONTOH[i()]}`}>{ar}</span>{' '}</>}</For></p></div>
          <div class="flex justify-center gap-4 text-xs" aria-hidden="true">
            <span><i class="legenda mkata-selesai" /> {t('sudah dipahami')}</span>
            <span><i class="legenda mkata-berikut" /> {t('berikutnya')}</span>
            <span><i class="legenda mkata-terkunci" /> {t('belum')}</span>
          </div>
          <p class="text-lg">{t('Setiap pelajaran mengenalkan beberapa kata, lalu melatihnya dengan soal singkat.')}</p>
          <p>{t('Kata yang sudah kamu kenal ditanyakan lagi beberapa hari kemudian, supaya tidak lupa.')}</p>
        </Match>
        <Match when={hal() === TARGET}>
          <AturMufradat awal={atur()} tombol={t('Lanjut')} kirim={(isi) => { setAtur(isi); buka(TARGET + 1) }} />
        </Match>
        <Match when={hal() === TARGET + 1}>
          <h2 class="text-3xl text-primary">{t('Mau mulai dari mana?')}</h2>
          <div class="grid gap-3">
            <For each={MULAI}>{(m) => (
              <button class="card w-full bg-base-100 text-start" disabled={sibuk()} onClick={() => mulai(m.ke)}>
                <span class="card-body flex-row items-center gap-4 p-4"><span class="text-3xl" aria-hidden="true">{m.ikon}</span><span class="flex-1"><b class="block text-lg">{m.judul}</b><span class="block text-sm">{m.isi}</span></span><span class="text-2xl opacity-70" aria-hidden="true">›</span></span>
              </button>
            )}</For>
          </div>
          <Show when={galat()}><div role="alert" class="alert alert-error text-sm">{galat()}</div></Show>
        </Match>
      </Switch>
    </Kenalan>
  )
}
