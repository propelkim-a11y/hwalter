const CACHE_NAME = "hwalter-isseo-navigation-v5-update-1.0.40";
const APP_SHELL = ["/", "/manifest.json?v=1.0.40", "/favicon.ico?v=1.0.40", "/icon-192.png?v=1.0.40", "/icon-512.png?v=1.0.40"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || event.request.mode !== "navigate") return;

  event.respondWith(
    fetch(event.request)
      .then((response) => response)
      .catch(() => caches.match("/")),
  );
});
