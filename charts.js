export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const num = (v) =>
  Number.isFinite(v)
    ? v.toLocaleString("zh-CN", { maximumFractionDigits: 1 })
    : "—";
export const pct = (v) => (Number.isFinite(v) ? v.toFixed(1) + "%" : "—");
export const signed = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + num(v));
export const cupChange = (value) =>
  Number.isFinite(value) ? (value === 0 ? "+0" : signed(value)) + "杯" : "—";
export function battleCupChange(battle) {
  const isTrophy = battle.queue ? battle.queue === "trophy" : battle.kind === "ranked";
  return isTrophy ? cupChange(battle.trophy_change) : "—";
}
const objectiveNames = {
  gemsHeld: "最终持有宝石",
  hotZoneTime: "占区时间",
  goals: "进球",
  goalsScored: "进球",
  damageToSafe: "金库伤害",
  safeDamage: "金库伤害",
  bountyStars: "赏金星数",
};
export function objectiveName(kind) {
  return Object.hasOwn(objectiveNames, kind) ? objectiveNames[kind] : "模式目标";
}
export const icons = {
  home: "M3 11l9-8 9 8 M5 10v10h5v-6h4v6h5V10",
  analysis: "M4 20V5m0 15h16 M7 14l4-5 4 2 5-7",
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 6 0 0 1 16 0v2",
  star: "m12 3 2.6 5.5 6.1.9-4.4 4.3 1 6.1-5.3-2.9-5.3 2.9 1-6.1-4.4-4.3 6.1-.9z",
  trend: "M3 16l5-6 4 3 7-9 M15 4h4v4",
  trophy:
    "M7 3h10v5a5 5 0 0 1-10 0z M7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 1v5m-4 3h8m-7-3h6",
  moon: "M20 15a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z",
  settings:
    "M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  health: "M2 12h5l3-7 4 14 3-7h5",
  refresh: "M20 7v5h-5m4-1a7 7 0 1 0-1 6",
  calendar: "M4 5h16v15H4z M8 3v4m8-4v4M4 10h16",
  filter: "M3 6h18M6 12h12m-9 6h6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  ranked: "M4 5l8-2 8 2v7c0 4-4 7-8 9-4-2-8-5-8-9z M9 12l3-3 3 3",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-5v6l4 2",
  book: "M4 4h14a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2z M7 4v16m3-11h7m-7 4h5",
  pool: "M3 8l9-5 9 5-9 5z M3 12l9 5 9-5M3 16l9 5 9-5",
};
export const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[k] +
  '"/></svg>';
export function table(heads, rows, empty = "当前条件下暂无记录") {
  const compact = ["项目", "模式", "周期起点", "时间", "星期 / 小时"].includes(
    heads[0],
  );
  return rows.length
    ? '<div class="scroll' +
        (compact ? " compact-facts" : "") +
        '"><table><thead><tr>' +
        heads.map((h) => "<th>" + h + "</th>").join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            (row) =>
              "<tr>" +
              row
                .map(
                  (v, i) =>
                    '<td data-label="' + esc(heads[i]) + '">' + v + "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table></div>"
    : '<div class="blank">' + esc(empty) + "</div>";
}
function integerTick(required) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, required)));
  const factor = [1, 2, 2.5, 5, 10].find(value => value * magnitude >= required);
  return Math.ceil((factor || 10) * magnitude);
}

const activityDays = 7;
// Work in calendar days so a DST change cannot shift a bucket.
export function recentActivity(buckets, firstDay, endDay) {
  if (!firstDay || !endDay) return [];
  const byDay = new Map(buckets.map(bucket => [bucket.day, bucket]));
  const end = Date.parse(endDay + "T00:00:00Z");
  const days = [];
  for (let offset = activityDays - 1; offset >= 0; offset--) {
    const day = new Date(end - offset * 86400000).toISOString().slice(0, 10);
    if (day >= firstDay) days.push(byDay.get(day) || { day, games: 0, change: null });
  }
  return days;
}

export function periodBars(buckets, cadence, compact = false) {
  if (!compact && !buckets.some(b => b.games > 0 || Number.isFinite(b.change)))
    return '<p class="quiet-empty">当前范围暂无对局</p>';

  const changes = buckets.map(b => b.change).filter(Number.isFinite);
  const high = Math.max(0, ...changes), low = Math.max(0, ...changes.map(x => -x));
  // Both series share a zero line. Only the trophy axis extends below it.
  const above = low === 0 ? 4 : high === 0 ? 2 : Math.max(1, Math.min(3, Math.round(4 * high / (high + low))));
  const below = 4 - above;
  const gameStep = integerTick(Math.max(0, ...buckets.map(b => b.games)) / above);
  const cupStep = integerTick(Math.max(high / above, below ? low / below : 0));
  const zero = above * 40;
  function axis(step, isCup) {
    const ticks = [];
    for (let i = above; i >= (isCup ? -below : 0); i--) {
      const value = i * step;
      ticks.push('<span style="top:' + (above - i) * 25 + '%">' +
        (isCup ? signed(value) : num(value)) + '</span>');
    }
    return '<div aria-hidden="true" class="period-axis">' +
      (isCup && !changes.length ? "" : ticks.join("")) + '</div>';
  }
  function bar(value, step, x, cls, width = 19) {
    if (!Number.isFinite(value)) return "";
    const level = zero - value / step * 40;
    if (value === 0) return '<line class="' + cls + '" x1="' + x + '" x2="' + (x + width) +
      '" y1="' + zero + '" y2="' + zero + '"/>';
    return '<rect class="' + cls + '" x="' + x + '" y="' + Math.min(zero, level) +
      '" width="' + width + '" height="' + Math.abs(zero - level) + '" rx="1.5"/>';
  }
  function bucketLabel(b) {
    return (cadence === "week" ? "周起始 " : "") + esc(b.day) + " · " + num(b.games) + " 场 · " +
      (Number.isFinite(b.change) ? "净杯 " + cupChange(b.change) : "净杯未知");
  }
  if (compact) {
    const slotWidth = 50;
    const slots = Array.from({ length: activityDays }, (_, i) => {
      const b = buckets[i];
      const group = '<g class="activity-slot" transform="translate(' + (i * slotWidth) + ' 0)"';
      if (!b) return group + ' aria-hidden="true"></g>';
      return group + ' role="img" aria-label="' + bucketLabel(b) + '">' +
        (b.games ? bar(b.games, gameStep, 15, "games-bar", 8) : "") +
        bar(b.change, cupStep, 27, "cups-bar", 8) + '</g>';
    });
    return '<svg class="activity-preview" role="group" aria-label="每日对局数与净杯" viewBox="0 -3 ' +
      (slotWidth * activityDays) + ' 166" preserveAspectRatio="none">' + slots.join("") + '</svg>';
  }
  const groups = buckets.map(b => {
    const day = esc(b.day);
    const label = bucketLabel(b);
    const content = '<svg viewBox="0 0 50 160" preserveAspectRatio="none" aria-hidden="true">' +
      bar(b.games, gameStep, 4, "games-bar") + bar(b.change, cupStep, 27, "cups-bar") +
      '</svg><time datetime="' + day + '">' + day.slice(5).replace("-", "/") + '</time>';
    return '<button type="button" class="period-group" data-tip-toggle aria-pressed="false" data-day="' + day +
      '" aria-label="' + label + '" data-tip="' + label + '">' + content + '</button>';
  }).join("");
  const columns = '<span class="period-groups" style="--groups:' + buckets.length +
    ';--zero:' + above * 25 + '%">' + groups + '</span>';
  return '<div class="period-chart"><div class="period-legend">' +
    '<span><i class="games-key"></i>对局数（左轴 · 场）</span>' +
    '<span><i class="cups-key"></i>对局净杯（右轴 · 杯）</span></div>' +
    '<div class="period-frame">' + axis(gameStep, false) +
    '<div class="period-scroll">' + columns + '</div>' + axis(cupStep, true) + '</div></div>';
}
let shadeId = 0;
export function chart(
  node,
  { points, kind, formatDate, unit, inspect, interactive = true },
) {
  const plot = node.querySelector(".trend-plot");
  const rate = kind === "winrate";
  const shade = "plot-shade-" + (++shadeId);
  plot.style.color = `var(--${kind})`;
  plot.innerHTML = `
    <text visibility="hidden"></text>
    <g class="chart-axes" fill="var(--muted)"></g>
    <defs><linearGradient id="${shade}" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="currentColor" stop-opacity=".19"/>
      <stop offset="100%" stop-color="currentColor" stop-opacity=".01"/>
    </linearGradient></defs>
    <path class="chart-area" fill="url(#${shade})"/>
    <path class="chart-series" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
    <g class="chart-dots" fill="currentColor"></g>
    <line class="chart-cursor" stroke="var(--muted)" visibility="hidden"/>
    <g class="chart-point">
      <circle r="7" fill="currentColor" opacity=".16"/>
      <circle r="4" fill="var(--signal)" stroke="var(--on-signal)" stroke-width="1.5"/>
    </g>`;
  const probe = plot.querySelector("text");
  const axes = plot.querySelector(".chart-axes");
  const series = plot.querySelector(".chart-series");
  const area = plot.querySelector(".chart-area");
  const dots = plot.querySelector(".chart-dots");
  const cursor = plot.querySelector(".chart-cursor");
  const point = plot.querySelector(".chart-point");
  let active = -1, coords = [], contact = null, originX = 0, originY = 0;

  function markSelection() {
    if (!coords.length) return;
    const [x, y] = coords[active < 0 ? coords.length - 1 : active];
    point.setAttribute("transform", `translate(${x} ${y})`);
    cursor.setAttribute("x1", x);
    cursor.setAttribute("x2", x);
    cursor.setAttribute("visibility", active < 0 ? "hidden" : "visible");
  }
  function draw() {
    const w = plot.clientWidth, h = plot.clientHeight;
    if (!w || !h || !points.length) return;
    plot.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const values = points.map(p => p.value);
    const min = Math.min(...values), max = Math.max(...values);
    const pad = Math.max(2, Math.ceil((max - min) * 0.14));
    const lo = rate ? 0 : Math.max(0, min - pad), hi = rate ? 100 : max + pad;
    probe.textContent = rate ? "100%" : num(hi);
    const left = Math.max(38, Math.ceil(probe.getComputedTextLength()) + 10);
    const right = w - 9, top = 10, bottom = h - 25;
    const ticks = [];
    const intervals = rate && interactive ? 4 : 2;
    for (let i = 0; i <= intervals; i++) {
      const f = i / intervals, y = bottom - (bottom - top) * f;
      const dash = rate && f === 0.5 ? ' stroke-dasharray="3 4"' : "";
      const label = rate ? f * 100 + "%" : num(Math.round(lo + (hi - lo) * f));
      ticks.push(`<line x1="${left}" x2="${right}" y1="${y}" y2="${y}" stroke="var(--grid)"${dash}/>
        <text x="${left - 7}" y="${y + 3}" text-anchor="end">${esc(label)}</text>`);
    }
    const xs = points.map(p => rate ? p.i : Date.parse(p.t));
    const span = xs.at(-1) - xs[0];
    coords = points.map((p, i) => [
      span ? left + (right - left) * (xs[i] - xs[0]) / span : (left + right) / 2,
      bottom - (bottom - top) * (p.value - lo) / (hi - lo),
    ]);
    const maxTicks = w < 500 ? 3 : 5;
    const count = span ? (rate ? Math.min(maxTicks, span + 1) : maxTicks) : 1;
    const dayLabel = !rate && span >= Math.max(1, count - 1) * 86400000;
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const x = left + (right - left) * f, v = xs[0] + span * f;
      const anchor = count === 1 ? "middle" : i === 0 ? "start" : i === count - 1 ? "end" : "middle";
      const label = rate ? "第 " + num(Math.round(v)) + " 局"
        : dayLabel ? formatDate(v).slice(0, 5) : formatDate(v).slice(-5);
      ticks.push(`<text x="${x}" y="${h - 5}" text-anchor="${anchor}">${esc(label)}</text>`);
    }
    axes.innerHTML = ticks.join("");
    const starts = points.map((p, i) => i === 0 || p.gap ||
      p.season !== points[i - 1].season || (!rate && xs[i] - xs[i - 1] > 129600000));
    series.setAttribute("d", coords.map(([x, y], i) => `${starts[i] ? "M" : "L"}${x} ${y}`).join(" "));
    // Keep the same breaks as the line, including seasons and missing data.
    area.setAttribute("d", coords.map(([x, y], i) =>
      (starts[i] ? `M${x} ${bottom}` : "") + `L${x} ${y}` +
      (starts[i + 1] || i === coords.length - 1 ? `L${x} ${bottom}Z` : "")
    ).join(" "));
    dots.innerHTML = coords.map(([x, y], i) =>
      starts[i] && (i === coords.length - 1 || starts[i + 1]) ? `<circle cx="${x}" cy="${y}" r="2"/>` : ""
    ).join("");
    cursor.setAttribute("y1", top);
    cursor.setAttribute("y2", bottom);
    markSelection();
  }
  function select(i) {
    if (!points.length) return;
    active = Math.max(0, Math.min(points.length - 1, i));
    markSelection();
    inspect(points[active]);
  }
  function pick(ev) {
    if (!coords.length) return;
    const x = ev.clientX - plot.getBoundingClientRect().left;
    select(
      coords.reduce(
        (best, p, i) =>
          Math.abs(p[0] - x) < Math.abs(coords[best][0] - x) ? i : best,
        0,
      ),
    );
  }
  if (interactive) {
    plot.onpointerdown = (ev) => {
      contact = ev.pointerId;
      originX = ev.clientX;
      originY = ev.clientY;
      pick(ev);
    };
    plot.onpointermove = (ev) => {
      if (
        ev.pointerType === "mouse" ||
        (contact === ev.pointerId &&
          Math.abs(ev.clientX - originX) >= Math.abs(ev.clientY - originY))
      )
        pick(ev);
    };
    plot.onpointerup = plot.onpointercancel = () => {
      contact = null;
    };
    plot.onkeydown = (ev) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key)) return;
      ev.preventDefault();
      select(
        ev.key === "Home"
          ? 0
          : ev.key === "End"
            ? points.length - 1
            : (active < 0 ? points.length - 1 : active) +
              (ev.key === "ArrowLeft" ? -1 : 1),
      );
    };
  }
  plot.setAttribute(
    "aria-label",
    unit +
      "趋势" +
      (rate ? "，横轴为对局序号" : "") +
      (interactive ? "，横向滑动或使用左右方向键查看各点" : ""),
  );
  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(plot);
  return () => observer.disconnect();
}
