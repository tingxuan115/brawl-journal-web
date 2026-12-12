// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "49050c1d57a8236b";
const assets = ["./pages.js?v=49050c1d57a8236b", "./app.js?v=49050c1d57a8236b", "./replay.js?v=49050c1d57a8236b", "./souvenir.js?v=49050c1d57a8236b", "./daily.js?v=49050c1d57a8236b", "./map-names.js?v=49050c1d57a8236b", "./transport.js?v=49050c1d57a8236b", "./routes.js?v=49050c1d57a8236b", "./charts.js?v=49050c1d57a8236b", "./choices.js?v=49050c1d57a8236b", "./combat.js?v=49050c1d57a8236b", "./team.js?v=49050c1d57a8236b", "./style.css?v=49050c1d57a8236b", "./consumer.css?v=49050c1d57a8236b", "./studio.css?v=49050c1d57a8236b", "./manifest.webmanifest?v=49050c1d57a8236b", "./media/catalog.json?v=49050c1d57a8236b", "./media/barlow-800.woff2?v=49050c1d57a8236b", "./media/barlow-800i.woff2?v=49050c1d57a8236b", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=49050c1d57a8236b", self.registration.scope).href;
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
