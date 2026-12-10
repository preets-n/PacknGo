const CACHE_NAME = "packngo-v5";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./checklists.js",
  "./trips.js",
  "./departure.js",
  "./checklist-screen.js",
  "./reminder.js",
  "./sw.js",
  "./manifest.webmanifest",
  "./assets/packngo-icon-512.png",
  "./assets/packngo-icon-192.png",
  "./assets/packngo-icon-32.png",
  "./assets/packngo-icon-180.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("packngo-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  const cachePromise = caches.open(CACHE_NAME);
  const networkUpdate = fetch(request).then((response) => {
    if (!response.ok || response.type !== "basic") {
      return response;
    }

    return cachePromise
      .then((cache) => cache.put(request, response.clone()))
      .then(() => response);
  });

  event.respondWith(
    cachePromise
      .then((cache) => cache.match(request))
      .then((cachedResponse) => cachedResponse || networkUpdate)
  );
  event.waitUntil(
    networkUpdate.catch((error) => {
      console.warn("PacknGo could not refresh the cache; an existing cached response remains available.", error);
    })
  );
});
