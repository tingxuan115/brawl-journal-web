// Version and shell files are set together by the Pages build.
const prefix =
  "brawl-journal-shell:" + new URL(self.registration.scope).pathname + ":";
const cacheName = prefix + "2c42b1b4b756711e";
const assets = ["./pages.js?v=2c42b1b4b756711e", "./app.js?v=2c42b1b4b756711e", "./replay.js?v=2c42b1b4b756711e", "./souvenir.js?v=2c42b1b4b756711e", "./daily.js?v=2c42b1b4b756711e", "./map-names.js?v=2c42b1b4b756711e", "./transport.js?v=2c42b1b4b756711e", "./routes.js?v=2c42b1b4b756711e", "./charts.js?v=2c42b1b4b756711e", "./choices.js?v=2c42b1b4b756711e", "./combat.js?v=2c42b1b4b756711e", "./hero-cards.js?v=2c42b1b4b756711e", "./team.js?v=2c42b1b4b756711e", "./style.css?v=2c42b1b4b756711e", "./consumer.css?v=2c42b1b4b756711e", "./studio.css?v=2c42b1b4b756711e", "./manifest.webmanifest?v=2c42b1b4b756711e", "./skeleton.js?v=2c42b1b4b756711e", "./skeleton.css?v=2c42b1b4b756711e", "./reader.js?v=2c42b1b4b756711e", "./log.js?v=2c42b1b4b756711e", "./media/barlow-800.woff2?v=2c42b1b4b756711e", "./media/barlow-800i.woff2?v=2c42b1b4b756711e", "./media/journal-symbol-7d23889d06be3135.svg", "./media/journal-tab-48-7ec5e9e66f2a058c.png", "./media/journal-touch-180-86164ff052aab527.png", "./media/journal-app-192-6b313f46cf5a715d.png", "./media/journal-app-512-4caa6f244524fb17.png", "./favicon.ico", "./apple-touch-icon.png", "./apple-touch-icon-precomposed.png"];
const shell = new URL("./index.html?v=2c42b1b4b756711e", self.registration.scope).href;
// Keep compressed models across shell updates, invalidating individual files
// by content. Only models in the build manifest enter this cache.
const portraitName = "brawl-journal-portraits:" + new URL(self.registration.scope).pathname;
const portraits = new Map();
const packs = new Map();
for (const [digest, entries] of [["fe6bcaedd4885c03cdf556253cdf5e38856594b4360658ab22af8d185ab3e25d",[["16000000","813789da60d4acd4",46182],["16000001","69bd356045043461",55510],["16000002","2a9454745b9a23a2",38632],["16000003","d2d5e5bbd51a2084",44958],["16000004","7ec843ec90fa0bc0",51074],["16000005","7e9e6f40baa4f285",36332],["16000006","3b32ac3ac3754e75",49202],["16000007","57fcfea03b15070f",45672],["16000008","e8c7fe167e0823df",29114],["16000009","03a5393818572416",40858],["16000010","9a289590b0dc0268",44112],["16000011","aec32e9a7d699b0c",50430]]],["d7fcd2987cd9f0856760e992d5e5245bae9e434e77ae3e2b7baa9ae343171281",[["16000012","cb1ab4a3ced1a18f",34626],["16000013","0254980bfbb8845b",52002],["16000014","99b289e02474d2a9",36530],["16000015","b2f105e3d7e50a53",46456],["16000016","74b849f6a2710676",54240],["16000017","3dd051c08dbb31e1",38956],["16000018","d7de5669f4c68ae4",38138],["16000019","71d464e74857043e",69246],["16000020","82e5601a8834fe27",54558],["16000021","f63888d230333e2d",50670],["16000022","35e61fc0fba61aa3",36280],["16000023","90f9eccb87444a6b",39758]]],["90856a6d009f26be032fb4043dc18bb613fe21b97c137358aff59c196159d152",[["16000024","29ccf78e4e327e40",46790],["16000025","56ae7443b9e40fcb",44492],["16000026","1b1b4443a8c67c32",49074],["16000027","3cce0b8538332cd7",43160],["16000028","3e551bc7d2656d75",47958],["16000029","571aa628c49695cd",52540],["16000030","802db0e2d70668bd",50712],["16000031","26cebbade9d3f681",45584],["16000032","031938dbf0ad8f26",45680],["16000034","1e4cb0b938b287e8",54790],["16000035","1cf0b972f97fd65d",55452],["16000036","9605ee9b98066011",37298]]],["805839c258812fc40cb746bf6cb0505ae8f404266b795fda8d01b0ae8d7ddf27",[["16000037","18bdb7dce5374580",38016],["16000038","b55fabc0e4d3fcdf",48862],["16000039","ef7234d7a077a97f",41628],["16000040","ad597dd31d0aeec4",57934],["16000041","c11f9fb097a801ce",47052],["16000042","8c0765b96e1e6a43",59738],["16000043","8d28461486fe2922",42598],["16000044","7adbc461d737adfb",49568],["16000045","e267b7a2e3af6376",50316],["16000046","8f8377dc5711832e",60130],["16000047","13f981d2773bccbc",66702],["16000048","131421ec6e4feded",35320]]],["fba0e69ab792fd0a742f2dfbcab6cc5f30d27dca9591cdd3869200f89ef2992d",[["16000049","1772bf7c595b6d2d",42262],["16000050","d0d59cdeab9dd17e",62648],["16000051","c8843d669e5dd309",41414],["16000052","27e9f5146692d4c5",48200],["16000053","5613a26857c3012d",31128],["16000054","05bb4f019bfa4703",26534],["16000056","e86953ce11b829b3",24030],["16000057","ebcab718ab34ebbf",33160],["16000058","b63f03f624a8a2a5",25326],["16000059","6bba7099e5ec6a63",23434],["16000060","fba2d36632c6cdf8",49202],["16000061","d63cdd6a3a0d1957",42090]]],["f36955d65106b2ace2de50c6b50cd40f02f3099098a1d9f3dd8a62392e580428",[["16000062","e2d1ec772b485d97",30934],["16000063","f156ee62e8567998",46830],["16000064","0312f96c0ee358ad",27256],["16000065","91ff4806fa99090c",41872],["16000066","c874c0fb810d1e12",35278],["16000067","6b6ad5ccd4760462",58166],["16000068","06366ca97779bcec",32256],["16000069","5d80f1f970aa290f",49394],["16000070","317ddfe1374e1c45",43622],["16000071","8346398d06c5977c",31500],["16000072","93f9a082f3fcf11b",40194],["16000073","eaedc7d66c84b148",40862]]],["b39c0c950af2e13752354d58d640b35a43ba4669720cf16e5b69078291447395",[["16000074","a2cd6c5e7b5b9219",55828],["16000075","4ac4a17615be07c9",22210],["16000076","48da11bbcfa9db49",19724],["16000077","7279a2ecf2852354",33890],["16000078","05238d99a82b3da4",61038],["16000079","4fc43b0a12841cba",53528],["16000080","2b7f09bb5ca3857f",51264],["16000081","30afaca9aa0135c4",32448],["16000082","4f0d0b3c932c02e9",34412],["16000083","4d1acf51bde91ab7",51322],["16000084","33bbd397b7543805",42728],["16000085","ad1b3273496c06d5",28212]]],["9059507d9d93c60900497894cbff65c2209134cc98211f020f12c67783f4ce7a",[["16000086","dc7fbe86fa259f53",46922],["16000087","602d3129a9439848",35730],["16000089","aa865ebcfb4848ab",29638],["16000090","ec5bc66a44640aec",44692],["16000091","8e2f6f82531d5075",54328],["16000092","ac12f88cd8230f6c",38894],["16000093","c82c99e8b17fc6e7",48164],["16000094","8a31ff28e4da03e5",26288],["16000095","6035bce43b82e579",49332],["16000096","ac2c1ff79c2e3946",48020],["16000097","c64768fec361f791",24876],["16000098","08f5b09ec96af6ac",88996]]],["2b25fe939fd9788ff563286b7896c55a2ed649ad344630e3358059529108b3b4",[["16000099","8b7fc00211482059",44540],["16000100","9a63f952e42b490c",15594],["16000101","585ce477957fad9b",40312],["16000102","a9d27995c7b66f01",46558],["16000103","ed337a207a3ce367",47910],["16000104","0b0285dc4a5be051",56410],["16000105","c9e383826c34d57d",54196],["16000106","acb9d3c601be5128",43834],["16000107","bcfa54ca37d3ac74",45770],["16000108","bb3284a668503941",42940],["16000109","33bb492bf250dcde",39328],["16000110","33f93e18d77b7b61",36744]]],["067279ed5fe275584b55424d723c7f8e803b30c63119a6a4edf7430f73d26572",[["16000111","33050486ced4bbc6",56742],["16000112","85ecf43de7bc079e",39910],["16000113","b7c9f7cdcf9ead01",44992]]]]) {
  const batch = {digest, parts:[]};
  for (const [id, hash, size] of entries) {
    const path = "media/model-" + id + ".webp";
    const key = new URL(path + "?art=" + hash, self.registration.scope).href;
    portraits.set(path, key);
    packs.set(key, batch);
    batch.parts.push({key, size});
  }
}
const transfers = new Map();
let storage;
function portraitCache() {
  return storage ??= caches.open(portraitName).catch(() => {
    storage = null;
    return null;
  });
}
// Only fetch a pack when the whole group is missing. One changed portrait
// on a returning device should still cost exactly one individual WebP.
async function fillPack(batch, cache) {
  const known = new Set((await cache.keys()).map(req => req.url));
  if (batch.parts.some(part => known.has(part.key))) return false;
  const url = new URL("./media/portraits-" + batch.digest + ".bin", self.registration.scope);
  const response = await fetch(url, {priority:"low", cache:"no-store"});
  if (!response.ok) return false;
  const bytes = await response.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,"0")).join("");
  if (hex !== batch.digest) return false;
  let offset = 0;
  await Promise.all(batch.parts.map(({key, size}) => {
    const part = new Uint8Array(bytes, offset, size);
    offset += size;
    return cache.put(key, new Response(part, {headers:{"Content-Type":"image/webp"}}));
  }));
  return true;
}
async function portrait(key, priority, prefetch) {
  const cache = await portraitCache();
  const hit = await cache?.match(key).catch(() => null);
  if (hit) return hit;
  // Foreground cards never wait for a batch. A broken or unavailable pack
  // falls back to individual downloads for the rest of this worker's life.
  if (prefetch && cache) {
    const batch = packs.get(key);
    batch.ready ??= fillPack(batch, cache).catch(() => false);
    if (await batch.ready) {
      const saved = await cache.match(key).catch(() => null);
      if (saved) return saved;
    }
  }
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
    event.respondWith(portrait(portraits.get(asset), req.destination==="image" ? "auto" : "low",
      req.destination==="" && url.search==="?gallery"));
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
