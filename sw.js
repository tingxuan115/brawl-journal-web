// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "e8564f6b5c6729c4";
const assets = ["./pages.js?v=e8564f6b5c6729c4", "./app.js?v=e8564f6b5c6729c4", "./replay.js?v=e8564f6b5c6729c4", "./souvenir.js?v=e8564f6b5c6729c4", "./daily.js?v=e8564f6b5c6729c4", "./map-names.js?v=e8564f6b5c6729c4", "./transport.js?v=e8564f6b5c6729c4", "./routes.js?v=e8564f6b5c6729c4", "./charts.js?v=e8564f6b5c6729c4", "./choices.js?v=e8564f6b5c6729c4", "./combat.js?v=e8564f6b5c6729c4", "./team.js?v=e8564f6b5c6729c4", "./style.css?v=e8564f6b5c6729c4", "./consumer.css?v=e8564f6b5c6729c4", "./studio.css?v=e8564f6b5c6729c4", "./manifest.webmanifest?v=e8564f6b5c6729c4", "./media/catalog.json?v=e8564f6b5c6729c4", "./media/barlow-800.woff2?v=e8564f6b5c6729c4", "./media/barlow-800i.woff2?v=e8564f6b5c6729c4", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=e8564f6b5c6729c4", self.registration.scope).href;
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
