/* Nika. – service worker: app radi i bez interneta.
   Stranica: prvo mreža (da uvijek dobije najnoviju verziju), ako nema mreže – spremljena kopija.
   Slike, ikone, fontovi: iz spremljene kopije, a u pozadini se osvježe. */
const C = 'nika-v1';
const CORE = ['./', './index.html', './manifest.json', './icon.png',
  './img/kal.jpg', './img/fin.jpg', './img/kin.jpg', './img/os.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.pathname.endsWith('version.txt')) return; // uvijek s mreže (provjera nove verzije)

  if (r.mode === 'navigate' || u.pathname.endsWith('.html')) {
    e.respondWith(
      fetch(r).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put('./index.html', cp)); }
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(m => {
      const net = fetch(r).then(res => {
        if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => m);
      return m || net;
    })
  );
});
