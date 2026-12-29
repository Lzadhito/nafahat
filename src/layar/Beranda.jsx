import { createSignal, For, onSettled, Show } from 'solid-js'
import ISI from '../../data/beranda.json'
import { saya } from '../api.js'
import { bahasa, gantiBahasa, PILIHAN_BAHASA, t } from '../bahasa/index.js'
import { Arab, TombolDengar } from '../komponen/AyatKata.jsx'
import { ALAMAT_ISTIQAMAH } from '../lib/istiqamah.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { pemandangan } from '../lib/sirah/gambar.js'
import { BUKU, PERJALANAN, perjalanan } from '../lib/sirah/isi.js'

const { kata: K, tafsir: F } = ISI
const TANYA = 1 // kata yang ditanyakan di contoh soal
const letak = (x) => `${namaSurah(x.surah)} ${x.a}`
/** Tiga perjalanan sebagai contoh gambar: [perjalanan, nomor surat]. */
const CONTOH = [['wahyu', 1], ['terang', 6], ['isra', 1]].map(([id, no]) => ({ p: perjalanan(id), no }))

/** Amplop terbuka dengan satu ayat yang diartikan per kata. */
function AmplopAyat() {
  return (
    <figure class="beranda-amplop">
      <div class="belakang" />
      <div class="isi">
        <figcaption class="text-sm font-bold opacity-70">{letak(K)}</figcaption>
        <div class="mt-3 flex flex-wrap justify-center gap-x-1.5 gap-y-4 sm:gap-x-5" dir="rtl">
          <For each={K.ar}>{(ar, i) => (
            <span class="grid justify-items-center gap-2"><Arab class="text-3xl leading-relaxed sm:text-5xl sm:leading-relaxed">{ar}</Arab><span class="arti" dir="ltr">{K.arti[bahasa][i()]}</span></span>
          )}</For>
        </div>
        <p class="mt-4 text-lg font-bold">{K.terjemah[bahasa]}</p>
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
  const lain = PILIHAN_BAHASA.find((b) => b.k !== bahasa)
  const SUMBER = [
    { n: 'Quran Foundation', t: t('arti dan bacaan setiap kata') },
    { n: bahasa === 'id' ? t('Kementerian Agama RI') : 'Saheeh International', t: t('terjemahan ayat di pelajaran bahasa Arab') },
    { n: BUKU.judul, t: t('urutan dan kisah sirah, dengan nomor halamannya') },
    { n: t('Al-Bukhari dan Muslim'), t: t('hadis di sirah, dengan nomornya') },
    { n: t('Tafsir Al-Mukhtashar'), t: t('tafsir setiap ayat') },
    { n: 'Tafsīr Ijmāliyy 30 Juz', t: t('kutipan tafsir pendek') },
  ]
  return (
    <div class="overflow-x-clip" data-beranda>
      <div class="di-biru pb-7">
        <header class="beranda-lebar flex items-center gap-2 pt-[max(.75rem,env(safe-area-inset-top))]">
          <img src="/ikon.svg" alt="" class="size-9 max-[359px]:hidden" /><img src="/nafahat.svg" alt="Nafahat" class="mr-auto h-5 brightness-0 invert" />
          <button type="button" class="btn btn-ghost btn-sm min-h-11" lang={lain.k} onClick={() => gantiBahasa(lain.k)}>{lain.t}</button>
          <Show when={!saya()}><a class="btn btn-sm btn-ghost min-h-11 rounded-full border border-white/55" href="#/masuk">{t('Masuk')}</a></Show>
        </header>
        <main class="beranda-lebar grid items-end gap-x-12 gap-y-10 pt-10 lg:grid-cols-[1fr_1.05fr] lg:pt-16">
          <div class="space-y-5 lg:self-center lg:pb-16">
            <h1 class="beranda-judul">{t('Belajar Islam secara perlahan')}</h1>
            <p class="max-w-[46ch] text-lg">{t("Satu kata Al-Qur'an, satu surat sirah, satu tafsir pendek. Sedikit setiap hari, sesuai kemampuanmu, tanpa terburu-buru.")}</p>
            <div class="flex flex-wrap items-center gap-x-5 gap-y-3"><a class="btn btn-lg text-primary" href="#/kata">{t('Mulai belajar')}</a><p class="font-bold">{t('Gratis, tanpa perlu akun.')}</p></div>
          </div>
          <AmplopAyat />
        </main>
      </div>

      <div class="kertas surat relative z-10 -mt-7">
        <section class="beranda-lebar beranda-bagian grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
          <Teks judul={t('Bahasa Arab, kata demi kata')}>{t('Cukup sekitar 5 menit sehari. Mulai dari Al-Fatihah, lalu Juz 30, 29, dan seterusnya. Kata yang sudah kamu pahami menyala di mushaf, dan yang mulai lupa muncul lagi pada waktunya.')}</Teks>
          <ContohSoal />
        </section>

        <section class="bg-base-300">
          <div class="beranda-lebar beranda-bagian space-y-8">
            <Teks judul={t('Sirah yang dibaca seperti surat')}>{t('{perjalanan} perjalanan masa Makkah berisi {surat} surat pendek sudah bisa dibuka, dari Arab sebelum Islam sampai Hijrah. Setiap adegan mencantumkan sumbernya. Masa Madinah segera hadir.', { perjalanan: PERJALANAN.length, surat: PERJALANAN.reduce((n, p) => n + p.daftar.length, 0) })}</Teks>
            <ul class="grid gap-4 sm:grid-cols-3">
              <For each={CONTOH}>{({ p, no }) => (
                <li><a class="card h-full overflow-hidden bg-base-200" href={`#/sirah/${p.id}`}>
                  <div class="sirah-warna" innerHTML={pemandangan(p.id, no, p.daftar[no - 1].gambar)} />
                  <span class="p-4"><b class="text-lg">{p.judul}</b><span class="mt-1 block">{p.isi}</span></span>
                </a></li>
              )}</For>
            </ul>
          </div>
        </section>

        <section class="beranda-lebar beranda-bagian grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
          <figure class="tilawah-surat text-center lg:order-last">
            <p><Arab class="text-4xl leading-loose">{F.ar}</Arab></p>
            <p class="mt-2">{F.terjemah[bahasa]}</p>
            <p class="mt-1 text-sm opacity-80">{letak(F)}</p>
            <blockquote class="mt-5 border-t-2 border-base-300 pt-5 text-start text-lg font-bold leading-relaxed" lang="id">{F.kutip}</blockquote>
            <figcaption class="mt-2 text-start text-sm opacity-80">{t('Al-Mukhtashar fi Tafsir, ayat {ayat}', { ayat: F.a })}</figcaption>
          </figure>
          <div class="space-y-4">
            <Teks judul={t('Tafsir dari ayat yang baru kamu baca')}>{t('Pilih surah dan ayatnya, lalu buka suratnya: kutipan tafsir pendek, terjemahan, dan tafsir setiap ayat. Tersedia untuk 114 surah.')}</Teks>
            <Show when={bahasa !== 'id'}><p class="opacity-80">{t('Isi tafsir di tab ini masih berbahasa Indonesia.')}</p></Show>
            <a class="btn" href="#/tilawah">{t('Pilih ayat')}</a>
          </div>
        </section>

        <section class="beranda-lebar beranda-bagian border-t-2 border-base-300">
          <Teks judul={t('Bersandar pada sumber terbitan')}>{t('Sumbernya tercantum di aplikasi, supaya kamu bisa memeriksanya sendiri.')}</Teks>
          <dl class="mt-7 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <For each={SUMBER}>{(s) => <div><dt class="text-lg font-extrabold">{s.n}</dt><dd>{s.t}</dd></div>}</For>
          </dl>
          <p class="mt-7 max-w-[70ch] opacity-80">{t('Sebagian isi, seperti cerita sirah, soal, dan pengelompokan ayat, disusun dengan bantuan AI dan belum diperiksa ahli ilmu. Bagian itu ditandai di aplikasi.')}</p>
        </section>
      </div>

      <section class="kertas"><div class="amplop beranda-tutup">
        <div class="tutup-amplop px-5 pt-14 pb-16 text-center">
          <h2 class="text-3xl sm:text-4xl">{t('Tidak perlu terburu-buru. Mulai dari satu kata.')}</h2>
          <p class="mx-auto mt-3 max-w-[52ch] text-lg">{t('Pelajaran pertamamu Al-Fatihah, yang kamu baca setiap hari. Progresnya tersimpan di perangkat ini, dan bisa dipindahkan ke akun kapan saja.')}</p>
          <a class="btn btn-primary btn-lg mt-6" href="#/kata">{t('Mulai belajar')}</a>
        </div>
      </div></section>

      <footer class="beranda-kaki">
        <div class="beranda-lebar flex flex-wrap items-center gap-x-8 gap-y-3 py-7 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
          <p class="mr-auto">© {new Date().getFullYear()} <b>Lzadhito™</b></p>
          <a class="link py-2" href="#/kata/sumber">{t('Sumber dan atribusi')}</a>
          <a class="link py-2" href={ALAMAT_ISTIQAMAH} target="_blank" rel="noopener">{t('Istiqamah, pencatat kebiasaan')}</a>
        </div>
      </footer>
    </div>
  )
}
