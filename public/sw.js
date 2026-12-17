// Service worker minimal supaya bisa dipasang sebagai ikon. Tidak menyimpan API atau audio di cache.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
