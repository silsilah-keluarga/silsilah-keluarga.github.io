/* sw.js – aplikasi tetap terbuka tanpa internet. Hanya kerangka aplikasi yang disimpan di sini;
   isi silsilah ada di IndexedDB setelah masuk, dan panggilan ke server tidak pernah disimpan. */
const C = 'silsilah-2.3-f7dd02a8', A = ['./', 'index.html', 'config.js', 'font.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.all(A.map(u => fetch(u, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('silsilah-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
/* Foto dari menu Bagikan Android: disimpan dulu di perangkat (kv 'bagi'), lalu aplikasi dibuka dan mengambilnya. Tidak ada yang dikirim ke luar di sini. */
const titip = isi => new Promise((ok, no) => {
  const r = indexedDB.open('silsilah', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('foto'); }; r.onerror = () => no(r.error);
  r.onsuccess = () => { const d = r.result, t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(isi, 'bagi'); t.oncomplete = () => { d.close(); ok(); }; t.onabort = t.onerror = () => { d.close(); no(t.error); }; };
});
const terima = async q => { try { const f = (await q.formData()).getAll('foto').filter(x => x && x.size); if (!f.length) throw new Error('tidak ada foto'); await titip({ w: Date.now(), n: f.length, f: f.slice(0, 10) }); return Response.redirect('./#bagikan', 303); } catch (x) { console.warn('Silsilah:', x && x.message || x); return Response.redirect('./#bagikan-gagal', 303); } };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (/\/(ucapan|data)(\.\w+|-ikon\.png)?$/.test(u.pathname)) return;   // halaman ucapan dan tautan nama selalu dari internet
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/bagikan')) return e.respondWith(terima(e.request)); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
/* ---------- notifikasi ----------
   Pesan pushnya kosong. Isinya ditanyakan ke server memakai tanda masuk di perangkat ini; bila tidak ada internet, ulang tahun dibaca dari data di perangkat.
   kv 'notif' = { api, saya, sapa: { id: 'Paklik Joko' } }, ditulis aplikasi. */
const kv = (cara, f) => new Promise((ok, no) => { const r = indexedDB.open('silsilah', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('foto'); }; r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('kv', cara), q = f(t.objectStore('kv')); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onabort = t.onerror = () => { d.close(); no(t.error); }; }; });
const hariUltah = S => { const k = new Date(), th = k.getFullYear(), kabisat = new Date(th, 2, 0).getDate() === 29, r = []; for (const id in S && S.orang || {}) { const o = S.orang[id], m = /^(?:\d{4}|-)-(\d\d)-(\d\d)$/.exec(o.lahir && o.lahir.t || ''); if (m && !o.wafat && !['kira', 'sebelum', 'sesudah', 'antara'].includes(o.lahir.k) && +m[1] === k.getMonth() + 1 && (+m[1] === 2 && +m[2] === 29 && !kabisat ? 28 : +m[2]) === k.getDate()) r.push({ id, nama: o.nama || 'Tanpa nama' }); } return r; };
async function datang() {
  const baca = k => kv('readonly', s => s.get(k)).catch(() => null), n = await baca('notif') || {}, isi = await baca('isi') || {}; let h = null;
  try { const l = await self.registration.pushManager.getSubscription(), c = new AbortController(), t = setTimeout(() => c.abort(), 12000); if (n.api && isi.tanda && l) { const r = await fetch(n.api, { method: 'POST', body: JSON.stringify({ a: 'kabar', tanda: isi.tanda, alamat: l.endpoint }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: c.signal }).then(x => x.json()); if (r.ok) h = r; } clearTimeout(t); } catch (x) { console.warn('Silsilah:', x && x.message || x); }
  const hari = new Date().toDateString(), J = h ? h.jenis : [], tampil = (judul, teks, tag, buka, tombol) => self.registration.showNotification(judul, { body: teks, tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', lang: 'id', data: { buka }, ...(tombol ? { actions: [{ action: 'ucapan', title: tombol }] } : {}) }); let ada = false;
  const U = h && J.includes('ultah') ? h.ultah : !J.length && await baca('ultahTampil') !== hari ? hariUltah(isi.S) : [];
  if (U.length) {
    ada = true; await kv('readwrite', s => s.put(hari, 'ultahTampil')).catch(() => null); const nm = x => (n.sapa || {})[x.id] || x.nama, L = U.filter(x => x.id !== n.saya);
    if (L.length < U.length) await tampil('Selamat ulang tahun!', 'Hari ini hari Anda. Keluarga besar ikut senang.', 'saya', '#pengingat');
    if (L.length === 1) await tampil(nm(L[0]) + ' ulang tahun hari ini', 'Ketuk untuk mengirim ucapan.', 'ultah', '#ucapan=' + L[0].id, 'Kirim ucapan'); else if (L.length) await tampil(L.length + ' orang ulang tahun hari ini', L.map(nm).join(', '), 'ultah', '#pengingat', 'Kirim ucapan');
  }
  if (J.includes('usul') && h.usul) { ada = true; await tampil(h.usul + ' usulan menunggu persetujuan', 'Ketuk untuk memeriksanya.', 'usul', '#usulan'); }
  if (J.includes('minta') && h.minta) { ada = true; await tampil(h.minta + ' permintaan akses', 'Ketuk untuk melihat siapa yang meminta.', 'minta', '#akses'); }
  if (J.includes('buka')) { ada = true; await tampil('Nama terbuka lewat tebakan', 'Penerima tautan menebak satu nama dengan benar. Ketuk untuk melihatnya.', 'buka', '#akses'); }
  if (J.includes('admin')) { ada = true; await tampil('Anda sekarang admin cabang', 'Usulan di wilayah Anda bisa Anda putuskan. Ketuk untuk melihatnya.', 'admin', '#usulan'); }
  if (J.includes('putus')) { ada = true; await tampil('Isian Anda sudah diperiksa', 'Ketuk untuk melihat hasilnya.', 'putus', '#usulan'); }
  if (J.includes('cabang')) { ada = true; await tampil('Cabang keluarga terbuka untuk Anda', 'Ketuk untuk melihatnya di pohon.', 'cabang', '#pohon'); }
  if (J.includes('jawab')) { ada = true; await tampil('Permintaan Anda sudah dijawab', 'Ketuk untuk membuka silsilah.', 'jawab', '#pohon'); }
  if (J.includes('contoh')) { ada = true; await tampil('Notifikasi sudah menyala', 'Nanti di sini muncul nama yang berulang tahun.', 'contoh', '#pengingat'); }
  if (!ada) await tampil('Silsilah Keluarga', 'Ada kabar baru. Ketuk untuk membukanya.', 'kabar', '#pengingat');
}
self.addEventListener('push', e => e.waitUntil(datang()));
self.addEventListener('notificationclick', e => { e.notification.close(); const b = (e.notification.data || {}).buka || '#pengingat'; e.waitUntil(self.clients.matchAll({ type: 'window' }).then(L => { const c = L.find(x => !/\/(ucapan|data)(\.html)?(#|$)/.test(x.url)); if (!c) return self.clients.openWindow('./' + b); c.postMessage({ buka: b }); return c.focus(); })); });
