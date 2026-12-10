// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "ddffefee5b7eaf69";
const assets = ["./pages.js?v=ddffefee5b7eaf69", "./app.js?v=ddffefee5b7eaf69", "./transport.js?v=ddffefee5b7eaf69", "./routes.js?v=ddffefee5b7eaf69", "./charts.js?v=ddffefee5b7eaf69", "./choices.js?v=ddffefee5b7eaf69", "./combat.js?v=ddffefee5b7eaf69", "./team.js?v=ddffefee5b7eaf69", "./style.css?v=ddffefee5b7eaf69", "./consumer.css?v=ddffefee5b7eaf69", "./manifest.webmanifest?v=ddffefee5b7eaf69", "./media/catalog.json?v=ddffefee5b7eaf69", "./favicon.svg?v=ddffefee5b7eaf69", "./media/app-192.png?v=ddffefee5b7eaf69", "./media/app-512.png?v=ddffefee5b7eaf69"];
const shell = new URL("./index.html?v=ddffefee5b7eaf69", self.registration.scope).href;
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
