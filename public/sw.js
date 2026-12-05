/*
 * Waraq Academy service worker — only what offline lessons need.
 *
 *  1. App shell: page navigations go to the network first and fall back to the
 *     last index.html, so the app still opens with no connection.
 *  2. Built assets (/assets/*): cache-first. Vite file names are
 *     content-hashed, so a cached copy is never stale.
 *  3. Other same-origin static files (fonts, brand images, favicon): network
 *     first, cache as fallback — their names are NOT hashed, so cache-first
 *     would pin an old logo forever.
 *  4. Saved lesson pictures on other hosts: answered from the
 *     'waraq-offline-media' cache (written by src/lib/offlineLessons.ts).
 *
 * Nothing else is intercepted: no API calls, no cross-origin fetch(), no
 * iframes, no non-GET requests.
 */
const SHELL = 'waraq-shell-v1'; // must match SHELL_CACHE in src/lib/offlineLessons.ts
const MEDIA = 'waraq-offline-media';

/** index.html plus the scripts and styles it references. */
async function precacheShell() {
    const cache = await caches.open(SHELL);
    const response = await fetch('/', { cache: 'no-cache' });
    if (!response.ok) return;
    const html = await response.clone().text();
    await cache.put('/', response);
    const assets = [...new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])];
    await Promise.all(assets.map((path) => cache.add(path).catch(() => {})));
}

self.addEventListener('install', (event) => {
    event.waitUntil(precacheShell().catch(() => {}));
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k.startsWith('waraq-shell-') && k !== SHELL).map((k) => caches.delete(k))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    const sameOrigin = url.origin === self.location.origin;

    if (request.mode === 'navigate') {
        if (!sameOrigin || url.pathname.startsWith('/api/')) return;
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        event.waitUntil(caches.open(SHELL).then((cache) => cache.put('/', copy)));
                    }
                    return response;
                })
                .catch(() => caches.match('/', { cacheName: SHELL }).then((hit) => hit || Response.error())),
        );
        return;
    }

    if (sameOrigin) {
        if (url.pathname.startsWith('/assets/')) {
            event.respondWith(
                caches.open(SHELL).then((cache) =>
                    cache.match(url.pathname).then((hit) =>
                        hit || fetch(request).then((response) => {
                            if (response.ok) event.waitUntil(cache.put(url.pathname, response.clone()));
                            return response;
                        }),
                    ),
                ),
            );
            return;
        }
        if (/\.(?:woff2?|svg|png|jpg|jpeg|webp|ico)$/i.test(url.pathname)) {
            event.respondWith(
                caches.open(SHELL).then((cache) =>
                    fetch(request)
                        .then((response) => {
                            if (response.ok) event.waitUntil(cache.put(url.pathname, response.clone()));
                            return response;
                        })
                        .catch(() => cache.match(url.pathname).then((hit) => hit || Response.error())),
                ),
            );
        }
        return;
    }

    // Cross-origin: only a picture can have been saved for offline.
    if (request.destination !== 'image') return;
    event.respondWith(
        caches.open(MEDIA).then((cache) => cache.match(request.url).then((hit) => hit || fetch(request))),
    );
});
