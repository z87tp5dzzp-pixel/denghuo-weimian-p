const CACHE = 'dhwmp-49bc44ee67';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'style.css?v=49bc44ee67', 'engine.js?v=49bc44ee67', 'ui.js?v=49bc44ee67', 'data/script.json?v=49bc44ee67']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dhwmp-') && k !== CACHE && k !== 'dhwmp-media').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/\/(img|audio)\//.test(u.pathname)) {
    e.respondWith(caches.open('dhwmp-media').then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok && r.status === 200) c.put(req, r.clone()); return r; }))));
    return;
  }
  e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put(req, r.clone())); return r; }).catch(() => caches.match(req)));
});
