import {readFeed, readPacket} from "./reader.js?v=491fc3ecd7ba31cc";
import {browse} from "./log.js?v=491fc3ecd7ba31cc";
export const deviceNotes=true;
const storageName="brawl-journal-device-records-v1";
let key,localReady,privateWriteError,feed,offline=false,worker,ready,lastCheck=0,checking,changes={notes:{},favorites:{}},sequence=0;
const pending=new Map();
const packs = new Map();
const decode=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const encode=b=>{let s="";for(const x of b)s+=String.fromCharCode(x);return btoa(s);};
async function clearText(bytes){
  return crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12)},key,bytes.slice(12));
}
function stopWorker(){
  worker?.terminate();worker=null;ready=null;
  for(const task of pending.values())task.reject(new Error("数据已更新，请重试"));
  pending.clear();
}
async function refresh(){
  if(checking)return checking;
  if(feed && Date.now()-lastCheck<55000)return;
  checking=(async()=>{
    const result = await readFeed();
    offline = Boolean(result.offline);
    const updated = result.value;
    if (!feed || Date.parse(updated.published) > Date.parse(feed.published)) {
      if (feed && feed.tag !== updated.tag) stopWorker();
      const retained = new Set([...Object.values(updated.pages || {}), updated.recent,
        ...(updated.older || []).map(entry => entry[2])]);
      for (const file of packs.keys()) if (!retained.has(file)) packs.delete(file);
      feed=updated;
    }
    lastCheck=Date.now();
  })();
  try { await checking; } catch(error) {
    if (!feed) throw error;
    offline = true;
  } finally { checking=null; }
}
// Start the public feed while the browser prepares the interface modules.
export function prepareOverview(){return refresh();}
async function loadDeviceNotes(){
  // Existing devices retain their own notes without a sign-in step.
  const stored=localStorage.getItem(storageName);
  const deviceKey="brawl-journal-device-key-v1";
  let code=localStorage.getItem(deviceKey);
  if(!code && stored){
    const legacy=localStorage.getItem("brawl-journal-access-v1");
    if(legacy)code=legacy.replaceAll("-","+").replaceAll("_","/");
    else throw Error("此设备的旧笔记密钥不可用，无法修改笔记。");
  }
  if(!code)code=encode(crypto.getRandomValues(new Uint8Array(32)));
  key=await crypto.subtle.importKey("raw",decode(code),"AES-GCM",false,["encrypt","decrypt"]);
  if(stored)changes=JSON.parse(new TextDecoder().decode(await clearText(decode(stored))));
  localStorage.setItem(deviceKey,code);
  localStorage.removeItem("brawl-journal-access-v1");
}
function rpc(payload){
  return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,...payload});});
}
function start(){
  if(!ready){
    worker=new Worker(new URL("./worker.js?v=491fc3ecd7ba31cc",import.meta.url));
    worker.onmessage=({data,ports})=>{
      if (data.packet && ports[0]) {
        const port = ports[0];
        readPacket(data.packet).then(text=>port.postMessage({text}),
          ()=>port.postMessage({error:"战绩分片暂时无法读取"})).finally(()=>port.close());
        return;
      }
      const p=pending.get(data.id);if(!p)return;pending.delete(data.id);
      if(data.error)p.reject(Error(data.error));else p.resolve(data.value);};
    const starting = worker;
    const cancel = () => { if (starting === worker) stopWorker(); };
    worker.onerror = cancel;
    // A broken runtime download can leave the worker pending without an error event.
    const timeout = setTimeout(cancel, 45000);
    ready = rpc({init:{tag:feed.tag,changes}})
      .catch(err => { cancel(); throw err; })
      .finally(() => clearTimeout(timeout));
  }
  return ready;
}
// All packs are immutable and derived by the same Python queries as the worker.
function loadPack(file) {
  if (!/^public-v2\/[a-f0-9]{64}\.txt$/.test(file)) throw Error("无效的数据索引");
  if (!packs.has(file)) {
    const value = readPacket(file).then(JSON.parse);
    packs.set(file, value);
    value.catch(() => { if (packs.get(file) === value) packs.delete(file); });
  }
  return packs.get(file);
}

async function preset(q, data) {
  if ((q.page || "1") !== "1") return;
  const standard = ["view", "period", "queue", "window", "tz", "page"];
  const only = (...keys) => Object.keys(q).every(k => standard.includes(k) || keys.includes(k));
  const queue = q.queue || "all";
  const period = q.period || "all";
  if ((q.window || "100") !== "100") {
    if (q.view === "trends" && period === "all" && queue === "all" && only())
      return "trends-window-" + q.window;
    return;
  }
  if (["7","30","90"].includes(period) &&
      !["Asia/Shanghai","Asia/Hong_Kong","Asia/Taipei","Asia/Singapore","Asia/Macau","Asia/Kuala_Lumpur","Asia/Chongqing","Etc/GMT-8"].includes(q.tz || "Asia/Shanghai")) return;
  if (q.view === "overview" && queue === "all" && only() && Object.hasOwn(data.periods, period))
    return { ...data.overview, ...data.periods[period], published:data.published };
  if (q.view === "battles" && period === "168h" && queue === "all" && q.eligible === "1") {
    const side = q.allies ? "allies" : "enemies";
    if (!q[side] || !only(side, "eligible", "asof", "context")) return;
    const tiles = data.overview.analysis_tiles;
    const at = Date.parse(q.asof);
    if (!(at >= Date.parse(tiles?.topic_asof) && at <= Date.now())) return;
    const {lineupRanks, recentTopics} = await import("./daily.js?v=491fc3ecd7ba31cc");
    const snapshot = recentTopics(tiles, at);
    if (snapshot.asof !== q.asof) return;
    for (const [rank, field] of lineupRanks) {
      const pick = snapshot[rank];
      if (field === side && pick?.hero === q[side])
        return "lineup-" + side + "-" + pick.hero + "-" + pick.n;
    }
    return;
  }
  if (queue === "all" && q.view === "heroes" && q.brawler && only("brawler","asof","compare_mode")) {
    if (period === "all") return "hero-" + q.brawler;
    if (["7","30","90","season"].includes(period)) return "hero-" + period + "-" + q.brawler;
    if (period === "24h" && q.asof) return "hero-24h-" + q.brawler + "-" + q.asof;
  }
  if (queue === "all" && q.view === "heroes" && period === "24h" && q.asof && only("asof"))
    return "heroes-24h-" + q.asof;
  if (queue === "all" && ["7","30","90","season"].includes(period)) {
    if (["trends","heroes","maps"].includes(q.view) && only()) return q.view + "-" + period;
    if (q.view === "maps" && q.mode && only("mode")) return "maps-" + period + "-mode-" + q.mode;
    if (q.view === "team" && q.team_views === "1" && only("team_views")) return "team-views-" + period;
  }
  if (period !== "all") return;
  if (["trends","battles"].includes(q.view) && only() && ["all","trophy","league"].includes(queue))
    return queue === "all" ? q.view : q.view + "-" + queue;
  if (queue !== "all") return;
  if (q.view === "maps" && q.mode && only("mode")) return "maps-mode-" + q.mode;
  if (["maps","heroes","profile"].includes(q.view) && only()) return q.view;
  if (q.view === "team" && q.team_views === "1" && only("team_views"))
    return "team-views";
  if (q.view === "team" && only("team_window","team_result") && (q.team_result || "all") === "all")
    return q.team_window === "100" ? "team100" : q.team_window ? "team" : undefined;
  if (q.view !== "battles") return;
  if (only("session") && q.session && q.session === data.overview.sessions[0]?.id) return "session";
  if (only("archive")) return q.archive === "only" ? "archive" : q.archive === "exclude" ? "measured" : "battles";
  if (only("eligible","since","until") && q.eligible==="1" && q.since &&
      q.since === data.twenty?.since && q.until === data.twenty?.until) return "twenty";
}

async function quick(route, q, data) {
  if (data.summary_schema !== 5) return;
  if (route === "api/battle") {
    const file = data.recent_ids.includes(q.id) ? data.recent
      : data.older.find(([first, last]) => first <= q.id && q.id <= last)?.[2];
    if (!file) return;
    const detail = (await loadPack(file))[q.id];
    if (detail) return { ...detail, note:changes.notes?.[q.id] || {}, favorite:!!changes.favorites?.[q.id] };
  }
  if (route !== "api/journal") return;
  const {tag, status, health, profile, mode_ids} = data.overview;
  const shared = {tag, status, health, profile, mode_ids, published:data.published};
  const log = browse(data.log_index, q, changes);
  if (log) return {...shared, ...log};
  const key = await preset(q, data);
  if (!key || typeof key === "object") return key;
  const file = data.pages[key];
  if (!file) return;
  const page = await loadPack(file);
  if (key.startsWith("hero-") && data.log_index) {
    const {names,options} = data.log_index;
    const {comparisons, ...details} = page;
    if (q.compare_mode && q.compare_mode !== page.combat.mode) {
      if (!Object.hasOwn(comparisons || {}, q.compare_mode)) return;
      details.combat = {...page.combat, ...comparisons[q.compare_mode]};
    }
    return {...shared, names, options, ...details};
  }
  return {...shared, ...page};
}

// Editing an indexed game does not require downloading the match history.
function recentEdit(body) {
  const id = body?.battle;
  const column = feed.log_index?.fields.indexOf("played_at");
  if (!id || !(feed.log_index?.groups.some(([,rows]) => rows.some(row=>row[column]===id)) ||
      (!worker && feed.recent_ids?.includes(id)))) return;
  if (body.type === "favorite")
    return {saved:true, group:"favorites", key:id, record:!body.delete};
  if (body.type !== "note") return;
  const result = {saved:true, group:"notes", key:id, record:null};
  if (body.delete) return result;
  const old = changes.notes?.[id] || {};
  const record = {};
  for (const k of ["text","tags","replay","state","action"])
    record[k] = Array.from(String(body[k] ?? old[k] ?? "").trim()).slice(0,4000).join("");
  if (!record.text && !record.tags) throw Error("请填写笔记或标签");
  if (record.replay && !/^https?:/i.test(record.replay)) throw Error("回放链接须为 HTTPS 或 HTTP");
  return {...result, record};
}

async function operate(route,query,body,options){
  localReady ??= loadDeviceNotes().catch(()=>{privateWriteError="此浏览器暂时无法保存私人记录。";});
  if (options.retry) lastCheck = 0;
  // A slow refresh must not prevent navigation inside a working edition.
  if (!feed || options.background || options.retry) await refresh();
  else if (Date.now()-lastCheck >= 55000) refresh().catch(()=>{});
  await localReady;
  if (options.signal?.aborted) throw new DOMException("Aborted","AbortError");
  if(route==="api/annotation" && privateWriteError)throw Error(privateWriteError);
  // A missing optional pack (for example during CDN propagation) is recoverable.
  let snapshot = feed;
  let fast = await quick(route, query, snapshot).catch(() => undefined);
  // An open tab can refer to a packet just retired by a Pages deployment.
  if (!fast && route !== "api/annotation" && !options.signal?.aborted) {
    await checking?.catch(()=>{});
    if (snapshot !== feed) {
      snapshot = feed;
      fast = await quick(route, query, snapshot).catch(() => undefined);
    }
  }
  if (fast) return fast;
  if (options.signal?.aborted) throw new DOMException("Aborted","AbortError");
  let result = route === "api/annotation" && recentEdit(body);
  if (!result) {
    await start();
    if (options.signal?.aborted) throw new DOMException("Aborted","AbortError");
    result=await rpc({shards:snapshot.shards,request:{route,query,body},changes});
    // Keep the publication time paired with the shards used by this worker query.
    if (route === "api/journal") result.published = snapshot.published;
  }
  if(route==="api/annotation"){
    const next = {...changes,[result.group]:{...changes[result.group],[result.key]:result.record}};
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(next))));
    const buffer=new Uint8Array(12+data.length);buffer.set(iv);buffer.set(data,12);
    localStorage.setItem(storageName,encode(buffer));
    changes=next;
  }
  return result;
}
export async function requestData(address,options={}){
  const u=new URL(address,"https://local.invalid/");
  const result=await operate(u.pathname.slice(1),Object.fromEntries(u.searchParams),options.body?JSON.parse(options.body):null,options);
  if (u.pathname === "/api/journal") {
    if (offline) result.offline = true;
    if (result.daily_pool) {
      result.map_picks ??= feed.overview.map_picks || [];
      result.ranked_picks ??= feed.overview.ranked_picks;
    }
    // Private markers stay in memory. They are not part of a public data pack.
    result.noted = Object.keys(changes.notes || {}).filter(t => changes.notes[t]);
    result.bookmarks = Object.keys(changes.favorites || {}).filter(t => changes.favorites[t]);
  }
  if(options.signal?.aborted)throw new DOMException("Aborted","AbortError");
  return Response.json(result);
}
