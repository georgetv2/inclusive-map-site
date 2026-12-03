const CACHE = "inclusive-maps-static-v3";
const PUBLIC_ASSETS = new Set([
    "/app/api.css",
    "/app/api.js",
    "/app/mapbox-v1.css",
    "/app/mapbox-v1.js",
]);

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", event => {
    event.waitUntil(caches.delete("inclusive-maps-v2").then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin ||
        !PUBLIC_ASSETS.has(url.pathname) || request.headers.has("Authorization") ||
        (url.search !== "" && !/^\?v=[\w-]{1,40}$/.test(url.search)) ||
        request.cache === "no-store") return;

    event.respondWith((async () => {
        const asset = new Request(url.href, {credentials: "omit"});
        try {
            const response = await fetch(asset);
            const controls = response.headers.get("Cache-Control") || "";
            try {
                const cache = await caches.open(CACHE);
                if (response.ok && !response.redirected && !/\b(?:no-store|private)\b/i.test(controls)) {
                    await cache.put(asset, response.clone());
                } else {
                    await cache.delete(asset);
                }
            } catch {}
            return response;
        } catch {
            try { return (await (await caches.open(CACHE)).match(asset)) || Response.error(); }
            catch { return Response.error(); }
        }
    })());
});
