const CACHE_NAME = 'lamsa-decor-v1';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './images/work-purple-ceiling.jpg',
  './images/work-purple-medallion.jpg',
  './images/idea-olive-arch.jpg',
  './images/idea-charcoal-mustard.jpg',
  './images/idea-terracotta-charcoal.jpg',
  './images/idea-burgundy-panel.jpg',
  './images/idea-plum-modern.jpg'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Skip cross-origin requests (e.g., WhatsApp / Facebook links) except allow caching Tailwind CDN script
  const isSameOrigin = url.origin === self.location.origin;

  if (req.mode === 'navigate' || (isSameOrigin && url.pathname.endsWith('.html'))) {
    // Network-first for HTML so app updates arrive immediately when online
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  if (isSameOrigin || url.hostname === 'www.gstatic.com') {
    // Cache-first with background refresh for icons, gallery images, and Tailwind runtime
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, clone));
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
  }
});
