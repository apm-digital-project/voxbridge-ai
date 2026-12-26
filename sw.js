/* Service worker: menyimpan berkas tampilan supaya aplikasi terbuka seketika dan tetap bisa dibuka saat offline.
   Data dari server TIDAK pernah disimpan di sini. Naikkan VERSI setiap kali memperbarui berkas di GitHub. */
const VERSI = 'vb-1.0.0', V = '?v=1.0.0';
const ASET = ['./', 'index.html', 'manifest.json', 'css/app.css' + V, ...['config', 'ikon', 'bahasa', 'inti', 'katalog', 'suara', 'qr', 'cetak', 'hal-umum', 'hal-sesi', 'hal-chat', 'hal-akun', 'app'].map(f => 'js/' + f + '.js' + V), 'fonts/nunito.woff2', 'fonts/inter.woff2', 'fonts/inter-cyr.woff2', 'img/langit.webp', 'img/voxi-sapa.webp', 'img/voxi-dengar.webp', 'img/voxi-login.webp', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('vb-') && n !== VERSI && n !== 'vb-berkas').map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then(c => c.put('index.html', s)); } return r; }).catch(() => caches.match('index.html'))); return; }
  /* config.js selalu dicek ke jaringan dulu supaya URL server yang baru langsung terpakai */
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const s = r.clone(); caches.open(VERSI).then(c => c.put(e.request, s)); return r; }).catch(() => caches.match(e.request))); return; }
  e.respondWith(caches.match(e.request).then(h => { const j = fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then(c => c.put(e.request, s)); } return r; }); if (h) { j.catch(() => { }); return h; } return j; }));
});
