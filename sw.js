/* Referti Rapidi: funzionamento senza rete.
   - la pagina viene sempre cercata prima online (così gli aggiornamenti arrivano subito),
     e se manca la rete si usa l'ultima copia salvata;
   - le librerie di accesso Google vengono tenute in copia;
   - i dati di Firestore NON passano di qui (vanno sempre online). */
const CACHE = 'referti-v1';
const BASE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const keep = (req, res) => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // prima la rete (senza cache del browser), poi la copia salvata
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => keep(req, res))
      .catch(() => caches.match(req).then(m => m || caches.match('./index.html'))));
  } else if (url.hostname === 'www.gstatic.com') {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => keep(req, res))));
  }
});
