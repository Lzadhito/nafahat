// Lapisan berwarna peta Sirah. Mewarnai kanvas besar atau topeng SVG di setiap bingkai membuat HP tersendat, jadi
// kanvas utama hanya dilukis saat diam. Selama pena berjalan, bercak-bercak yang sudah jadi tinggal dimunculkan.
const LEBAR = 400, TOPENG = 1 / 6, JARI = 175, JARAK = 85, PINGGIR = 24
const TINTA = '#4a3327'

const kanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) })

/** Gambar SVG terpisah dari halaman, jadi warna dari variabel CSS ditulis langsung di dalamnya. */
async function muatDunia({ svg, tinggi, tulisan }, skala) {
  const contoh = document.body.appendChild(Object.assign(document.createElement('i'), { className: 'sirah-warna', hidden: true }))
  const gaya = getComputedStyle(contoh)
  const teks = svg.replace(/var\((--[\w-]+)(?:, ?([^)]+))?\)/g, (_, n, bawaan) => gaya.getPropertyValue(n).trim() || bawaan).replace('<svg ', `<svg width="${LEBAR * skala}" height="${tinggi * skala}" `)
  contoh.remove()
  const g = new Image()
  g.src = `data:image/svg+xml,${encodeURIComponent(teks)}`
  await g.decode()
  const k = kanvas(LEBAR * skala, tinggi * skala)
  const c = k.getContext('2d')
  c.drawImage(g, 0, 0, k.width, k.height)
  if (tulisan) { // huruf halaman tidak terbaca di dalam gambar SVG, jadi ditulis di sini
    await document.fonts.load('19px Gloock').catch(() => {})
    c.scale(skala, skala); c.translate(tulisan.x, tulisan.y); c.rotate(-Math.PI / 2)
    c.font = '19px Gloock, Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#fffcf7'
    c.fillText(tulisan.teks, 0, 0)
  }
  return k
}

/** Siapkan `el` (canvas). Hasilnya: warnai(panjang, penuh) untuk keadaan diam, dan bercak(titik, panjang) untuk gerakan. */
export async function siapkanKanvas(el, gambar) {
  const { jalur, tinggi } = gambar
  const lebar = el.parentElement.clientWidth
  // Peta panjang di layar rapat dibatasi sekitar 5 juta piksel supaya memorinya wajar.
  const skala = Math.min((lebar * devicePixelRatio) / LEBAR, Math.sqrt(5e6 / (LEBAR * tinggi)))
  const dunia = await muatDunia(gambar, skala)
  const jalan = new Path2D(jalur)

  const tintai = (c, panjang) => { c.setLineDash([Math.max(panjang, 0.1), 1e5]); c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = TINTA; c.stroke(jalan) }

  /** Warnai tanah di sekitar jalan sepanjang `panjang` dari awal, lalu goreskan tintanya. */
  function warnai(panjang, penuh) {
    const garis = [Math.max(panjang, 0.1), 1e5]
    // Topeng yang kecil sekali melunak sendiri saat dibesarkan.
    // Pinggirnya dilebihkan supaya warna di tepi layar tidak ikut melunak.
    const topeng = kanvas((LEBAR + 2 * PINGGIR) * TOPENG, (tinggi + 2 * PINGGIR) * TOPENG), m = topeng.getContext('2d'), BANYAK = 12
    m.scale(TOPENG, TOPENG); m.translate(PINGGIR, PINGGIR)
    m.lineCap = 'round'; m.strokeStyle = '#fff'
    m.setLineDash(garis)
    for (let i = 0; i < BANYAK; i++) { m.globalAlpha = (i + 1) / BANYAK; m.lineWidth = 2 * JARI - i * 9; m.stroke(jalan) }
    el.width = dunia.width; el.height = dunia.height
    const c = el.getContext('2d')
    if (!penuh) {
      c.drawImage(topeng, -PINGGIR * skala, -PINGGIR * skala, (topeng.width / TOPENG) * skala, (topeng.height / TOPENG) * skala)
      c.globalCompositeOperation = 'source-in'
    }
    c.drawImage(dunia, 0, 0)
    c.globalCompositeOperation = 'source-over'
    c.scale(skala, skala)
    tintai(c, panjang)
  }

  /** Satu bercak tanah berwarna berpusat di `titik`, sebagai canvas yang siap ditempel di atas peta. Tinta sepanjang `panjang` ikut, supaya tidak tertutup. */
  function bercak({ x, y }, panjang) {
    const s = Math.min(skala, 2), sisi = 2 * JARI, k = kanvas(sisi * s, sisi * s), c = k.getContext('2d')
    const g = c.createRadialGradient(JARI, JARI, JARI - 54, JARI, JARI, JARI)
    for (const [p, a] of [[0, 1], [0.25, 0.85], [0.5, 0.5], [0.75, 0.15], [1, 0]]) g.addColorStop(p, `rgb(0 0 0 / ${a})`)
    c.scale(s, s)
    c.fillStyle = g; c.fillRect(0, 0, sisi, sisi)
    c.globalCompositeOperation = 'source-in'
    c.translate(JARI - x, JARI - y)
    c.drawImage(dunia, 0, 0, LEBAR, tinggi)
    c.globalCompositeOperation = 'source-over'
    if (panjang) tintai(c, panjang)
    Object.assign(k.style, { left: `${((x - JARI) / LEBAR) * 100}%`, top: `${((y - JARI) / tinggi) * 100}%`, width: `${(sisi / LEBAR) * 100}%` })
    return k
  }
  return { warnai, bercak, jarak: JARAK }
}
