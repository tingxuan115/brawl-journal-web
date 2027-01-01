// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "7389afcc10de785a";
const assets = ["./pages.js?v=7389afcc10de785a", "./app.js?v=7389afcc10de785a", "./replay.js?v=7389afcc10de785a", "./souvenir.js?v=7389afcc10de785a", "./daily.js?v=7389afcc10de785a", "./map-names.js?v=7389afcc10de785a", "./transport.js?v=7389afcc10de785a", "./routes.js?v=7389afcc10de785a", "./charts.js?v=7389afcc10de785a", "./choices.js?v=7389afcc10de785a", "./combat.js?v=7389afcc10de785a", "./team.js?v=7389afcc10de785a", "./style.css?v=7389afcc10de785a", "./consumer.css?v=7389afcc10de785a", "./studio.css?v=7389afcc10de785a", "./manifest.webmanifest?v=7389afcc10de785a", "./skeleton.js?v=7389afcc10de785a", "./skeleton.css?v=7389afcc10de785a", "./reader.js?v=7389afcc10de785a", "./log.js?v=7389afcc10de785a", "./media/barlow-800.woff2?v=7389afcc10de785a", "./media/barlow-800i.woff2?v=7389afcc10de785a", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=7389afcc10de785a", self.registration.scope).href;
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
