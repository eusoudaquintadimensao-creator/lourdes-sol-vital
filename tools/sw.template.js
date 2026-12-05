// Service worker gerado por tools/build.mjs — não editar public/sw.js à mão.
const VERSAO = '__VERSAO__';
const CASCA = 'sv-casca-' + VERSAO, VOZ = 'sv-voz-v1';
const PRE = __ARQUIVOS__;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CASCA).then((c) => c.addAll(PRE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('sv-casca-') && k !== CASCA).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('/'))); return; }
  if (u.pathname.startsWith('/voz/')) { // áudios da Aurora: sob demanda, guardados depois da 1ª escuta
    if (e.request.headers.has('range')) return;
    e.respondWith(caches.open(VOZ).then(async (c) => { const hit = await c.match(u.pathname); if (hit) return hit; const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(u.pathname, r.clone()); return r; }));
    return;
  }
  e.respondWith(caches.match(u.pathname).then((hit) => hit || fetch(e.request)));
});
