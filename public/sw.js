// Money Spending Board service worker.
// CACHE_NAME is kept in sync with package.json's version by
// scripts/set-sw-cache-version.js (run as part of `npm run build`), so a
// version bump alone is enough for `activate` to clear out the previous
// version's cache — don't hand-edit this line, it gets overwritten on build.
const CACHE_NAME = 'msb-shell-v1.24.0';

const SHELL_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/offline.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Cross-origin requests (notably Supabase API calls) are never
    // intercepted or cached — always go straight to the network.
    return;
  }

  if (url.pathname === '/version.json') {
    // Update-check poll (src/hooks/useUpdateCheck.ts) must always see the
    // freshly deployed file, never a cached copy.
    return;
  }

  if (request.mode === 'navigate') {
    // `cache: 'no-store'` (and fetching the URL rather than the original
    // Request) ensures a truly offline network fails here instead of
    // silently resolving from the browser's HTTP disk cache.
    event.respondWith(
      fetch(request.url, { cache: 'no-store' })
        // The browser rejects a followed redirect as the answer to a
        // navigation (/oauth/consent -> /oauth/consent/), so hand it over.
        .then((response) =>
          response.redirected ? Response.redirect(response.url) : response,
        )
        .catch(() => caches.match('/offline.html')),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached ?? fetch(request)),
  );
});
