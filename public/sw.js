/* CallPlus service worker: caches the static app shell only.
 * Never touches API traffic, authenticated pages or non-GET requests, so no
 * customer data or tokens are ever stored by the worker. */
const VERSION = "v1"
const SHELL_CACHE = `callpulse-shell-${VERSION}`
const SHELL_ASSETS = [
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-maskable.svg",
  "/offline.html",
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("callpulse-shell-") && k !== SHELL_CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  )
})

function isShellAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest")
  )
}

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)

  // Never cache anything that is not same-origin static shell (this excludes the API,
  // which lives on another origin or under /api).
  if (url.pathname.startsWith("/api/") || url.origin !== self.location.origin) return

  if (request.mode === "navigate") {
    // Network first; only when offline show the static offline page. Page HTML is never stored.
    event.respondWith(fetch(request).catch(() => caches.match("/offline.html")))
    return
  }

  if (isShellAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          })
      )
    )
  }
})
