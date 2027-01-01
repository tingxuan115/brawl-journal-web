// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "6d0a9be4d82f60f2";
const assets = ["./pages.js?v=6d0a9be4d82f60f2", "./app.js?v=6d0a9be4d82f60f2", "./replay.js?v=6d0a9be4d82f60f2", "./souvenir.js?v=6d0a9be4d82f60f2", "./daily.js?v=6d0a9be4d82f60f2", "./map-names.js?v=6d0a9be4d82f60f2", "./transport.js?v=6d0a9be4d82f60f2", "./routes.js?v=6d0a9be4d82f60f2", "./charts.js?v=6d0a9be4d82f60f2", "./choices.js?v=6d0a9be4d82f60f2", "./combat.js?v=6d0a9be4d82f60f2", "./hero-cards.js?v=6d0a9be4d82f60f2", "./team.js?v=6d0a9be4d82f60f2", "./style.css?v=6d0a9be4d82f60f2", "./consumer.css?v=6d0a9be4d82f60f2", "./studio.css?v=6d0a9be4d82f60f2", "./manifest.webmanifest?v=6d0a9be4d82f60f2", "./skeleton.js?v=6d0a9be4d82f60f2", "./skeleton.css?v=6d0a9be4d82f60f2", "./reader.js?v=6d0a9be4d82f60f2", "./log.js?v=6d0a9be4d82f60f2", "./media/barlow-800.woff2?v=6d0a9be4d82f60f2", "./media/barlow-800i.woff2?v=6d0a9be4d82f60f2", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=6d0a9be4d82f60f2", self.registration.scope).href;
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
