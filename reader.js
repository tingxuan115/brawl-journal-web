// Immutable public files are shared by the Pages mirror and the publisher's
// feed branch. No device records, request parameters or credentials go here.
const mirror = new URL("./journal-data/", import.meta.url).href;
const origin = "https://raw.githubusercontent.com/tingxuan115/brawl-journal-web/feed/";
const manifest = "public-v2.json";
const filePattern = /^public-v2\/[a-f0-9]{64}\.txt$/;
const cache = Promise.resolve().then(() => globalThis.caches?.open("brawl-journal-public-v2:" + mirror)).catch(() => null);
const sleep = delay => new Promise(resolve => setTimeout(resolve, delay));

// Pages can briefly trail the feed branch during a deployment. Compare editions
// only when a Beijing release slot has passed, including the overnight pause.
export function behind(feed) {
  const now = Date.now() - 2 * 60000;
  const local = new Date(now + 8 * 3600000);
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  // Midnight is the final edition until the 08:30 Beijing release.
  const slot = minutes < 8 * 60 + 30 ? 0 : Math.floor(minutes / 30) * 30;
  const expected = Math.floor(now / 60000) - minutes + slot;
  return Date.parse(feed.published) < expected * 60000;
}

async function cached(name) {
  try {
    const response = await (await cache)?.match(mirror + name);
    return response ? await response.text() : null;
  } catch { return null; }
}

async function persist(name, text) {
  try {
    const store = await cache;
    if (!store) return;
    await store.put(mirror + name, new Response(text));
    if (name === manifest) {
      const keys = (await store.keys()).filter(k => k.url !== mirror + manifest);
      for (const key of keys.slice(0, Math.max(0, keys.length - 320))) await store.delete(key);
    }
  } catch { /* Storage limits must not block an online read. */ }
}

async function source(root, name, check, controller, reload) {
  const index = name === manifest;
  const url = root + name + (index ? "?minute=" + Math.floor(Date.now()/60000) : "");
  const timer = setTimeout(() => controller.abort(), 8500);
  try {
    const res = await fetch(url, {signal:controller.signal, credentials:"omit", referrerPolicy:"no-referrer",
      cache:index ? "no-store" : reload ? "reload" : "force-cache"});
    if (!res.ok) throw Error("HTTP " + res.status);
    const text = await res.text();
    return {text, value:await check(text)};
  } finally {
    clearTimeout(timer);
  }
}

async function read(name, check) {
  const immutable = name !== manifest;
  const saved = cached(name).then(text => text && check(text)).catch(() => null);
  if (immutable || globalThis.navigator?.onLine === false) {
    const value = await saved;
    if (value) return {value, offline:!immutable};
  }
  // Start a second route if the first fails or stalls, including a stalled body.
  const a = new AbortController(), b = new AbortController();
  const primary = source(mirror, name, check, a, false);
  const alternate = Promise.race([sleep(900), primary.catch(() => null)]).then(result => {
    if (b.signal.aborted || (result && (immutable || !behind(result.value)))) return primary;
    return source(origin, name, check, b, true);
  });
  try {
    let result = await Promise.any([primary, alternate]);
    if (!immutable && behind(result.value)) {
      const peer = await Promise.race([Promise.allSettled([primary, alternate]), sleep(1000)]);
      for (const {value} of peer || []) {
        if (value && Date.parse(value.value.published) > Date.parse(result.value.published)) result = value;
      }
    }
    if (!immutable) {
      const previous = await saved;
      if (previous && Date.parse(previous.published) > Date.parse(result.value.published))
        return {value:previous, offline:true};
    }
    void persist(name, result.text);
    return result;
  } catch {
    if (!immutable) {
      const value = await saved;
      if (value) return {value, offline:true};
    }
    throw Error("战绩数据暂时无法读取");
  } finally {
    a.abort();
    b.abort();
  }
}

export function readFeed() {
  return read(manifest, text => {
    const feed = JSON.parse(text);
    if (feed.version !== 2 || !Array.isArray(feed.shards) || !feed.overview?.status ||
        !feed.pages || !Number.isFinite(Date.parse(feed.published))) throw Error("战绩索引无效");
    return feed;
  });
}

export async function readPacket(name) {
  if (!filePattern.test(name)) throw Error("无效的数据索引");
  const {value} = await read(name, async text => {
    const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const body = await new Response(stream).arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
    const hash = Array.from(digest, n => n.toString(16).padStart(2, "0")).join("");
    if (name !== "public-v2/" + hash + ".txt") throw Error("数据校验失败");
    return new TextDecoder().decode(body);
  });
  return value;
}
