import { createSignal, For, onSettled, Show } from 'solid-js'
import ISI from '../../data/beranda.json'
import { saya } from '../api.js'
import { bahasa, belumPilihBahasa, pilihBahasa, t } from '../bahasa/index.js'
import { Arab, TombolDengar } from '../komponen/AyatKata.jsx'
import AyatPerKata from '../komponen/AyatPerKata.jsx'
import PilihBahasa, { TanyaBahasa } from '../komponen/PilihBahasa.jsx'
import { ALAMAT_ISTIQAMAH } from '../lib/istiqamah.js'
import { munculSaatTerlihat } from '../lib/gerak.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { pemandangan } from '../lib/sirah/gambar.js'
import { BUKU, PERJALANAN, perjalanan } from '../lib/sirah/isi.js'

const K = ISI.kata
const TANYA = 1 // kata yang ditanyakan di contoh soal
/** Tiga perjalanan sebagai contoh gambar: [perjalanan, nomor surat]. */
const CONTOH = [['wahyu', 1], ['terang', 6], ['isra', 1]].map(([id, no]) => ({ p: perjalanan(id), no }))

/** Amplop terbuka yang isinya satu perjalanan sirah. */
function AmplopSirah() {
  const p = perjalanan('hijrah')
  return (
    <figure class="beranda-amplop">
      <div class="belakang" />
      <div class="isi">
        <figcaption class="px-2 pb-4"><b class="beranda-nama">{p.judul}</b><span class="mt-1 block">{p.isi}</span></figcaption>
        <div class="sirah-warna overflow-hidden rounded-md" innerHTML={pemandangan(p.id, 1)} />
      </div>
      <div class="depan" />
      <img class="segel" src="/ikon.svg" alt="" />
    </figure>
  )
}

/** Satu soal sungguhan, supaya pengunjung mencoba sebelum mulai. */
function ContohSoal() {
  const [pilih, setPilih] = createSignal(null)
  const rupa = (i) => (pilih() === null ? '' : i === TANYA ? 'pilihan-benar' : i === pilih() ? 'pilihan-salah' : 'pilihan-padam')
  return (
    <div class="card bg-base-200" data-contoh-soal><div class="card-body gap-4 p-5 sm:p-7">
      <h3 class="text-lg">{t('Apa arti kata ini?')}</h3>
      <div class="flex items-center justify-center gap-5 py-2"><Arab class="text-6xl leading-relaxed">{K.ar[TANYA]}</Arab><TombolDengar lokasi={`${K.surah}:${K.a}:${TANYA + 1}`} /></div>
      <div class="grid gap-2">
        <For each={K.arti[bahasa]}>{(arti, i) => (
          <button type="button" class={`btn pilihan h-auto min-h-13 justify-start py-2 text-start text-base ${rupa(i())}`} disabled={pilih() !== null} onClick={() => setPilih(i())}>{arti}</button>
        )}</For>
      </div>
      <div aria-live="polite">
        <Show when={pilih() !== null}>
          <p class="mb-3 font-bold">{pilih() === TANYA ? t('Benar! Kamu baru saja memahami satu kata dari Al-Fatihah.') : t('Belum tepat. Yang hijau itu jawabannya, dan kata ini akan kamu temui lagi.')}</p>
          <a class="btn btn-primary w-full" href="#/kata">{t('Lanjut belajar Al-Fatihah')}</a>
        </Show>
      </div>
    </div></div>
  )
}

const Teks = (p) => <div class="space-y-3"><h2 class="text-3xl text-primary sm:text-4xl">{p.judul}</h2><p class="max-w-[60ch] text-lg">{p.children}</p></div>

/** Halaman depan untuk yang baru pertama kali datang; selalu bisa dibuka di #/tentang. */
export default function Beranda() {
  onSettled(() => { document.documentElement.classList.add('beranda-latar'); return () => document.documentElement.classList.remove('beranda-latar') })
  let isi
  onSettled(() => munculSaatTerlihat(isi.querySelectorAll('.beranda-bagian .space-y-3, .beranda-bagian li, .beranda-bagian .beranda-ayat, .beranda-bagian [data-contoh-soal], .beranda-bagian dl > div, .beranda-tutup .tutup-amplop > *')))
  // Saat pertama kali mulai dari halaman depan, tanyakan bahasanya dulu, lalu lanjut ke tujuan yang ditekan.
  const [tujuan, setTujuan] = createSignal(null)
  const mulai = (e) => {
    const a = e.target.closest('a[href^="#/"]:not([data-tanpa-tanya])')
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || !belumPilihBahasa()) return
    e.preventDefault()
    setTujuan(a.getAttribute('href'))
  }
  const dipilih = (k) => {
    const ke = tujuan()
    setTujuan(null)
    location.hash = ke
    pilihBahasa(k)
  }
  const SUMBER = [
    { n: BUKU.judul, t: t('urutan dan kisah sirah, dengan nomor halamannya') },
    { n: t('Al-Bukhari dan Muslim'), t: t('hadis di sirah, dengan nomornya') },
    { n: 'Quran Foundation', t: t('arti dan bacaan setiap kata') },
    { n: bahasa === 'id' ? t('Kementerian Agama RI') : 'Saheeh International', t: t('terjemahan ayat di pelajaran bahasa Arab') },
  ]
  return (
    <div class="overflow-x-clip" data-beranda ref={(el) => { isi = el }} onClick={mulai}>
      <Show when={tujuan()}><TanyaBahasa pilih={dipilih} tutup={() => setTujuan(null)} /></Show>
      <div class="di-biru pb-7">
        <header class="beranda-lebar flex items-center gap-2 pt-[max(.75rem,env(safe-area-inset-top))]">
          <img src="/nafahat-arab.svg" alt="Nafahat" class="mr-auto h-[42px]" />
          <PilihBahasa kecil />
          <Show when={!saya()}><a class="btn btn-sm min-h-11 rounded-full" href="#/masuk">{t('Masuk')}</a></Show>
        </header>
        <main class="beranda-lebar grid items-end gap-x-12 gap-y-10 pt-10 lg:grid-cols-[1fr_1.05fr] lg:pt-16">
          <div class="space-y-5 lg:self-center lg:pb-16">
            <h1 class="beranda-judul">{t('Belajar Islam secara perlahan')}</h1>
            <p class="max-w-[46ch] text-lg">{t("Ikuti perjalanan hidup Rasulullah ﷺ, satu kisah pendek setiap kali. Lalu pahami Al-Qur'an, satu kata setiap kali. Sedikit setiap hari, tanpa terburu-buru.")}</p>
            <div class="flex flex-wrap items-center gap-x-5 gap-y-3"><a class="btn btn-primary btn-lg" href="#/sirah">{t('Mulai dari Sirah')}</a><a class="btn btn-lg" href="#/kata">{t('Belajar bahasa Arab')}</a></div>
            <p class="font-bold">{t('Gratis, tanpa perlu akun.')}</p>
          </div>
          <AmplopSirah />
        </main>
      </div>

      <div class="kertas surat relative z-10 -mt-7">
        <section class="beranda-lebar beranda-bagian space-y-8">
            <Teks judul={t('Sirah, kisah demi kisah')}>{t('{perjalanan} perjalanan berisi {kisah} kisah pendek sudah bisa dibuka, dari Arab sebelum Islam sampai {akhir}. Setiap adegan mencantumkan sumbernya.', { akhir: PERJALANAN.at(-1).judul, perjalanan: PERJALANAN.length, kisah: PERJALANAN.reduce((n, p) => n + p.daftar.length, 0) })}</Teks>
            <ul class="grid gap-4 sm:grid-cols-3">
              <For each={CONTOH}>{({ p, no }) => (
                <li><a class="card h-full overflow-hidden bg-(--biru-muda)" href={`#/sirah/${p.id}`}>
                  <div class="sirah-warna" innerHTML={pemandangan(p.id, no, p.daftar[no - 1].gambar, p.daftar[no - 1].benda)} />
                  <span class="p-4"><b class="text-lg">{p.judul}</b><span class="mt-1 block">{p.isi}</span></span>
                </a></li>
              )}</For>
            </ul>
            <a class="btn btn-secondary" href="#/sirah">{t('Lihat semua perjalanan')}</a>
        </section>

        <section class="bg-base-300"><div class="beranda-lebar beranda-bagian grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
          <div class="space-y-7"><Teks judul={t('Bahasa Arab, kata demi kata')}>{t('Cukup sekitar 5 menit sehari. Mulai dari Al-Fatihah, lalu Juz 30, 29, dan seterusnya. Kata yang sudah kamu pahami menyala di mushaf, dan yang mulai lupa muncul lagi pada waktunya.')}</Teks><AyatPerKata /></div>
          <ContohSoal />
        </div></section>

        <section class="beranda-lebar beranda-bagian">
          <Teks judul={t('Bersandar pada sumber terbitan')}>{t('Sumbernya tercantum di aplikasi, supaya kamu bisa memeriksanya sendiri.')}</Teks>
          <dl class="mt-7 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            <For each={SUMBER}>{(s) => <div><dt class="text-lg font-extrabold">{s.n}</dt><dd>{s.t}</dd></div>}</For>
          </dl>
          <p class="mt-7 max-w-[70ch] opacity-80">{t('Sebagian isi, seperti cerita sirah dan sebagian soal, disusun dengan bantuan AI dan belum diperiksa ahli ilmu. Bagian itu ditandai di aplikasi.')}</p>
        </section>
      </div>

      <section class="kertas"><div class="amplop beranda-tutup">
        <div class="tutup-amplop px-5 pt-14 pb-16 text-center">
          <h2 class="text-3xl sm:text-4xl">{t('Tidak perlu terburu-buru. Mulai dari satu kisah.')}</h2>
          <p class="mx-auto mt-3 max-w-[52ch] text-lg">{t('Perjalanan pertama bercerita tentang Arab sebelum Islam. Progresnya tersimpan di perangkat ini, dan bisa dipindahkan ke akun kapan saja.')}</p>
          <a class="btn btn-primary btn-lg mt-6" href="#/sirah">{t('Mulai dari Sirah')}</a>
        </div>
      </div></section>

      <footer class="beranda-kaki">
        <div class="beranda-lebar flex flex-wrap items-center gap-x-8 gap-y-3 py-7 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
          <p class="mr-auto"><b>Nafahat</b> © {new Date().getFullYear()} <b>Lzadhito™</b></p>
          <a class="link py-2" href="#/kata/sumber" data-tanpa-tanya>{t('Sumber dan atribusi')}</a>
          <a class="link py-2" href={ALAMAT_ISTIQAMAH} target="_blank" rel="noopener">{t('Istiqamah, pencatat kebiasaan')}</a>
        </div>
      </footer>
    </div>
  )
}
