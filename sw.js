// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "80550d1207505cbc";
const assets = ["./pages.js?v=80550d1207505cbc", "./app.js?v=80550d1207505cbc", "./replay.js?v=80550d1207505cbc", "./souvenir.js?v=80550d1207505cbc", "./daily.js?v=80550d1207505cbc", "./map-names.js?v=80550d1207505cbc", "./transport.js?v=80550d1207505cbc", "./routes.js?v=80550d1207505cbc", "./charts.js?v=80550d1207505cbc", "./choices.js?v=80550d1207505cbc", "./combat.js?v=80550d1207505cbc", "./team.js?v=80550d1207505cbc", "./style.css?v=80550d1207505cbc", "./consumer.css?v=80550d1207505cbc", "./studio.css?v=80550d1207505cbc", "./manifest.webmanifest?v=80550d1207505cbc", "./media/barlow-800.woff2?v=80550d1207505cbc", "./media/barlow-800i.woff2?v=80550d1207505cbc", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=80550d1207505cbc", self.registration.scope).href;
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
