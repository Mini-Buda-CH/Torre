// Red primero y caché si no hay conexión. La partida necesita red de todos modos.

const CACHE = 'torre-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url);

  if (evento.request.method !== 'GET' || url.origin !== location.origin) {
    return;
  }

  const desdeRed = fetch(evento.request).then((respuesta) => {
    const copia = respuesta.clone();

    caches.open(CACHE).then((cache) => cache.put(evento.request, copia));

    return respuesta;
  });

  evento.respondWith(desdeRed.catch(() => caches.match(evento.request, { ignoreSearch: true })));
});
