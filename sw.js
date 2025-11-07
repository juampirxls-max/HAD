const CACHE_NAME = 'historias-argentinas-v2'; // Versión actualizada para forzar la actualización
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/index.tsx',
  '/App.tsx',
  '/types.ts',
  '/services/geminiService.ts',
  '/utils/audioUtils.ts',
  '/components/Header.tsx',
  '/components/StoryCard.tsx',
  '/components/Loader.tsx',
  '/components/icons/PlayIcon.tsx',
  '/components/icons/StopIcon.tsx',
  '/components/icons/ChevronLeftIcon.tsx',
  '/components/icons/ChevronRightIcon.tsx',
  '/icon-192.png',
  '/icon-512.png'
];

// Instala el service worker y guarda los archivos base en el caché
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache abierto, guardando archivos de la aplicación');
        return cache.addAll(urlsToCache);
      })
  );
});

// Intercepta las peticiones de red
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // 1. Primero, intenta servir desde el caché (Cache First)
      // Esto hace que la app cargue muy rápido.
      const cachedResponse = await cache.match(event.request);
      if (cachedResponse) {
        return cachedResponse;
      }

      try {
        // 2. Si no está en el caché, intenta obtenerlo de la red
        const networkResponse = await fetch(event.request);

        // 3. Si la red devuelve un error (ej. 404) Y es una navegación
        // (el usuario está tratando de abrir una página), sirve el index.html principal.
        // ¡Esta es la solución al problema de la URL no encontrada!
        if (!networkResponse.ok && event.request.mode === 'navigate') {
          return await cache.match('/index.html');
        }

        // Si la respuesta es válida, la devolvemos
        return networkResponse;
        
      } catch (error) {
        // 4. Si la red falla completamente (sin conexión)
        // y es una navegación, también servimos el index.html principal.
        if (event.request.mode === 'navigate') {
          return await cache.match('/index.html');
        }
        // Para otros recursos como imágenes o APIs que no estén en caché, fallará.
        throw error;
      }
    })()
  );
});

// Elimina cachés antiguos cuando el service worker se activa
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Eliminando caché antiguo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
