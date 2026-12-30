import { createSignal, For, onSettled, Show } from 'solid-js'
import { KartuIstiqamah } from '../komponen/Istiqamah.jsx'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import { waktuAdegan } from '../lib/sirah/suasana.js'
import { gelap, PENA, petaSirah } from '../lib/sirah/gambar.js'
import { siapkanKanvas } from '../lib/sirah/kanvas.js'
import { PERJALANAN, perjalanan } from '../lib/sirah/isi.js'
import { ambilBaru, cukup, keadaan, muatSirah, terbuka } from '../lib/sirah/toko.js'
import { SirahCukup } from './SirahCukup.jsx'

function Amplop(props) {
  return (
    <svg width="58" height="44" viewBox="0 0 58 44" aria-hidden="true">
      <rect x="2" y="2" width="54" height="40" rx="6" fill={props.siap ? '#bfd2e5' : '#cdbfab'} stroke={props.siap ? '#78513d' : '#fffcf7'} stroke-width="3" />
      <path d="M4 6L29 27L54 6" fill={props.siap ? '#e3ecf5' : '#ddd1c0'} stroke={props.siap ? '#78513d' : '#fffcf7'} stroke-width="3" stroke-linejoin="round" />
      <circle cx="29" cy="25" r="7" fill="#a94236" stroke="#fffcf7" stroke-width="2" />
    </svg>
  )
}

/** Kotak satu ruas jalan, dengan ruang untuk tebal garisnya. */
function ukuranRuas(garis, panjang) {
  const titikRuas = Array.from({ length: 21 }, (_, i) => garis.getPointAtLength((panjang * i) / 20)), x = titikRuas.map((q) => q.x), y = titikRuas.map((q) => q.y)
  const kiri = Math.min(...x) - 12, atas = Math.min(...y) - 12
  return { x: kiri, y: atas, w: Math.max(...x) + 12 - kiri, h: Math.max(...y) + 12 - atas }
}

/** Peta satu perjalanan: jalan bertinta dan tanah berwarna mengikuti surat yang sudah disegel. */
export default function SirahPeta(props) {
  const id = props.id, ini = perjalanan(id), SURAT = ini.daftar, N = SURAT.length
  const gambar = petaSirah(id, SURAT), { segmen: SEGMEN, titik, tinggi } = gambar
  const lanjutan = PERJALANAN.find((p) => p.no === ini.no + 1)
  const [menuju, setMenuju] = createSignal(null) // indeks tujuan selama jalan digoreskan
  const [capBaru, setCapBaru] = createSignal(null)
  let jejak, peta, kanvas, bercakan, tinta, pena, bingkai = 0, jeda = 0, hidup = true
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches

  onSettled(() => {
    // Ukuran dibaca sekali di awal gerakan, supaya tidak ada tata letak yang dihitung ulang di setiap bingkai.
    const penggulir = () => { const atas = peta.offsetTop - innerHeight * 0.48, per = peta.offsetHeight / tinggi; return (y) => window.scrollTo(0, atas + y * per) }
    let lapis = null
    const siap = siapkanKanvas(kanvas, gambar).then((l) => { lapis = l }, () => {}) // tanpa warna pun peta tetap bisa dipakai
    const ukur = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    let jumlah = 0
    const letak = [0, ...SEGMEN.map((d) => { ukur.setAttribute('d', d); return (jumlah += ukur.getTotalLength()) })]
    // Jejak kaki di kiri dan kanan jalan yang sudah ditempuh.
    const tapak = (ke, sampai = Infinity, mulai = 0) => {
      ukur.setAttribute('d', SEGMEN[ke])
      const panjang = ukur.getTotalLength()
      let l = mulai || 22
      for (; l < Math.min(panjang - 18, sampai); l += 17) {
        const q = ukur.getPointAtLength(l), r = ukur.getPointAtLength(l + 2)
        const sudut = Math.atan2(r.y - q.y, r.x - q.x), sisi = Math.round(l / 17) % 2 ? 5.5 : -5.5
        const x = q.x - Math.sin(sudut) * sisi, y = q.y + Math.cos(sudut) * sisi
        const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse')
        for (const [n, v] of Object.entries({ cx: x, cy: y, rx: 3.6, ry: 2, transform: `rotate(${(sudut * 180) / Math.PI} ${x} ${y})` })) e.setAttribute(n, v)
        e.style.setProperty('--i', jejak.childElementCount)
        jejak.append(e)
      }
      return l
    }
    const jejakSampai = (n) => { jejak.replaceChildren(); for (let i = 0; i < n; i++) tapak(i) }
    const lukis = () => {
      const n = terbuka(id)
      jejakSampai(Math.min(n, N - 1))
      lapis?.warnai(letak[Math.min(n, N - 1)], n === N)
      penggulir()(titik[Math.min(n, N - 1)].y)
    }
    function jalan(ke) {
      const a = letak[ke - 1], b = letak[ke], lama = 1300 + (b - a) * 2.2
      let mulai
      const gulir = penggulir(), skala = peta.offsetWidth / 400
      gulir(titik[ke - 1].y); setMenuju(ke)
      jejakSampai(ke - 1)
      let tapakBerikut = 0
      ukur.setAttribute('d', SEGMEN[ke - 1])
      const bercak = []
      // Tinta ruas ini goresan sendiri di atas kanvas, karena kanvasnya baru dilukis ulang sesudah pena berhenti.
      // Kotaknya sebesar ruas itu saja, supaya lapisan yang digambar ulang tetap kecil.
      tinta.setAttribute('d', SEGMEN[ke - 1])
      const kotak = ukuranRuas(ukur, b - a), svg = tinta.parentNode
      svg.setAttribute('viewBox', `${kotak.x} ${kotak.y} ${kotak.w} ${kotak.h}`)
      Object.assign(svg.style, { left: `${kotak.x / 4}%`, top: `${(kotak.y / tinggi) * 100}%`, width: `${kotak.w / 4}%` })
      const gores = (l) => tinta.setAttribute('stroke-dasharray', `${Math.max(l, 0.1)} 100000`)
      siap.then(() => {
        if (!hidup || !lapis) return
        lapis.warnai(a)
        const banyak = Math.ceil((b - a) / lapis.jarak)
        for (let i = 1; i <= banyak; i++) {
          const l = ((b - a) * i) / banyak, k = lapis.bercak(ukur.getPointAtLength(l), a)
          bercak.push({ l, k }); bercakan.append(k)
        }
      })
      const langkah = (waktu) => {
        if (!hidup) return
        mulai ??= waktu
        const u = Math.min((waktu - mulai) / lama, 1), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2
        const l = (b - a) * e, q = ukur.getPointAtLength(l)
        tapakBerikut = tapak(ke - 1, l, tapakBerikut); ukur.setAttribute('d', SEGMEN[ke - 1])
        gores(l); pena.style.transform = `translate(${q.x * skala}px, ${q.y * skala}px)`; pena.style.opacity = 1; gulir(q.y)
        while (bercak[0] && bercak[0].l - 40 <= l) bercak.shift().k.classList.add('tampak')
        if (u < 1) { bingkai = requestAnimationFrame(langkah); return }
        pena.style.opacity = 0; setMenuju(null)
        // Sesudah semua bercak muncul penuh, kanvas utama mengambil alih dan bercaknya memudar.
        jeda = setTimeout(() => { lapis?.warnai(b); bercakan.classList.add('usai'); jeda = setTimeout(() => { bercakan.replaceChildren(); tinta.removeAttribute('d') }, 500) }, 600)
      }
      jeda = setTimeout(() => siap.then(() => { if (hidup) bingkai = requestAnimationFrame(langkah) }), 650)
    }
    const baru = ambilBaru(id)
    if (baru) setCapBaru(baru - 1)
    if (baru && baru < N && !diam) { jalan(baru); muatSirah() } else {
      lukis()
      siap.then(() => hidup && lukis())
      const awal = terbuka(id)
      muatSirah().then(() => queueMicrotask(() => { if (hidup && terbuka(id) !== awal) lukis() }))
      queueMicrotask(() => hidup && lukis())
    }
    return () => { hidup = false; clearTimeout(jeda); cancelAnimationFrame(bingkai) }
  })

  /** Langit peta mengikuti waktu kisah yang sedang dituju. */
  const suasana = () => { const i = Math.min(terbuka(id), N - 1); return gelap(id, i + 1, SURAT[i].gambar) ? 'malam' : waktuAdegan(SURAT[i].adegan[0]?.teks) ?? undefined }
  const keadaanHenti = (i) => (i < terbuka(id) ? 'usai' : i === terbuka(id) && menuju() == null ? 'siap' : 'kunci')
  const LABEL = (nama, k) => ({ usai: t('{nama}, sudah dibuka', { nama }), siap: t('{nama}, buka kisah', { nama }), kunci: t('{nama}, belum terbuka', { nama }) })[k]
  return (
    <div class="-m-3 flex min-h-[calc(100%+1.5rem)] flex-col">
      <Show when={terbuka(id) === N}>
        <section class="space-y-4 p-4" data-tamat-sirah>
          <h2 class="text-3xl text-primary">{id === 'hijrah' ? t('Kamu sampai di Madinah') : t('Perjalanan ini selesai')}</h2>
          <p>{t('Begini satu peristiwa membawa ke peristiwa berikutnya:')}</p>
          <ol class="space-y-3">
            <For each={SURAT}>{(s, i) => <li style={{ '--i': i() }} class="flex items-center gap-3"><span class="sirah-segel shrink-0" lang="ar" aria-hidden="true">{s.ar}</span><span><b>{s.judul}.</b> {s.bawa}<Show when={keadaan().catatan[s.id]}>{(c) => <span class="mt-1 block text-sm break-words opacity-70">{t('Catatanmu: {catatan}', { catatan: c() })}</span>}</Show></span></li>}</For>
          </ol>
          <Show when={lanjutan} fallback={<p>{ini.no === 30 ? t('Kamu sudah sampai di akhir sirah.') : t('Perjalanan berikutnya di buku segera hadir.')}</p>}>{(l) => (
            <Show when={cukup() && terbuka(l().id) < l().daftar.length} fallback={<button class="btn btn-primary w-full" onClick={() => pergi(`/sirah/${l().id}`)}>{t('Perjalanan berikutnya: {judul}', { judul: l().judul })}</button>}>
              <div class="card bg-secondary p-4"><SirahCukup perjalanan nama={l().judul} lanjut={() => pergi(`/sirah/${l().id}/${terbuka(l().id) + 1}`)} /></div>
            </Show>
          )}</Show>
          <KartuIstiqamah judul={t('Lanjutkan besok, insya Allah')} isi={t('Istiqamah mencentang hari belajar sirahmu otomatis, bersama kebiasaan harianmu yang lain.')} sinkron />
        </section>
      </Show>
      <div class="sirah-peta" ref={(el) => { peta = el }}>
        <div class="sirah-pudar" innerHTML={gambar.svg} />
        <Show when={gambar.tulisan}>{(tl) => <svg class="sirah-hias" viewBox={`0 0 400 ${tinggi}`} aria-hidden="true"><text transform={`translate(${tl().x} ${tl().y}) rotate(-90)`} text-anchor="middle" font-family="Gloock, Georgia, serif" font-size="19" fill="#b9a68d">{tl().teks}</text></svg>}</Show>
        <canvas class="sirah-kanvas" aria-hidden="true" ref={(el) => { kanvas = el }} />
        <svg class="sirah-jejak" viewBox={`0 0 400 ${tinggi}`} aria-hidden="true" ref={(el) => { jejak = el }} />
        <div class="sirah-langit" data-suasana={suasana()} aria-hidden="true" />
        <div class="sirah-bercak" aria-hidden="true" ref={(el) => { bercakan = el }} />
        <svg class="sirah-tinta" viewBox="0 0 1 1" aria-hidden="true"><path fill="none" stroke="#4a3327" stroke-width="6" stroke-linecap="round" ref={(el) => { tinta = el }} /></svg>
        <Show when={gambar.hias}>{(h) => <div class="sirah-hias" innerHTML={h()} />}</Show>
        <div class="sirah-pena" innerHTML={PENA} ref={(el) => { pena = el }} />
        <For each={SURAT}>{(s, i) => (
          <button class={`sirah-henti ${keadaanHenti(i())} ${capBaru() === i() ? 'cap' : ''} ${cukup() ? 'tenang' : ''}`} style={{ left: `${titik[i()].x / 4}%`, top: `${(titik[i()].y / tinggi) * 100}%`, '--i': i(), '--muat': Math.min(titik[i()].x, 400 - titik[i()].x) / 2 }} disabled={keadaanHenti(i()) === 'kunci'} aria-label={LABEL(s.nama, keadaanHenti(i()))} onClick={() => pergi(`/sirah/${id}/${i() + 1}`)}>
            <span class="ik"><Show when={keadaanHenti(i()) === 'usai'} fallback={<Amplop siap={keadaanHenti(i()) === 'siap'} />}><span class="sirah-segel" lang="ar">{s.ar}</span></Show></span>
            <span class="nm">{s.nama}</span>
          </button>
        )}</For>
      </div>
      <div class="sirah-bawah">
        <Show when={cukup() && menuju() == null && terbuka(id) < N} fallback={
          <button class="btn w-full" disabled={menuju() != null} onClick={() => pergi(terbuka(id) === N ? '/sirah' : `/sirah/${id}/${terbuka(id) + 1}`)}>
            {menuju() != null ? t('Menuju {nama} …', { nama: SURAT[menuju()].nama }) : terbuka(id) === N ? t('Lihat seluruh sirah') : t('Buka kisah: {nama}', { nama: SURAT[terbuka(id)].nama })}
          </button>
        }>
          <SirahCukup nama={SURAT[terbuka(id)].nama} lanjut={() => pergi(`/sirah/${id}/${terbuka(id) + 1}`)} />
        </Show>
      </div>
    </div>
  )
}
