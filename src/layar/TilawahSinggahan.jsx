import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import { Arab } from '../komponen/AyatKata.jsx'
import BacaQuran from '../komponen/BacaQuran.jsx'
import GambarTafsir from '../komponen/GambarTafsir.jsx'
import KartuKata from '../komponen/KartuKata.jsx'
import KutipanTafsir from '../komponen/KutipanTafsir.jsx'
import SoalTafsir from '../komponen/SoalTafsir.jsx'
import TafsirLipat from '../komponen/TafsirLipat.jsx'
import SuratBelajar from '../komponen/SuratBelajar.jsx'
import { bunyikan } from '../lib/bunyi.js'
import { namaSurah, namaSurahArab } from '../lib/mufradat/jalur.js'
import { kataAyat, tanpaWaqaf } from '../lib/sirah/ayat.js'
import { halamanSinggahan, idHalaman, surahHalaman } from '../lib/tilawah/mushaf.js'
import { juz, soalSinggahan, surahSinggahan, urai } from '../lib/tilawah/perjalanan.js'
import { dibuka, juzTerbuka, muatSurahBanyak, muatTilawah, segelSinggahan, simpanTebakan, tebakan } from '../lib/tilawah/toko.js'
import { Muat } from './TilawahPilihan.jsx'

/** Satu ayat: teks Arab yang katanya bisa diketuk, terjemahan, dan Al-Mukhtashar yang terlipat. */
function Ayat(props) {
  const { s, a } = urai(props.ayat), [ar, arti, tafsir] = props.surah.get(s).ayat[a - 1]
  return (
    <section class="space-y-2 text-center" data-ayat={props.ayat}>
      <p class="leading-loose" lang="ar" dir="rtl"><For each={kataAyat(s, a, ar)}>{(k) => <><button type="button" class="kata-ketuk" onClick={() => props.ketuk({ ...k, ar: tanpaWaqaf(k.ar) })}><Arab class="text-3xl leading-loose">{k.ar}</Arab></button>{' '}</>}</For></p>
      <p lang="id">{arti}</p>
      <p class="text-sm opacity-80">{namaSurah(s)} {a}</p>
      <TafsirLipat n={a} isi={tafsir} />
    </section>
  )
}

/**
 * Satu singgahan: surat dan doa, halaman mushafnya, tebak, baca beberapa halaman pendek, lalu segel. Dibaca ulang tanpa surat
 * dan tebakan. Halaman mushafnya pilihan: ditawarkan di layar doa, dan saat dibaca ulang selama masih ada yang belum dibaca.
 */
export default function TilawahSinggahan(props) {
  const x = props.x, peta = `/tilawah/juz/${x.juz}`, soal = soalSinggahan(x), halaman = halamanSinggahan(x)
  const [surah, setSurah] = createSignal(null)
  const [gagal, setGagal] = createSignal(false)
  const [lama, setLama] = createSignal(null) // null selagi belum diketahui
  const [mulai, setMulai] = createSignal(false) // surat dan doa sebelum singgahan baru sudah dilewati
  const [quran, setQuran] = createSignal(true) // false selagi halaman mushafnya dibaca
  const [hal, setHal] = createSignal(0)
  const [segel, setSegel] = createSignal(false)
  const [kata, setKata] = createSignal(null)
  let atas
  const muat = () => { setGagal(false); muatSurahBanyak([...surahSinggahan(x), ...surahHalaman(halaman)]).then(setSurah, () => setGagal(true)) }
  onSettled(() => {
    const server = muatTilawah()
    const buka = () => { if (!juzTerbuka(x.juz, x.no)) return pergi(peta); const dibaca = dibuka().includes(x.id); setLama(dibaca); setMulai(dibaca); muat() }
    // Tautan langsung di perangkat baru: tunggu server sebelum menilai terkunci.
    queueMicrotask(() => (juzTerbuka(x.juz, x.no) ? buka() : server.then(() => queueMicrotask(buka))))
  })
  const awal = () => (lama() ? 0 : 1) // halaman tebakan hanya saat pertama kali
  const jumlah = () => x.bacaan.length + awal()
  const diTebak = () => !lama() && hal() === 0
  const tepat = () => tebakan(x.id) === x.soal.benar
  const jawaban = urai(x.soal.pilihan[x.soal.benar])
  const berikut = juz(x.juz).daftar[x.no]
  const pindah = (n) => { setHal(n); atas?.scrollIntoView({ block: 'start' }) }
  function lanjut() {
    if (hal() < jumlah() - 1) return pindah(hal() + 1)
    segelSinggahan(x)
    if (lama()) return pergi(peta)
    bunyikan('selesai')
    setSegel(true)
    atas?.scrollIntoView({ block: 'start' })
  }
  return (
    <>
    <Show when={lama() === false}>
      <SuratBelajar judul={x.nama} ket={t('Juz {no} · singgahan {n} dari {jumlah}', { no: x.juz, n: x.no, jumlah: juz(x.juz).daftar.length })} segel={namaSurahArab(Number(x.ayat.split(':')[0]))} halaman={halaman.length} mulai={(baca) => { setQuran(!baca); setMulai(true) }} kembali={() => pergi('/tilawah')} />
    </Show>
    <Show when={mulai() && surah()} fallback={<Muat gagal={gagal()} ulang={muat} />}>{(d) => (
      <Show when={quran()} fallback={<BacaQuran juz={x.juz} halaman={halaman} surah={d()} selesai={() => { setQuran(true); requestAnimationFrame(() => atas?.scrollIntoView({ block: 'start' })) }} />}>
      <article class="scroll-mt-20 space-y-4 px-1" ref={(el) => { atas = el }}>
        <div class="tafsir-kepala">
          <GambarTafsir id={x.id} tahap={segel() ? x.bacaan.length : hal() + 1 - awal()} />
          <Show when={segel()}><span class="cap"><span class="sirah-segel" aria-hidden="true">✓</span></span></Show>
        </div>
        <Show when={!segel()} fallback={
          <div class="sirah-adegan space-y-4" data-tersegel>
            <div><p class="text-sm font-bold opacity-70" lang="id">{x.nama}</p><h2 class="text-xl text-primary">{t('Singgahan ini tersegel')}</h2></div>
            <div class={`rounded-box p-3 ${tepat() ? 'bg-success text-white' : 'bg-secondary text-secondary-content'}`} data-hasil-tebakan><b class="block">{tepat() ? t('Tebakanmu tepat.') : t('Ternyata bukan itu.')}</b>{t('Kalimat tadi membicarakan {surah} ayat {a}.', { surah: namaSurah(jawaban.s), a: jawaban.a })}</div>
            <Show when={x.sambung} fallback={<p>{t('Ini singgahan terakhir di juz ini.')}</p>}>
              <div class="space-y-2"><h3 class="font-bold">{t('Lalu ke mana?')}</h3><div class="tilawah-surat"><KutipanTafsir k={x.sambung} /></div></div>
            </Show>
            <div class="sirah-navi tafsir-navi"><button class="btn btn-primary flex-1" onClick={() => pergi(peta)}>{berikut ? t('Ke peta juz') : t('Lihat juz yang sudah kamu jelajahi')}</button></div>
          </div>
        }>
          <h2 class="text-3xl text-primary" lang="id">{x.nama}</h2>
          <div class="sirah-garis" role="img" aria-label={t('Halaman {hal} dari {jumlah}', { hal: hal() + 1, jumlah: jumlah() })}><For each={Array.from({ length: jumlah() }, (_, i) => i)}>{(i) => <i class={i <= hal() ? 'ya' : ''} />}</For></div>
          <Show when={lama() && hal() === 0 && halaman.some((h) => !dibuka().includes(idHalaman(h)))}>
            <button type="button" class="btn w-full" onClick={() => setQuran(false)}>{t('Baca halaman Al-Qur\'annya')}</button>
          </Show>
          <Show when={diTebak()} fallback={
            <Show when={x.bacaan[hal() - awal()]} keyed>{(isi) => (
              <div class="sirah-adegan space-y-6" data-bacaan>
                <For each={isi}>{(k) => (typeof k === 'string' ? <Ayat ayat={k} surah={d()} ketuk={setKata} /> : (
                  <div class="tilawah-surat"><KutipanTafsir k={k} /><Show when={k.rinci}><p class="mt-2 border-s-4 border-base-300 ps-3 text-sm">{t('Nama {nama} dari buku ini. Ayatnya dan Al-Mukhtashar tidak menyebutnya.', { nama: k.rinci })}</p></Show></div>
                ))}</For>
              </div>
            )}</Show>
          }>
            <p>{t('Tebak dulu. Jawabannya ada di bacaan sesudah ini.')}</p>
            <SoalTafsir soal={soal} surah={d()} pilih={tebakan(x.id)} jawab={(n) => simpanTebakan(x.id, n)} />
          </Show>
          <div class="sirah-navi tafsir-navi">
            <button class={`btn ${hal() ? '' : 'invisible'}`} onClick={() => pindah(hal() - 1)}>{t('Kembali')}</button>
            <button class="btn btn-primary flex-1" disabled={diTebak() && tebakan(x.id) == null} onClick={lanjut}>{diTebak() ? (tebakan(x.id) == null ? t('Pilih tebakanmu') : t('Buka bacaannya')) : hal() < jumlah() - 1 ? t('Lanjut') : lama() ? t('Kembali ke peta') : t('Segel singgahan ini')}</button>
          </div>
        </Show>
        <Show when={kata()} keyed>{(k) => <KartuKata kata={k} tutup={() => setKata(null)} />}</Show>
      </article>
      </Show>
    )}</Show>
    </>
  )
}
