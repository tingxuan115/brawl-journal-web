// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "8725051cd16acc82";
const assets = ["./pages.js?v=8725051cd16acc82", "./app.js?v=8725051cd16acc82", "./transport.js?v=8725051cd16acc82", "./routes.js?v=8725051cd16acc82", "./charts.js?v=8725051cd16acc82", "./choices.js?v=8725051cd16acc82", "./combat.js?v=8725051cd16acc82", "./team.js?v=8725051cd16acc82", "./style.css?v=8725051cd16acc82", "./consumer.css?v=8725051cd16acc82", "./manifest.webmanifest?v=8725051cd16acc82", "./media/catalog.json?v=8725051cd16acc82", "./favicon.svg?v=8725051cd16acc82", "./media/app-192.png?v=8725051cd16acc82", "./media/app-512.png?v=8725051cd16acc82"];
const shell = new URL("./index.html?v=8725051cd16acc82", self.registration.scope).href;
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
