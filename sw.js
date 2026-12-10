// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "b90c0eee05c53fc0";
const assets = ["./pages.js?v=b90c0eee05c53fc0", "./app.js?v=b90c0eee05c53fc0", "./transport.js?v=b90c0eee05c53fc0", "./routes.js?v=b90c0eee05c53fc0", "./charts.js?v=b90c0eee05c53fc0", "./choices.js?v=b90c0eee05c53fc0", "./combat.js?v=b90c0eee05c53fc0", "./team.js?v=b90c0eee05c53fc0", "./style.css?v=b90c0eee05c53fc0", "./consumer.css?v=b90c0eee05c53fc0", "./manifest.webmanifest?v=b90c0eee05c53fc0", "./favicon.svg?v=b90c0eee05c53fc0", "./media/app-192.png?v=b90c0eee05c53fc0", "./media/app-512.png?v=b90c0eee05c53fc0", "./media/catalog.json"];
const shell = new URL("./index.html?v=b90c0eee05c53fc0", self.registration.scope).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll([shell, ...assets]);
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url),
    scope = self.registration.scope;
  if (req.method !== "GET" || !url.href.startsWith(scope)) return;
  const asset = url.href.slice(scope.length).split("?")[0];
  if (
    req.mode !== "navigate" &&
    !assets.some((name) => new URL(name, scope).href === url.href) &&
    !asset.startsWith("media/")
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(req.mode === "navigate" ? shell : req);
      if (hit) return hit;
      const response = await fetch(req);
      if (response.ok && asset.startsWith("media/"))
        await cache.put(req, response.clone());
      return response;
    })(),
  );
});
