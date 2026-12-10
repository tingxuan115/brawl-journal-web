// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "34291a1736ba850b";
const assets = ["./pages.js?v=34291a1736ba850b", "./app.js?v=34291a1736ba850b", "./transport.js?v=34291a1736ba850b", "./routes.js?v=34291a1736ba850b", "./charts.js?v=34291a1736ba850b", "./choices.js?v=34291a1736ba850b", "./combat.js?v=34291a1736ba850b", "./team.js?v=34291a1736ba850b", "./style.css?v=34291a1736ba850b", "./consumer.css?v=34291a1736ba850b", "./manifest.webmanifest?v=34291a1736ba850b", "./favicon.svg?v=34291a1736ba850b", "./media/app-192.png?v=34291a1736ba850b", "./media/app-512.png?v=34291a1736ba850b", "./media/catalog.json"];
const shell = new URL("./index.html?v=34291a1736ba850b", self.registration.scope).href;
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
