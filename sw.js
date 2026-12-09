// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "3c94b499d7e1589e";
const assets = ["./pages.js?v=3c94b499d7e1589e", "./app.js?v=3c94b499d7e1589e", "./transport.js?v=3c94b499d7e1589e", "./routes.js?v=3c94b499d7e1589e", "./charts.js?v=3c94b499d7e1589e", "./choices.js?v=3c94b499d7e1589e", "./combat.js?v=3c94b499d7e1589e", "./team.js?v=3c94b499d7e1589e", "./style.css?v=3c94b499d7e1589e", "./consumer.css?v=3c94b499d7e1589e", "./favicon.svg", "./manifest.webmanifest", "./media/catalog.json", "./media/app-192.png"];
const shell = new URL("./index.html?v=3c94b499d7e1589e", self.registration.scope).href;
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
