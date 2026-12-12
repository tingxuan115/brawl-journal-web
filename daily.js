import { esc, icon, num, pct } from "./charts.js?v=225a172b66706231";

// Date strings are Beijing civil dates, so this also works off-line across midnight.
const dayNumber = day => Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);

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

// Every round visits each active map once. Over five rounds, each of its
// five picks appears exactly once, regardless of rate or map sample size.
export function mapCycle(maps, random = Math.random) {
  const hands = maps.map(m => shuffled(m.heroes.map(h => h.id), random));
  const turns = [];
  for (let i = 0; i < 5; i++) {
    const round = shuffled(maps.map((_, j) => j), random);
    if (round.length > 1 && round[0] === turns.at(-1)?.map)
      [round[0], round[1]] = [round[1], round[0]];
    for (const map of round) turns.push({ map, id: hands[map][i] });
  }
  return turns;
}

export function activePicks(data, now) {
  const owned = new Set(data.daily_pool.map(h => h.id));
  return (data.map_picks || []).filter(m =>
    Date.parse(m.start) <= now && now < Date.parse(m.end) &&
    m.heroes?.length === 5 && new Set(m.heroes.map(h => h.id)).size === 5 &&
    m.heroes.every(h => owned.has(h.id) && Number.isFinite(h.rate) && h.rate >= 0 && h.rate <= 100));
}

let rotation;
function choose(data, today, maps, personal, next) {
  const key = "bj.recommend:" + data.tag;
  const signature = JSON.stringify([key, today, personal.map(h => h.id),
    maps.map(m => [m.mode, m.map, m.start, m.heroes.map(h => h.id)])]);
  if (rotation?.signature !== signature) {
    let last;
    try { last = JSON.parse(localStorage.getItem(key)); } catch {}
    rotation = { signature, turns: [], index: 0, streak: 0 };
    if (last?.signature === signature && last.current && Array.isArray(last.turns) &&
        Number.isInteger(last.index) && last.index >= 0 && last.index <= Math.max(0, personal.length-1)) {
      rotation = last;
    }
  }
  const state = rotation;
  if (!next && state.current) return state;
  function draw(previous) {
    if (personal.length && (!maps.length || state.streak === 3)) {
      if (personal.length > 1 && personal[state.index].id === previous)
        state.index = (state.index + 1) % personal.length;
      const id = personal[state.index].id;
      state.index = (state.index + 1) % personal.length;
      state.streak = 0;
      return { id };
    }
    if (!maps.length) return null;
    if (!state.turns.length) state.turns = mapCycle(maps);
    // Prefer a different portrait, swapping within this map's remaining hand.
    const first = state.turns.shift();
    if (first.id === previous) {
      const other = state.turns.find(t => t.map === first.map && t.id !== previous);
      if (other) [other.id, first.id] = [first.id, other.id];
    }
    state.streak = (state.streak + 1) % 4;
    return first;
  }
  state.current = state.upcoming || draw();
  state.upcoming = draw(state.current?.id);
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  return state;
}

export function dailyCard(data, today, heroName, link, next = false, paused = false, modeInfo) {
  if (!data.daily_pool?.length) return "";
  const personal = dailyOrder(data.daily_pool, today);
  const maps = activePicks(data, Date.now());
  const {current:turn, upcoming} = choose(data, today, maps, personal, next);
  const pick = data.daily_pool.find(h => h.id === turn?.id);
  const map = maps[turn?.map];
  const rotate = maps.length > 0 || personal.length > 1;
  const playback = rotate
    ? '<button type="button" id="heroPlayback" aria-label="' + (paused ? "播放推荐" : "暂停推荐") +
      '"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      (paused ? "M6 4L20 12L6 20Z" : "M8 5V19M16 5V19") + '"/></svg></button>' : "";
  const change = rotate
    ? '<div class="daily-actions">' + playback +
      '<button type="button" id="nextHero">' + icon("refresh") + '换一位</button></div>' : "";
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
    let detail = '<small>' + reason + '</small>', motif = "", score = "";
    if (map) {
      const info = modeInfo(map.mode);
      const rate = pct(map.heroes.find(h => h.id === pick.id).rate);
      detail = '<span class="pick-context">' +
        '<span class="pick-mode">' + info.art + esc(info.label) + '</span>' +
        '<small data-tip-clip>' + esc(map.map) + '</small></span>';
      score = '<span class="pick-rate" data-tip-below data-tip-heading="' + esc(map.map) +
        ' · 奖杯对局" data-tip="数据来自 Brawl Planet">社区胜率 <b>' + rate + '</b></span>';
      motif = '<span class="pick-motif" style="--symbol:url(./media/mode-' + (48000000 + info.id) + '.webp)"></span>';
    }
    content = link(
      '<span class="daily-art" aria-hidden="true">' + motif + '<img src="./media/model-' + pick.id +
      '.webp" data-model="' + pick.id + '" alt="" draggable="false"></span>' +
      '<span class="daily-copy"><strong>' + name +
      '</strong><span class="daily-facts">' + facts + '</span>' + detail + '</span>' + score,
      { view: "heroes", brawler: pick.id, period: "all" }, "daily-link");
  }
  const attrs = (map ? ' data-mode="' + esc(map.mode) + '" data-until="' + Date.parse(map.end) + '"' : "") +
    (rotate && Number.isInteger(upcoming?.id) ? ' data-next-model="' + upcoming.id + '"' : "");
  return '<section class="daily-pick full" data-tip-boundary aria-labelledby="dailyTitle"' + attrs + '>' +
    heading + '<div aria-live="' + (rotate && !paused ? "off" : "polite") +
    '" aria-atomic="true">' + content + '</div></section>';
}
