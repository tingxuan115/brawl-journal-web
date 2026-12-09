import { teamPage, matchRanking, caseName } from "./team.js?v=d6b26ac4b9cb289e";
import { requestData, deviceNotes } from "./transport.js?v=d6b26ac4b9cb289e";
import { esc as e, num, pct, signed, icon, chart, table } from "./charts.js?v=d6b26ac4b9cb289e";
import {
  combatSummary,
  comparisonsCard,
  exactCombat,
  historyDetail,
  roleNames,
} from "./combat.js?v=d6b26ac4b9cb289e";
import { choiceField, dateField, confirmRemoval } from "./choices.js?v=d6b26ac4b9cb289e";
const $ = (id) => document.getElementById(id);
import {
  pages as views,
  section,
  cleanRoute,
  screenKey,
  drill,
  href,
  localKeys,
} from "./routes.js?v=d6b26ac4b9cb289e";
const titles = { ...views };
const tabs = [
  ["overview", "概览", "home"],
  ["analysis", "分析", "analysis"],
  ["battles", "日志", "book"],
  ["profile", "我的", "person"],
];
const mainRoutes = new Map();
const position = new Map();
function positionKey(search) {
  const values = cleanRoute(Object.fromEntries(new URLSearchParams(search)));
  const params = new URLSearchParams({
    ...{
      queue: "trophy",
      window: "100",
      period: values.view === "profile" ? "all" : "30",
    },
    ...values,
    tz: localZone,
  });
  params.sort();
  return params.toString();
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
let teamTrend = "first_loss";
let paintedRoute = "",
  contentSignature = "",
  failedTarget = "";
const chartObservers = new Map(),
  cardSignatures = new WeakMap();
let media = new Set();
fetch("./media/catalog.json")
  .then((r) => (r.ok ? r.json() : []))
  .then((ids) => {
    media = new Set(ids);
    if (D && !$("drawer").open) render(true);
  })
  .catch(() => {});
const cnNames = {
  EDGAR: "埃德加",
  SHELLY: "雪莉",
  NITA: "妮塔",
  SPIKE: "斯派克",
  MAX: "麦克斯",
  PIPER: "佩佩",
  COLT: "柯尔特",
  BULL: "公牛",
  BROCK: "布洛克",
  JESSIE: "杰西",
  DYNAMIKE: "爆破麦克",
  BO: "阿渤",
  GIGI: "吉吉",
  MORTIS: "莫提斯",
  CROW: "黑鸦",
  LEON: "里昂",
  FRANK: "弗兰肯",
  EMZ: "艾魅",
};
function heroName(name) {
  return (
    cnNames[name] ||
    (name &&
      name.replace(
        /\b[A-Z]{3,}\b/g,
        (word) => word[0] + word.slice(1).toLowerCase(),
      )) ||
    "未知英雄"
  );
}
function art(key, label, cls = "portrait") {
  const original = key + ".png";
  const file = media.has(original)
    ? original
    : media.has(String(key))
      ? key + ".webp"
      : null;
  return file
    ? '<img class="' +
        cls +
        '" src="./media/' +
        encodeURIComponent(file) +
        '" alt="' +
        e(label || "") +
        '" loading="lazy" draggable="false">'
    : '<span aria-hidden="true" class="' +
        cls +
        ' neutral-art">' +
        icon("pool") +
        "</span>";
}
const mapImages = {
  "gemGrab|Don't Leaf Me": "15001388",
  "hotZone|Framework": "15001381",
};
function tier(v) {
  if (!v) return "暂无段位";
  return String(v).replace(
    /BRONZE|SILVER|GOLD|DIAMOND|MYTHIC|LEGENDARY|MASTERS/g,
    (k) =>
      ({
        BRONZE: "青铜",
        SILVER: "白银",
        GOLD: "黄金",
        DIAMOND: "钻石",
        MYTHIC: "神话",
        LEGENDARY: "传奇",
        MASTERS: "大师",
      })[k],
  );
}
const modes = {
  gemGrab: "宝石争霸",
  hotZone: "热区争夺",
  brawlBall: "乱斗足球",
  knockout: "淘汰赛",
  soloShowdown: "单人荒野决斗",
  duoShowdown: "双人荒野决斗",
  heist: "金库攻防",
  bounty: "赏金猎人",
};
const queues = { trophy: "奖杯对局", league: "排位对局", other: "其他队列" };
const results = {
  victory: "胜利",
  defeat: "失败",
  draw: "平局",
  placement: "名次",
};
const labels = {
  mode: "模式",
  map: "地图",
  brawler: "英雄",
  power: "等级",
  enemies: "敌方英雄",
  allies: "友方英雄",
  lineup: "我方组合",
};
const localZone =
  Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai";
const beijingDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
});
const beijingDateLabel = new Intl.DateTimeFormat("zh-CN", {
  month: "long",
  day: "numeric",
  weekday: "long",
  timeZone: "Asia/Shanghai",
});
let q,
  D,
  view,
  request,
  charts = [],
  heroSearch = "",
  arrangingHeroes = false,
  pinOrder = new Set(),
  heroScope = "owned",
  sortHero = "games",
  mapSort = "games",
  minN = 0,
  heatType = "map",
  axis = "time",
  activity = "games",
  cadence = "day";
let requestId = 0;
let theme = localStorage.getItem("journal-theme") || "light",
  pins = new Set(JSON.parse(localStorage.getItem("journal-pins") || "[]"));
const systemMotion = matchMedia("(prefers-reduced-motion:reduce)");
const system = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  document.documentElement.dataset.dark = String(
    theme === "dark" || (theme === "system" && system.matches),
  );
}
applyTheme();
system.onchange = () => {
  applyTheme();
  if (D) render();
};
function read() {
  const current = Object.fromEntries(new URLSearchParams(location.search));
  const clean = cleanRoute(current);
  if (
    Object.keys(current).some((key) => !(key in clean)) ||
    (current.view && current.view !== clean.view)
  )
    history.replaceState(history.state, "", href(clean));
  view = clean.view;
  q = {
    queue: "trophy",
    period: view === "profile" ? "all" : "30",
    window: "100",
    ...clean,
    tz: localZone,
  };
  if (
    (view === "overview" || view === "analysis" || view === "battles") &&
    !q.context &&
    !q.session
  )
    mainRoutes.set(section(view), href(q));
}
function url(update = {}) {
  return drill(q, update);
}
function topLink(v) {
  return (
    mainRoutes.get(v) ||
    href({ view: v, period: v === "profile" ? undefined : "30", tz: localZone })
  );
}
function navigate(target) {
  const search = new URL(target, location.href).search;
  if ($("drawer").open) $("drawer").close();
  if (positionKey(search) === positionKey(location.search)) return;
  const different = screenKey(search) !== screenKey(location.search);
  position.set(positionKey(location.search), scrollY);
  history.pushState({}, "", search);
  load();
  if (different) window.scrollTo(0, 0);
}
function go(update) {
  const changes = { page: "", ...update };
  if (update.view && update.view !== "battles")
    Object.assign(changes, {
      since: "",
      until: "",
      eligible: "",
      result: "",
      noted: "",
    });
  navigate(url(changes));
}
function link(text, params, cls = "textbtn") {
  return (
    '<a class="' +
    cls +
    '" data-go href="' +
    e(url({ page: "", ...params })) +
    '">' +
    text +
    "</a>"
  );
}
document.addEventListener("click", (ev) => {
  const a = ev.target.closest("a[data-go]");
  if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  navigate(a.href);
});
function date(t, short = false) {
  if (!t) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: q.tz,
    ...(short
      ? { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }
      : {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
    hourCycle: "h23",
  }).format(new Date(t));
}
const mode = (k) => modes[k] || k || "未知模式",
  hero = (id) => heroName(D.names[id] || id);
const wld = (s) => [s.w, s.l, s.d].map(num).join(" / ");
const reliability = (n) =>
  n < 10 ? "样本不足" : n < 30 ? "低样本" : n < 100 ? "可参考" : "样本较充足";
const delta = (v) => (v == null ? "—" : signed(v) + " 个百分点");
const fmtDuration = (s) =>
  s == null ? "—" : Math.floor(s / 60) + "分 " + (s % 60) + "秒";

function select(key, items, choice = q[key], prefix = "") {
  const label =
    { window: "胜率窗口", top: "名次范围" }[key] || labels[key] || key;
  return choiceField(label, items, choice, {
    filter: key,
    compact: true,
    prefix,
  });
}
function subSelect(id, items, selected, label) {
  return choiceField(label, items, selected, { id });
}
function panel(title, body, cls = "full", key = "", action = "") {
  return (
    '<section class="panel ' +
    cls +
    '"><div class="cardhead"><h2 class="cardname ' +
    key +
    '">' +
    (key ? icon(key) : "") +
    title +
    "</h2>" +
    action +
    "</div>" +
    body +
    "</section>"
  );
}
function btn(id, text) {
  return '<button class="btn" id="' + id + '">' + text + "</button>";
}
function caption(text) {
  return '<p class="caption">' + text + "</p>";
}
function blank(text) {
  return '<div class="blank">' + text + "</div>";
}
function stattiles(items) {
  return (
    '<div class="statgrid">' +
    items
      .map(
        ([a, b]) =>
          "<div><small>" + a + "</small><strong>" + b + "</strong></div>",
      )
      .join("") +
    "</div>"
  );
}
function modal(title, body) {
  $("dialog-title").textContent = title;
  $("dialog-content").innerHTML = body;
  if (!$("drawer").open) $("drawer").showModal();
}
function scope() {
  return [
    queues[q.queue],
    q.mode && mode(q.mode),
    q.map,
    q.brawler && hero(q.brawler),
    q.period === "all"
      ? "全部历史"
      : q.period === "custom"
        ? q.from + " 至 " + q.to
        : q.period === "season"
          ? "本季已观测区间"
          : "近 " + q.period + " 天",
  ]
    .filter(Boolean)
    .join(" · ");
}
function filterSheet() {
  const field = (label, key, items) =>
    choiceField(label, items, q[key] || "", { name: key });
  const heroes = [
    ["", "全部英雄"],
    ...Object.entries(D.names).map(([k, v]) => [k, heroName(v)]),
  ];
  modal(
    "筛选",
    '<form id="sheetFilters"><div class="formgrid">' +
      field("时间", "period", [
        ["7", "近一周"],
        ["30", "近一月"],
        ["90", "近三月"],
        ["season", "本赛季"],
        ["all", "全部"],
        ["custom", "自定义"],
      ]) +
      field("队列", "queue", Object.entries(queues)) +
      (view === "battles"
        ? field("赛果", "result", [
            ["", "全部赛果"],
            ...Object.entries(results),
          ]) +
          field("笔记", "noted", [
            ["", "所有比赛"],
            ["1", "已写笔记"],
          ])
        : "") +
      field("模式", "mode", [
        ["", "全部模式"],
        ...D.options.mode.map((k) => [k, mode(k)]),
      ]) +
      field("地图", "map", [
        ["", "全部地图"],
        ...D.options.map.map((k) => [k, k]),
      ]) +
      field("使用英雄", "brawler", heroes) +
      field("出战等级", "power", [
        ["", "全部等级"],
        ...Array.from({ length: 11 }, (_, i) => [i + 1, i + 1]),
      ]) +
      field("敌方英雄", "enemies", heroes) +
      field("友方英雄", "allies", heroes) +
      '<div class="span range-dates">' +
      ["from", "to"]
        .map((k, i) =>
          dateField(
            i ? "结束日期" : "开始日期",
            k,
            q[k] || new Date().toLocaleDateString("sv-SE", { timeZone: q.tz }),
          ),
        )
        .join("") +
      '</div></div><div class="actions"><button class="btn primary">应用筛选</button><button type="button" id="clear" class="btn">重置</button></div><p id="rangeError" role="alert" class="field-error"></p></form>',
  );
  const form = $("sheetFilters"),
    dates = form.querySelector(".range-dates");
  function showDates() {
    dates.hidden = form.elements.period.value !== "custom";
  }
  showDates();
  form.elements.period.onchange = showDates;
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const vals = Object.fromEntries(new FormData(form));
    if (
      vals.period === "custom" &&
      (!vals.from || !vals.to || vals.from > vals.to)
    ) {
      $("rangeError").textContent = "开始日期应早于或等于结束日期。";
      form.elements.to.nextElementSibling.focus();
      return;
    }
    if (vals.period !== "custom") Object.assign(vals, { from: "", to: "" });
    go({
      ...vals,
      context: "",
      session: "",
      since: "",
      until: "",
      eligible: "",
      lineup: "",
    });
  };
}
function filters() {
  if (["profile", "analysis", "battles"].includes(view)) return "";
  if (view === "overview" || view === "insights")
    return (
      '<div class="browse-tools home-period">' +
      seg(
        "period",
        { 7: "7 天", 30: "30 天", 90: "90 天", all: "全部" },
        q.period,
      ) +
      "</div>"
    );
  if (view === "trends" && ["cups", "elo"].includes(q.metric))
    return (
      '<div class="browse-tools">' +
      seg(
        "period",
        { 7: "7 天", 30: "30 天", 90: "90 天", all: "全部" },
        q.period,
      ) +
      "</div>"
    );
  const active = [
    "brawler",
    "map",
    "mode",
    "enemies",
    "allies",
    "power",
    "lineup",
  ].filter((k) => q[k]).length;
  return (
    '<div class="browse-tools">' +
    seg(
      "period",
      { 7: "7 天", 30: "30 天", 90: "90 天", all: "全部" },
      q.period,
    ) +
    '<button id="advanced" class="filter-trigger" aria-label="筛选">' +
    icon("filter") +
    "<span>" +
    e(active ? "筛选 · " + active : queues[q.queue] || "筛选") +
    "</span></button></div>"
  );
}
function seg(id, values, value) {
  return (
    '<div class="seg" id="' +
    id +
    '">' +
    Object.entries(values)
      .map(
        ([k, v]) =>
          '<button data-value="' +
          e(k) +
          '" class="' +
          (k === value ? "on" : "") +
          '" aria-pressed="' +
          (k === value) +
          '">' +
          v +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function plotHTML(series, kind, unit, empty = "", big = false) {
  if (!series.length) return '<p class="quiet-empty">' + e(empty) + "</p>";
  const index = charts.length;
  charts.push({ series, kind, unit, empty });
  return (
    '<div data-chart="' +
    index +
    '"><div class="plot ' +
    (big ? "mainplot" : "") +
    '"><canvas role="img" tabindex="0"></canvas></div><div class="chart-readout"><span class="chart-date" aria-live="polite">' +
    e(date(series.at(-1).t, true)) +
    '</span><button class="chart-action">' +
    (kind === "winrate" ? "查看这些对局" : "查看记录") +
    " ›</button></div></div>"
  );
}
function trendCard() {
  const r = D.roll,
    last = r.last,
    size = r.size;
  const observed =
    r.recent ||
    D.battles
      .filter(
        (b) => ["victory", "draw", "defeat"].includes(b.result) && !b.placement,
      )
      .slice(0, size)
      .reverse()
      .map((b) => ({ t: b.played_at, result: b.result }));
  const value = last ? last.value : D.summary.rate;
  const unit = value == null ? "" : "%";
  const description = last
    ? last.wins +
      " 胜 · " +
      last.losses +
      " 负 · " +
      last.draws +
      " 平" +
      (last.delta == null ? "" : " · 较前一组 " + delta(last.delta))
    : D.summary.n +
      " 场有效对局 · " +
      D.summary.w +
      " 胜 " +
      D.summary.l +
      " 负";
  const title = last ? "最近 " + size + " 局胜率" : "所选时段胜率";
  const summary =
    '<div class="feature-head"><div class="metric-title">' +
    icon("trend") +
    "<h2>" +
    title +
    '</h2></div><div class="feature-value"><strong data-reading>' +
    num(value) +
    "</strong><span>" +
    unit +
    '</span></div><p class="feature-sub" data-chart-sub>' +
    e(description) +
    "</p></div>";
  const strip = observed
    .map(
      (b) =>
        '<i class="result-mark ' +
        (b.result === "victory"
          ? "won"
          : b.result === "defeat"
            ? "lost"
            : "drawn") +
        '"></i>',
    )
    .join("");
  const history = last
    ? plotHTML(r.points, "winrate", "%", "此时段暂无完整趋势", true)
    : observed.length
      ? link(
          '<span class="form-line">' +
            strip +
            '</span><span class="form-labels"><span>最近 ' +
            observed.length +
            " 场</span><span>" +
            observed.filter((b) => b.result === "victory").length +
            " 胜 · " +
            observed.filter((b) => b.result === "defeat").length +
            " 负" +
            (observed.some((b) => b.result === "draw")
              ? " · " +
                observed.filter((b) => b.result === "draw").length +
                " 平"
              : "") +
            "</span></span>",
          {
            view: "battles",
            period: "all",
            since: observed[0].t,
            until: observed.at(-1).t,
            eligible: "1",
            result: "",
            noted: "",
          },
          "form-history",
        )
      : "";
  const tail = !last
    ? caption(
        "最近 " +
          size +
          " 局趋势 · 已记录 " +
          Math.min(r.total, size) +
          " / " +
          size +
          " 场",
      )
    : "";
  const controls =
    '<details class="chart-preferences"><summary>图表设置 · ' +
    size +
    ' 局</summary><div class="trend-controls">' +
    select(
      "window",
      [20, 50, 100, 200].map((n) => [n, n + " 局"]),
      q.window,
    ) +
    seg("axis", { time: "时间", index: "场次" }, axis) +
    "</div></details>";
  return (
    '<section class="feature-card full">' +
    summary +
    history +
    tail +
    controls +
    (!last && size !== 20 && r.total >= 20
      ? link(
          "查看 20 局走势 ›",
          { view: "trends", metric: "winrate", window: 20 },
          "row-action",
        )
      : "") +
    "</section>"
  );
}
function timeline(key, title, kind, unit) {
  const pts = D.snap
    .filter((x) => Number.isFinite(x[key]))
    .map((x) => ({
      t: x.t,
      value: x[key],
      season: key === "elo" ? x.season : undefined,
      tier: key === "elo" ? tier(x.tier) : null,
    }));
  const first = pts[0],
    last = pts.at(-1),
    flat = pts.length > 1 && pts.every((p) => p.value === first.value);
  const note = !last
    ? "当前时段暂无观测"
    : pts.length === 1
      ? "此时段已有一次记录"
      : flat
        ? "所选时段" + (key === "elo" ? "积分" : "杯数") + "未变化"
        : "期间变化 " + signed(last.value - first.value) + " " + unit;
  const plot = plotHTML(pts, kind, unit, "暂无历史记录");
  return panel(
    title,
    '<div class="timeline-reading"><strong data-reading>' +
      num(last?.value) +
      "</strong><span>" +
      unit +
      '</span></div><p class="caption" data-chart-sub>' +
      e(note) +
      "</p>" +
      (flat
        ? '<details class="flat-history"><summary>查看 ' +
          pts.length +
          " 次历史观测</summary>" +
          plot +
          "</details>"
        : plot),
    "full timeline-card " + key,
    key === "elo" ? "ranked" : "trophy",
  );
}
function recent(rows) {
  if (!rows.length) return blank("此时段还没有符合条件的对局");
  let day = "";
  return (
    '<div class="battle-list">' +
    rows
      .map((b) => {
        const d = new Intl.DateTimeFormat("zh-CN", {
          timeZone: q.tz,
          month: "long",
          day: "numeric",
          weekday: "short",
        }).format(new Date(b.played_at));
        const head =
          view === "battles" && day !== d
            ? '<h3 class="day-heading">' + e(d) + "</h3>"
            : "";
        day = d;
        const result =
            results[b.result] ||
            (b.placement ? "第 " + b.placement + " 名" : "赛果未知"),
          tone =
            b.result === "victory"
              ? "positive"
              : b.result === "defeat"
                ? "negative"
                : "";
        return (
          head +
          '<button class="battle-row match" data-id="' +
          e(b.played_at) +
          '">' +
          art(b.brawler_id, heroName(b.brawler_name)) +
          '<span class="row-body"><b>' +
          e(heroName(b.brawler_name)) +
          " <span>· " +
          e(mode(b.mode)) +
          "</span></b><small>" +
          e(date(b.played_at, true)) +
          " · " +
          e(b.map || "地图未知") +
          '</small></span><span class="row-tail"><b class="' +
          tone +
          '">' +
          e(result) +
          "</b><small>" +
          signed(b.trophy_change) +
          ' 杯</small></span><span class="chev">›</span></button>'
        );
      })
      .join("") +
    "</div>"
  );
}
function todayCupsLabel() {
  const daily = D?.today_cups;
  const change =
    daily?.day === beijingDay.format(new Date()) ? daily.change : null;
  return Number.isFinite(change) ? "今日 " + signed(change) + " 杯" : "今日 —";
}
function growthPair() {
  const p = D.profile;
  return (
    '<div class="growth-pair"><a class="growth-tile scorecard" data-go href="' +
    e(url({ view: "trends", metric: "cups" })) +
    '"><div class="metric-title trophy">' +
    icon("trophy") +
    '<b>总奖杯</b></div><strong class="large">' +
    num(p.trophies) +
    '</strong><small class="today-cups" title="按北京时间，以零点时可用的最近一份总杯快照为基准">' +
    todayCupsLabel() +
    '</small><span class="chev">›</span></a>' +
    '<a class="growth-tile" data-go href="' +
    e(url({ view: "trends", metric: "elo" })) +
    '"><div class="metric-title ranked">' +
    icon("ranked") +
    '<b>排位积分</b></div><strong class="large">' +
    num(p.rankedElo) +
    "</strong><small>" +
    e(tier(p.rankedRankName)) +
    (p.rankedSeasonId != null
      ? ' · <span class="rank-season">赛季 ' + num(p.rankedSeasonId) + "</span>"
      : "") +
    '</small><span class="chev">›</span></a></div>'
  );
}
function homePerformance() {
  const s = D.summary,
    r = D.roll,
    last = r.last && r.points.length ? r.last : null;
  const value = last ? last.value : s.rate;
  const label = last ? "最近 100 局胜率" : "近期胜率";
  const counts = last
    ? { n: 100, w: last.wins, l: last.losses, d: last.draws }
    : s;
  const change = last?.delta != null ? " · 较前百局 " + delta(last.delta) : "";
  const progress = Math.min(100, r.total);
  const spark = last
    ? plotHTML(r.points, "winrate", "%", "", false)
    : '<div class="window-progress"><div><span>百局趋势进度</span><span>' +
      progress +
      ' / 100</span></div><progress aria-label="百局趋势进度" max="100" value="' +
      progress +
      '"></progress></div>';
  return (
    '<section class="home-performance full"><div class="metric-title">' +
    icon("trend") +
    "<h2>" +
    label +
    '</h2></div><div class="feature-value"><strong data-reading>' +
    num(value) +
    "</strong>" +
    (value != null ? "<span>%</span>" : "") +
    '</div><p class="feature-sub" data-chart-sub>' +
    counts.n +
    " 场奖杯对局 · " +
    counts.w +
    " 胜 " +
    counts.l +
    " 负" +
    (counts.d ? " " + counts.d + " 平" : "") +
    e(change) +
    "</p>" +
    spark +
    link(
      "查看胜率趋势 " + icon("arrow"),
      { view: "trends", metric: "winrate", window: 100 },
      "row-action",
    ) +
    "</section>"
  );
}
function sessionsHeading(s) {
  return (
    [s.brawler_name && heroName(s.brawler_name), s.mode && mode(s.mode), s.map]
      .filter(Boolean)
      .join(" · ") ||
    (s.heroes || [])
      .slice(0, 2)
      .map((h) => heroName(h.name))
      .join("、") ||
    "游戏活动"
  );
}
function sessionResults(s) {
  const classified = s.w + s.l + s.d;
  return [
    s.w + " 胜",
    s.l + " 负",
    s.d ? s.d + " 平" : "",
    s.games > classified ? s.games - classified + " 场其他赛果" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
function sessionLink(s) {
  return { view: "battles", session: s.id, session_page: "", page: "" };
}
function sessionAvatar(s) {
  const list = (s.heroes || []).filter((h) => h.id).slice(0, 4);
  if (!list.length)
    return (
      '<span class="browse-symbol" aria-label="暂无英雄记录">' +
      icon("pool") +
      "</span>"
    );
  const names = list
    .map((h) => heroName(h.name) + (h.games ? " " + h.games + " 场" : ""))
    .join("、");
  return (
    '<span class="session-mosaic mosaic-' +
    list.length +
    '" role="img" aria-label="' +
    e(names) +
    '" title="' +
    e(names) +
    '">' +
    list.map((h) => art(h.id, "")).join("") +
    "</span>"
  );
}
function overview() {
  const s = D.sessions?.[0];
  const recent = s
    ? link(
        sessionAvatar(s) +
          '<span class="row-body"><b>' +
          e(sessionsHeading(s)) +
          "</b><small>" +
          e(date(s.start, true)) +
          " – " +
          e(date(s.end, true).slice(-5)) +
          " · " +
          s.games +
          ' 场</small></span><span class="row-tail"><b>' +
          sessionResults(s) +
          "</b><small>" +
          signed(s.trophy_change) +
          ' 杯</small></span><span class="chev">›</span>',
        sessionLink(s),
        "session-entry",
      )
    : caption("这个时段还没有记录");
  return (
    homePerformance() +
    '<div class="growth-side full">' +
    growthPair() +
    "</div>" +
    (D.insights?.length
      ? panel(
          "竞技洞察",
          insightCard(D.insights[0]),
          "full insights-preview",
          "",
          link("全部洞察 ›", { view: "insights" }),
        )
      : "") +
    panel(
      "最近一次游戏",
      recent,
      "full recent-session",
      "",
      link("日志 ›", { view: "battles" }),
    )
  );
}
function shortList(rows) {
  if (!rows.length) return blank("此时段暂无相关比赛");
  return (
    rows.slice(0, 5).join("") +
    (rows.length > 5
      ? '<details class="more-rows"><summary>查看其余 ' +
        (rows.length - 5) +
        " 项</summary>" +
        rows.slice(5).join("") +
        "</details>"
      : "")
  );
}
function comparisonTable(rows, keys) {
  return shortList(
    rows.map((s) =>
      link(
        '<span class="row-body"><b>' +
          e(
            keys === "mode"
              ? mode(s.mode)
              : keys === "map"
                ? s.map
                : hero(s.brawler),
          ) +
          "</b><small>" +
          s.games +
          " 场 · " +
          s.w +
          " 胜 " +
          s.l +
          ' 负</small></span><span class="row-tail"><b>' +
          pct(s.rate) +
          "</b><small>" +
          e(reliability(s.n)) +
          "</small></span> ›",
        {
          view: "battles",
          mode: s.mode || q.mode,
          map: s.map || q.map,
          brawler: s.brawler || q.brawler,
        },
        "mode-row",
      ),
    ),
  );
}
function matchups() {
  return (
    ["enemies", "allies"]
      .map((side) =>
        panel(
          side === "enemies" ? "面对这些英雄时" : "和这些英雄做队友时",
          shortList(
            D.co[side].map((s) =>
              link(
                art(s.hero, hero(s.hero)) +
                  '<span class="row-body"><b>' +
                  e(hero(s.hero)) +
                  "</b><small>" +
                  s.w +
                  " 胜 " +
                  s.l +
                  " 负 · " +
                  s.n +
                  ' 场</small></span><span class="row-tail"><b>' +
                  pct(s.rate) +
                  "</b><small>" +
                  e(reliability(s.n)) +
                  "</small></span> ›",
                { view: "battles", [side]: s.hero },
                "mode-row",
              ),
            ),
          ) + caption("按同场阵容统计，各英雄场次可能重叠。"),
          "half",
        ),
      )
      .join("") +
    (D.co.lineups.length
      ? panel(
          "共同出战的阵容",
          shortList(
            D.co.lineups.map((s) =>
              link(
                '<span class="row-body"><b>' +
                  e(s.key.split("+").map(hero).join(" · ")) +
                  "</b><small>" +
                  s.n +
                  " 场</small></span><b>" +
                  pct(s.rate) +
                  "</b> ›",
                { view: "battles", lineup: s.key },
                "mode-row",
              ),
            ),
          ),
        )
      : "")
  );
}
function usage() {
  const total = D.hero_stats
      .filter((g) => g.brawler)
      .reduce((n, g) => n + g.games, 0),
    used = D.hero_stats.filter((g) => g.brawler);
  const top = (n) =>
    total
      ? (100 * used.slice(0, n).reduce((v, g) => v + g.games, 0)) / total
      : null;
  return stattiles([
    ["实际使用英雄", num(used.length)],
    ["前三位选择占比", pct(top(3))],
    ["前五位选择占比", pct(top(5))],
    ["已记录选人", num(total) + " 场"],
  ]);
}
function heroRows() {
  const owned = new Map(D.owned.map((b) => [String(b.id), b])),
    used = new Map(D.hero_stats.map((s) => [s.brawler, s]));
  const ids =
    heroScope === "all"
      ? Object.keys(D.names)
      : heroScope === "used"
        ? [...used.keys()]
        : [...owned.keys()];
  const value = (id) =>
    sortHero === "games"
      ? used.get(id)?.games || 0
      : sortHero === "recent"
        ? Date.parse(used.get(id)?.last || "") || 0
        : (owned.get(id)?.trophies ?? -1);
  const list = ids
    .filter(
      (id) =>
        id &&
        (hero(id) + " " + (D.names[id] || ""))
          .toLocaleLowerCase()
          .includes(heroSearch.trim().toLocaleLowerCase()),
    )
    .sort(
      (a, b) =>
        Number((arrangingHeroes ? pinOrder : pins).has(b)) -
          Number((arrangingHeroes ? pinOrder : pins).has(a)) ||
        value(b) - value(a),
    );
  if (!list.length) return blank("没有找到符合条件的英雄");
  return (
    '<div class="hero-gallery">' +
    list
      .map((id) => {
        const b = owned.get(id),
          s = used.get(id),
          pinned = pins.has(id),
          name = hero(id);
        const record = s ? num(s.games) + " 场" : "0 场";
        const score = s ? pct(s.rate) : "—";
        const facts =
          e(name) +
          "，" +
          num(b?.trophies) +
          " 杯，" +
          record +
          "，胜率 " +
          score;
        const contents =
          '<span class="tile-image">' +
          art(id, name) +
          (arrangingHeroes || pinned
            ? '<span class="tile-pin ' +
              (pinned ? "is-pinned" : "") +
              '">' +
              icon("star") +
              "</span>"
            : "") +
          "</span>" +
          '<span class="tile-name">' +
          e(name) +
          '</span><span class="tile-cups">' +
          icon("trophy") +
          num(b?.trophies) +
          "</span>" +
          '<span class="tile-record"><span>' +
          record +
          "</span><span>" +
          score +
          "</span></span>";
        if (arrangingHeroes)
          return (
            '<button type="button" class="hero-tile hero-pin-toggle" data-id="' +
            e(id) +
            '" aria-label="固定 ' +
            facts +
            '" aria-pressed="' +
            pinned +
            '">' +
            contents +
            "</button>"
          );
        return (
          '<a class="hero-tile" data-go aria-label="' +
          facts +
          '" href="' +
          e(url({ view: "heroes", brawler: id, page: "" })) +
          '">' +
          contents +
          "</a>"
        );
      })
      .join("") +
    "</div>"
  );
}
let roles = {},
  roleRequest;
const combatUnits = new Map();
function loadRoles() {
  roleRequest ??= fetch("./media/roles.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data?.roles) return;
      roles = data.roles;
      if (
        view === "heroes" &&
        q.brawler &&
        D &&
        !document.querySelector("dialog[open]")
      )
        render(true);
    })
    .catch(() => {});
}
function equipment() {
  const groups = {
    gears: "装备",
    gadgets: "妙具",
    starPowers: "星徽之力",
    hyperCharges: "极限充能",
    buffies: "强化",
    skin: "皮肤",
  };
  return (
    Object.entries(D.hero_equipment || {})
      .map(([k, v]) => {
        const items = (Array.isArray(v) ? v : [v]).filter(
          (x) => x && typeof x.name === "string",
        );
        return items.length
          ? '<div class="gear-group"><b>' +
              e(groups[k] || k) +
              "</b><div>" +
              items.map((x) => "<span>" + e(x.name) + "</span>").join("") +
              "</div></div>"
          : "";
      })
      .join("") || caption("暂无已记录装备")
  );
}
function heroes() {
  if (q.brawler) {
    loadRoles();
    const b = D.owned.find((h) => String(h.id) === q.brawler) || {},
      s = D.summary,
      c = D.combat,
      role = roles[q.brawler];
    const unit =
      combatUnits.get(q.brawler) ||
      (role === "Marksman" ? "per_minute" : "mean");
    const identity =
      '<div class="fighter-identity">' +
      art(q.brawler, hero(q.brawler)) +
      "<div><h2>" +
      e(hero(q.brawler)) +
      "</h2><p>" +
      e(
        [roleNames[role], queues[q.queue], q.mode && mode(q.mode)]
          .filter(Boolean)
          .join(" · "),
      ) +
      "</p></div>" +
      link(
        "英雄池 ›",
        { view: "heroes", brawler: "", compare_mode: "" },
        "textbtn",
      ) +
      "</div>";
    const overview =
      '<section class="panel full fighter-head">' +
      identity +
      stattiles([
        ["胜率 · " + s.n + " 场", pct(s.rate)],
        ["当前奖杯", num(b.trophies)],
        ["期间使用占比", pct(c?.pick_share)],
      ]) +
      '<details class="fighter-trends"><summary>竞技趋势与英雄档案</summary>' +
      stattiles([
        ["最高奖杯", num(b.highestTrophies)],
        ["等级 / 威望", num(b.power) + " / " + num(b.prestigeLevel)],
        [
          "当前 / 最长连胜",
          num(b.currentWinStreak) + " / " + num(b.maxWinStreak),
        ],
      ]) +
      '<div class="grid">' +
      trendCard() +
      timeline("hero", "英雄奖杯", "trophy", "杯") +
      "</div></details></section>";
    return (
      overview +
      (c
        ? combatSummary(c, unit, role, mode) +
          comparisonsCard(c, role, mode, link, q.mode)
        : "") +
      panel(
        "地图与阵容",
        comparisonTable(D.maps, "map", "地图") +
          browseRow(
            "查看对手与队友",
            "沿用当前英雄和地图条件",
            { view: "matchups" },
            "person",
          ),
        "half",
      ) +
      panel(
        "装备与记录",
        "<details><summary>已拥有的装备</summary>" +
          equipment() +
          "</details>" +
          (c ? exactCombat(c.sample) : ""),
        "half",
      ) +
      panel(
        "近期对局",
        recent(D.battles.slice(0, 5)),
        "full",
        "",
        link("查看全部 ›", { view: "battles" }),
      )
    );
  }
  return (
    panel(
      "我的英雄",
      '<div class="toolbar hero-toolbar"><input id="herosearch" type="search" aria-label="搜索英雄" placeholder="搜索英雄" value="' +
        e(heroSearch) +
        '">' +
        subSelect(
          "heroscope",
          [
            ["owned", "已拥有"],
            ["all", "官方目录"],
            ["used", "期间已使用"],
          ],
          heroScope,
          "范围",
        ) +
        subSelect(
          "herosort",
          [
            ["cups", "奖杯"],
            ["games", "使用次数"],
            ["recent", "最近使用"],
          ],
          sortHero,
          "排序",
        ) +
        '</div><div id="herorows">' +
        heroRows() +
        "</div>",
      "full hero-collection",
      "",
      '<button class="textbtn arrange-heroes" aria-pressed="' +
        arrangingHeroes +
        '">' +
        (arrangingHeroes ? "完成" : "固定英雄") +
        "</button>",
    ) + panel("英雄使用分布", usage(), "full", "pool")
  );
}
function heatmap() {
  const keys =
    heatType === "map" ? D.cells : D.hero_stats.length ? aggregateModes() : [];
  const cols = [
    ...new Set(
      keys.map((s) => (heatType === "map" ? s.mode + " / " + s.map : s.mode)),
    ),
  ];
  const ids = [...new Set(keys.map((s) => s.brawler))].filter(Boolean);
  if (!cols.length) return blank("当前筛选暂无选人记录。");
  const lookup = new Map(
    keys.map((s) => [
      s.brawler + "|" + (heatType === "map" ? s.mode + " / " + s.map : s.mode),
      s,
    ]),
  );
  return table(
    [
      "英雄",
      ...cols.map((k) =>
        e(
          k
            .split(" / ")
            .map((v, i) => (i ? v : mode(v)))
            .join(" / "),
        ),
      ),
    ],
    ids.map((id) => [
      e(hero(id)),
      ...cols.map((k) => {
        const s = lookup.get(id + "|" + k);
        if (!s) return '<span class="heat low">—</span>';
        const low = s.n < 10 || s.ref_n < 10 || s.delta == null;
        const text = low ? s.n + " 场" : delta(s.delta);
        return link(
          '<span class="heat ' +
            (low ? "low" : s.delta > 0 ? "heat-up" : "heat-down") +
            '" title="' +
            e(
              wld(s) +
                " · n=" +
                s.n +
                " · 胜率 " +
                pct(s.rate) +
                " · 参照 " +
                pct(s.baseline) +
                " · 差值 " +
                delta(s.delta),
            ) +
            '">' +
            text +
            "</span>",
          { view: "battles", brawler: id, mode: s.mode, map: s.map || "" },
        );
      }),
    ]),
  );
}
function aggregateModes() {
  return D.hero_modes || [];
}
function mapsView() {
  let list = D.maps.filter((s) => s.n >= minN);
  if (mapSort === "rate")
    list = list.filter((s) => s.n >= 10).sort((a, b) => b.rate - a.rate);
  const mId = (m) => ({ gemGrab: "48000000", hotZone: "48000017" })[m];
  return (
    panel(
      "模式表现",
      '<div class="mode-list">' +
        D.modes
          .map((s) =>
            link(
              art("mode-" + mId(s.mode), mode(s.mode), "mode-art") +
                '<span class="row-body"><b>' +
                e(mode(s.mode)) +
                "</b><small>" +
                s.games +
                " 场 · " +
                s.w +
                " 胜 " +
                s.l +
                ' 负</small></span><span class="row-tail">' +
                pct(s.rate) +
                "</span> ›",
              { view: "maps", mode: s.mode, map: "" },
              "mode-row",
            ),
          )
          .join("") +
        "</div>",
    ) +
    panel(
      "地图表现",
      '<div class="toolbar">' +
        subSelect(
          "mapsort",
          [
            ["games", "出战次数"],
            ["rate", "胜率（10 场起）"],
          ],
          mapSort,
          "排序",
        ) +
        subSelect(
          "minn",
          [
            [0, "全部"],
            [10, "10 场"],
            [30, "30 场"],
          ],
          minN,
          "场次",
        ) +
        '</div><div class="map-gallery">' +
        list
          .map((s) => {
            const key = mapImages[s.mode + "|" + s.map];
            return link(
              (key
                ? art(key, s.map, "map-art")
                : art(
                    "mode-" + mId(s.mode),
                    mode(s.mode),
                    "map-art fallback",
                  )) +
                "<div><small>" +
                e(mode(s.mode)) +
                "</small><b>" +
                e(s.map) +
                "</b><span>" +
                s.games +
                " 场 · 胜率 " +
                pct(s.rate) +
                '</span></div><span class="chev">›</span>',
              { view: "battles", map: s.map, mode: s.mode },
              "map-tile",
            );
          })
          .join("") +
        "</div>",
    ) +
    panel(
      "地图与英雄表现",
      seg("heatType", { map: "按地图", mode: "按模式" }, heatType) +
        heatmap() +
        caption("斜纹表示样本较少。点选组合可查看具体比赛。"),
    ) +
    panel(
      "阵容表现",
      browseRow(
        "查看该条件下的阵容",
        "共同出战与敌方英雄",
        { view: "matchups" },
        "person",
      ),
    )
  );
}
function activityView() {
  const buckets = D.cup_periods[cadence],
    max = Math.max(1, ...buckets.map((v) => v.games)),
    cupMax = Math.max(1, ...buckets.map((v) => Math.abs(v.change || 0)));
  const bars =
    '<div class="daybars">' +
    buckets
      .map(
        (v) =>
          '<button class="day" data-day="' +
          v.day +
          '" style="height:' +
          (100 * v.games) / max +
          '%" title="' +
          v.day +
          " · " +
          v.games +
          ' 场">' +
          v.games +
          "</button>",
      )
      .join("") +
    "</div>";
  const changeBar = (v) =>
    v == null
      ? "—"
      : '<span class="diverge"><i style="width:' +
        (Math.abs(v) * 48) / cupMax +
        "%;" +
        (v < 0
          ? "right:50%;background:var(--negative)"
          : "left:50%;background:var(--positive)") +
        '"></i></span> ' +
        signed(v);
  return (
    panel(
      "对局量与杯变",
      '<div class="toolbar">' +
        seg("cadence", { day: "按日", week: "按周" }, cadence) +
        "</div>" +
        bars +
        table(
          ["周期起点", "场数", "对局净杯", "快照差额"],
          buckets.map((v) => [
            v.day,
            v.games,
            changeBar(v.change),
            signed(v.snapshot),
          ]),
        ) +
        caption("对局净杯按有杯变字段的比赛相加。快照差额取同周期末值减首值。"),
      "half",
    ) +
    panel(
      "活跃时间",
      '<div class="toolbar">' +
        seg("activity", { games: "场数", rate: "胜率" }, activity) +
        "</div>" +
        caption(e(q.tz) + " · 0 至 23 时 · 胜率格至少 20 场着色") +
        ["一", "二", "三", "四", "五", "六", "日"]
          .map(
            (day, i) =>
              '<div class="weekday"><span>周' +
              day +
              "</span>" +
              Array.from({ length: 24 }, (_, h) => {
                const s = D.hours[i + "-" + h];
                const val = activity === "games" ? s?.games : s?.rate;
                const fill = s && (activity === "games" || s.n >= 20);
                return (
                  '<span class="hour" ' +
                  (fill
                    ? 'style="background:color-mix(in srgb,var(--winrate) ' +
                      (activity === "games"
                        ? Math.min(90, 22 + s.games * 4)
                        : 20 + val * 0.7) +
                      '%,var(--subtle))"'
                    : "") +
                  ' title="' +
                  day +
                  " " +
                  h +
                  "时 · " +
                  (s ? s.games + " 场 · " + pct(s.rate) : "暂无记录") +
                  '"></span>'
                );
              }).join("") +
              "</div>",
          )
          .join("") +
        "<details><summary>时间分布数据表</summary>" +
        table(
          ["星期 / 小时", "场数", "胜率"],
          Object.entries(D.hours).map(([k, s]) => [k, s.games, pct(s.rate)]),
        ) +
        "</details>",
      "half",
    )
  );
}
function placementCard() {
  if (!D.placements?.length) return "";
  return panel(
    "名次类对局",
    select(
      "top",
      Array.from({ length: 10 }, (_, i) => [i + 1, "前 " + (i + 1) + " 名"]),
      q.top || 3,
    ) +
      table(
        [
          "模式",
          "参赛队伍 / 玩家",
          "已知名次",
          "平均名次",
          "第一名率",
          "Top K 率 · 有效样本",
        ],
        D.placements.map((s) => [
          e(mode(s.mode)),
          num(s.competitors),
          s.n,
          num(s.mean),
          pct(s.first),
          pct(s.top) + " · " + s.known,
        ]),
      ),
  );
}
function trendExtras() {
  const s = D.summary,
    r = D.streaks;
  return (
    panel(
      "已记录比赛的状态",
      stattiles([
        [
          "当前序列",
          r.current ? (results[r.result] || "") + " × " + r.current : "—",
        ],
        ["最长连胜 / 连败", r.wins + " / " + r.losses],
        [
          "最佳玩家率",
          pct(s.star_player_n ? (100 * s.star_player) / s.star_player_n : null),
        ],
        ["可判断最佳玩家", s.star_player_n + " / " + s.games],
      ]) + caption("未知赛果、平局和疑似缺口会中断连续序列。"),
    ) + placementCard()
  );
}
function browseRow(title, subtitle, params, key) {
  return link(
    '<span class="browse-symbol">' +
      icon(key) +
      '</span><span class="row-body"><b>' +
      e(title) +
      "</b><small>" +
      e(subtitle) +
      '</small></span><span class="chev">›</span>',
    params,
    "browse-row",
  );
}
function miniCurve(points, unit, percent = false, wide = false) {
  if (!points.length) return "";
  const first = points[0],
    last = points.at(-1);
  const start = Date.parse(first.t),
    span = Date.parse(last.t) - start;
  const values = points.map((p) => p.value);
  const low = percent ? 0 : Math.min(...values);
  const high = percent ? 100 : Math.max(...values);
  const width = wide ? 320 : 100;
  const xy = points.map((p) => [
    span ? 3 + ((width - 6) * (Date.parse(p.t) - start)) / span : width / 2,
    high === low ? 15 : 26 - (22 * (p.value - low)) / (high - low),
  ]);
  const line = xy
    .map(
      ([x, y], i) =>
        (!i || points[i].move ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1),
    )
    .join(" ");
  const dots = xy
    .map(([x, y], i) => {
      const isolated =
        (!i || points[i].move) && (i === xy.length - 1 || points[i + 1].move);
      return isolated || i === xy.length - 1
        ? '<path class="curve-dot" d="M' + x + " " + y + 'h0.001"/>'
        : "";
    })
    .join("");
  const description =
    date(first.t, true) +
    " 至 " +
    date(last.t, true) +
    "，" +
    num(first.value) +
    unit +
    " 至 " +
    num(last.value) +
    unit;
  return (
    '<svg class="tile-curve" viewBox="0 0 ' +
    width +
    ' 30" preserveAspectRatio="none" role="img" aria-label="' +
    e(description) +
    '">' +
    (percent ? '<path class="curve-guide" d="M2 15H98"/>' : "") +
    '<path class="curve-line" d="' +
    line +
    '"/>' +
    dots +
    "</svg>"
  );
}

function analysisTile({
  title,
  params,
  symbol,
  tone = "",
  value,
  unit = "",
  note,
  curve = "",
  portrait = "",
  range = [],
}) {
  const head =
    '<span class="hub-tile-title">' +
    icon(symbol) +
    "<b>" +
    e(title) +
    "</b></span>";
  const reading =
    '<span class="hub-reading"><strong>' +
    e(value) +
    "</strong>" +
    (unit ? "<small>" + e(unit) + "</small>" : "") +
    "</span>";
  const foot = '<span class="hub-tile-foot">' + portrait + e(note) + "</span>";
  if (tone === "metric-cups") {
    const timestamps = range.map(
      (t) => '<time datetime="' + e(t) + '">' + e(date(t, true)) + "</time>",
    );
    return link(
      head +
        '<span class="trophy-summary">' +
        reading +
        foot +
        "</span>" +
        curve +
        (timestamps.length
          ? '<span class="trophy-range">' + timestamps.join("") + "</span>"
          : ""),
      params,
      "hub-tile metric-cups",
    );
  }
  return link(head + reading + curve + foot, params, "hub-tile " + tone);
}
function analysisSection(title, tiles, note = "") {
  return (
    '<section class="analysis-section full"><div class="analysis-heading"><h2>' +
    e(title) +
    "</h2>" +
    (note ? "<small>" + e(note) + "</small>" : "") +
    '</div><div class="analysis-tiles">' +
    tiles.map(analysisTile).join("") +
    "</div></section>"
  );
}
function analysisHome() {
  const p = D.profile,
    s = D.summary,
    a = D.analysis_tiles || {};
  const win = a.win?.points || [],
    cups = a.cups || [],
    elo = a.elo || [];
  const window = win.length ? a.win.window : null,
    winValue = window ? win.at(-1).value : s.rate;
  const last = D.snap.at(-1),
    first = D.snap[0],
    count = D.insights?.length ?? 0;
  const trophyDelta =
    D.snap.length > 1 && last.cups != null && first.cups != null
      ? last.cups - first.cups
      : null;
  const period = q.period === "all" ? "全部历史" : "近 " + q.period + " 天";
  const trends = analysisSection(
    "竞技趋势",
    [
      {
        title: "奖杯趋势",
        params: { view: "trends", metric: "cups" },
        symbol: "trophy",
        tone: "metric-cups",
        value: num(p.trophies),
        curve: miniCurve(cups, " 杯", false, true),
        unit: "杯",
        range:
          cups.length > 1
            ? [cups[0].t, cups.at(-1).t]
            : cups.map((point) => point.t),
        note:
          trophyDelta != null
            ? "本期 " + signed(trophyDelta) + " 杯"
            : cups.length === 1
              ? "首个观测点"
              : "当前总杯",
      },
      {
        title: "胜率趋势",
        params: { view: "trends", metric: "winrate", window: window || 100 },
        symbol: "trend",
        tone: "metric-win",
        value: winValue == null ? "—" : num(winValue),
        unit: winValue == null ? "" : "%",
        curve: miniCurve(win, "%", true),
        note: window
          ? "近 " + window + " 局滚动"
          : s.n
            ? "本期 " + s.n + " 场"
            : "暂无有效赛果",
      },
      {
        title: "排位趋势",
        params: { view: "trends", metric: "elo" },
        symbol: "ranked",
        tone: "metric-elo",
        value: num(p.rankedElo),
        curve: miniCurve(elo, " 分"),
        note: tier(p.rankedRankName),
      },
    ],
    period,
  );
  return (
    trends +
    analysisSection("游戏理解", [
      {
        title: "竞技洞察",
        params: { view: "insights" },
        symbol: "trend",
        value: num(count),
        unit: "条",
        note: count ? "可回看的线索" : "待积累样本",
      },
      {
        title: "英雄表现",
        params: { view: "heroes" },
        symbol: "pool",
        value: num(a.heroes),
        unit: "位",
        note: a.top_hero ? heroName(a.top_hero) : "期间使用",
        portrait: a.top_hero_id
          ? art(a.top_hero_id, "", "tile-mini-portrait")
          : "",
      },
      {
        title: "地图与模式",
        params: { view: "maps" },
        symbol: "analysis",
        value: num(a.maps),
        unit: "张图",
        note: a.modes == null ? "个人地图记录" : num(a.modes) + " 种模式",
      },
      {
        title: "阵容分析",
        params: { view: "matchups" },
        symbol: "person",
        value: num(a.enemy_heroes),
        unit: "位",
        note: "遇到的敌方英雄",
      },
      {
        title: "团队贡献",
        params: { view: "team" },
        symbol: "star",
        value: a.star_games ? num(a.stars) : "—",
        unit: "次",
        note: a.star_games
          ? "明星 / " + num(a.star_games) + " 场"
          : "暂无明星记录",
      },
      {
        title: "竞技状态",
        params: { view: "state" },
        symbol: "time",
        value: s.duration_n ? num(Math.round(s.duration / 60)) : "—",
        unit: "分钟",
        note: "实战 · " + num(s.duration_n) + " 场",
      },
    ])
  );
}
function trends() {
  if (q.metric === "cups") return timeline("cups", "总奖杯", "trophy", "杯");
  if (q.metric === "elo") return timeline("elo", "排位积分", "ranked", "分");
  return trendCard();
}
function filterContext() {
  const parts = [
    q.team_case && caseName(q.team_case),
    q.brawler && hero(q.brawler),
    q.mode && mode(q.mode),
    q.map,
    q.enemies && "对方 " + hero(q.enemies),
    q.allies && "队友 " + hero(q.allies),
    q.lineup && "阵容 " + q.lineup.split("+").map(hero).join("、"),
    q.power && "等级 " + q.power,
    q.result && results[q.result],
    q.noted && "有笔记",
    q.favorite && "已收藏",
    q.eligible && "有效胜负平",
    (q.since || q.until) &&
      [q.since && date(q.since, true), q.until && date(q.until, true)]
        .filter(Boolean)
        .join(" – "),
  ].filter(Boolean);
  return parts.length
    ? '<div class="context-strip"><span>' +
        e(parts.join(" · ")) +
        '</span><button id="clearContext">清除条件</button></div>'
    : "";
}
function sessionRows(rows, s) {
  return rows
    .map((b) => {
      const different = [
        !s.brawler && heroName(b.brawler_name),
        !s.mode && mode(b.mode),
        !s.map && b.map,
      ].filter(Boolean);
      const clock = new Intl.DateTimeFormat("zh-CN", {
        timeZone: q.tz,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(b.played_at));
      return (
        '<button class="log-match match" data-id="' +
        e(b.played_at) +
        '"><time>' +
        clock +
        '</time><span class="row-body"><b>' +
        e(
          results[b.result] ||
            (b.placement ? "第 " + b.placement + " 名" : "赛果未知"),
        ) +
        "</b>" +
        (different.length
          ? "<small>" + e(different.join(" · ")) + "</small>"
          : "") +
        '</span><span class="row-tail">' +
        signed(b.trophy_change) +
        ' 杯</span><span class="chev">›</span></button>'
      );
    })
    .join("");
}
function sessionTime(s) {
  return (
    date(s.start, true) +
    " – " +
    (date(s.start, true).slice(0, 5) === date(s.end, true).slice(0, 5)
      ? date(s.end, true).slice(-5)
      : date(s.end, true))
  );
}
function sessionMeta(s) {
  return (
    '<div class="session-meta"><span>' +
    e(sessionTime(s)) +
    "</span><span>" +
    num(s.games) +
    " 场 · " +
    sessionResults(s) +
    "</span></div>"
  );
}
function pager(page, pages, key) {
  if (pages <= 1) return "";
  return (
    '<div class="pager">' +
    (page > 1 ? link("上一页", { [key]: page - 1 }, "btn") : "") +
    "<small>" +
    page +
    " / " +
    pages +
    "</small>" +
    (page < pages ? link("下一页", { [key]: page + 1 }, "btn") : "") +
    "</div>"
  );
}
function battles() {
  const extra = filterContext();
  const tools =
    '<div class="log-tools"><span>' +
    num(D.found) +
    ' 场已记录对局</span><div class="log-actions"><button id="onlyFavorites" class="filter-trigger" aria-pressed="' +
    Boolean(q.favorite) +
    '">' +
    icon("star") +
    '收藏</button><button id="advanced" class="filter-trigger">' +
    icon("filter") +
    "筛选</button></div></div>";
  if (q.session) {
    const s = D.selected_session;
    if (!s)
      return panel(
        "本组对局",
        blank("当前条件下没有这组比赛。") +
          link("返回日志", { view: "battles", session: "", page: "" }),
      );
    const half = s.halves
      ? "<details><summary>查看前后半段表现</summary>" +
        s.halves
          .map((h, i) =>
            caption(
              (i ? "后" : "前") +
                "半段 · " +
                h.games +
                " 场 · " +
                h.w +
                " 胜 " +
                h.l +
                " 负 · 胜率 " +
                pct(h.rate),
            ),
          )
          .join("") +
        "</details>"
      : "";
    return (
      '<section class="full journal-section">' +
      extra +
      panel(
        e(sessionsHeading(s)),
        sessionMeta(s) +
          sessionRows(D.battles, s) +
          half +
          pager(D.page, D.pages, "page"),
        "full session-card",
      ) +
      "</section>"
    );
  }
  const groups = D.sessions || [];
  return (
    '<section class="full journal-section">' +
    tools +
    extra +
    (groups.length
      ? groups
          .map((s, i) => {
            const context = [
              !q.brawler && s.brawler_name && heroName(s.brawler_name),
              !q.mode && s.mode && mode(s.mode),
              !q.map && s.map,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              '<article class="session-card"><details ' +
              (i === 0 ? "open" : "") +
              "><summary>" +
              sessionAvatar(s) +
              '<span class="row-body"><b>' +
              e(sessionTime(s)) +
              "</b><small>" +
              (context ? e(context) + " · " : "") +
              num(s.games) +
              " 场 · " +
              sessionResults(s) +
              '</small></span><span class="chev">⌄</span></summary>' +
              sessionRows(s.preview, s) +
              link(
                "复盘本组 " + num(s.games) + " 场 ›",
                sessionLink(s),
                "row-action",
              ) +
              "</details></article>"
            );
          })
          .join("")
      : blank("当前条件下没有已记录的比赛。")) +
    pager(D.session_page, D.session_pages, "session_page") +
    caption("相邻比赛间隔超过 30 分钟时，分为下一次游戏活动。") +
    "</section>"
  );
}
function profileView() {
  const p = D.profile,
    events = D.milestones || [];
  const identity =
    '<div class="career-name">' +
    art("profile-" + p.icon?.id, "玩家头像", "career-avatar") +
    "<div><h2>" +
    e(p.name || "个人档案") +
    '</h2><small class="selectable">' +
    e(D.tag) +
    "</small><p>" +
    e(tier(p.rankedRankName)) +
    " · 赛季 " +
    num(p.rankedSeasonId) +
    "</p></div></div>";
  return (
    '<section class="panel full career">' +
    identity +
    stattiles([
      ["历史最高杯", num(p.highestTrophies)],
      ["历史最高排位", e(tier(p.highestAllTimeRankedRankName))],
      ["3v3 累计胜场", num(p["3vs3Victories"])],
      ["累计威望等级", num(p.totalPrestigeLevel)],
    ]) +
    "</section>" +
    panel(
      "生涯里程碑",
      events.length
        ? events
            .slice(0, 8)
            .map(
              (m) =>
                '<div class="milestone-row"><i></i><span><b>' +
                (m.kind === "crossing"
                  ? "首次观测到突破 " + num(m.cups) + " 杯"
                  : "开始记录战绩") +
                "</b><small>" +
                e(date(m.t)) +
                "</small></span></div>",
            )
            .join("")
        : blank("首份玩家记录到达后开始累积。"),
      "half",
    ) +
    panel(
      "英雄收藏",
      '<div class="collection">' +
        (D.collection_preview || [])
          .map((b) =>
            link(
              art(b.id, heroName(b.name)) +
                "<small>" +
                e(heroName(b.name)) +
                "</small>",
              { view: "heroes", brawler: b.id },
            ),
          )
          .join("") +
        "</div>" +
        link(
          "查看 " + num(D.collection_size) + " 位英雄 ›",
          { view: "heroes", brawler: "" },
          "row-action",
        ),
      "half",
    ) +
    panel(
      "偏好与关于",
      btn(
        "appearanceButton",
        "外观 · " + { light: "浅色", dark: "深色", system: "跟随系统" }[theme],
      ) +
        caption("战绩更新于 " + date(D.status.battle_at)) +
        "<details><summary>关于 Brawl Journal</summary><p>使用 Supercell 公开的近期记录。胜率按胜场除以有效胜、负、平总数计算。本应用为独立粉丝作品，未经 Supercell 背书。游戏美术 © Supercell，素材来自 Brawlify CDN。</p></details>",
      "full",
    )
  );
}
function insightCard(item) {
  const role = heroName(item.brawler_name),
    game = mode(item.mode);
  let label, title, reading, description;
  switch (item.kind) {
    case "survival":
      label = "表现变化";
      title =
        role +
        "的场均阵亡" +
        (item.after < item.before ? "减少" : "增加") +
        "了";
      reading = num(item.before) + " → " + num(item.after);
      description =
        game +
        " · 此前 50 场与最近 50 场相比，场均阵亡变化 " +
        signed(item.relative) +
        "%。";
      break;
    case "contribution":
      label = "团队贡献";
      title =
        item.rank === 1
          ? "这些败局里，你仍多次排在队内第一"
          : "败局中，你最常排在队内第" + ["", "一", "二", "三"][item.rank];
      reading = item.hits + " / " + item.n + " 场";
      description =
        "最近 " +
        item.n +
        " 场可评分败局中，有 " +
        item.hits +
        " 场的社区估算分排在队内第 " +
        item.rank +
        "。";
      break;
    case "star_loss":
      label = "团队贡献";
      title = "这些败局里，你获得了乱斗明星";
      reading = item.hits + " / " + item.n + " 场";
      description =
        "最近 " +
        item.n +
        " 场明星归属明确的败局中，你有 " +
        item.hits +
        " 场获评乱斗明星。可回看该局的阵容与目标表现。";
      break;
    case "maps":
      label = "地图表现";
      title = role + " 的两张常玩地图胜率不同";
      reading = num(item.difference) + " 个百分点";
      description =
        game +
        " · " +
        item.maps
          .map(
            (m, i) =>
              m + " " + pct(item.rates[i]) + "（" + item.counts[i] + " 场）",
          )
          .join("，") +
        "。";
      break;
    case "survival_split":
      label = "胜负对照";
      title = role + "的阵亡次数在胜负局中有差异";
      reading = num(item.win_deaths) + " / " + num(item.loss_deaths);
      description =
        game +
        " · " +
        item.w +
        " 场胜局与 " +
        item.l +
        " 场败局的场均阵亡。可各选一场复看进退时机。";
      break;
    default:
      return "";
  }
  let spark = "";
  if (item.points?.length) {
    const low = Math.min(...item.points),
      high = Math.max(...item.points);
    const ps = item.points
      .map(
        (n, i) =>
          2 +
          (i * 76) / (item.points.length - 1) +
          "," +
          (high === low ? 14 : 24 - (20 * (n - low)) / (high - low)),
      )
      .join(" ");
    spark =
      '<svg class="spark" viewBox="0 0 80 28" role="img" aria-label="每十场的场均阵亡"><polyline points="' +
      ps +
      '"/></svg>';
  }
  return (
    '<article class="insight-story"><small class="insight-category">' +
    icon(
      item.kind === "contribution"
        ? "person"
        : item.kind === "maps"
          ? "analysis"
          : "trend",
    ) +
    e(label) +
    "</small><h3>" +
    e(title) +
    "</h3><p>" +
    e(description) +
    '</p><div class="insight-reading"><b>' +
    e(reading) +
    "</b>" +
    spark +
    "</div><small>" +
    e(date(item.from, true)) +
    " — " +
    e(date(item.to, true)) +
    '</small><div class="combat-links">' +
    item.evidence.map((ev) => link(e(ev.label) + " ›", ev.query)).join("") +
    "</div></article>"
  );
}
function insightPage() {
  const items = D.insights || [];
  return (
    '<section class="full insights-feed">' +
    (items.length
      ? items.map(insightCard).join("")
      : blank("当前记录还不足以形成可比较的观察，新比赛会自动计入。")) +
    '<details><summary>这些观察如何产生</summary><p class="caption">表现变化比较同英雄、同模式、同队列的两组 50 场。地图各需至少 15 场，团队观察至少 12 场可评分败局。差异是复盘线索，版本、对手和阵容都可能影响结果。</p></details></section>'
  );
}
function field(label, key, value = "", type = "text") {
  if (type === "date") return dateField(label, key, value);
  return (
    "<label>" +
    label +
    '<input name="' +
    key +
    '" type="' +
    type +
    '" value="' +
    e(value) +
    '"></label>'
  );
}
function choices(label, key, items, value) {
  return choiceField(label, items, value, { name: key });
}
function textArea(label, key, value = "") {
  return (
    '<label class="span">' +
    label +
    '<textarea name="' +
    key +
    '" maxlength="4000">' +
    e(value) +
    "</textarea></label>"
  );
}
async function save(obj) {
  const res = await requestData("/api/annotation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  });
  const val = await res.json();
  if (!res.ok) throw Error(val.error || "保存失败");
  $("drawer").close();
  await load();
}
function formEvents(type, extra, removable) {
  const form = $("editor");
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await save({ type, ...extra, ...Object.fromEntries(new FormData(form)) });
    } catch (err) {
      $("formerr").textContent = err.message;
    }
  };
  if (removable)
    $("removeEntry").onclick = async () => {
      if (await confirmRemoval($("removeEntry"))) {
        try {
          await save({ type, ...extra, delete: true });
        } catch (err) {
          $("formerr").textContent = err.message;
        }
      }
    };
}
function formEnd(removable) {
  return (
    '</div><div class="actions"><button class="btn primary">保存</button>' +
    (removable
      ? '<button type="button" class="btn" id="removeEntry">删除</button>'
      : "") +
    '<span id="formerr" role="status"></span></div></form>'
  );
}
let detailId = 0;
async function detail(id) {
  const serial = ++detailId;
  modal("单场复盘", blank("正在读取已归档对局…"));
  try {
    const res = await requestData("/api/battle?" + new URLSearchParams({ id }));
    if (!res.ok) throw Error("读取对局失败");
    const b = await res.json();
    if (serial !== detailId || !$("drawer").open) return;
    const raw = b.raw.battle,
      n = b.note || {},
      teams = raw.teams || (raw.players ? [raw.players] : []);
    const ordered = teams
      .slice()
      .sort(
        (a, b) =>
          Number(b.some((p) => p.tag === D.tag)) -
          Number(a.some((p) => p.tag === D.tag)),
      );
    const myTeam = ordered.find((t) => t.some((p) => p.tag === D.tag));
    const outcome =
      results[b.result] ||
      (b.placement ? "第 " + b.placement + " 名" : "赛果未知");
    const head =
      '<div class="match-outcome"><strong class="' +
      (b.result === "victory"
        ? "positive"
        : b.result === "defeat"
          ? "negative"
          : "") +
      '">' +
      e(outcome) +
      "</strong><span>" +
      signed(b.trophy_change) +
      ' 杯</span></div><p class="caption">' +
      e(mode(b.mode)) +
      " · " +
      e(b.map || "地图未知") +
      " · " +
      e(date(b.played_at)) +
      " · " +
      fmtDuration(b.duration) +
      "</p>";
    const actual = ordered
      .map(
        (team, i) =>
          '<h3 class="squad-label">' +
          (ordered.length === 2 && myTeam
            ? team === myTeam
              ? "我方阵容"
              : "对方阵容"
            : "参赛阵容 " + (i + 1)) +
          '</h3><div class="squad">' +
          team
            .map((p) => {
              const h = p.brawler || (p.brawlers || [])[0] || {},
                s = p.stats || {},
                obj = s.modeStat;
              return (
                '<div class="squad-player">' +
                art(h.id, heroName(h.name)) +
                "<b>" +
                e(heroName(h.name)) +
                "</b><small>" +
                e(
                  p.tag === D.tag
                    ? "我"
                    : myTeam && ordered.length === 2
                      ? team === myTeam
                        ? "队友"
                        : "对手"
                      : "参赛玩家",
                ) +
                "</small><small>" +
                num(s.kills) +
                " 击杀 · " +
                num(s.deaths) +
                " 阵亡</small><details><summary>表现</summary><small>输出 " +
                num(s.damageDealt) +
                "<br>承伤 " +
                num(s.damageTaken) +
                "<br>治疗 " +
                num(s.healing) +
                "<br>目标 " +
                e(obj?.type || "—") +
                " " +
                num(obj?.value) +
                "</small></details></div>"
              );
            })
            .join("") +
          "</div>",
      )
      .join("");
    const compare =
      ordered.length === 2 && myTeam
        ? '<h3 class="squad-label">双方表现</h3><div class="team-legend"><span>我方</span><span>对方</span></div>' +
          [
            ["damageDealt", "输出伤害"],
            ["damageTaken", "承受伤害"],
            ["healing", "治疗"],
            ["kills", "击杀"],
          ]
            .map(([k, label]) => {
              const vals = ordered.map((t) =>
                t.every((p) => Number.isFinite(p.stats?.[k]))
                  ? t.reduce((a, p) => a + p.stats[k], 0)
                  : null,
              );
              const sum = vals[0] + vals[1];
              return (
                '<div class="teamstat"><div><b>' +
                num(vals[0]) +
                "</b><span>" +
                label +
                "</span><b>" +
                num(vals[1]) +
                "</b></div>" +
                (vals.every(Number.isFinite) && sum > 0
                  ? '<div class="comparebar"><i style="flex:' +
                    vals[0] +
                    '"></i><i style="flex:' +
                    vals[1] +
                    '"></i></div>'
                  : "") +
                "</div>"
              );
            })
            .join("")
        : "";
    $("dialog-content").innerHTML =
      head +
      '<button id="bookmarkMatch" type="button" class="bookmark" aria-pressed="' +
      Boolean(b.favorite) +
      '">' +
      icon("star") +
      "<span>" +
      (b.favorite ? "已收藏" : "收藏这场对局") +
      '</span></button><span id="bookmarkStatus" class="caption" role="status"></span>' +
      actual +
      matchRanking(b.team_ranking) +
      compare +
      (raw.starPlayer
        ? caption("最佳玩家 · " + e(heroName(raw.starPlayer.brawler?.name)))
        : "") +
      '<div class="actions">' +
      link("同地图和英雄", {
        view: "battles",
        brawler: b.brawler_id || "",
        mode: b.mode,
        map: b.map,
        since: "",
        until: "",
        result: "",
      }) +
      link("同模式近期败局", {
        view: "battles",
        mode: b.mode,
        result: "defeat",
        since: "",
        until: "",
      }) +
      "</div>" +
      '<details class="note-editor"><summary>' +
      (Object.keys(n).length ? "查看个人笔记" : "添加复盘笔记") +
      "</summary>" +
      caption(deviceNotes ? "仅保存在当前浏览器" : "保存在本机") +
      '<form id="editor"><div class="formgrid">' +
      textArea("这局想记下什么", "text", n.text) +
      field("标签", "tags", n.tags) +
      field("回放链接", "replay", n.replay, "url") +
      formEnd(Boolean(Object.keys(n).length)) +
      "</details>";
    $("bookmarkMatch").onclick = async (ev) => {
      const button = ev.currentTarget;
      button.disabled = true;
      try {
        const result = await requestData("/api/annotation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "favorite",
            battle: id,
            delete: Boolean(b.favorite),
          }),
        });
        if (!result.ok) throw Error("请重试");
        b.favorite = !b.favorite;
        button.setAttribute("aria-pressed", String(b.favorite));
        button.querySelector("span").textContent = b.favorite
          ? "已收藏"
          : "收藏这场对局";
        if (serial === detailId && $("bookmarkStatus"))
          $("bookmarkStatus").textContent = b.favorite
            ? "已保存在本设备"
            : "已取消收藏";
        if (q.favorite) {
          if ($("drawer").open)
            $("drawer").addEventListener("close", () => load(), { once: true });
          else load();
        }
      } catch {
        if (serial === detailId && $("bookmarkStatus"))
          $("bookmarkStatus").textContent = "保存失败，请重试。";
      } finally {
        button.disabled = false;
      }
    };
    formEvents("note", { battle: id }, Object.keys(n).length > 0);
  } catch (err) {
    $("dialog-content").textContent = err.message;
  }
}
function bindCharts() {
  document.querySelectorAll("[data-chart]").forEach((node) => {
    if (chartObservers.has(node)) return;
    const cfg = charts[+node.dataset.chart],
      rate = cfg.kind === "winrate";
    const card = node.closest("section"),
      reading = card.querySelector("[data-reading]"),
      sub = card.querySelector("[data-chart-sub]");
    let selected = cfg.series.at(-1);
    const inspect = (p) => {
      selected = p;
      if (reading) reading.textContent = num(p.value);
      node.querySelector(".chart-date").textContent = date(p.t, true);
      if (sub)
        sub.textContent = p.team_case
          ? p.hit + " / " + p.n + " 场" + (p.gap ? " · 记录可能间断" : "")
          : rate
            ? p.wins +
              " 胜 · " +
              p.losses +
              " 负 · " +
              p.draws +
              " 平" +
              (p.gap ? " · 记录可能间断" : "")
            : (p.tier ? e(p.tier) + " · " : "") + date(p.t, true);
    };
    node.querySelector(".chart-action").onclick = () => {
      if (rate)
        go({
          view: "battles",
          period: "all",
          since: selected.start,
          until: selected.t,
          eligible: "1",
          team_case: selected.team_case || "",
          result: selected.team_result || "",
          noted: "",
        });
      else
        modal(
          "观测记录",
          table(
            ["时间", "记录"],
            cfg.series
              .slice()
              .reverse()
              .map((p) => [date(p.t), num(p.value) + " " + cfg.unit]),
          ),
        );
    };
    chartObservers.set(
      node,
      chart(node, {
        points: cfg.series,
        kind: cfg.kind,
        axis: rate ? axis : "time",
        unit: cfg.unit,
        formatDate: (t) => date(t, true),
        inspect,
      }),
    );
  });
}
function group() {
  return section(view);
}
function screenTitle() {
  return view === "trends"
    ? { cups: "奖杯趋势", elo: "排位趋势", winrate: "胜率趋势" }[q.metric] ||
        "胜率趋势"
    : view === "battles" && q.session
      ? "这次游戏"
      : titles[view];
}
// Keep stable nodes (especially focused controls and the chart container) on a filter change.
function reconcile(old, next) {
  if (
    !old ||
    old.nodeType !== next.nodeType ||
    old.nodeName !== next.nodeName
  ) {
    old?.replaceWith(next);
    return;
  }
  if (old.nodeType !== Node.ELEMENT_NODE) {
    if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue;
    return;
  }
  if (
    old.hasAttribute("data-chart") ||
    old.dataset.id !== next.dataset.id ||
    old.dataset.session !== next.dataset.session
  ) {
    old.replaceWith(next);
    return;
  }
  for (const attr of [...old.attributes]) {
    if (
      !next.hasAttribute(attr.name) &&
      !(old.tagName === "DETAILS" && attr.name === "open")
    )
      old.removeAttribute(attr.name);
  }
  for (const { name, value } of next.attributes) {
    if (old.tagName === "DETAILS" && name === "open") continue;
    if (old.getAttribute(name) !== value) old.setAttribute(name, value);
  }
  const selectedValue = old.tagName === "SELECT" ? next.value : null;
  reconcileChildren(old, next);
  if (selectedValue !== null) old.value = selectedValue;
}
function reconcileChildren(parent, next) {
  const old = [...parent.childNodes],
    fresh = [...next.childNodes];
  fresh.forEach((node, i) => {
    if (old[i]) reconcile(old[i], node);
    else parent.append(node);
  });
  old.slice(fresh.length).forEach((node) => node.remove());
}
function setMarkup(el, markup) {
  const next = document.createElement("template");
  next.innerHTML = markup;
  reconcileChildren(el, next.content);
}
function shellChrome() {
  const tab = group(),
    child = tab !== view || (view === "battles" && q.session);
  document.body.dataset.view = view;
  document.body.dataset.depth = child ? "detail" : "root";
  $("title").textContent = screenTitle();
  document.title = screenTitle() + " · Brawl Journal";
  setMarkup(
    $("nav"),
    tabs
      .map(
        ([v, label, key]) =>
          '<a data-go href="' +
          e(topLink(v)) +
          '" ' +
          (tab === v ? 'aria-current="page"' : "") +
          ">" +
          icon(key) +
          "<span>" +
          label +
          "</span></a>",
      )
      .join(""),
  );
  $("account").hidden = view !== "overview";
  if (view === "overview")
    $("account").textContent = beijingDateLabel.format(new Date());
  $("profileShortcut").hidden = view !== "overview";
  $("backSection").hidden = !child;
  if (child) {
    $("backSection").href = topLink(tab);
    $("backSection").textContent = "‹ " + views[tab];
  }
  setMarkup($("subnav"), "");
}
function render(quiet = false) {
  if (!D) return;
  charts = [];
  if (!quiet) shellChrome();
  if (view === "overview")
    setMarkup(
      $("profileShortcut"),
      art("profile-" + D.profile.icon?.id, "", "avatar-img"),
    );
  if (!quiet) setMarkup($("filters"), filters());
  const stale =
    D.status.battle_at &&
    Date.now() - Date.parse(D.status.battle_at) > 30 * 60000;
  const message =
    D.status.latest?.battle_error || D.status.latest?.profile_error
      ? "暂时无法更新，当前显示上次记录。"
      : stale
        ? "最近更新 " + date(D.status.battle_at, true)
        : D.health.gaps.length
          ? "部分日期的对局可能记录不全。"
          : "";
  if (!$("message").dataset.networkError) {
    $("message").hidden = !message;
    $("message").textContent = message;
  }
  const html = {
    overview,
    analysis: analysisHome,
    matchups,
    team: () =>
      teamPage(D.team, {
        panel,
        link,
        mode,
        date,
        plot: plotHTML,
        metric: teamTrend,
        window: q.team_window,
        outcome: q.team_result,
      }),
    state: () => activityView() + trendExtras(),
    trends,
    heroes,
    maps: mapsView,
    battles,
    insights: insightPage,
    profile: profileView,
  }[view]();
  const next = document.createElement("div");
  next.className = "grid";
  next.innerHTML = html;
  let grid = $("content").firstElementChild;
  if (!quiet || !grid?.classList.contains("grid")) {
    grid = document.createElement("div");
    grid.className = "grid";
    $("content").replaceChildren(grid);
  }
  const old = [...grid.children],
    fresh = [...next.children];
  fresh.forEach((card, i) => {
    const signature =
      card.outerHTML +
      JSON.stringify(
        [...card.querySelectorAll("[data-chart]")].map(
          (n) => charts[+n.dataset.chart],
        ),
      );
    if (quiet && old[i] && cardSignatures.get(old[i]) === signature) return;
    cardSignatures.set(card, signature);
    if (old[i] && quiet) {
      reconcile(old[i], card);
      if (old[i].isConnected) cardSignatures.set(old[i], signature);
    } else if (old[i]) old[i].replaceWith(card);
    else grid.append(card);
  });
  old.slice(fresh.length).forEach((el) => el.remove());
  for (const [node, dispose] of chartObservers) {
    if (!node.isConnected) {
      dispose();
      chartObservers.delete(node);
    }
  }
  $("content").setAttribute("aria-busy", "false");
  bindCharts();
}
const SUMMARY_TAG = "#8RGR8UJP";
function summaryKey() {
  return "bj.summary.v3:" + [SUMMARY_TAG, q.tz, q.period, "trophy"].join("/");
}
function readSummary() {
  if (view !== "overview") return null;
  try {
    const entry = JSON.parse(localStorage.getItem(summaryKey()));
    return entry?.data?.tag === SUMMARY_TAG &&
      entry.data.sessions &&
      entry.schema === 3
      ? entry
      : null;
  } catch {
    return null;
  }
}
function saveSummary(data) {
  if (data.tag !== SUMMARY_TAG || !data.sessions) return;
  const fields = [
    "tag",
    "profile",
    "summary",
    "roll",
    "status",
    "health",
    "sessions",
    "milestones",
    "snap",
    "collection_size",
    "analysis_tiles",
    "today_cups",
    "insights",
  ];
  const projection = Object.fromEntries(fields.map((k) => [k, data[k]]));
  projection.noted = [];
  try {
    localStorage.setItem(
      summaryKey(),
      JSON.stringify({
        schema: 3,
        time:
          data.status.battle_at || data.published || new Date().toISOString(),
        data: projection,
      }),
    );
  } catch {}
}
async function load(background = false) {
  if (background && $("content").getAttribute("aria-busy") === "true") return;
  read();
  const route = location.search,
    serial = ++requestId;
  request?.abort();
  request = new AbortController();
  const sameScreen = Boolean(D) && screenKey(paintedRoute) === screenKey(route);
  const switching =
    sameScreen && positionKey(route) !== positionKey(paintedRoute);
  let preview = false;
  if (!background) {
    failedTarget = "";
    shellChrome();
    if (sameScreen) {
      setMarkup($("filters"), filters());
      if (switching) {
        $("filters").dataset.pending = "true";
        $("switchStatus").textContent = "正在更新筛选结果";
      }
    } else {
      $("filters").replaceChildren();
      $("message").hidden = true;
      const saved = readSummary();
      if (saved) {
        preview = true;
        document.body.dataset.phase = "ready";
        document.body.classList.add("has-opened");
        D = saved.data;
        paintedRoute = route;
        render();
      } else {
        D = null;
        $("content").innerHTML = $("bootTemplate").innerHTML;
        document.body.dataset.phase = "loading";
      }
    }
    $("content").setAttribute("aria-busy", "true");
  }
  try {
    const dataView =
      {
        analysis: "overview",
        insights: "overview",
        matchups: "maps",
        state: "trends",
      }[view] || view;
    const params = new URLSearchParams({ ...q, view: dataView });
    params.delete("metric");
    params.delete("context");
    const res = await requestData("/api/journal?" + params, {
      signal: request.signal,
    });
    if (!res.ok) throw Error("暂时无法加载战绩。");
    const val = await res.json();
    if (serial !== requestId) return;
    const sign = JSON.stringify({
      ...val,
      status: {
        warnings: [
          val.status.latest?.battle_error,
          val.status.latest?.profile_error,
        ],
        stale: Date.now() - Date.parse(val.status.battle_at) > 30 * 60000,
      },
      period_end: undefined,
      health: { gaps: val.health.gaps },
    });
    if (
      background &&
      (document.querySelector(
        "canvas:focus,canvas:active,dialog[open],details[open]",
      ) ||
        document.activeElement?.matches("input,textarea,select"))
    )
      return;
    if (view === "overview") saveSummary(val);
    const changed =
      route !== paintedRoute || document.body.dataset.phase !== "ready";
    document.body.dataset.phase = "ready";
    document.body.classList.add("has-opened");
    D = val;
    if (!changed && background && sign === contentSignature) {
      if ($("message").dataset.networkError) {
        $("message").hidden = true;
        delete $("message").dataset.networkError;
      }
      return;
    }
    delete $("message").dataset.networkError;
    contentSignature = sign;
    paintedRoute = route;
    render(sameScreen || preview || (background && !changed));
    if (changed && !sameScreen && !preview && !systemMotion.matches)
      $("content").animate(
        [
          { opacity: 0.55, transform: "translateY(3px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 180, easing: "ease-out" },
      );
    if (changed && !sameScreen)
      window.scrollTo(0, position.get(positionKey(route)) || 0);
  } catch (err) {
    if (err.name !== "AbortError") {
      if (serial !== requestId) return;
      if (switching) {
        const cached = readSummary();
        if (cached) {
          D = cached.data;
          paintedRoute = route;
          contentSignature = "";
          render(true);
        } else {
          failedTarget = route;
          history.replaceState(
            history.state,
            "",
            location.pathname + paintedRoute,
          );
          read();
          shellChrome();
          setMarkup($("filters"), filters());
        }
      }
      document.body.dataset.phase = D ? "ready" : "error";
      if (!D)
        $("content").innerHTML =
          '<section class="empty-state"><img src="./favicon.svg" alt=""><h2>暂时无法加载战绩</h2><p>请检查网络连接，然后重试。</p></section>';
      $("message").dataset.networkError = "true";
      $("message").innerHTML =
        (D ? "正在显示上次记录。" : "") +
        '暂时无法更新战绩。 <button class="textbtn" id="retry">重试</button>';
      $("message").hidden = false;
      $("content").setAttribute("aria-busy", "false");
    }
  } finally {
    if (serial === requestId) {
      delete $("filters").dataset.pending;
      $("switchStatus").textContent = "";
      if (!background) $("content").setAttribute("aria-busy", "false");
    }
  }
}
document.addEventListener("change", (ev) => {
  const el = ev.target,
    key = el.dataset.filter;
  if (key) {
    const update = { [key]: el.value };
    if (key === "period" && el.value === "custom") {
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: q.tz });
      update.from = q.from || today;
      update.to = q.to || today;
    }
    go(update);
    return;
  }
  const handlers = {
    teamTrend: () => (teamTrend = el.value),
    heroscope: () => (heroScope = el.value),
    herosort: () => (sortHero = el.value),
    mapsort: () => (mapSort = el.value),
    minn: () => (minN = +el.value),
  };
  if (handlers[el.id]) {
    handlers[el.id]();
    render(true);
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "herosearch") {
    heroSearch = ev.target.value;
    $("herorows").innerHTML = heroRows();
  }
});
document.addEventListener("submit", (ev) => {
  if (ev.target.id === "dates") {
    ev.preventDefault();
    go(Object.fromEntries(new FormData(ev.target)));
  }
});
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button");
  if (!el) return;
  if (el.dataset.historyField) {
    modal(
      "历史表现变化",
      historyDetail(D.combat, el.dataset.historyField, date),
    );
    return;
  }
  if (el.classList.contains("match")) return detail(el.dataset.id);
  if (el.classList.contains("arrange-heroes")) {
    arrangingHeroes = !arrangingHeroes;
    if (arrangingHeroes) pinOrder = new Set(pins);
    el.textContent = arrangingHeroes ? "完成" : "固定英雄";
    el.setAttribute("aria-pressed", String(arrangingHeroes));
    $("herorows").innerHTML = heroRows();
    return;
  }
  if (el.classList.contains("hero-pin-toggle")) {
    const id = el.dataset.id;
    if (pins.has(id)) pins.delete(id);
    else pins.add(id);
    localStorage.setItem("journal-pins", JSON.stringify([...pins]));
    el.setAttribute("aria-pressed", String(pins.has(id)));
    el.querySelector(".tile-pin").classList.toggle("is-pinned", pins.has(id));
    return;
  }
  if (el.classList.contains("day")) {
    const start = el.dataset.day,
      d = new Date(start + "T12:00:00Z");
    if (cadence === "week") d.setUTCDate(d.getUTCDate() + 6);
    go({
      view: "battles",
      period: "custom",
      from: start,
      to: d.toISOString().slice(0, 10),
    });
    return;
  }
  if (el.dataset.value) {
    const v = el.dataset.value;
    switch (el.parentElement.id) {
      case "period":
        go({ period: v, from: "", to: "", page: "" });
        return;
      case "combatUnit":
        combatUnits.set(q.brawler, v);
        break;
      case "axis":
        axis = v;
        break;
      case "heatType":
        heatType = v;
        break;
      case "activity":
        activity = v;
        break;
      case "teamResult":
        go({ team_result: v });
        return;
      case "cadence":
        cadence = v;
        break;
    }
    render(true);
    return;
  }
  switch (el.id) {
    case "onlyFavorites":
      go({
        favorite: q.favorite ? "" : "1",
        session: "",
        page: "",
        session_page: "",
      });
      return;
    case "advanced":
      filterSheet();
      break;
    case "profileShortcut":
      go({ view: "profile" });
      break;
    case "clearContext":
      go(Object.fromEntries(localKeys.map((key) => [key, ""])));
      break;
    case "clear":
      go({
        context: "",
        team_case: "",
        session: "",
        session_page: "",
        period: "30",
        queue: "trophy",
        from: "",
        to: "",
        brawler: "",
        map: "",
        mode: "",
        enemies: "",
        allies: "",
        lineup: "",
        power: "",
        since: "",
        until: "",
        eligible: "",
        result: "",
        noted: "",
      });
      break;
    case "retry":
      if (failedTarget) {
        const target = failedTarget;
        failedTarget = "";
        navigate(target);
      } else load();
      break;
    case "close":
      $("drawer").close();
      break;
    case "appearanceButton":
    case "settings":
      modal(
        "外观设置",
        '<form id="appearance"><div class="formgrid">' +
          choices(
            "主题",
            "theme",
            [
              ["light", "浅色"],
              ["dark", "深色"],
              ["system", "跟随系统"],
            ],
            theme,
          ) +
          '</div><button class="btn primary">完成</button></form>',
      );
      $("appearance").onsubmit = (event) => {
        event.preventDefault();
        theme = new FormData(event.target).get("theme");
        localStorage.setItem("journal-theme", theme);
        applyTheme();
        $("drawer").close();
        render();
      };
      break;
  }
});
$("settings").innerHTML = icon("settings");
window.addEventListener("popstate", () => {
  position.set(positionKey(paintedRoute), scrollY);
  load();
});
load();
setInterval(() => {
  if (!document.hidden && view === "overview") {
    const account = $("account");
    const dateLabel = beijingDateLabel.format(new Date());
    if (account.textContent !== dateLabel) account.textContent = dateLabel;
    const note = document.querySelector(".today-cups");
    const label = todayCupsLabel();
    if (note && note.textContent !== label) note.textContent = label;
  }
  if (
    !document.hidden &&
    !$("drawer").open &&
    !document.activeElement?.matches("input,textarea,select")
  )
    load(true);
}, 60000);
