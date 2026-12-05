// Hanya menangani push. Tidak menyimpan cache apa pun.
self.addEventListener('push', (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(d.judul ?? 'Belajar Islam Perlahan', {
    body: d.isi, icon: 'icon-192.png', tag: 'pengingat', data: { url: d.url ?? './' },
  })); // iOS mewajibkan setiap push menampilkan notifikasi
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((c) => (c.length ? c[0].focus() : clients.openWindow(e.notification.data.url))));
});
