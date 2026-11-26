// Minimal service worker: exists so the diary can be installed to a phone's
// home screen. It is a network passthrough — the app stores all data locally,
// so there is nothing worth precaching and nothing to intercept. The cache is
// versioned (and old versions purged) so a stale shell can never outlive a
// deploy — only ever used as a one-request offline fallback.
const CACHE = "know-thyself-shell-v2";
self.addEventListener("install", (event) => { event.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((hit) => hit ?? Response.error()))
  );
});
