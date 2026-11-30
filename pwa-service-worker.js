// Previous versions cached photos and documents under these names.
const previousCaches = ["default-cache", "js-cache", "css-cache", "image-cache"];
const publicCache = "wedding-public-v2";

self.addEventListener("install", event => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        await Promise.all(previousCaches.map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin || url.search) return;

    event.respondWith((async () => {
        const cache = await caches.open(publicCache);
        let response;
        try {
            response = await fetch(request, {cache: "no-cache"});
        } catch (error) {
            const saved = await cache.match(request);
            if (saved) return saved;
            throw error;
        }
        try {
            if (response.status === 200) {
                await cache.put(request, response.clone());
            } else if (response.status === 404 || response.status === 410) {
                await cache.delete(request);
            }
        } catch (error) {
            // A full cache should not prevent a successful online visit.
        }
        return response;
    })());
});
