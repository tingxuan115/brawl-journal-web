// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "f226ce3c88a8cfaa";
const assets = ["./pages.js?v=f226ce3c88a8cfaa", "./app.js?v=f226ce3c88a8cfaa", "./transport.js?v=f226ce3c88a8cfaa", "./routes.js?v=f226ce3c88a8cfaa", "./charts.js?v=f226ce3c88a8cfaa", "./choices.js?v=f226ce3c88a8cfaa", "./combat.js?v=f226ce3c88a8cfaa", "./team.js?v=f226ce3c88a8cfaa", "./style.css?v=f226ce3c88a8cfaa", "./consumer.css?v=f226ce3c88a8cfaa", "./manifest.webmanifest?v=f226ce3c88a8cfaa", "./media/catalog.json?v=f226ce3c88a8cfaa", "./favicon.svg?v=f226ce3c88a8cfaa", "./media/app-192.png?v=f226ce3c88a8cfaa", "./media/app-512.png?v=f226ce3c88a8cfaa"];
const shell = new URL("./index.html?v=f226ce3c88a8cfaa", self.registration.scope).href;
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
