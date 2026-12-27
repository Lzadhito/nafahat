import { createSignal, For, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { petaSirah } from '../lib/sirah/gambar.js'
import { PERJALANAN, perjalanan } from '../lib/sirah/isi.js'
import { ambilBaru, muatSirah, terbuka } from '../lib/sirah/toko.js'

function Amplop(props) {
  return (
    <svg width="58" height="44" viewBox="0 0 58 44" aria-hidden="true">
      <rect x="2" y="2" width="54" height="40" rx="6" fill={props.siap ? '#5a758f' : '#cdbfab'} stroke="#fffcf7" stroke-width="3" />
      <path d="M4 6L29 27L54 6" fill={props.siap ? '#7d9ab5' : '#ddd1c0'} stroke="#fffcf7" stroke-width="3" stroke-linejoin="round" />
      <circle cx="29" cy="25" r="7" fill="#a94236" stroke="#fffcf7" stroke-width="2" />
    </svg>
  )
}

/** Peta satu perjalanan: jalan bertinta dan tanah berwarna mengikuti surat yang sudah disegel. */
export default function SirahPeta(props) {
  const id = props.id, ini = perjalanan(id), SURAT = ini.daftar, N = SURAT.length
  const { svg, segmen: SEGMEN, titik, tinggi } = petaSirah(id, SURAT)
  const lanjutan = PERJALANAN.find((p) => p.no === ini.no + 1)
  const [menuju, setMenuju] = createSignal(null) // indeks tujuan selama jalan digoreskan
  const [capBaru, setCapBaru] = createSignal(null)
  let peta, bingkai = 0, jeda = 0, hidup = true
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches
  const gulir = (y) => window.scrollTo({ top: peta.offsetTop + (y / tinggi) * peta.offsetHeight - innerHeight * 0.48 })

  onSettled(() => {
    const cari = (k) => peta.querySelector(k)
    const tinta = cari('.sirah-tinta'), pena = cari('.sirah-pena'), garis = [tinta, ...peta.querySelectorAll('.sirah-singkap')]
    const total = tinta.getTotalLength()
    const ukur = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    let jumlah = 0
    const letak = [0, ...SEGMEN.map((d) => { ukur.setAttribute('d', d); return (jumlah += ukur.getTotalLength()) })]
    const gores = (l) => garis.forEach((g) => g.setAttribute('stroke-dasharray', `${Math.max(l, 0.1)} ${total + 400}`))
    const lukis = () => {
      const n = terbuka(id)
      gores(letak[Math.min(n, N - 1)])
      cari('.sirah-penuh').setAttribute('opacity', n === N ? 1 : 0)
      gulir(titik[Math.min(n, N - 1)].y)
    }
    function jalan(ke) {
      const a = letak[ke - 1], b = letak[ke], lama = 1300 + (b - a) * 2.2
      let mulai
      gores(a); gulir(titik[ke - 1].y); setMenuju(ke); pena.setAttribute('opacity', 1)
      const langkah = (t) => {
        if (!hidup) return
        mulai ??= t
        const u = Math.min((t - mulai) / lama, 1), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2
        const l = a + (b - a) * e, q = tinta.getPointAtLength(l)
        gores(l); pena.setAttribute('transform', `translate(${q.x} ${q.y})`); gulir(q.y)
        if (u < 1) bingkai = requestAnimationFrame(langkah)
        else { pena.setAttribute('opacity', 0); setMenuju(null) }
      }
      jeda = setTimeout(() => { bingkai = requestAnimationFrame(langkah) }, 650)
    }
    const baru = ambilBaru(id)
    if (baru) setCapBaru(baru - 1)
    if (baru && baru < N && !diam) { jalan(baru); muatSirah() } else {
      lukis()
      const awal = terbuka(id)
      muatSirah().then(() => queueMicrotask(() => { if (hidup && terbuka(id) !== awal) lukis() }))
      queueMicrotask(() => hidup && lukis())
    }
    return () => { hidup = false; clearTimeout(jeda); cancelAnimationFrame(bingkai) }
  })

  const keadaanHenti = (i) => (i < terbuka(id) ? 'usai' : i === terbuka(id) && menuju() == null ? 'siap' : 'kunci')
  const LABEL = { usai: ', sudah dibuka', siap: ', buka surat', kunci: ', belum terbuka' }
  return (
    <div class="-m-3 flex min-h-[calc(100%+1.5rem)] flex-col">
      <Show when={terbuka(id) === N}>
        <section class="space-y-4 p-4" data-tamat-sirah>
          <h2 class="text-3xl text-primary">{id === 'hijrah' ? 'Kamu sampai di Madinah' : 'Perjalanan ini selesai'}</h2>
          <p>Begini satu peristiwa membawa ke peristiwa berikutnya:</p>
          <ol class="space-y-3">
            <For each={SURAT}>{(s) => <li class="flex items-center gap-3"><span class="sirah-segel shrink-0" lang="ar" aria-hidden="true">{s.ar}</span><span><b>{s.judul}.</b> {s.bawa}</span></li>}</For>
          </ol>
          <Show when={lanjutan} fallback={<p><b>Masa Makkah selesai.</b> Berikutnya di buku: Membangun masyarakat baru. Masa Madinah segera hadir.</p>}>{(l) => <button class="btn btn-primary w-full" onClick={() => pergi(`/sirah/${l().id}`)}>Perjalanan berikutnya: {l().judul}</button>}</Show>
        </section>
      </Show>
      <div class="sirah-peta" ref={(el) => { peta = el }}>
        <div innerHTML={svg} />
        <For each={SURAT}>{(s, i) => (
          <button class={`sirah-henti ${keadaanHenti(i())} ${capBaru() === i() ? 'cap' : ''}`} style={{ left: `${titik[i()].x / 4}%`, top: `${(titik[i()].y / tinggi) * 100}%` }} disabled={keadaanHenti(i()) === 'kunci'} aria-label={s.nama + LABEL[keadaanHenti(i())]} onClick={() => pergi(`/sirah/${id}/${i() + 1}`)}>
            <span class="ik"><Show when={keadaanHenti(i()) === 'usai'} fallback={<Amplop siap={keadaanHenti(i()) === 'siap'} />}><span class="sirah-segel" lang="ar">{s.ar}</span></Show></span>
            <span class="nm">{s.nama}</span>
          </button>
        )}</For>
      </div>
      <div class="sirah-bawah">
        <button class="btn w-full" disabled={menuju() != null} onClick={() => pergi(terbuka(id) === N ? '/sirah' : `/sirah/${id}/${terbuka(id) + 1}`)}>
          {menuju() != null ? `Menuju ${SURAT[menuju()].nama} …` : terbuka(id) === N ? 'Lihat seluruh sirah' : `Buka surat: ${SURAT[terbuka(id)].nama}`}
        </button>
      </div>
    </div>
  )
}
