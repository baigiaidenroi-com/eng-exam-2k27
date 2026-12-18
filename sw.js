const CACHE_NAME = 'ees-cache-v5.5.0';
const PRECACHE = ['./', './index.html', './manifest.json', './data/qcvn_manifest.json', './data/qcvn_formulas.json', './data/dict_manifest.json', './data/gloss_vi.json'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (ev) => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET') return;
  if (url.pathname.endsWith('version.json') || url.pathname.startsWith('/api/')) {
    ev.respondWith(fetch(ev.request, { cache: 'no-store' }));
    return;
  }
  if (ev.request.mode === 'navigate' || url.pathname.endsWith('index.html')) {
    ev.respondWith(
      fetch(ev.request).then((res) => {
        const cp = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(ev.request, cp));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  if (url.hostname === 'cdnjs.cloudflare.com' && url.pathname.includes('pdf.js')) {
    ev.respondWith(caches.match(ev.request).then((hit) => hit || fetch(ev.request).then((res) => {
      const cp = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(ev.request, cp)); return res;
    })));
    return;
  }
  ev.respondWith(caches.match(ev.request).then((hit) => hit || fetch(ev.request)));
});
