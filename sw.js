// Hors-ligne. À la publication, outils/assembler.mjs remplit VERSION et FICHIERS.
// Sur l'ordinateur (npm run essai) la liste est vide : rien n'est mis en cache, chaque modification se voit tout de suite.
const VERSION = 'essai';
const FICHIERS = {};

const CACHE = `veille-${VERSION}`;

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Tout ou rien : l'empreinte garantit qu'on ne mélange jamais deux versions.
    await Promise.all(Object.entries(FICHIERS).map(async ([chemin, empreinte]) => {
      const reponse = await fetch(`${chemin}?v=${encodeURIComponent(empreinte.slice(-12))}`, { cache: 'reload', integrity: empreinte });
      if (!reponse.ok) throw new Error(`${chemin} : ${reponse.status}`);
      await cache.put(chemin, reponse);
    }));
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const cle of await caches.keys()) {
      if (cle.startsWith('veille-') && cle !== CACHE) await caches.delete(cle);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (ev) => {
  if (ev.data === 'activer') self.skipWaiting();
});

self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET' || !Object.keys(FICHIERS).length) return;
  if (new URL(request.url).origin !== location.origin) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cle = request.mode === 'navigate' ? 'index.html' : request;
    return (await cache.match(cle, { ignoreSearch: true })) ?? fetch(request);
  })());
});
