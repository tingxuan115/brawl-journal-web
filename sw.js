// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "1bfd57f4fadf3302";
const assets = ["./pages.js?v=1bfd57f4fadf3302", "./app.js?v=1bfd57f4fadf3302", "./transport.js?v=1bfd57f4fadf3302", "./routes.js?v=1bfd57f4fadf3302", "./charts.js?v=1bfd57f4fadf3302", "./choices.js?v=1bfd57f4fadf3302", "./combat.js?v=1bfd57f4fadf3302", "./team.js?v=1bfd57f4fadf3302", "./style.css?v=1bfd57f4fadf3302", "./consumer.css?v=1bfd57f4fadf3302", "./favicon.svg", "./manifest.webmanifest", "./media/catalog.json", "./media/app-192.png"];
const shell = new URL("./index.html?v=1bfd57f4fadf3302", self.registration.scope).href;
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
