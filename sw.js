// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "bcf8f5c49106e365";
const assets = ["./pages.js?v=bcf8f5c49106e365", "./app.js?v=bcf8f5c49106e365", "./replay.js?v=bcf8f5c49106e365", "./souvenir.js?v=bcf8f5c49106e365", "./daily.js?v=bcf8f5c49106e365", "./map-names.js?v=bcf8f5c49106e365", "./transport.js?v=bcf8f5c49106e365", "./routes.js?v=bcf8f5c49106e365", "./charts.js?v=bcf8f5c49106e365", "./choices.js?v=bcf8f5c49106e365", "./combat.js?v=bcf8f5c49106e365", "./hero-cards.js?v=bcf8f5c49106e365", "./team.js?v=bcf8f5c49106e365", "./style.css?v=bcf8f5c49106e365", "./consumer.css?v=bcf8f5c49106e365", "./studio.css?v=bcf8f5c49106e365", "./manifest.webmanifest?v=bcf8f5c49106e365", "./skeleton.js?v=bcf8f5c49106e365", "./skeleton.css?v=bcf8f5c49106e365", "./reader.js?v=bcf8f5c49106e365", "./log.js?v=bcf8f5c49106e365", "./media/barlow-800.woff2?v=bcf8f5c49106e365", "./media/barlow-800i.woff2?v=bcf8f5c49106e365", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=bcf8f5c49106e365", self.registration.scope).href;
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
