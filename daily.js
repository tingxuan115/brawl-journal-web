import { esc, icon, num } from "./charts.js?v=d5cd1d015f81f66f";

// Date strings are Beijing civil dates, so this also works off-line across midnight.
const dayNumber = day => Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);

export function dailyOrder(pool, today) {
  const available = pool.filter(h => /^\d+$/.test(h.id) && (!h.last || h.last < today));
  const unseen = available.filter(h => !h.last).sort((a, b) => a.id - b.id);
  const seen = available.filter(h => h.last)
    .sort((a, b) => a.last.localeCompare(b.last) || a.id - b.id);
  // Rotate within the oldest fifth. Alternate with unobserved heroes so an
  // incomplete archive does not hide heroes we know have been idle.
  const day = dayNumber(today);
  const turn = unseen.length && seen.length ? Math.floor(day / 2) : day;
  function rotate(list, count) {
    if (!count) return list;
    const i = turn % count;
    return [...list.slice(i, count), ...list.slice(0, i), ...list.slice(count)];
  }
  const known = rotate(seen, Math.ceil(seen.length / 5));
  const fresh = rotate(unseen, unseen.length);
  const result = [];
  for (let i = 0; i < Math.max(known.length, fresh.length); i++) {
    if (day % 2 && known[i]) result.push(known[i]);
    if (fresh[i]) result.push(fresh[i]);
    if (!(day % 2) && known[i]) result.push(known[i]);
  }
  return result;
}

let selection;
export function dailyCard(data, today, heroName, link, next = false) {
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
  const pick = ordered[(Math.max(index, 0) + Number(next)) % ordered.length];
  if (pick && (selection.id !== pick.id || selection.day !== today)) {
    selection = { key, id: pick.id, day: today };
    try { localStorage.setItem(key, JSON.stringify({ id: pick.id, day: today })); } catch {}
  }
  const change = ordered.length > 1
    ? '<button type="button" id="nextHero">' + icon("refresh") + '换一位</button>' : "";
  const heading = '<div class="daily-heading"><h2 id="dailyTitle">今日推荐英雄</h2>' + change + '</div>';
  let content = '<p class="caption">今天所有已拥有的英雄都出过场了。</p>';
  if (pick) {
    const name = esc(heroName(pick.name, pick.id));
    const gap = pick.last ? dayNumber(today) - dayNumber(pick.last) : null;
    const reason = gap == null ? "归档以来未出场" :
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
    heading + '<div aria-live="polite" aria-atomic="true">' + content + '</div></section>';
}
