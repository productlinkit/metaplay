// MetaPlay service worker: keeps pages working when the connection drops.
// Pages and CSS/JS: network first, saved copy when offline (so a deploy shows up on the next online visit).
// Images and fonts: saved copy first for speed, refreshed in the background for the next visit.
// A page never opened before falls back to /offline.html instead of the browser's error page.
const CACHE = 'mp-v1';
const SHELL = ['/offline.html', '/metaplay/img/logo-2.webp', '/metaplay/img/logo-2-dark.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = (req, res) => {
  if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // CMS data and images are handled by the page itself

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => save(req, res)).catch(() =>
      caches.match(req).then(hit => hit || caches.match(req, { ignoreSearch: true }))
        .then(hit => hit || caches.match('/offline.html'))));
    return;
  }
  if (req.destination === 'image' || req.destination === 'font') {
    const net = fetch(req).then(res => save(req, res));
    e.respondWith(caches.match(req).then(hit => { if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; }));
    return;
  }
  e.respondWith(fetch(req).then(res => save(req, res)).catch(() => caches.match(req)));
});
