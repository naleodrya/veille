// Hors-ligne. À la publication, outils/assembler.mjs remplit VERSION et FICHIERS.
// Sur l'ordinateur (npm run essai) la liste est vide : rien n'est mis en cache, chaque modification se voit tout de suite.
const VERSION = 'essai';
const FICHIERS = {};

const CACHE = `veille-${VERSION}`;

/** Un fichier qui n'a pas changé se reprend dans la version d'avant, au lieu d'être retéléchargé. Son empreinte fait foi. */
async function reprendre(chemin, empreinte, avant) {
  try {
    for (const ancien of avant) {
      const reponse = await ancien.match(chemin);
      if (!reponse) continue;
      const somme = await crypto.subtle.digest('SHA-256', await reponse.clone().arrayBuffer());
      if (`sha256-${btoa(String.fromCharCode(...new Uint8Array(somme)))}` === empreinte) return reponse;
    }
  } catch { /* on le retélécharge */ }
  return null;
}

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const avant = await Promise.all((await caches.keys()).filter((c) => c.startsWith('veille-') && c !== CACHE).map((c) => caches.open(c)));
    // Tout ou rien : l'empreinte garantit qu'on ne mélange jamais deux versions.
    await Promise.all(Object.entries(FICHIERS).map(async ([chemin, empreinte]) => {
      const reponse = await reprendre(chemin, empreinte, avant) ?? await fetch(`${chemin}?v=${encodeURIComponent(empreinte.slice(-12))}`, { cache: 'reload', integrity: empreinte });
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
