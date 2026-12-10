const CACHE_NAME = "running-economy-cache-v32";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/logo.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first: always fetch the latest version when online, updating the
// cache along the way. Only falls back to the cache when there is no network
// (offline). Getting updates straight away matters more than saving a few
// hundred ms on a cache hit.
// Map tiles and route lookups are fetched straight from the network and never
// stored, so the offline cache doesn't fill up with map data.
// The Strava worker's answers are personal and must always be fresh, so they
// go straight to the network too.
const NO_CACHE_HOSTS = ["tile.openstreetmap.org", "routing.openstreetmap.de", "tiles.openfreemap.org", "workers.dev"];

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const host = new URL(event.request.url).hostname;
  if (NO_CACHE_HOSTS.some((h) => host === h || host.endsWith("." + h))) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Let the page ask this (new, waiting) service worker to take over straight
// away, instead of waiting for all old tabs to close.
self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});
