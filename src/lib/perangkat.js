// Info perangkat untuk laporan uji fase 0.
export function infoPerangkat() {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const android = /Android/.test(ua)
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  const browser = /CriOS/.test(ua) ? 'Chrome iOS' : /FxiOS/.test(ua) ? 'Firefox iOS' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Edg/.test(ua) ? 'Edge' : /Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'lain'
  // Browser di dalam WhatsApp tidak selalu bisa dikenali dari user agent; penguji memilihnya sendiri.
  const wa = /WhatsApp/i.test(ua) || (android && /; wv\)/.test(ua))
  return {
    os: ios ? 'iOS' : android ? 'Android' : 'lain',
    browser,
    caraBukaTebakan: standalone ? 'ikon' : wa ? 'whatsapp' : 'browser',
    ua,
  }
}

export const CARA_BUKA = { browser: 'Browser biasa', whatsapp: 'Browser di dalam WhatsApp', ikon: 'Ikon layar utama' }
