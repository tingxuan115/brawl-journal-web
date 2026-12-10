// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "ccb514620b67c3be";
const assets = ["./pages.js?v=ccb514620b67c3be", "./app.js?v=ccb514620b67c3be", "./transport.js?v=ccb514620b67c3be", "./routes.js?v=ccb514620b67c3be", "./charts.js?v=ccb514620b67c3be", "./choices.js?v=ccb514620b67c3be", "./combat.js?v=ccb514620b67c3be", "./team.js?v=ccb514620b67c3be", "./style.css?v=ccb514620b67c3be", "./consumer.css?v=ccb514620b67c3be", "./manifest.webmanifest?v=ccb514620b67c3be", "./media/catalog.json?v=ccb514620b67c3be", "./favicon.svg?v=ccb514620b67c3be", "./media/app-192.png?v=ccb514620b67c3be", "./media/app-512.png?v=ccb514620b67c3be"];
const shell = new URL("./index.html?v=ccb514620b67c3be", self.registration.scope).href;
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
