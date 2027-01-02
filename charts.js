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
  const league = battle.queue === "league" || ["soloRanked", "teamRanked"].includes(battle.kind);
  return league ? "—" : cupChange(battle.trophy_change);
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
  home: "M2.5 10.5 12 3l9.5 7.5M5 9v11h5v-6h4v6h5V9",
  share: "M12 15V3m-4 4 4-4 4 4M5 11H4v9h16v-9h-1",
  compare: "M3 5h7v14H3zM14 5h7v14h-7zM6 9h1m10 6h1",
  flag: "M5 21V4l7-1 7 2v10l-7-2-7 1",
  medal: "m6 3 3 6m9-6-3 6M10 3l2 4 2-4M5 15a7 7 0 1 1 14 0 7 7 0 1 1-14 0Zm4 0 2 2 4-4",
  fire: "M12 22a8 8 0 0 1-7-12l3 3q0-7 5-11c0 6 6 6 6 13a7 7 0 0 1-7 7Zm0 0q-5-3 0-9 5 6 0 9",
  target: "M19 11a8 8 0 1 1-6-6m2 7a4 4 0 1 1-4-3m0 4 9-10m0 0-1 5h-4V4l5-1",
  bookmark: "M5 3h14v18l-7-5-7 5z",
  pencil: "M4 16 16 4q2-2 4 0t0 4L8 20l-5 1 1-5Zm10-10 4 4",
  camera: "M3 8h4l2-3h6l2 3h4v12H3zM8 14a4 4 0 1 1 8 0 4 4 0 0 1-8 0",
  save: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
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
  sort: "M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  ranked: "M4 5l8-2 8 2v7c0 4-4 7-8 9-4-2-8-5-8-9z M9 12l3-3 3 3",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-5v6l4 2",
  book: "M4 4h16v16H4zM8 4v16m4-16v8l2.5-2L17 12V4M12 16h5",
  bolt: "M14 2 4 14h7l-1 8L20 9h-7z",
  sight: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5",
  controls: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  guard: "M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5zM12 6v11",
  plus: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  bomb: "M8.5 7.5 8 5h7l-.5 2.5a7.5 7.5 0 1 1-6 0ZM11.5 5c1-6 6 0 8-3M7.5 15c0-1.5.6-2.6 2-3.3",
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
function calendarWindow(buckets, firstDay, endDay, count, missingGames) {
  if (!firstDay || !endDay) return [];
  const byDay = new Map(buckets.map(bucket => [bucket.day, bucket]));
  const end = Date.parse(endDay + "T00:00:00Z");
  const days = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    const day = new Date(end - offset * 86400000).toISOString().slice(0, 10);
    if (day >= firstDay) days.push(byDay.get(day) || { day, games: missingGames, change: null });
  }
  return days;
}
export function recentActivity(buckets, firstDay, endDay) {
  return calendarWindow(buckets, firstDay, endDay, activityDays, 0);
}

function bucketLabel(b, cadence) {
  return (cadence === "week" ? "周起始 " : "") + esc(b.day) + " · " + num(b.games) + " 场 · " +
    (Number.isFinite(b.change) ? "净杯 " + cupChange(b.change) : "净杯未知");
}

// The preview shows one unit at a time, with a shared zero across its days.
export function activityBars(days, metric, today) {
  if (!days.length) return '<span class="quiet-empty">暂无对局</span>';
  const cups = metric === "cups";
  const values = days.map(day => cups ? day.change : day.games);
  const known = values.filter(Number.isFinite);
  const high = Math.max(0, ...known), low = Math.min(0, ...known);
  const span = high - low || 1;
  const zero = low < 0 ? 100 * high / span : 100;
  const slots = days.map((day, i) => {
    const value = values[i];
    const label = cups && Number.isFinite(value) ? (value === 0 ? "+0" : signed(value)) : num(value);
    const direction = !Number.isFinite(value) ? "missing" :
      value === 0 ? "zero" : value < 0 ? "down" : "up";
    const height = Number.isFinite(value) ? 100 * Math.abs(value) / span : 0;
    const date = day.day === today ? "今天" : day.day.slice(-2);
    return '<span class="activity-slot"'+(day.day === today ? ' data-today' : '')+' role="img" aria-label="' + bucketLabel(day, "day") + '">' +
      '<span class="activity-plot"><span class="activity-bar ' + direction + '" style="height:' + height + '%">' +
      '<b class="activity-value' + (label.length > 5 ? " long" : "") + '">' + label + '</b></span></span>' +
      '<time datetime="' + esc(day.day) + '">' + esc(date) + '</time></span>';
  });
  return '<span class="activity-series' + (low < 0 ? ' has-loss' : '') +
    '" style="--zero:' + zero + '%">' + slots.join("") + '</span>';
}

// Use the same dates for the two measures, each with its own baseline.
// Older pages keep the same scales. Missing trophy observations have no bar.
export function periodBars(buckets, cadence, page = 0) {
  if (!buckets.some(b=>b.games > 0 || Number.isFinite(b.change)))
    return '<p class="quiet-empty">当前范围暂无对局</p>';
  const pages = Math.ceil(buckets.length / activityDays);
  page = Math.max(0, Math.min(page, pages - 1));
  const end = buckets.length - page * activityDays;
  const sample = buckets.slice(Math.max(0,end-activityDays),end);
  const changes = buckets.map(b=>b.change).filter(Number.isFinite);
  const high = Math.max(0,...changes), low = Math.min(0,...changes);
  const span = high - low || 1;
  const zero = low < 0 ? high/span * 100 : 100;
  const most = Math.max(1,...buckets.map(b=>b.games));
  const selected = sample.map(b=>b.change).filter(Number.isFinite);
  const net = selected.length ? cupChange(selected.reduce((a,b)=>a+b,0)) : "—";
  const games = sample.reduce((total,b)=>total+b.games,0);
  const day = b => esc(b.day.slice(5).replace("-","/"));
  const dates = day(sample[0]) + (sample.length > 1 ? " – " + day(sample.at(-1)) : "");
  const turn = (offset, label, arrow) =>
    '<button type="button" class="period-turn" aria-label="' + label + '" data-activity-page="' +
    (page+offset) + '"' + (page+offset<0 || page+offset>=pages ? " disabled":"") + '>' + arrow + '</button>';
  const nav = '<div class="period-range">' + (pages>1 ? turn(1,"查看更早的记录","‹") : "") +
    '<span aria-live="polite">' + (cadence==="week" ? "周起始日 " : "") + dates + '</span>' +
    (pages>1 ? turn(-1,"查看更新的记录","›") : "") + '</div>';
  const groups = sample.map((b, i)=>{
    const value = b.change;
    const kind = !Number.isFinite(value) ? "missing" : value===0 ? "zero" : value<0 ? "down" : "up";
    const label = kind==="missing" ? "—" : kind==="zero" ? "+0" : signed(value);
    const height = Number.isFinite(value) ? Math.abs(value)/span*100 : 0;
    const tip = bucketLabel(b,cadence);
    const level = n => 100 - 86 * sample[n].games / most;
    // Edges meet at the midpoint between real neighbours only.
    function segment(other,x) {
      if (!sample[other]) return "";
      const diff = Math.abs(Date.parse(b.day)-Date.parse(sample[other].day));
      if (diff > (cadence==="week" ? 7 : 1)*86400000) return "";
      return '<line x1="50" y1="'+level(i)+'" x2="'+x+'" y2="'+(level(i)+level(other))/2+'"/>';
    }
    return '<button type="button" class="period-group" data-tip-toggle aria-pressed="false" data-day="'+
      esc(b.day)+'" aria-label="'+tip+'" data-tip="'+tip+'">' +
      '<span class="net-plot"><span class="activity-bar '+kind+'" style="height:'+height+'%">' +
      '<b class="activity-value'+(label.length>5?' long':'')+'">'+label+'</b></span></span>' +
      '<span class="games-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      segment(i-1,0) + segment(i+1,100) + '</svg><i style="top:'+level(i)+'%"></i></span>' +
      '<b class="games-count">'+num(b.games)+'</b><time datetime="'+esc(b.day)+'">'+day(b)+'</time></button>';
  }).join("");
  return '<div class="period-chart" style="--groups:'+sample.length+';--zero:'+zero+'%">' + nav +
    '<div class="period-plots"><div class="period-label net-label"><span>逐局净杯</span><b>'+net+'</b></div>' +
    '<div class="period-label games-label"><span>对局数</span><b>'+num(games)+' 场</b></div>' +
    '<div class="period-groups" role="group" aria-label="按'+(cadence==="week"?"周":"日")+'查看净杯与对局数">' +
    groups+'</div></div></div>';
}
// The compact view keeps the scale linear in calendar days. A missing row
// is a break in the series, distinct from an observed day with zero games.
export function dailyWindow(buckets, count) {
  return calendarWindow(buckets, buckets[0]?.day, buckets.at(-1)?.day, count, null);
}

export const shortDay = day => day.slice(5).replace("-","/");
function ceiling(value) {
  const tick = integerTick(value / 8);
  return Math.ceil(value / tick) * tick;
}

export function dailyHistory(days) {
  if (!days.some(b=>b.games>0 || Number.isFinite(b.change)))
    return '<p class="quiet-empty">当前范围暂无对局</p>';
  const changes = days.map(b=>b.change).filter(Number.isFinite);
  const high = ceiling(Math.max(0,...changes)), low = -ceiling(-Math.min(0,...changes));
  const span = high-low || 1;
  const zero = low ? high/span * 100 : 100;
  const most = Math.max(1,ceiling(Math.max(...days.map(b=>b.games))));
  const net = changes.length ? cupChange(changes.reduce((a,b)=>a+b,0)) : "—";
  const total = days.reduce((n,b)=>n+(b.games ?? 0),0);
  const n=days.length;
  const sticks = days.map(({change:v})=>{
    const kind = !Number.isFinite(v) ? "missing" : v===0 ? "zero" : v<0 ? "down" : "up";
    const height = Number.isFinite(v) ? 100*Math.abs(v)/span : 0;
    return `<span><i class="activity-bar ${kind}" style="height:${height}%"></i></span>`;
  }).join("");
  // One shared x-coordinate per day, including gaps. Construct separate paths
  // to avoid connecting two readings across an unobserved interval.
  let line="", isolated="";
  for (let i=0;i<n;i++) {
    if (!Number.isFinite(days[i].games)) continue;
    const y=100-100*days[i].games/most;
    const start=!Number.isFinite(days[i-1]?.games);
    line+=(start?"M":"L")+(i+.5)+" "+y.toFixed(3);
    if (start && !Number.isFinite(days[i+1]?.games))
      isolated+=`<i class="lone-point" style="left:${100*(i+.5)/n}%;top:${y}%"></i>`;
  }
  const ticks=Math.min(4,n);
  const dates=Array.from({length:ticks},(_,k)=>{
    const index=ticks===1 ? 0 : Math.round((n-1)*k/(ticks-1));
    return `<time style="--tick:${100*(index+.5)/n}%">${shortDay(days[index].day)}</time>`;
  }).join("");
  const axis = (top, bottom) => `<span class="day-scale"><span>${top===bottom ? "" : num(top)}</span><span>${num(bottom)}</span></span>`;
  const showZero = zero>15 && zero<85;
  return `<figure class="daily-history" style="--groups:${n};--zero:${zero}%">
    <div class="day-cursor">
      <button type="button" aria-label="前一天">‹</button>
      <output aria-live="off"><time></time><b></b><b></b></output>
      <button type="button" aria-label="后一天">›</button>
    </div>
    <div class="day-scrub" tabindex="0" role="slider" aria-label="逐日净杯与对局数" aria-valuemin="1" aria-valuemax="${n}">
      <div class="period-label net-label"><span>逐局净杯</span><b>${net}</b></div>
      ${changes.length ? `<div class="day-plot day-net">
        ${axis(high,low)}
        ${showZero ? '<span class="day-zero">0</span>' : ""}
        <div class="day-sticks">${sticks}</div>
      </div>` : '<div class="no-changes">暂无杯变记录</div>'}
      <div class="period-label games-label"><span>对局数</span><b>${num(total)} 场</b></div>
      <div class="day-plot day-games" data-maximum="${most}">
        ${axis(most,0)}
        <svg viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="${line}" vector-effect="non-scaling-stroke"/>
        </svg>${isolated}<i class="day-point"></i>
        <div class="day-dates">${dates}</div>
      </div>
    </div>
  </figure>`;
}

export function bindDailyHistory(root, days, selectedDay, remember) {
  const scrub=root.querySelector(".day-scrub");
  const plot=root.querySelector(".day-games");
  const [prev,next]=root.querySelectorAll("button");
  const [date,cups,games]=root.querySelector("output").children;
  const sticks=root.querySelector(".day-sticks")?.children;
  const most=Number(plot.dataset.maximum);
  const last=days.length-1;
  // The 30- and 90-day ranges can share the exact same rendered grid.
  let marker=root.querySelector(".day-sticks .selected");
  let current, pointer, start;
  function select(index) {
    const i=Math.max(0,Math.min(last,index));
    if (i===current) return;
    marker?.classList.remove("selected");
    marker=sticks?.[i];
    marker?.classList.add("selected");
    current=i;
    const b=days[i], known=Number.isFinite(b.games);
    const weekday="日一二三四五六"[new Date(b.day).getUTCDay()];
    date.dateTime=b.day;
    date.textContent=shortDay(b.day)+" 周"+weekday;
    cups.textContent=cupChange(b.change);
    games.textContent=known ? num(b.games)+" 场" : "无记录";
    prev.disabled=i===0;
    next.disabled=i===last;
    root.style.setProperty("--cursor",100*(i+.5)/days.length+"%");
    plot.querySelector(".day-point").hidden=!known;
    if (known) plot.style.setProperty("--level",100-100*b.games/most+"%");
    scrub.setAttribute("aria-valuenow",i+1);
    scrub.setAttribute("aria-valuetext",known ? bucketLabel(b,"day") : b.day+" · 无记录");
    remember(i===last ? null : b.day);
  }
  const initial=days.findIndex(b=>b.day===selectedDay);
  select(initial<0 ? last : initial);
  prev.onclick=()=>select(current-1);
  next.onclick=()=>select(current+1);
  scrub.onkeydown=ev=>{
    const index={ArrowLeft:current-1,ArrowRight:current+1,ArrowUp:current+1,ArrowDown:current-1,
      PageUp:current+7,PageDown:current-7,Home:0,End:last}[ev.key];
    if (!Number.isInteger(index) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    ev.preventDefault();
    select(index);
  };
  const inspect=ev=>{
    const box=plot.getBoundingClientRect();
    if (box.width) select(Math.floor((ev.clientX-box.left)*days.length/box.width));
  };
  scrub.onpointerdown=ev=>{
    if (!ev.isPrimary || ev.button!==0) return;
    pointer=ev.pointerId;
    start=current;
    scrub.setPointerCapture(pointer);
    inspect(ev);
  };
  scrub.onpointermove=ev=>{
    if (pointer===ev.pointerId || (ev.pointerType==="mouse" && !ev.buttons)) inspect(ev);
  };
  scrub.onpointerup=ev=>{
    if (pointer!==ev.pointerId) return;
    inspect(ev);
    pointer=null;
  };
  scrub.onpointercancel=ev=>{
    if (pointer!==ev.pointerId) return;
    pointer=null;
    select(start);
  };
  scrub.onlostpointercapture=ev=>{if(pointer===ev.pointerId) pointer=null;};
}

// Round the axis, never the observations. Give a flat or single-point series
// enough space without inventing fractional trophies or ranking points.
export function scoreScale(values) {
  const min = Math.min(...values), max = Math.max(...values);
  const step = integerTick((max - min) / 4);
  let lo = Math.floor(min / step) * step;
  let hi = Math.ceil(max / step) * step;
  if (hi - lo < 2 * step) {
    lo -= 2 * step;
    hi += 2 * step;
  }
  lo = Math.max(0, lo);
  return { lo, hi, step, intervals: (hi - lo) / step };
}

// Use the viewer's calendar rather than a minimum 24 h interval between ticks.
export function timeTicks(first, last, limit, timeZone) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const at = (v) => {
    const parts = Object.fromEntries(format.formatToParts(v).map(p => [p.type, p.value]));
    return {
      year: parts.year, day: parts.month + "/" + parts.day,
      clock: parts.hour + ":" + parts.minute, seconds: parts.second,
    };
  };
  const a = at(first), b = at(last);
  const crossYear = a.year !== b.year;
  const crossDay = crossYear || a.day !== b.day;
  const duration = last - first;
  const short = duration < 60000 * (limit - 1);
  const count = duration === 0 ? 1 : Math.min(limit, Math.floor(duration / 1000) + 1);
  const ticks = Array.from({ length: count }, (_, i) => {
    const fraction = count === 1 ? 0.5 : i / (count - 1);
    const p = at(first + fraction * duration);
    return {
      fraction,
      date: (crossYear ? p.year.slice(-2) + "/" : "") + p.day,
      clock: p.clock + (short ? ":" + p.seconds : ""),
    };
  });
  const sameDate = new Set(ticks.map(t => t.date)).size < ticks.length;
  return ticks.map(t => ({
    fraction: t.fraction,
    label: crossDay ? t.date : t.clock,
    detail: crossDay && (sameDate || duration < 86400000) ? t.clock : "",
  }));
}

let shadeId = 0;
export function chart(
  node,
  { points, kind, timeZone, unit, inspect, interactive = true, peak = null, initialIndex = -1 },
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
    <g class="chart-interval"></g><path class="chart-series" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
    <g class="chart-dots" fill="currentColor"></g>
    <circle class="chart-peak" r="3.5" fill="var(--surface)" stroke="currentColor" stroke-width="2" visibility="hidden"/>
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
  const peakLink = node.querySelector(".rolling-peak");
  const peakIndex = peak ? points.indexOf(peak) : -1;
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
    const { lo, hi, intervals, step } = rate
      ? { lo: 0, hi: 100, intervals: interactive ? 4 : 2, step: interactive ? 25 : 50 }
      : scoreScale(values);
    probe.textContent = rate ? "100%" : num(hi);
    const left = Math.max(38, Math.ceil(probe.getComputedTextLength()) + 10);
    const right = w - 9, top = peakLink ? 27 : 10;
    const xs = points.map(p => rate ? p.i : Date.parse(p.t));
    const span = xs.at(-1) - xs[0];
    const maxTicks = right - left < 190 ? 2 : w < 500 ? 3 : 5;
    const count = Math.min(maxTicks, span + 1);
    const labels = rate ? Array.from({ length: count }, (_, i) => {
      const index = xs[0] + (count === 1 ? 0 : Math.round(span * i / (count - 1)));
      return { fraction: span ? (index - xs[0]) / span : .5, label: "第 " + num(index) + " 局" };
    }) : timeTicks(xs[0], xs.at(-1), maxTicks, timeZone);
    const bottom = h - (labels.some(t => t.detail) ? 39 : 25);
    const ticks = [];
    for (let i = 0; i <= intervals; i++) {
      const f = i / intervals, y = bottom - (bottom - top) * f;
      const dash = rate && f === 0.5 ? ' stroke-dasharray="3 4"' : "";
      const label = rate ? f * 100 + "%" : num(lo + step * i);
      ticks.push(`<line x1="${left}" x2="${right}" y1="${y}" y2="${y}" stroke="var(--grid)"${dash}/>
        <text x="${left - 7}" y="${y + 3}" text-anchor="end">${esc(label)}</text>`);
    }
    coords = points.map((p, i) => [
      span ? left + (right - left) * (xs[i] - xs[0]) / span : (left + right) / 2,
      bottom - (bottom - top) * (p.value - lo) / (hi - lo),
    ]);
    for (const { fraction, label, detail } of labels) {
      const x = left + (right - left) * fraction;
      const anchor = fraction === 0 ? "start" : fraction === 1 ? "end" : "middle";
      ticks.push(`<text class="time-tick" x="${x}" y="${bottom + 20}" text-anchor="${anchor}">${esc(label)}</text>`);
      if (detail) ticks.push(`<text class="time-detail" x="${x}" y="${h - 5}" text-anchor="${anchor}">${esc(detail)}</text>`);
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
    const interval = plot.querySelector(".chart-interval");
    if (rate && !interactive && points.length > 1) {
      const from = coords[Math.max(0, coords.length - 20)][0];
      interval.innerHTML = `<rect x="${from}" y="${top}" width="${right-from}" height="${bottom-top}" fill="var(--signal)" opacity=".1"/><path d="M${from} ${top}V${bottom}" stroke="currentColor" opacity=".38" stroke-dasharray="3 4"/>`;
    }
    plot.setMatchCursor = stamp => {
      const i = points.findIndex(p => p.t === stamp);
      if (i >= 0 || !interactive) { active = i; markSelection(); }
    };
    if (peakLink && peakIndex >= 0) {
      const [x,y] = coords[peakIndex];
      const peakDot = plot.querySelector(".chart-peak");
      peakDot.setAttribute("cx", x);
      peakDot.setAttribute("cy", y);
      peakDot.setAttribute("visibility", "visible");
      const width = peakLink.offsetWidth;
      // The plot can narrow before ResizeObserver redraws the series.
      peakLink.style.left = `min(${Math.max(left, x - width/2)}px, 100% - ${width}px)`;
      peakLink.style.top = Math.max(0, y - peakLink.offsetHeight - 4) + "px";
      peakLink.setAttribute("aria-label", "回看图中最高胜率对应的对局，第 " + num(peak.i) + " 局，" + num(peak.value) + "%");
    }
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
  if (interactive && initialIndex >= 0) select(initialIndex);
  const observer = new ResizeObserver(draw);
  observer.observe(plot);
  return () => observer.disconnect();
}
