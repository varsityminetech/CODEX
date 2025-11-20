const CACHE_NAME = "kooj-pwa-v1";
const OFFLINE_FALLBACK_HTML = `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>Kooj Ticketing</title><meta name="viewport" content="width=device-width,initial-scale=1" /><style>body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:24px;}main{max-width:640px;margin:0 auto;}h1{font-size:24px;margin-bottom:12px;}p{color:#cbd5e1;line-height:1.5;}footer{margin-top:24px;font-size:12px;color:#94a3b8;}</style></head><body><main><h1>Check-in is offline</h1><p>The network is unavailable so ticket validation cannot be performed. Please reconnect to continue scanning tickets.</p><footer>Kooj Ticketing</footer></main></body></html>`;
const PRECACHE_URLS = [
  "/",
  "/check-in",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : undefined))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  if (url.pathname === "/api/check-in/scan") {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(JSON.stringify({ error: "Offline. Unable to validate ticket.", status: "invalid" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        })
      )
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname === "/check-in") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) =>
            cached || new Response(OFFLINE_FALLBACK_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })
          )
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request)
        .then((response) => {
          const copy = response.clone();
          if (
            response.ok &&
            ["document", "script", "style", "image", "font"].includes(request.destination || "")
          ) {
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((fallback) => fallback || caches.match("/")));
    })
  );
});
