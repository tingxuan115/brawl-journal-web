// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "00f668491f45c2e3";
const assets = ["./pages.js?v=00f668491f45c2e3", "./app.js?v=00f668491f45c2e3", "./replay.js?v=00f668491f45c2e3", "./souvenir.js?v=00f668491f45c2e3", "./daily.js?v=00f668491f45c2e3", "./map-names.js?v=00f668491f45c2e3", "./transport.js?v=00f668491f45c2e3", "./routes.js?v=00f668491f45c2e3", "./charts.js?v=00f668491f45c2e3", "./choices.js?v=00f668491f45c2e3", "./combat.js?v=00f668491f45c2e3", "./hero-cards.js?v=00f668491f45c2e3", "./team.js?v=00f668491f45c2e3", "./style.css?v=00f668491f45c2e3", "./consumer.css?v=00f668491f45c2e3", "./studio.css?v=00f668491f45c2e3", "./manifest.webmanifest?v=00f668491f45c2e3", "./skeleton.js?v=00f668491f45c2e3", "./skeleton.css?v=00f668491f45c2e3", "./reader.js?v=00f668491f45c2e3", "./log.js?v=00f668491f45c2e3", "./media/barlow-800.woff2?v=00f668491f45c2e3", "./media/barlow-800i.woff2?v=00f668491f45c2e3", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=00f668491f45c2e3", self.registration.scope).href;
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
