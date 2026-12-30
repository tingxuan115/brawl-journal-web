// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "e0f3fefcfe8f248c";
const assets = ["./pages.js?v=e0f3fefcfe8f248c", "./app.js?v=e0f3fefcfe8f248c", "./replay.js?v=e0f3fefcfe8f248c", "./souvenir.js?v=e0f3fefcfe8f248c", "./daily.js?v=e0f3fefcfe8f248c", "./map-names.js?v=e0f3fefcfe8f248c", "./transport.js?v=e0f3fefcfe8f248c", "./routes.js?v=e0f3fefcfe8f248c", "./charts.js?v=e0f3fefcfe8f248c", "./choices.js?v=e0f3fefcfe8f248c", "./combat.js?v=e0f3fefcfe8f248c", "./team.js?v=e0f3fefcfe8f248c", "./style.css?v=e0f3fefcfe8f248c", "./consumer.css?v=e0f3fefcfe8f248c", "./studio.css?v=e0f3fefcfe8f248c", "./manifest.webmanifest?v=e0f3fefcfe8f248c", "./skeleton.js?v=e0f3fefcfe8f248c", "./skeleton.css?v=e0f3fefcfe8f248c", "./reader.js?v=e0f3fefcfe8f248c", "./log.js?v=e0f3fefcfe8f248c", "./media/barlow-800.woff2?v=e0f3fefcfe8f248c", "./media/barlow-800i.woff2?v=e0f3fefcfe8f248c", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=e0f3fefcfe8f248c", self.registration.scope).href;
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
