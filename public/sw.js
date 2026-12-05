/*
 * Waraq Academy service worker — only what offline lessons need.
 *
 *  1. App shell: page navigations go to the network first and fall back to the
 *     last index.html, so the app still opens with no connection.
 *  2. Built assets (/assets/*, fonts, brand files): cache-first. Vite file
 *     names are content-hashed, so a cached copy is never stale.
 *  3. Saved lesson media: pictures and files the student saved live in the
 *     'waraq-offline-media' cache (written by src/lib/offlineLessons.ts) and
 *     are answered from it.
 *
 * API calls (Supabase REST, auth, functions) are never intercepted.
 */
const SHELL = 'waraq-shell-v1';
const MEDIA = 'waraq-offline-media';

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(SHELL).then((cache) => cache.add('/')).catch(() => {}));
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

    if (sameOrigin && url.pathname.startsWith('/api/')) return;

    if (request.mode === 'navigate') {
        if (!sameOrigin) return;
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(SHELL).then((cache) => cache.put('/', copy));
                    }
                    return response;
                })
                .catch(() => caches.match('/', { cacheName: SHELL }).then((hit) => hit || Response.error())),
        );
        return;
    }

    if (sameOrigin) {
        const isAsset = url.pathname.startsWith('/assets/') || /\.(?:woff2?|svg|png|jpg|jpeg|webp|ico)$/i.test(url.pathname);
        if (!isAsset) return;
        event.respondWith(
            caches.open(SHELL).then((cache) =>
                cache.match(request).then((hit) =>
                    hit || fetch(request).then((response) => {
                        if (response.ok) cache.put(request, response.clone());
                        return response;
                    }),
                ),
            ),
        );
        return;
    }

    // Cross-origin: only pictures and files can have been saved for offline.
    const maybeMedia = request.destination === 'image' || request.destination === '' || request.destination === 'document';
    if (!maybeMedia || url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/v1/') || url.pathname.includes('/functions/v1/')) return;
    event.respondWith(
        caches.open(MEDIA).then((cache) => cache.match(request.url).then((hit) => hit || fetch(request))),
    );
});
