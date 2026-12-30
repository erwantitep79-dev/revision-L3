/* Révisions : tout est mis en cache au premier lancement, puis l'appli marche sans réseau.
   Changer V à chaque mise à jour : l'appli se recharge d'elle-même à l'ouverture (sauf en pleine séance). */
const V = 'rv-2026-12-30-a';
/* Vidéos et podcasts (dossier bx) : gardés à part, ils survivent aux mises à jour de l'appli. Leur nom change avec leur contenu. */
const MEDIA = 'rv-media-1';
const FILES = ['./', 'index.html', 'app.css', 'engine.js', 'journee.js', 'journee-ui.js', 'app.js', 'arene.css', 'bix.js', 'jeux.js', 'arene.js', 'cpc.js', 'articles.js', 'defs.js', 'calcul.js', 'polices/unbounded.woff2', 'data.enc', 'bixente.enc', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-bix-180.png', 'icon-bix-512.png', 'FORMAT_PACK.md'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (/\/bx\/[^/]+$/.test(new URL(r.url).pathname)) { e.respondWith(caches.open(MEDIA).then(c => c.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.status === 200) c.put(r, res.clone()).catch(() => {}); return res; })))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
