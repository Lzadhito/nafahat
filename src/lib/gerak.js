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
