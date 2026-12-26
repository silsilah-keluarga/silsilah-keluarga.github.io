/* sw.js – aplikasi tetap terbuka tanpa internet. Hanya kerangka aplikasi yang disimpan di sini;
   isi silsilah ada di IndexedDB setelah masuk, dan panggilan ke server tidak pernah disimpan. */
const C = 'silsilah-1.5-492a546e', A = ['./', 'index.html', 'config.js', 'font.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.all(A.map(u => fetch(u, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('silsilah-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
/* Foto dari menu Bagikan Android: disimpan dulu di perangkat (kv 'bagi'), lalu aplikasi dibuka dan mengambilnya. Tidak ada yang dikirim ke luar di sini. */
const titip = isi => new Promise((ok, no) => {
  const r = indexedDB.open('silsilah', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('foto'); }; r.onerror = () => no(r.error);
  r.onsuccess = () => { const d = r.result, t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(isi, 'bagi'); t.oncomplete = () => { d.close(); ok(); }; t.onabort = t.onerror = () => { d.close(); no(t.error); }; };
});
const terima = async q => { try { const f = (await q.formData()).getAll('foto').filter(x => x && x.size); if (!f.length) throw new Error('tidak ada foto'); await titip({ w: Date.now(), n: f.length, f: f.slice(0, 10) }); return Response.redirect('./#bagikan', 303); } catch (x) { console.warn('Silsilah:', x && x.message || x); return Response.redirect('./#bagikan-gagal', 303); } };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/bagikan')) return e.respondWith(terima(e.request)); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
