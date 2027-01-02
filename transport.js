import {readFeed, readPacket, behind} from "./reader.js?v=f535a49fdd83177a";
export const isStale = data => Boolean(data.published) && behind(data);
import {browse} from "./log.js?v=f535a49fdd83177a";
export const deviceNotes=true;
const storageName="brawl-journal-device-records-v1";
let storedVersion,feed,offline=false,worker,ready,lastCheck=0,checking,changes={notes:{},favorites:{}},sequence=0;
const pending=new Map();
const packs = new Map();
const decode=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const encode=b=>{let s="";for(const x of b)s+=String.fromCharCode(x);return btoa(s);};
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
      const retained = new Set([...Object.values(updated.pages || {}), updated.recent, updated.log_index_file,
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
const deviceKey="brawl-journal-device-key-v1";
const legacyKey="brawl-journal-access-v1";
const blankRecords=()=>({notes:{},favorites:{}});
let storageError="";
async function deviceState(stored) {
  let code=localStorage.getItem(deviceKey);
  if (!code && stored) {
    code=localStorage.getItem(legacyKey)?.replaceAll("-","+").replaceAll("_","/");
    if (!code) throw Error("旧笔记密钥不可用，已保留原始记录。");
  }
  code ??= encode(crypto.getRandomValues(new Uint8Array(32)));
  const key=await crypto.subtle.importKey("raw",decode(code),"AES-GCM",false,["encrypt","decrypt"]);
  let records=blankRecords();
  if (stored) {
    const bytes=decode(stored);
    const clear=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12)},key,bytes.slice(12));
    records=JSON.parse(new TextDecoder().decode(clear));
    if (!records?.notes || !records?.favorites) throw Error("私人记录格式有误。");
  }
  return {code,key,records};
}

async function refreshRecords() {
  try {
    const stored=localStorage.getItem(storageName);
    if (stored === storedVersion && !storageError) return;
    const records=stored ? (await deviceState(stored)).records : blankRecords();
    if (localStorage.getItem(storageName)!==stored) return refreshRecords();
    changes=records;
    storedVersion=stored;
    storageError="";
  } catch {
    storageError="暂时无法读取此浏览器的私人记录。原记录已保留。";
  }
}

// Initial key creation and each read–merge–write share one origin lock.
// Never use a tab's in-memory snapshot as the base of a write.
async function commitEdit(body, result) {
  if (!navigator.locks?.request) throw Error("此浏览器不支持安全的跨页保存，请更新浏览器。");
  return navigator.locks.request(storageName, async()=>{
    const stored=localStorage.getItem(storageName);
    const {code,key,records}=await deviceState(stored);
    const current=records[result.group][result.key];
    if (result.group==="notes" && Object.hasOwn(body,"expected")) {
      const equal=["text","tags","replay","state","action"].every(k=>
        (current?.[k]||"")===(body.expected?.[k]||""));
      if (!equal) {
        const error=Error("另一页已修改这局笔记，当前草稿尚未保存。");
        error.savedNote=current || {};
        throw error;
      }
    }
    const next={...records,[result.group]:{...records[result.group],[result.key]:result.record},
      revision:(records.revision || 0)+1};
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(next))));
    const buffer=new Uint8Array(12+data.length);
    buffer.set(iv);buffer.set(data,12);
    if (localStorage.getItem(storageName)!==stored)
      throw Error("私人记录已更新，请重新打开后再保存。");
    const ciphertext=encode(buffer);
    if (localStorage.getItem(deviceKey)!==code) localStorage.setItem(deviceKey,code);
    localStorage.setItem(storageName,ciphertext);
    if (localStorage.getItem(storageName)!==ciphertext) throw Error("保存未确认，请重新打开核对。");
    storedVersion=ciphertext;
    changes=next;
    storageError="";
    localStorage.removeItem(legacyKey);
    return result;
  });
}
window.addEventListener("storage",event=>{
  if (event.key!==null && ![storageName,deviceKey].includes(event.key)) return;
  storedVersion=undefined;
  window.dispatchEvent(new Event("journal-records-changed"));
});
function rpc(payload){
  return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,...payload});});
}
function start(){
  if(!ready){
    worker=new Worker(new URL("./worker.js?v=f535a49fdd83177a",import.meta.url));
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

function overviewPage(data, period) {
  return { ...data.overview, ...data.periods[period], published:data.published };
}

async function preset(q, data) {
  if ((q.page || "1") !== "1") return;
  const standard = ["view", "period", "queue", "window", "tz", "page"];
  const only = (...keys) => Object.keys(q).every(k => standard.includes(k) || keys.includes(k));
  const queue = q.queue || "all";
  const period = q.period || "all";
  if (q.view === "trends" && period === "all" && only("mode")) {
    if (q.mode && queue === "all") return "trends-mode-" + q.mode;
    if (!q.mode && ["trophy", "league"].includes(queue)) return "trends-" + queue;
  }
  if ((q.window || "100") !== "100" && !(q.view === "trends" && period !== "all")) {
    if (q.view === "trends" && period === "all" && queue === "all" && only())
      return "trends-window-" + q.window;
    return;
  }
  if (["7","30","90"].includes(period) &&
      !["Asia/Shanghai","Asia/Hong_Kong","Asia/Taipei","Asia/Singapore","Asia/Macau","Asia/Kuala_Lumpur","Asia/Chongqing","Etc/GMT-8"].includes(q.tz || "Asia/Shanghai")) return;
  if (q.view === "overview" && queue === "all" && only() && Object.hasOwn(data.periods, period))
    return overviewPage(data, period);
  if (q.view === "battles" && period === "168h" && queue === "all" && q.eligible === "1") {
    const side = q.allies ? "allies" : "enemies";
    if (!q[side] || !only(side, "eligible", "asof", "context")) return;
    const tiles = data.overview.analysis_tiles;
    const at = Date.parse(q.asof);
    if (!(at >= Date.parse(tiles?.topic_asof) && at <= Date.now())) return;
    const {lineupRanks, recentTopics} = await import("./daily.js?v=f535a49fdd83177a");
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
  if (queue === "all" && ["7","30","90","season"].includes(period)) {
    if (["trends","maps"].includes(q.view) && only()) return q.view + "-" + period;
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
  if (q.view === "battles" || (q.view === "maps" && q.matchups === "1")) {
    if (!data.log_index && data.log_index_file) data.log_index = await loadPack(data.log_index_file);
  }
  // Calendar ranges belong to the edition. Relative-hour links keep their own clock.
  const anchor = ["7","30","90"].includes(q.period) ? Date.parse(data.published) : Date.now();
  const log = browse(data.log_index, q, changes, anchor);
  if (log) return {...shared, ...log};
  const key = await preset(q, data);
  if (!key || typeof key === "object") return key;
  const file = data.pages[key];
  if (!file) return;
  const page = await loadPack(file);
  if (key.startsWith("trends") && !key.startsWith("trends-window-")) {
    const {roll_windows, ...details} = page;
    const size = q.window || "100";
    if (size !== "100" && !Object.hasOwn(roll_windows || {}, size)) return;
    return {...shared, ...details, roll:size === "100" ? page.roll : roll_windows[size]};
  }
  if (key.startsWith("hero-") && (data.directory || data.log_index)) {
    const {names,options} = data.directory || data.log_index;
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
  const localReady = refreshRecords();
  if (options.retry) lastCheck = 0;
  // A slow refresh must not prevent navigation inside a working edition.
  if (!feed || options.background || options.retry) await refresh();
  else if (Date.now()-lastCheck >= 55000) refresh().catch(()=>{});
  await localReady;
  if (options.signal?.aborted) throw new DOMException("Aborted","AbortError");
  if(route==="api/annotation" && storageError)throw Error(storageError);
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
  if (route === "api/annotation" && !feed.log_index && feed.log_index_file && !feed.recent_ids?.includes(body?.battle)) {
    const edition = feed;
    edition.log_index = await loadPack(edition.log_index_file).catch(() => undefined);
  }
  let result = route === "api/annotation" && recentEdit(body);
  if (!result) {
    await start();
    if (options.signal?.aborted) throw new DOMException("Aborted","AbortError");
    result=await rpc({shards:snapshot.shards,request:{route,query,body,published:snapshot.published},changes});
    // Keep the publication time paired with the shards used by this worker query.
    if (route === "api/journal") result.published = snapshot.published;
  }
  if(route==="api/annotation")return commitEdit(body,result);
  return result;
}
function addDeviceState(result) {
  if (offline) result.offline = true;
  if (storageError) result.record_warning=storageError;
  if (result.daily_pool) {
    result.map_picks ??= feed.overview.map_picks || [];
    result.ranked_picks ??= feed.overview.ranked_picks;
  }
  // Private markers stay in memory. They are not part of a public data pack.
  result.noted = Object.keys(changes.notes || {}).filter(t => changes.notes[t]);
  result.bookmarks = Object.keys(changes.favorites || {}).filter(t => changes.favorites[t]);
}

// Every published edition includes its overview. A tab switch from a detail
// page can use it synchronously, without a round trip through Response.json.
// A cross-tab storage change invalidates storedVersion until records are read.
export function currentOverview() {
  if (feed?.summary_schema !== 5 || !feed.periods?.all || storedVersion === undefined ||
      storageError || offline) return null;
  const result = overviewPage(feed, "all");
  addDeviceState(result);
  return result;
}

export async function requestData(address,options={}){
  const u=new URL(address,"https://local.invalid/");
  const result=await operate(u.pathname.slice(1),Object.fromEntries(u.searchParams),options.body?JSON.parse(options.body):null,options);
  if (u.pathname === "/api/journal") addDeviceState(result);
  if(options.signal?.aborted)throw new DOMException("Aborted","AbortError");
  return Response.json(result);
}
