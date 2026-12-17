import { createSignal, For, onCleanup, onSettled, Show } from 'solid-js'
import { api, ambilTokenDariAlamat, kirim, simpanToken, token } from './api.js'
import { CARA_BUKA, infoPerangkat } from './lib/perangkat.js'
import { unggahRekaman } from './lib/rekam/antrean.js'
import { dukungan, SesiRekam } from './lib/rekam/sesi.js'
import { daftarMeta, hapusSegmen, isiBagian, simpanMeta } from './lib/rekam/simpan.js'

const jam = (ms) => {
  const d = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`
}
const mb = (b) => `${(b / 1024 / 1024).toFixed(2)} MB`

export default function App() {
  const [saya, setSaya] = createSignal(null)
  const [galatToken, setGalatToken] = createSignal(null)
  const perangkat = infoPerangkat()
  const dk = dukungan()
  const [caraBuka, setCaraBuka] = createSignal(perangkat.caraBukaTebakan)
  const [cara, setCara] = createSignal(dk.B ? 'B' : 'A')
  const [versi, setVersi] = createSignal(0)
  const [detik, setDetik] = createSignal(0)
  const [lokal, setLokal] = createSignal([])
  const [server, setServer] = createSignal([])
  const [kemajuan, setKemajuan] = createSignal(null)
  const [pesanKirim, setPesanKirim] = createSignal(null)
  const [dengarLokal, setDengarLokal] = createSignal([])
  const [yakinBuang, setYakinBuang] = createSignal(false)
  const [diputar, setDiputar] = createSignal(null)

  const sesi = new SesiRekam({ onUbah: () => setVersi((v) => v + 1) })
  const s = () => (versi(), sesi)
  const keadaan = () => s().keadaan

  const info = () => ({ ...perangkat, caraBuka: caraBuka(), formatA: dk.A, wakeLock: dk.wakeLock })

  async function masuk() {
    if (!token()) return
    try {
      setSaya(await api('/api/saya'))
      setGalatToken(null)
      muatServer()
    } catch (e) {
      setSaya(null)
      setGalatToken(e.status === 401 ? 'Token tidak dikenal.' : `Tidak bisa menghubungi server: ${e.message}`)
    }
  }
  const muatLokal = async () => setLokal((await daftarMeta()).filter((m) => m.status !== 'terkirim').sort((a, b) => b.dibuat.localeCompare(a.dibuat)))
  const muatServer = async () => { try { setServer(await api('/api/rekaman')) } catch {} }

  onSettled(() => {
    ambilTokenDariAlamat()
    masuk()
    muatLokal().then(async () => {
      const tertinggal = lokal().find((m) => m.status === 'merekam' || m.status === 'terhenti')
      if (tertinggal) await sesi.muat(tertinggal.id)
    })
    const t = setInterval(() => setDetik((d) => d + 1), 500)
    return () => clearInterval(t)
  })

  async function mulai() {
    setYakinBuang(false); setPesanKirim(null); setDengarLokal([])
    await sesi.mulai(cara(), info())
    muatLokal()
  }
  async function selesai() { await sesi.selesai(); await siapkanDengar(); muatLokal() }
  async function siapkanDengar() {
    dengarLokal().forEach((u) => URL.revokeObjectURL(u.url))
    const isi = await isiBagian(sesi.meta.id)
    setDengarLokal(isi.map((b, i) => ({ url: URL.createObjectURL(new Blob([b], { type: sesi.meta.bagian[i].format })), ukuran: b.byteLength, format: sesi.meta.bagian[i].format })))
  }
  async function buang() {
    await sesi.buang(); setYakinBuang(false); setDengarLokal([]); muatLokal()
  }

  async function kirimRekaman(meta) {
    setPesanKirim(null)
    setKemajuan({ id: meta.id, terkirim: 0, total: 1 })
    meta.status = 'mengirim'; await simpanMeta(meta)
    try {
      const isi = await isiBagian(meta.id)
      const bagian = isi.map((bytes, i) => ({ format: meta.bagian[i].format, bytes, durasiMs: Math.round(meta.bagian[i].durasiMs) }))
      await unggahRekaman({ id: meta.id, cara: meta.cara, info: { ...meta.info, durasiMs: bagian.reduce((t, b) => t + b.durasiMs, 0) }, bagian, kirim, kemajuan: (k) => setKemajuan({ id: meta.id, ...k }) })
      meta.status = 'terkirim'; await simpanMeta(meta)
      await hapusSegmen(meta.id) // salinan di HP boleh dihapus setelah server mengonfirmasi utuh
      setPesanKirim({ jenis: 'sukses', teks: 'Terkirim utuh. Salinan di HP sudah dihapus.' })
      if (sesi.meta?.id === meta.id) { sesi.ubah({ meta: null, keadaan: 'siaga' }); setDengarLokal([]) }
    } catch (e) {
      meta.status = 'gagal'; meta.galat = e.message; await simpanMeta(meta)
      setPesanKirim({ jenis: 'galat', teks: `Belum terkirim: ${e.message}. Rekaman tetap tersimpan di HP; ketuk "Kirim" lagi saat sinyal kembali.` })
    } finally {
      setKemajuan(null); muatLokal(); muatServer()
    }
  }

  return (
    <div class="mx-auto max-w-xl p-3 pb-24 space-y-3">
      <header class="flex items-center justify-between">
        <h1 class="text-xl font-bold">Uji Rekam · Fase 0</h1>
        <Show when={saya()}>{(o) => <span class="badge badge-outline">{o().nama} · {o().peran}</span>}</Show>
      </header>

      <Show when={!saya()}>
        <div class="card bg-base-200"><div class="card-body p-4 gap-2">
          <p>Buka halaman ini lewat tautan uji (berisi token), atau tempel tokennya di sini.</p>
          <form class="join w-full" onSubmit={(e) => { e.preventDefault(); simpanToken(e.currentTarget.token.value); masuk() }}>
            <input name="token" class="input join-item w-full" placeholder="Token uji" autocomplete="off" />
            <button class="btn btn-primary join-item">Masuk</button>
          </form>
          <Show when={galatToken()}><p class="text-error">{galatToken()}</p></Show>
        </div></div>
      </Show>

      <div class="card bg-base-200"><div class="card-body p-4 gap-2 text-sm">
        <h2 class="card-title text-base">Perangkat</h2>
        <p>{perangkat.os} · {perangkat.browser} · format A: <b>{dk.A || 'tidak ada'}</b> · cara B: <b>{dk.B ? 'MP3' : 'tidak ada'}</b> · penahan layar: <b>{dk.wakeLock ? 'ada' : 'tidak ada'}</b></p>
        <label class="flex items-center gap-2">Dibuka dari
          <select class="select select-sm" value={caraBuka()} onChange={(e) => setCaraBuka(e.currentTarget.value)}>
            <For each={Object.entries(CARA_BUKA)}>{([k, l]) => <option value={k}>{l}</option>}</For>
          </select>
        </label>
        <Show when={!dk.mikrofon}>
          <div role="alert" class="alert alert-warning">Browser ini tidak bisa merekam. Bila dibuka dari WhatsApp, ketuk menu ⋮ atau ikon kompas lalu pilih "Buka di Chrome/Safari".</div>
        </Show>
      </div></div>

      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4 gap-3">
        <h2 class="card-title text-base">Rekam</h2>
        <Show when={keadaan() === 'siaga'}>
          <div class="join">
            <button class={`btn join-item ${cara() === 'A' ? 'btn-active' : ''}`} disabled={!dk.A && dk.A !== ''} onClick={() => setCara('A')}>Cara A · MediaRecorder</button>
            <button class={`btn join-item ${cara() === 'B' ? 'btn-active' : ''}`} disabled={!dk.B} onClick={() => setCara('B')}>Cara B · MP3</button>
          </div>
          <button class="btn btn-primary btn-lg" disabled={!saya() || !dk.mikrofon} onClick={mulai}>● Mulai merekam</button>
        </Show>

        <Show when={['merekam', 'dijeda', 'menyiapkan', 'menutup'].includes(keadaan())}>
          <div class="flex items-center gap-3">
            <span class={`badge ${keadaan() === 'merekam' ? 'badge-error' : 'badge-ghost'}`}>{keadaan() === 'merekam' ? '● Merekam' : keadaan() === 'dijeda' ? 'Dijeda' : 'Sebentar…'}</span>
            <span class="font-mono text-3xl" data-uji="durasi">{(detik(), jam(s().durasiMs))}</span>
            <span class="text-sm opacity-70">cara {s().meta?.cara}</span>
          </div>
          <Show when={s().pesanLayar}><p class="text-warning text-sm">{s().pesanLayar}</p></Show>
          <div class="flex gap-2">
            <Show when={keadaan() === 'merekam'} fallback={<button class="btn" disabled={keadaan() !== 'dijeda'} onClick={() => sesi.lanjut()}>▶ Lanjut</button>}>
              <button class="btn" onClick={() => sesi.jeda()}>❚❚ Jeda</button>
            </Show>
            <button class="btn btn-primary" disabled={!['merekam', 'dijeda'].includes(keadaan())} onClick={selesai}>■ Selesai</button>
          </div>
        </Show>

        <Show when={keadaan() === 'terhenti'}>
          <p>Rekaman {jam(s().durasiMs)} tersimpan di HP.</p>
          <div class="flex gap-2">
            <button class="btn btn-primary" onClick={() => sesi.lanjutkan()}>▶ Lanjutkan merekam</button>
            <button class="btn" onClick={async () => { await sesi.ubah({ keadaan: 'siap' }); sesi.meta.status = 'siap'; await simpanMeta(sesi.meta); await siapkanDengar(); muatLokal() }}>Selesai di sini</button>
          </div>
        </Show>

        <Show when={s().pesan}><div role="alert" class="alert alert-warning text-sm">{s().pesan}</div></Show>

        <Show when={keadaan() === 'siap' && s().meta}>
          <p>Rekaman {jam(s().durasiMs)} · cara {s().meta.cara} · {s().meta.bagian.length} bagian</p>
          <For each={dengarLokal()}>{(d, i) => (
            <div><p class="text-xs opacity-70">Bagian {i() + 1} · {d.format} · {mb(d.ukuran)}</p><audio controls preload="metadata" src={d.url} class="w-full" /></div>
          )}</For>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-primary" disabled={!!kemajuan()} onClick={() => kirimRekaman(sesi.meta)}>Kirim</button>
            <Show when={yakinBuang()} fallback={<button class="btn btn-ghost" onClick={() => setYakinBuang(true)}>Rekam ulang</button>}>
              <span class="flex items-center gap-2">Buang rekaman ini? <button class="btn btn-error btn-sm" onClick={buang}>Ya, buang</button><button class="btn btn-sm" onClick={() => setYakinBuang(false)}>Batal</button></span>
            </Show>
          </div>
        </Show>

        <Show when={kemajuan()}>{(k) => (
          <div><progress class="progress progress-primary w-full" value={k().terkirim} max={k().total} /><p class="text-sm">Mengirim potongan {k().terkirim}/{k().total}…</p></div>
        )}</Show>
        <Show when={pesanKirim()}>{(p) => <div role="alert" class={`alert ${p().jenis === 'sukses' ? 'alert-success' : 'alert-error'} text-sm`} data-uji="pesan-kirim">{p().teks}</div>}</Show>
      </div></div>

      <Show when={lokal().filter((m) => m.id !== s().meta?.id).length}>
        <div class="card bg-base-200"><div class="card-body p-4 gap-2">
          <h2 class="card-title text-base">Belum terkirim (tersimpan di HP)</h2>
          <For each={lokal().filter((m) => m.id !== s().meta?.id)}>{(m) => (
            <div class="flex items-center justify-between gap-2 text-sm">
              <span>{new Date(m.dibuat).toLocaleString('id-ID')} · cara {m.cara} · {jam(m.bagian.reduce((t, b) => t + b.durasiMs, 0))} · {m.status}</span>
              <button class="btn btn-sm btn-primary" disabled={!!kemajuan() || !saya()} onClick={() => kirimRekaman(m)}>Kirim</button>
            </div>
          )}</For>
        </div></div>
      </Show>

      <Show when={saya()}>
        <div class="card bg-base-100 border border-base-300"><div class="card-body p-4 gap-2">
          <div class="flex items-center justify-between"><h2 class="card-title text-base">Rekaman di server</h2><button class="btn btn-sm btn-ghost" onClick={muatServer}>Muat ulang</button></div>
          <Show when={server().length} fallback={<p class="text-sm opacity-70">Belum ada rekaman.</p>}>
            <For each={server()}>{(r) => (
              <div class="border-t border-base-300 pt-2 text-sm">
                <div class="flex items-center justify-between gap-2">
                  <span>{r.pemilik} · {new Date(r.dibuat).toLocaleString('id-ID')} · cara {r.cara} · {r.info?.os} {r.info?.browser} · {CARA_BUKA[r.info?.caraBuka] ?? ''} · {r.status === 'utuh' ? jam(r.info?.durasiMs ?? 0) : r.status}</span>
                  <Show when={r.status === 'utuh'}><button class="btn btn-sm" onClick={() => setDiputar(diputar() === r.id ? null : r.id)}>{diputar() === r.id ? 'Tutup' : 'Putar'}</button></Show>
                </div>
                <Show when={diputar() === r.id}><Pemutar rekaman={r} /></Show>
              </div>
            )}</For>
          </Show>
        </div></div>
      </Show>

      <p class="text-xs opacity-60">Halaman uji, bukan aplikasi akhir. Pakai rekaman contoh, bukan rekaman peserta.</p>
    </div>
  )
}

/** Memutar rekaman dari server: audio diambil dengan token di header, lalu diputar dari object URL lokal. */
function Pemutar(props) {
  const [bagian, setBagian] = createSignal([])
  const [galat, setGalat] = createSignal(null)
  const [laju, setLaju] = createSignal(1)
  const [hasilGeser, setHasilGeser] = createSignal({})
  const urls = []
  onSettled(async () => {
    try {
      const hasil = []
      for (let b = 0; b < props.rekaman.bagian.length; b++) {
        const res = await kirim(`/api/rekaman/${props.rekaman.id}/bagian/${b}/audio`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        urls.push(url)
        hasil.push({ url, ukuran: blob.size, format: props.rekaman.bagian[b].format, durasiMs: props.rekaman.bagian[b].durasiMs })
      }
      setBagian(hasil)
    } catch (e) { setGalat(`Gagal mengambil audio: ${e.message}`) }
  })
  onCleanup(() => urls.forEach((u) => URL.revokeObjectURL(u)))
  const els = []
  const ujiGeser = (i) => {
    const el = els[i]
    el.pause()
    const tujuan = (Number.isFinite(el.duration) ? el.duration : (bagian()[i].durasiMs ?? 0) / 1000) * 0.9
    el.currentTime = tujuan
    setTimeout(() => setHasilGeser((h) => ({ ...h, [i]: `durasi ${Number.isFinite(el.duration) ? el.duration.toFixed(1) + ' dtk' : el.duration} · geser ke ${tujuan.toFixed(1)} → ${el.currentTime.toFixed(1)} dtk` })), 800)
  }
  return (
    <div class="mt-2 space-y-2">
      <Show when={galat()}><p class="text-error">{galat()}</p></Show>
      <Show when={!galat() && !bagian().length}><span class="loading loading-dots loading-sm" /></Show>
      <label class="flex items-center gap-2">Kecepatan
        <select class="select select-xs" value={laju()} onChange={(e) => { const v = Number(e.currentTarget.value); setLaju(v); els.forEach((el) => { el.playbackRate = v }) }}>
          <For each={[0.75, 1, 1.25, 1.5]}>{(v) => <option value={v}>{v}x</option>}</For>
        </select>
      </label>
      <For each={bagian()}>{(b, i) => (
        <div>
          <p class="text-xs opacity-70">Bagian {i() + 1}/{bagian().length} · {b.format} · {mb(b.ukuran)} · tercatat {jam(b.durasiMs ?? 0)}</p>
          <audio ref={(el) => { els[i()] = el }} controls preload="metadata" src={b.url} class="w-full"
            onPlay={(e) => { e.currentTarget.playbackRate = laju() }}
            onEnded={() => els[i() + 1]?.play()} />
          <button class="btn btn-xs" onClick={() => ujiGeser(i())}>Uji geser ke 90%</button>
          <Show when={hasilGeser()[i()]}><span class="text-xs ms-2" data-uji="hasil-geser">{hasilGeser()[i()]}</span></Show>
        </div>
      )}</For>
    </div>
  )
}
