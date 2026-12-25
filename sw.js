// Laat de app ook zonder internet starten. Eerst het nieuwste van internet, anders de bewaarde versie.
const N = 'kamer-1', B = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/kern.js', 'js/basis.js', 'js/darts.js', 'js/spellen.js', 'js/stats.js', 'js/kamer.js', 'js/muziek.js', 'js/spotify.js', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'icoon.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(N).then((c) => c.addAll(B)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('kamer-') && x !== N).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('versie.json') || u.search) return;
  e.respondWith((async () => { const c = await caches.open(N); try { const r = await Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, n) => setTimeout(n, 4000))]); if (r?.ok) c.put(e.request, r.clone()); return r; } catch { return await c.match(e.request) || fetch(e.request); } })());
});
