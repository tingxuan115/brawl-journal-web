// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "723239dbbab4beba";
const assets = ["./pages.js?v=723239dbbab4beba", "./app.js?v=723239dbbab4beba", "./replay.js?v=723239dbbab4beba", "./souvenir.js?v=723239dbbab4beba", "./daily.js?v=723239dbbab4beba", "./map-names.js?v=723239dbbab4beba", "./transport.js?v=723239dbbab4beba", "./routes.js?v=723239dbbab4beba", "./charts.js?v=723239dbbab4beba", "./choices.js?v=723239dbbab4beba", "./combat.js?v=723239dbbab4beba", "./team.js?v=723239dbbab4beba", "./style.css?v=723239dbbab4beba", "./consumer.css?v=723239dbbab4beba", "./studio.css?v=723239dbbab4beba", "./manifest.webmanifest?v=723239dbbab4beba", "./skeleton.js?v=723239dbbab4beba", "./skeleton.css?v=723239dbbab4beba", "./reader.js?v=723239dbbab4beba", "./log.js?v=723239dbbab4beba", "./media/barlow-800.woff2?v=723239dbbab4beba", "./media/barlow-800i.woff2?v=723239dbbab4beba", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=723239dbbab4beba", self.registration.scope).href;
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
