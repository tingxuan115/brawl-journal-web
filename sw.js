// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "3d7bd311a209135d";
const assets = ["./pages.js?v=3d7bd311a209135d", "./app.js?v=3d7bd311a209135d", "./replay.js?v=3d7bd311a209135d", "./souvenir.js?v=3d7bd311a209135d", "./daily.js?v=3d7bd311a209135d", "./map-names.js?v=3d7bd311a209135d", "./transport.js?v=3d7bd311a209135d", "./routes.js?v=3d7bd311a209135d", "./charts.js?v=3d7bd311a209135d", "./choices.js?v=3d7bd311a209135d", "./combat.js?v=3d7bd311a209135d", "./hero-cards.js?v=3d7bd311a209135d", "./team.js?v=3d7bd311a209135d", "./style.css?v=3d7bd311a209135d", "./consumer.css?v=3d7bd311a209135d", "./studio.css?v=3d7bd311a209135d", "./manifest.webmanifest?v=3d7bd311a209135d", "./skeleton.js?v=3d7bd311a209135d", "./skeleton.css?v=3d7bd311a209135d", "./reader.js?v=3d7bd311a209135d", "./log.js?v=3d7bd311a209135d", "./media/barlow-800.woff2?v=3d7bd311a209135d", "./media/barlow-800i.woff2?v=3d7bd311a209135d", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=3d7bd311a209135d", self.registration.scope).href;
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
