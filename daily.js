import { esc, icon, num } from "./charts.js?v=0f0a45d4d18aaab6";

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

let selection;
export function dailyCard(data, today, heroName, link, next = false, paused = false) {
  const pool = data.daily_pool;
  if (!pool?.length) return "";
  const ordered = dailyOrder(pool, today);
  const key = "bj.daily:" + data.tag;
  if (!selection || selection.key !== key) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    selection = { key, id: saved?.id, day: saved?.day };
  }
  const index = selection.day === today ? ordered.findIndex(h => h.id === selection.id) : -1;
  const pick = ordered.length ? ordered[(Math.max(index, 0) + Number(next)) % ordered.length] : null;
  if (pick && (selection.id !== pick.id || selection.day !== today)) {
    selection = { key, id: pick.id, day: today };
    try { localStorage.setItem(key, JSON.stringify({ id: pick.id, day: today })); } catch {}
  }
  const rotate = ordered.length > 1 && !!pick.last;
  const playback = rotate
    ? '<button type="button" id="heroPlayback" aria-label="' + (paused ? "播放推荐" : "暂停推荐") +
      '"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      (paused ? "M6 4L20 12L6 20Z" : "M8 5V19M16 5V19") + '"/></svg></button>' : "";
  const change = ordered.length > 1
    ? '<div class="daily-actions">' + playback +
      '<button type="button" id="nextHero">' + icon("refresh") + '换一位</button></div>' : "";
  const heading = '<div class="daily-heading"><h2 id="dailyTitle">今日推荐英雄</h2>' + change + '</div>';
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
    content = link(
      '<span class="daily-art" aria-hidden="true"><img src="./media/model-' + pick.id +
      '.webp" data-model="' + pick.id + '" alt="" draggable="false"></span>' +
      '<span class="daily-copy"><strong>' + name + icon("arrow") +
      '</strong><span class="daily-facts">' + facts + '</span><small>' + reason + '</small></span>',
      { view: "heroes", brawler: pick.id, period: "all" }, "daily-link");
  }
  return '<section class="daily-pick full" aria-labelledby="dailyTitle">' +
    heading + '<div aria-live="' + (rotate && !paused ? "off" : "polite") +
    '" aria-atomic="true">' + content + '</div></section>';
}
