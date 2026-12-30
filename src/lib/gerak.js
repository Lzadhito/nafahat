// Gerakan yang butuh JS: bagian halaman yang naik saat tergulir ke layar. Gerakan lainnya ada di src/gerak.css.
const JEDA = 70 // antar-elemen yang muncul bersamaan

/** Selesai begitu layar pembuka tidak lagi menutupi aplikasi. */
const tanpaPembuka = () => new Promise((selesai) => {
  const akar = document.documentElement
  if (!('pembuka' in akar.dataset)) return selesai()
  const amat = new MutationObserver(() => { if (!('pembuka' in akar.dataset)) { amat.disconnect(); selesai() } })
  amat.observe(akar, { attributes: true, attributeFilter: ['data-pembuka'] })
})

/**
 * Sembunyikan `daftar` elemen, lalu munculkan masing-masing saat pertama kali terlihat. Mengembalikan pembersihnya.
 * Bila gerakan dikurangi atau peramban lama, semuanya dibiarkan tampil.
 */
export function munculSaatTerlihat(daftar) {
  const semua = [...daftar]
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  let hidup = true
  const amat = new IntersectionObserver((isi) => {
    isi.filter((x) => x.isIntersecting).forEach(({ target }, i) => {
      amat.unobserve(target)
      target.style.opacity = ''
      target.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: i * JEDA, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' })
    })
  }, { rootMargin: '0px 0px -32px 0px' })
  for (const el of semua) el.style.opacity = '0'
  tanpaPembuka().then(() => { if (hidup) for (const el of semua) amat.observe(el) })
  return () => { hidup = false; amat.disconnect(); for (const el of semua) el.style.opacity = '' }
}

/**
 * Terbangkan salinan kata-kata mushaf dari tengah bawah layar ke tempatnya, satu per satu. `wadah` adalah kotak
 * mushaf yang bisa digulir. Mengembalikan pembersihnya.
 */
export function terbangkanKata(wadah, daftar) {
  const kata = [...daftar].slice(0, 14)
  if (!kata.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const salinan = []
  const bersihkan = () => { for (const x of salinan.splice(0)) x.remove(); for (const el of kata) el.style.opacity = '' }
  for (const el of kata) el.style.opacity = '0'
  // Ditunda sampai lembarnya selesai naik, supaya letak tujuannya sudah tetap.
  const jeda = setTimeout(() => {
    wadah.scrollTo({ top: Math.max(0, kata[0].offsetTop - wadah.clientHeight / 3), behavior: 'instant' })
    wadah.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    kata.forEach((el, i) => {
      const r = el.getBoundingClientRect()
      // Kata di luar bagian mushaf yang terlihat tidak perlu terbang.
      const kotak = wadah.getBoundingClientRect()
      if (r.bottom > kotak.bottom || r.top < kotak.top) { el.style.opacity = ''; return }
      const bungkus = document.createElement('div')
      bungkus.className = 'kata-terbang arab-quran mushaf-teks'
      bungkus.setAttribute('aria-hidden', 'true')
      Object.assign(bungkus.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` })
      const tiruan = el.cloneNode(true)
      tiruan.style.opacity = '1'
      tiruan.removeAttribute('data-baru')
      bungkus.append(tiruan)
      document.body.append(bungkus)
      salinan.push(bungkus)
      const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight - 90 - r.top
      bungkus.animate([{ transform: `translate(${dx}px, ${dy}px) scale(1.6)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: i * 140, easing: 'cubic-bezier(.3, .8, .3, 1)', fill: 'both' })
        .finished.then(() => {
          bungkus.remove()
          el.style.opacity = ''
          el.animate([{ backgroundColor: 'var(--color-accent)', boxShadow: '0 0 0 6px rgb(217 169 91 / .45)' }, { boxShadow: '0 0 0 0 rgb(217 169 91 / 0)' }], { duration: 700 })
        }, () => {})
    })
  }, 600)
  return () => { clearTimeout(jeda); bersihkan() }
}
