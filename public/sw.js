/*
 * Offline support of the website. Pages: the network first, so a new version
 * is seen at once. Files of the build have a hash in their name and never
 * change, so the saved copy is used
 */
const CACHE = "qshare-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // a link with contacts is the same page: they are never stored
      const page = request.mode === "navigate";
      const key = page ? "/" : request;
      if (url.pathname.startsWith("/assets/")) {
        const saved = await cache.match(key);
        if (saved) return saved;
      }
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(key, response.clone());
        return response;
      } catch (error) {
        const saved = await cache.match(key);
        if (saved) return saved;
        throw error;
      }
    })(),
  );
});
