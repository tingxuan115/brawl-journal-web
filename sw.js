// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "a0a0b30d24720f97";
const assets = ["./pages.js?v=a0a0b30d24720f97", "./app.js?v=a0a0b30d24720f97", "./replay.js?v=a0a0b30d24720f97", "./souvenir.js?v=a0a0b30d24720f97", "./daily.js?v=a0a0b30d24720f97", "./map-names.js?v=a0a0b30d24720f97", "./transport.js?v=a0a0b30d24720f97", "./routes.js?v=a0a0b30d24720f97", "./charts.js?v=a0a0b30d24720f97", "./choices.js?v=a0a0b30d24720f97", "./combat.js?v=a0a0b30d24720f97", "./hero-cards.js?v=a0a0b30d24720f97", "./team.js?v=a0a0b30d24720f97", "./style.css?v=a0a0b30d24720f97", "./consumer.css?v=a0a0b30d24720f97", "./studio.css?v=a0a0b30d24720f97", "./manifest.webmanifest?v=a0a0b30d24720f97", "./skeleton.js?v=a0a0b30d24720f97", "./skeleton.css?v=a0a0b30d24720f97", "./reader.js?v=a0a0b30d24720f97", "./log.js?v=a0a0b30d24720f97", "./media/barlow-800.woff2?v=a0a0b30d24720f97", "./media/barlow-800i.woff2?v=a0a0b30d24720f97", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=a0a0b30d24720f97", self.registration.scope).href;
// Keep compressed models across shell updates, invalidating individual files
// by content. Only models in the build manifest enter this cache.
const portraitName = "brawl-journal-portraits:" + new URL(self.registration.scope).pathname;
const portraits = new Map(Object.entries({"media/model-16000000.webp":"813789da60d4acd4","media/model-16000001.webp":"69bd356045043461","media/model-16000002.webp":"2a9454745b9a23a2","media/model-16000003.webp":"d2d5e5bbd51a2084","media/model-16000004.webp":"7ec843ec90fa0bc0","media/model-16000005.webp":"7e9e6f40baa4f285","media/model-16000006.webp":"3b32ac3ac3754e75","media/model-16000007.webp":"57fcfea03b15070f","media/model-16000008.webp":"e8c7fe167e0823df","media/model-16000009.webp":"03a5393818572416","media/model-16000010.webp":"9a289590b0dc0268","media/model-16000011.webp":"aec32e9a7d699b0c","media/model-16000012.webp":"cb1ab4a3ced1a18f","media/model-16000013.webp":"0254980bfbb8845b","media/model-16000014.webp":"99b289e02474d2a9","media/model-16000015.webp":"b2f105e3d7e50a53","media/model-16000016.webp":"74b849f6a2710676","media/model-16000017.webp":"3dd051c08dbb31e1","media/model-16000018.webp":"d7de5669f4c68ae4","media/model-16000019.webp":"71d464e74857043e","media/model-16000020.webp":"82e5601a8834fe27","media/model-16000021.webp":"f63888d230333e2d","media/model-16000022.webp":"35e61fc0fba61aa3","media/model-16000023.webp":"90f9eccb87444a6b","media/model-16000024.webp":"29ccf78e4e327e40","media/model-16000025.webp":"56ae7443b9e40fcb","media/model-16000026.webp":"1b1b4443a8c67c32","media/model-16000027.webp":"3cce0b8538332cd7","media/model-16000028.webp":"3e551bc7d2656d75","media/model-16000029.webp":"571aa628c49695cd","media/model-16000030.webp":"802db0e2d70668bd","media/model-16000031.webp":"26cebbade9d3f681","media/model-16000032.webp":"031938dbf0ad8f26","media/model-16000034.webp":"1e4cb0b938b287e8","media/model-16000035.webp":"1cf0b972f97fd65d","media/model-16000036.webp":"9605ee9b98066011","media/model-16000037.webp":"18bdb7dce5374580","media/model-16000038.webp":"b55fabc0e4d3fcdf","media/model-16000039.webp":"ef7234d7a077a97f","media/model-16000040.webp":"ad597dd31d0aeec4","media/model-16000041.webp":"c11f9fb097a801ce","media/model-16000042.webp":"8c0765b96e1e6a43","media/model-16000043.webp":"8d28461486fe2922","media/model-16000044.webp":"7adbc461d737adfb","media/model-16000045.webp":"e267b7a2e3af6376","media/model-16000046.webp":"8f8377dc5711832e","media/model-16000047.webp":"13f981d2773bccbc","media/model-16000048.webp":"131421ec6e4feded","media/model-16000049.webp":"1772bf7c595b6d2d","media/model-16000050.webp":"d0d59cdeab9dd17e","media/model-16000051.webp":"c8843d669e5dd309","media/model-16000052.webp":"27e9f5146692d4c5","media/model-16000053.webp":"5613a26857c3012d","media/model-16000054.webp":"05bb4f019bfa4703","media/model-16000056.webp":"e86953ce11b829b3","media/model-16000057.webp":"ebcab718ab34ebbf","media/model-16000058.webp":"b63f03f624a8a2a5","media/model-16000059.webp":"6bba7099e5ec6a63","media/model-16000060.webp":"fba2d36632c6cdf8","media/model-16000061.webp":"d63cdd6a3a0d1957","media/model-16000062.webp":"e2d1ec772b485d97","media/model-16000063.webp":"f156ee62e8567998","media/model-16000064.webp":"0312f96c0ee358ad","media/model-16000065.webp":"91ff4806fa99090c","media/model-16000066.webp":"c874c0fb810d1e12","media/model-16000067.webp":"6b6ad5ccd4760462","media/model-16000068.webp":"06366ca97779bcec","media/model-16000069.webp":"5d80f1f970aa290f","media/model-16000070.webp":"317ddfe1374e1c45","media/model-16000071.webp":"8346398d06c5977c","media/model-16000072.webp":"93f9a082f3fcf11b","media/model-16000073.webp":"eaedc7d66c84b148","media/model-16000074.webp":"a2cd6c5e7b5b9219","media/model-16000075.webp":"4ac4a17615be07c9","media/model-16000076.webp":"48da11bbcfa9db49","media/model-16000077.webp":"7279a2ecf2852354","media/model-16000078.webp":"05238d99a82b3da4","media/model-16000079.webp":"4fc43b0a12841cba","media/model-16000080.webp":"2b7f09bb5ca3857f","media/model-16000081.webp":"30afaca9aa0135c4","media/model-16000082.webp":"4f0d0b3c932c02e9","media/model-16000083.webp":"4d1acf51bde91ab7","media/model-16000084.webp":"33bbd397b7543805","media/model-16000085.webp":"ad1b3273496c06d5","media/model-16000086.webp":"dc7fbe86fa259f53","media/model-16000087.webp":"602d3129a9439848","media/model-16000089.webp":"aa865ebcfb4848ab","media/model-16000090.webp":"ec5bc66a44640aec","media/model-16000091.webp":"8e2f6f82531d5075","media/model-16000092.webp":"ac12f88cd8230f6c","media/model-16000093.webp":"c82c99e8b17fc6e7","media/model-16000094.webp":"8a31ff28e4da03e5","media/model-16000095.webp":"6035bce43b82e579","media/model-16000096.webp":"ac2c1ff79c2e3946","media/model-16000097.webp":"c64768fec361f791","media/model-16000098.webp":"08f5b09ec96af6ac","media/model-16000099.webp":"8b7fc00211482059","media/model-16000100.webp":"9a63f952e42b490c","media/model-16000101.webp":"585ce477957fad9b","media/model-16000102.webp":"a9d27995c7b66f01","media/model-16000103.webp":"ed337a207a3ce367","media/model-16000104.webp":"0b0285dc4a5be051","media/model-16000105.webp":"c9e383826c34d57d","media/model-16000106.webp":"acb9d3c601be5128","media/model-16000107.webp":"bcfa54ca37d3ac74","media/model-16000108.webp":"bb3284a668503941","media/model-16000109.webp":"33bb492bf250dcde","media/model-16000110.webp":"33f93e18d77b7b61","media/model-16000111.webp":"33050486ced4bbc6","media/model-16000112.webp":"85ecf43de7bc079e","media/model-16000113.webp":"b7c9f7cdcf9ead01"}).map(([path, hash]) =>
  [path, new URL(path + "?art=" + hash, self.registration.scope).href]));
const transfers = new Map();
let storage;
function portraitCache() {
  return storage ??= caches.open(portraitName).catch(() => {
    storage = null;
    return null;
  });
}
async function portrait(key, priority) {
  const cache = await portraitCache();
  const hit = await cache?.match(key).catch(() => null);
  if (hit) return hit;
  // Share any request already started by the visible card or idle prefetch.
  if (!transfers.has(key)) {
    const task = fetch(key, {priority, cache:"force-cache"}).then(async response => {
      if (cache && response.status === 200 && response.headers.get("Content-Type")?.startsWith("image/")) {
        // A full or disabled cache must never break the current card.
        await cache.put(key, response.clone()).catch(() => {});
      }
      return response;
    }).finally(() => transfers.delete(key));
    transfers.set(key, task);
  }
  return (await transfers.get(key)).clone();
}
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
      const cache = await portraitCache();
      if (cache) {
        const current = new Set(portraits.values());
        for (const request of await cache.keys().catch(() => []))
          if (!current.has(request.url)) await cache.delete(request).catch(() => {});
      }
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
  if (portraits.has(asset)) {
    event.respondWith(portrait(portraits.get(asset), req.destination==="image" ? "auto" : "low"));
    return;
  }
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
