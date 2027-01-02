import { esc, icon, num, pct } from "./charts.js?v=6e3cf40d128dcb11";
import { mapLabel } from "./map-names.js?v=6e3cf40d128dcb11";

// Date strings are Beijing civil dates, so this also works off-line across midnight.
const dayNumber = day => Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);

// Public editions have a publication timestamp. The local dashboard reads polls directly.
export function updateStamp(data) {
  return data.published || data.status.battle_at;
}

// A fresh deployment can still contain old or incomplete collector data.
export function collectionWarning(data, now = Date.now()) {
  const {battle_at, profile_at, latest} = data.status || {};
  const asOf = data.published ? Date.parse(data.published) : now;
  const missing = stamp => !stamp || asOf - Date.parse(stamp) > 15 * 60000;
  const delayed = [];
  if (latest?.battle_error || missing(battle_at)) delayed.push("对局");
  if (latest?.profile_error || missing(profile_at)) delayed.push("档案");
  const notices = [];
  if (delayed.length) notices.push(delayed.join("和") + "采集延迟，当前显示上次记录。");
  if (latest?.skipped_battles > 0) notices.push("本次采集有 " + latest.skipped_battles + " 条对局未能解析。");
  return notices.join("");
}

// The feed can outlive a rolling boundary. Apply only expired aggregate
// changes and keep the link anchored to the sample currently displayed.
export const lineupRanks = [
  ["frequent_ally","allies","最常遇到"], ["frequent_opponent","enemies","最常遇到"],
  ["highest_ally","allies","我方胜率最高"], ["highest_opponent","enemies","我方胜率最高"],
  ["lowest_ally","allies","我方胜率最低"], ["lowest_opponent","enemies","我方胜率最低"],
];
export function recentTopics(tiles, now = Date.now()) {
  const samples = {asof:tiles.topic_asof, next:Infinity};
  if (!tiles.topic_asof) return samples;
  for (const key of ["frequent_hero","frequent_map",...lineupRanks.map(([key])=>key)]) {
    samples[key] = tiles[key];
    for (const [at, value] of tiles.topic_changes?.[key] || []) {
      const boundary = Date.parse(at);
      if (boundary > now) {
        samples.next = Math.min(samples.next, boundary);
        break;
      }
      samples[key] = value;
      if (at > samples.asof) samples.asof = at;
    }
  }
  return samples;
}

export function dailyOrder(pool, today) {
  const available = pool.filter(h => /^\d+$/.test(h.id) && (!h.last || h.last < today));
  const unseen = available.filter(h => !h.last).sort((a, b) => a.id - b.id);
  if (!available.length) return [];
  // Select the pool BEFORE rotating or restoring a manual pick. A previous
  // selection cannot override a newly unlocked or otherwise unobserved hero.
  const poolForDay = unseen.length ? unseen : available
    .sort((a, b) => a.last.localeCompare(b.last) || a.id - b.id)
    .slice(0, 5);
  const start = dayNumber(today) % poolForDay.length;
  return [...poolForDay.slice(start), ...poolForDay.slice(0, start)];
}

function shuffled(values, random) {
  const list = values.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function activePicks(data, now) {
  const owned = new Set(data.daily_pool.map(h => h.id));
  const maps = [];
  let missing = 0;
  for (const m of data.map_picks || []) {
    if (!(Date.parse(m.start) <= now)) continue;
    const candidates = now < Date.parse(m.end) && Array.isArray(m.heroes) ? m.heroes : [];
    const heroes = candidates.filter(h => owned.has(h?.id) && Number.isFinite(h.rate) &&
      h.rate > 50 && h.rate <= 100).sort((a,b) => b.rate - a.rate || a.id - b.id).slice(0,10);
    if (heroes.length && new Set(heroes.map(h => h.id)).size === heroes.length)
      maps.push({...m, heroes});
    else if (m.mode !== "gemGrab") missing++;
  }
  const gem = maps.find(m => m.mode === "gemGrab");
  if (gem && missing) gem.fallbacks = (gem.fallbacks || 0) + missing;
  const ranked = data.ranked_picks;
  if (ranked && Date.parse(ranked.start) <= now && now < Date.parse(ranked.end) &&
      Array.isArray(ranked.heroes)) {
    const heroes = ranked.heroes.filter(h => owned.has(h?.id) && Number.isFinite(h.low) &&
      Number.isFinite(h.high) && h.low > 50 && h.low <= h.high && h.high <= 100).slice(0,10);
    if (heroes.length && new Set(heroes.map(h=>h.id)).size === heroes.length)
      maps.push({...ranked, mode:"masters", heroes});
  }
  return maps;
}

// A random starting phase keeps short visits unbiased. Every 20 turns contain
// 10 Gem Grab, 1 Masters and 9 from the same continuing, equally shuffled pool.
export function drawPick(maps, personal, state, previous, random = Math.random) {
  const gem = maps.findIndex(m=>m.mode === "gemGrab");
  const ranked = maps.findIndex(m=>m.mode === "masters");
  const rest = maps.map((_,i)=>i).filter(i=>i !== gem && i !== ranked);
  if (personal.length) rest.push(-1);
  if (gem >= 0) {
    const missing = maps[gem].fallbacks;
    const replacements = (Number.isInteger(missing) ? missing : 0) + Number(!personal.length);
    for (let i=0; i<replacements; i++) rest.push(gem);
  }
  const phase = state.phase ?? Math.floor(random()*20);
  state.phase = (phase+1)%20;
  let map;
  if (phase === 19 && ranked >= 0) map = ranked;
  else if ((phase % 2 === 0 || phase === 19) && gem >= 0) map = gem;
  else if (rest.length) {
    if (!state.rest?.length) state.rest = shuffled(rest,random);
    map = state.rest.pop();
  } else if (ranked >= 0) map = ranked;
  else return null;
  if (!state.hands[map]?.length) {
    state.hands[map] = map < 0 ? personal.map(h => h.id) :
      shuffled(maps[map].heroes.map(h => h.id), random);
  }
  const hand = state.hands[map];
  if (hand.length > 1 && hand[0] === previous) [hand[0], hand[1]] = [hand[1], hand[0]];
  const id = hand.shift();
  return map < 0 ? {id} : {map, id};
}

let rotation;
function choose(data, today, maps, personal, next) {
  const key = "bj.recommend:" + data.tag;
  const signature = JSON.stringify([3, key, today, personal.map(h => h.id),
    maps.map(m => [m.mode, m.map, m.start, m.fallbacks, m.heroes.map(h => h.id)])]);
  if (rotation?.signature !== signature) {
    let last;
    try { last = JSON.parse(localStorage.getItem(key)); } catch {}
    rotation = last?.signature === signature && last.current && last.hands
      ? last : { signature, hands: {} };
  }
  const state = rotation;
  if (!next && state.current) return state;
  state.current = state.upcoming || drawPick(maps, personal, state);
  state.upcoming = drawPick(maps, personal, state, state.current?.id);
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  return state;
}

export function dailyCard(data, today, heroName, link, next = false, modeInfo) {
  if (!data.daily_pool?.length) return "";
  const personal = dailyOrder(data.daily_pool, today);
  const maps = activePicks(data, Date.now());
  const {current:turn} = choose(data, today, maps, personal, next);
  const pick = data.daily_pool.find(h => h.id === turn?.id);
  const map = maps[turn?.map];
  const rotate = personal.length + maps.reduce((n, m) => n + m.heroes.length, 0) > 1;
  const change = rotate
    ? '<button type="button" id="nextHero">' + icon("refresh") + '换一位</button>' : "";
  const heading = '<div class="daily-heading"><h2 id="dailyTitle">推荐英雄</h2>' + change + '</div>';
  let content = '<p class="caption">今天所有已拥有的英雄都出过场了。</p>';
  if (pick) {
    const name = esc(heroName(pick.name, pick.id));
    const gap = pick.last ? dayNumber(today) - dayNumber(pick.last) : null;
    const reason = gap == null ? "近期未出场" :
      (gap === 1 ? "昨天出场" : "上次出场在 " + gap + " 天前");
    const facts = [
      Number.isFinite(pick.trophies) && icon("trophy") + num(pick.trophies) + " 杯",
      Number.isFinite(pick.power) && "等级 " + num(pick.power),
    ].filter(Boolean).join("<i></i>");
    let detail = '<small>' + reason + '</small>', score = "";
    if (map?.mode === "masters") {
      const {low,high} = map.heroes.find(h=>h.id === pick.id);
      detail = '<span class="pick-context"><span class="pick-mode">' + icon("medal") +
        '大师 I 及以上</span><small>全模式排位</small></span>';
      score = '<span class="pick-rate" data-tip-below data-tip-heading="本档胜率 ' +
        pct(low) + ' – ' + pct(high) + '" data-tip="Brawl Planet · 截至 ' + esc(map.through) +
        '">全局胜率 <b>TOP 10</b></span>';
    } else if (map) {
      const info = modeInfo(map.mode);
      const location = esc(mapLabel(map.map, map.mode));
      const rate = pct(map.heroes.find(h => h.id === pick.id).rate);
      detail = '<span class="pick-context">' +
        '<span class="pick-mode">' + info.art + esc(info.label) + '</span>' +
        '<small data-tip-clip>' + location + '</small></span>';
      score = '<span class="pick-rate" data-tip-below data-tip-heading="' + location +
        ' · 奖杯对局" data-tip="数据来自 Brawl Planet">社区胜率 <b>' + rate + '</b></span>';
    }
    content = link(
      '<span class="daily-art" aria-hidden="true"><img src="./media/model-' + pick.id +
      '.webp" data-model="' + pick.id + '" alt="" draggable="false"></span>' +
      '<span class="daily-copy"><strong>' + name +
      '</strong><span class="daily-facts">' + facts + '</span>' + detail + score + '</span>',
      { view: "heroes", brawler: pick.id, period: "all" }, "daily-link");
  }
  const attrs = map ? ' data-mode="' + esc(map.mode) + '" data-until="' + Date.parse(map.end) + '"' : "";
  return '<section class="daily-pick full" data-tip-boundary aria-labelledby="dailyTitle"' + attrs + '>' +
    heading + '<div aria-live="polite" aria-atomic="true">' + content + '</div></section>';
}
