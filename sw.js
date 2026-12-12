// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "ce9d84819fad82fe";
const assets = ["./pages.js?v=ce9d84819fad82fe", "./app.js?v=ce9d84819fad82fe", "./replay.js?v=ce9d84819fad82fe", "./souvenir.js?v=ce9d84819fad82fe", "./daily.js?v=ce9d84819fad82fe", "./transport.js?v=ce9d84819fad82fe", "./routes.js?v=ce9d84819fad82fe", "./charts.js?v=ce9d84819fad82fe", "./choices.js?v=ce9d84819fad82fe", "./combat.js?v=ce9d84819fad82fe", "./team.js?v=ce9d84819fad82fe", "./style.css?v=ce9d84819fad82fe", "./consumer.css?v=ce9d84819fad82fe", "./studio.css?v=ce9d84819fad82fe", "./manifest.webmanifest?v=ce9d84819fad82fe", "./media/catalog.json?v=ce9d84819fad82fe", "./media/barlow-800.woff2?v=ce9d84819fad82fe", "./media/barlow-800i.woff2?v=ce9d84819fad82fe", "./media/starr-drop-symbol-a999563bdd95e5e1.svg", "./media/starr-drop-tab-48-4293480ea9ac7ca5.png", "./media/starr-drop-touch-180-918b6646d776e493.png", "./media/starr-drop-app-192-ca10cd02a1245504.png", "./media/starr-drop-app-512-714ec10e8c51d1c8.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=ce9d84819fad82fe", self.registration.scope).href;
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
