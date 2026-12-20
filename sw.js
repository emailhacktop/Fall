const CACHE_NAME = "hafez-fal-v8";
const APP_FILES = [
  "./",
  "./index.html",
  "./ghazals.json",
  "./interpretations.json",
  "./mushaira_verses.json",
  "./manifest.webmanifest",
  "./icon.svg",
  "./assets/splash.png",
  "./assets/bg.jpg",
  "./assets/NotoNastaliqUrdu-Regular.ttf"
];
const DATA_FILES = new Set(["ghazals.json", "interpretations.json", "mushaira_verses.json"]);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Keep the separate data files editable: prefer the latest network copy,
  // refresh the cache after success, and fall back to the saved copy offline.
  if (DATA_FILES.has(url.pathname.split("/").pop())) {
    event.respondWith(
      fetch(request).then(response => {
        if (!response.ok) throw new Error("Data request failed");
        return caches.open(CACHE_NAME)
          .then(cache => cache.put(request, response.clone()))
          .then(() => response);
      }).catch(() => caches.match(request).then(cached =>
        cached || new Response("Offline and no cached data copy.", { status: 503 })
      ))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
