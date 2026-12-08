import {requestData, deviceNotes} from "./transport.js?v=6d5fc51c30da300e";
import { esc as e, num, pct, signed, icon, chart, table } from "./charts.js?v=6d5fc51c30da300e";
const $ = (id) => document.getElementById(id);
const views = {
  overview: "概览",
  trends: "竞技趋势",
  heroes: "英雄池",
  maps: "地图与模式",
  battles: "对局复盘",
  practice: "训练",
  health: "数据健康",
};
const titles = { ...views, overview: "竞技概览", practice: "训练计划" };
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
let q,
  D,
  view,
  request,
  disposers = [],
  charts = [],
  advanced = false,
  heroSearch = "",
  heroScope = "owned",
  sortHero = "cups",
  mapSort = "games",
  minN = 0,
  heatType = "map",
  axis = "time",
  activity = "games",
  cadence = "day";
let requestId = 0;
let theme = localStorage.getItem("journal-theme") || "light",
  pins = new Set(JSON.parse(localStorage.getItem("journal-pins") || "[]"));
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
  q = Object.fromEntries(new URLSearchParams(location.search));
  view = Object.hasOwn(views, q.view) ? q.view : "overview";
  q.queue = q.queue || "trophy";
  q.period = q.period || "30";
  q.window = q.window || "100";
  q.tz = q.tz || localStorage.getItem("journal-zone") || localZone;
}
function url(update = {}) {
  const p = new URLSearchParams({ ...q, ...update });
  for (const [k, v] of [...p]) if (!v) p.delete(k);
  return "?" + p.toString();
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
  history.pushState({}, "", url(changes));
  if ($("drawer").open) $("drawer").close();
  load();
  window.scrollTo(0, 0);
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
  history.pushState({}, "", a.href);
  if ($("drawer").open) $("drawer").close();
  load();
  window.scrollTo(0, 0);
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
  hero = (id) => D.names[id] || id || "未知英雄";
const wld = (s) => [s.w, s.l, s.d].map(num).join(" / ");
const reliability = (n) =>
  n < 10 ? "样本不足" : n < 30 ? "低样本" : n < 100 ? "可参考" : "样本较充足";
const delta = (v) => (v == null ? "—" : signed(v) + " pp");
const fmtDuration = (s) =>
  s == null ? "—" : Math.floor(s / 60) + "分 " + (s % 60) + "秒";

function options(items, selected) {
  return items
    .map(
      ([v, k]) =>
        '<option value="' +
        e(v) +
        '"' +
        (String(v) === String(selected) ? " selected" : "") +
        ">" +
        e(k) +
        "</option>",
    )
    .join("");
}
function select(key, items, choice = q[key], prefix = "") {
  return (
    '<label class="control">' +
    prefix +
    '<select aria-label="' +
    e(labels[key] || key) +
    '" data-filter="' +
    key +
    '">' +
    options(items, choice) +
    "</select></label>"
  );
}
function subSelect(id, items, selected, label) {
  return (
    "<label>" +
    label +
    ' <select id="' +
    id +
    '">' +
    options(items, selected) +
    "</select></label>"
  );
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
function exportLink(type, label = "导出 CSV") {
  return (
    '<a class="textbtn" download href="/journal.csv' +
    e(url({ export: type })) +
    '">' +
    label +
    "</a>"
  );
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
function filters() {
  const time = select(
    "period",
    [
      ["7", "近 7 天"],
      ["30", "近 30 天"],
      ["90", "近 90 天"],
      ["season", "本季已观测区间"],
      ["all", "全部历史"],
      ["custom", "自定义日期"],
    ],
    q.period,
    icon("calendar"),
  );
  const maps = select("map", [
    ["", "全部地图"],
    ...D.options.map.map((k) => [k, k]),
  ]);
  const hs = select("brawler", [
    ["", "全部英雄"],
    ...D.options.brawler.map((k) => [k, hero(k)]),
  ]);
  const queue = select("queue", Object.entries(queues));
  const ms = select("mode", [
    ["", "全部模式"],
    ...D.options.mode.map((k) => [k, mode(k)]),
  ]);
  const active = [
    "brawler",
    "map",
    "mode",
    "enemies",
    "allies",
    "lineup",
    "power",
    "since",
    "until",
    "result",
    "noted",
  ].filter((k) => q[k]);
  return (
    '<div class="filters"><div class="filterline">' +
    time +
    queue +
    '<div class="desktop-filters">' + ms + maps + hs + "</div>" +
    btn("advanced", icon("filter") + "筛选" + (active.length ? " · " + active.length : "")) +
    (active.length ? btn("clear", "清除筛选") : "") +
    '</div><div id="more" class="advance" ' +
    (!advanced ? "hidden" : "") +
    ">" +
    '<div class="phone-filters">' + ms + maps + hs + "</div>" +
    select("power", [
      ["", "全部出战等级"],
      ...Array.from({ length: 11 }, (_, i) => [i + 1, "等级 " + (i + 1)]),
    ]) +
    select("enemies", [
      ["", "全部敌方英雄"],
      ...Object.entries(D.names).map(([k, v]) => [k, v]),
    ]) +
    select("allies", [["", "全部友方英雄"], ...Object.entries(D.names)]) +
    "</div>" +
    (q.period === "custom"
      ? '<form id="dates" class="advance"><label>开始日期<input name="from" type="date" required value="' +
        e(q.from) +
        '"></label><label>结束日期<input name="to" type="date" required value="' +
        e(q.to) +
        '"></label><button class="btn">应用日期</button></form>'
      : "") +
    (q.since || q.until
      ? caption("对局窗口 " + date(q.since) + " — " + date(q.until))
      : "") +
    "</div>"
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
  const index = charts.length;
  charts.push({ series, kind, unit, empty });
  return (
    '<div data-chart="' +
    index +
    '"><div class="plot ' +
    (big ? "mainplot" : "") +
    '"><canvas tabindex="0" role="img"></canvas>' +
    (series.length
      ? ""
      : '<div class="emptyplot"><b>' +
        e(empty) +
        "</b><span>" +
        (kind === "winrate"
          ? "完整窗口形成后，每场有效对局产生一个观测点。"
          : "采集到符合条件的快照后显示。") +
        "</span></div>") +
    '<div class="tooltip" role="status" hidden></div></div><div class="footline"><span class="caption">' +
    (kind === "winrate"
      ? "严格胜率 · 胜 /（胜 + 负 + 平）"
      : "Supercell 玩家快照 · 实际采集时刻") +
    '</span><div class="chart-actions"><button class="chart-table">数据表</button>' +
    exportLink(kind === "winrate" ? "rolling" : "snapshots") +
    "</div></div></div>"
  );
}
function trendCard() {
  const r = D.roll,
    last = r.last,
    size = r.size;
  const h = last
    ? pct(last.value)
    : num(Math.min(r.total, size)) +
      '<span class="unit">/ ' +
      size +
      " 局</span>";
  const chip = last ? "完整窗口" : "样本积累中";
  const meta = last
    ? date(last.start, true) +
      " — " +
      date(last.t, true) +
      " · " +
      last.wins +
      "胜 " +
      last.losses +
      "负 " +
      last.draws +
      "平"
    : "还需 " + num(Math.max(0, size - r.total)) + " 场有效对局";
  const side =
    view === "overview"
      ? link("查看趋势 " + icon("arrow"), { view: "trends" }, "textbtn")
      : "";
  return panel(
    "最近 " + size + " 局滚动胜率",
    '<div class="hero-number"><strong class="large violet">' +
      h +
      '</strong><span class="chip">' +
      chip +
      "</span></div>" +
      caption(
        meta +
          "　·　" +
          (last?.delta != null
            ? "较前 " + size + " 局 " + delta(last.delta)
            : "前 " + size + " 局独立样本不足"),
      ) +
      (view === "overview"
        ? ""
        : '<div class="toolbar">' +
          select(
            "window",
            [20, 50, 100, 200].map((n) => [n, n + " 局"]),
            q.window,
          ) +
          seg("axis", { time: "时间轴", index: "比赛序号" }, axis) +
          "</div>") +
      plotHTML(
        r.points,
        "winrate",
        "%",
        r.total < size
          ? "距离首个完整窗口还差 " + (size - r.total) + " 局"
          : "所选时段暂无完整观测点",
        true,
      ) +
      (D.health.gaps.length
        ? caption(
            "归档中有 " +
              D.health.gaps.length +
              " 处疑似缺口。跨缺口窗口按已记录比赛计算。",
          )
        : "") +
      (view === "trends"
        ? caption(
            "窗口可包含起始日期之前的比赛。结束时刻 " +
              date(D.period_end) +
              "，历史有效样本 " +
              num(r.total) +
              " 局。",
          )
        : ""),
    view === "overview" ? "wide" : "full",
    "trend",
    side,
  );
}
function timeline(key, title, kind, unit) {
  const pts = D.snap
    .filter((x) => Number.isFinite(x[key]))
    .map((x) => ({
      t: x.t,
      value: x[key],
      season: key === "elo" ? x.season : undefined,
      tier: key === "elo" ? x.tier : null,
    }));
  const first = pts[0],
    last = pts.at(-1);
  const range = first
    ? date(first.t, true) +
      (pts.length > 1 ? " — " + date(last.t, true) : " · 首个观测点")
    : "暂无快照";
  return panel(
    title,
    '<div class="hero-number"><strong class="number ' +
      kind +
      '">' +
      num(last?.value) +
      '</strong><span class="unit">' +
      unit +
      "</span></div>" +
      caption(
        range +
          " · " +
          (pts.length > 1
            ? "期间变化 " + signed(last.value - first.value)
            : "期间变化 —"),
      ) +
      plotHTML(pts, kind, unit, "当前区间暂无快照"),
    "half",
    key === "elo" ? "ranked" : "trophy",
  );
}
function recent(rows) {
  return table(
    ["时间", "模式 / 地图", "英雄", "赛果", "杯变", "时长", ""],
    rows.map((b) => [
      e(date(b.played_at, true)),
      "<b>" + e(mode(b.mode)) + "</b><br><small>" + e(b.map) + "</small>",
      e(b.brawler_name || "—"),
      '<span class="' +
        (b.result === "victory"
          ? "positive"
          : b.result === "defeat"
            ? "negative"
            : "") +
        '">' +
        e(
          results[b.result] ||
            (b.placement ? "第 " + b.placement + " 名" : "未知"),
        ) +
        "</span>",
      signed(b.trophy_change),
      fmtDuration(b.duration) + (b.star_player === 1 ? " · 最佳玩家" : ""),
      '<button class="textbtn match" data-id="' +
        e(b.played_at) +
        '">复盘' +
        (D.noted.includes(b.played_at) ? " · 有笔记" : "") +
        " ↗</button>",
    ]),
  );
}
function focus() {
  const rows = D.maps
    .filter((g) => g.n >= 30 && g.ref_n >= 30 && g.delta <= -10)
    .slice(0, 3);
  if (!rows.length)
    return (
      '<div class="note"><b>积累更多同条件对局后可分析</b>' +
      caption(
        "地图与参照组各需至少 30 场。当前有效样本 " +
          D.summary.n +
          " 场，可先从近期败局记录观察。",
      ) +
      "</div>" +
      link("查看近期败局 →", { view: "battles", result: "defeat" })
    );
  return rows
    .map(
      (s) =>
        '<div class="focus"><div><b>' +
        e(s.map) +
        "</b>" +
        caption(
          e(scope()) +
            " · " +
            s.n +
            " 场 · 较其他同模式地图 " +
            delta(s.delta) +
            "。对照胜负局的选人和目标处理，记录待验证的假设。",
        ) +
        "</div>" +
        link("复盘", { view: "battles", map: s.map, mode: s.mode }) +
        "</div>",
    )
    .join("");
}
function overview() {
  const p = D.profile,
    s = D.summary,
    latest = D.snap.at(-1),
    first = D.snap[0];
  const trophy = panel(
    "当前总杯数",
    '<div class="spread"><strong class="large trophy">' +
      num(p.trophies) +
      '</strong><div class="metricart">' +
      icon("trophy") +
      '</div></div><div class="minirow"><span>官方历史最高 <b>' +
      num(p.highestTrophies) +
      "</b></span><span>期间净变化 <b>" +
      signed(D.snap.length > 1 ? latest.cups - first.cups : null) +
      "</b></span></div>",
    "scorecard",
  );
  const bar =
    '<div class="segbar">' +
    [
      ["w", "win"],
      ["l", "loss"],
      ["d", "draw"],
    ]
      .filter(([k]) => s[k])
      .map(
        ([k, c]) =>
          '<span class="' + c + '" style="flex-grow:' + s[k] + '"></span>',
      )
      .join("") +
    "</div>";
  const act = panel(
    "期间对局",
    '<div class="hero-number"><b class="number">' +
      num(s.games) +
      '</b><span class="unit">场</span><span class="caption">有效样本胜率 ' +
      pct(s.rate) +
      "</span></div>" +
      bar +
      '<div class="legend"><span><i class="win"></i>' +
      s.w +
      ' 胜</span><span><i class="loss"></i>' +
      s.l +
      ' 负</span><span><i class="draw"></i>' +
      s.d +
      ' 平</span></div><div class="minirow"><span>已记录对战时长</span><b>' +
      fmtDuration(s.duration) +
      "</b></div>",
    "activity",
  );
  return (
    trendCard() +
    '<div class="side">' +
    trophy +
    act +
    '</div><div class="sectiontitle"><h2>长期轨迹</h2></div>' +
    timeline("cups", "总奖杯时间轴", "trophy", "杯") +
    timeline(
      "elo",
      "排位积分 · " + e(p.rankedRankName || "段位未知"),
      "ranked",
      "分",
    ) +
    panel("训练焦点", focus(), "half", "book") +
    panel(
      "近期常用英雄",
      D.hero_stats
        .slice(0, 3)
        .map(
          (g) =>
            '<div class="usage"><div class="row"><span class="badge">' +
            e((g.brawler_name || "?").slice(0, 2)) +
            "</span>" +
            link(e(g.brawler_name), { view: "heroes", brawler: g.brawler }) +
            "</div><span>" +
            g.games +
            " 场 · " +
            pct(g.rate) +
            "</span></div>",
        )
        .join("") || blank("暂无已记录选人"),
      "half",
      "pool",
    ) +
    panel(
      "最近对局",
      recent(D.battles.slice(0, 6)),
      "full",
      "",
      link("全部对局 →", { view: "battles" }),
    )
  );
}

function comparisonTable(rows, keys, captionKey) {
  return table(
    [captionKey, "场数", "胜 / 负 / 平", "胜率", "个人参照", "差值", "样本"],
    rows.map((s) => [
      link(
        e(
          keys === "mode"
            ? mode(s.mode)
            : keys === "map"
              ? s.map
              : hero(s.brawler),
        ),
        {
          view: "battles",
          mode: s.mode || q.mode,
          map: s.map || q.map,
          brawler: s.brawler || q.brawler,
        },
      ),
      num(s.games),
      wld(s),
      pct(s.rate),
      pct(s.baseline) + " <small>n=" + s.ref_n + "</small>",
      delta(s.delta),
      reliability(s.n),
    ]),
  );
}
function matchups() {
  return (
    ["enemies", "allies"]
      .map((side) => {
        const name =
          side === "enemies"
            ? "面对敌方阵容包含该英雄的胜率"
            : "与友方英雄共同出战的胜率";
        return panel(
          name,
          caption("每场每位英雄计一次。点击可查看共同出现场次。") +
            '<div class="compact">' +
            table(
              ["英雄", "场数", "胜率", "95% 区间", "参照差值", "样本"],
              D.co[side].map((s) => [
                link(e(hero(s.hero)), { view: "battles", [side]: s.hero }),
                s.n,
                pct(s.rate),
                s.interval ? s.interval.map(pct).join("–") : "—",
                delta(s.delta),
                reliability(s.n),
              ]),
            ) +
            "</div>",
          "half",
        );
      })
      .join("") +
    (D.co.lineups.length
      ? panel(
          "共同出战的完整阵容",
          table(
            ["阵容", "有效场次", "胜 / 负 / 平", "个人胜率"],
            D.co.lineups.map((s) => [
              link(e(s.key.split("+").map(hero).join(" · ")), {
                view: "battles",
                lineup: s.key,
              }),
              s.n,
              wld(s),
              pct(s.rate),
            ]),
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
  const total = D.hero_stats
    .filter((g) => g.brawler)
    .reduce((n, s) => n + s.games, 0);
  const value = (id) =>
    sortHero === "games"
      ? used.get(id)?.games || 0
      : sortHero === "recent"
        ? Date.parse(used.get(id)?.last || "") || 0
        : (owned.get(id)?.trophies ?? -1);
  const list = ids
    .filter(
      (id) => id && hero(id).toLowerCase().includes(heroSearch.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(pins.has(b)) - Number(pins.has(a)) || value(b) - value(a),
    );
  return table(
    [
      "英雄",
      "当前 / 最高杯",
      "等级",
      "场数 · 选择占比",
      "胜 / 负 / 平",
      "胜率",
      "最近 100 局",
      "平均杯变",
      "最近使用",
      "固定",
    ],
    list.map((id) => {
      const b = owned.get(id) || {},
        s = used.get(id);
      return [
        link(e(hero(id)), { view: "heroes", brawler: id }),
        num(b.trophies) + " / " + num(b.highestTrophies),
        num(b.power),
        (s?.games || 0) +
          " · " +
          pct(total ? (100 * (s?.games || 0)) / total : null),
        s ? wld(s) : "—",
        pct(s?.rate),
        pct(s?.last100),
        num(s?.trophy_change_n ? s.trophy_change / s.trophy_change_n : null),
        date(s?.last, true),
        '<button class="textbtn pin" data-id="' +
          e(id) +
          '" aria-pressed="' +
          pins.has(id) +
          '">' +
          (pins.has(id) ? "已固定" : "固定") +
          "</button>",
      ];
    }),
  );
}
function heroes() {
  if (q.brawler) {
    const b = D.owned.find((h) => String(h.id) === q.brawler) || {},
      s = D.summary;
    return (
      panel(
        e(hero(q.brawler)),
        stattiles([
          ["当前 / 最高杯", num(b.trophies) + " / " + num(b.highestTrophies)],
          ["等级 / 威望", num(b.power) + " / " + num(b.prestigeLevel)],
          [
            "当前 / 最长连胜",
            num(b.currentWinStreak) + " / " + num(b.maxWinStreak),
          ],
          ["样本胜率", pct(s.rate) + " · " + s.n + " 场"],
        ]),
        "full",
        "pool",
        link("返回英雄池", { view: "heroes", brawler: "" }),
      ) +
      trendCard() +
      timeline("hero", "英雄奖杯时间轴", "trophy", "杯") +
      panel(
        "个人战后数据",
        table(
          ["项目", "合计", "有效场数", "每场", "每分钟"],
          [
            ["kills", "击杀"],
            ["deaths", "阵亡"],
            ["damage_dealt", "输出伤害"],
            ["damage_taken", "承受伤害"],
            ["healing", "治疗"],
          ].map(([k, v]) => [
            v,
            num(s[k]),
            s[k + "_n"],
            num(s[k + "_n"] ? s[k] / s[k + "_n"] : null),
            num(D.per_minute?.[k]),
          ]),
        ) +
          "<details><summary>模式目标与英雄装备</summary>" +
          table(
            ["模式", "目标", "场数", "每场"],
            (D.objectives || []).map((x) => [
              e(mode(x.mode)),
              e(x.metric),
              x.n,
              num(x.average),
            ]),
          ) +
          "<pre>" +
          e(JSON.stringify(D.hero_equipment || {}, null, 2)) +
          "</pre></details>",
        "half",
      ) +
      panel("地图与模式适配", comparisonTable(D.maps, "map", "地图")) +
      matchups() +
      panel(
        "近期对局与复盘",
        recent(D.battles.slice(0, 8)),
        "full",
        "",
        link("查看败局", { view: "battles", result: "defeat" }),
      )
    );
  }
  return (
    panel("英雄池结构", usage(), "full", "pool") +
    panel(
      "英雄列表",
      '<div class="toolbar"><input id="herosearch" type="search" aria-label="搜索英雄" placeholder="搜索英雄" value="' +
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
    )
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
  return (
    panel(
      "模式表现",
      table(
        [
          "模式",
          "场次",
          "胜 / 负 / 平",
          "胜率",
          "平均时长",
          "平均杯变",
          "常用英雄",
          "平均名次",
        ],
        D.modes.map((s) => [
          link(e(mode(s.mode)), { view: "maps", mode: s.mode }),
          s.games,
          wld(s),
          pct(s.rate),
          s.duration_n
            ? fmtDuration(Math.round(s.duration / s.duration_n))
            : "—",
          s.trophy_change_n ? signed(s.trophy_change / s.trophy_change_n) : "—",
          e(s.favorite[0]?.[0] || "—"),
          num(s.mean_rank),
        ]),
      ),
    ) +
    panel(
      "地图表现",
      '<div class="toolbar">' +
        subSelect(
          "mapsort",
          [
            ["games", "样本量"],
            ["rate", "胜率（至少 10 场）"],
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
            [100, "100 场"],
          ],
          minN,
          "最少样本",
        ) +
        "</div>" +
        table(
          ["地图", "模式", "场次", "胜率", "同条件其他对局", "差值", ""],
          list.map((s) => [
            link(e(s.map), { view: "maps", mode: s.mode, map: s.map }),
            e(mode(s.mode)),
            s.games,
            '<meter min="0" max="100" value="' +
              (s.rate || 0) +
              '"></meter> ' +
              pct(s.rate),
            pct(s.baseline) + " · " + s.ref_n + " 场",
            delta(s.delta),
            link("查看对局", { view: "battles", mode: s.mode, map: s.map }),
          ]),
        ),
    ) +
    panel(
      "英雄适配热图",
      '<div class="toolbar">' +
        seg("heatType", { map: "英雄 × 地图", mode: "英雄 × 模式" }, heatType) +
        "</div>" +
        caption(
          "数值为相对个人同模式、同队列其他对局的胜率差。斜纹表示任一组少于 10 场或缺少参照。",
        ) +
        heatmap() +
        "<details><summary>列表查看</summary>" +
        comparisonTable(D.cells, "brawler", "英雄") +
        "</details>",
    ) +
    matchups()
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
function trends() {
  return (
    trendCard() +
    timeline("cups", "总奖杯时间轴", "trophy", "杯") +
    timeline("elo", "排位评分时间轴", "ranked", "分") +
    activityView() +
    trendExtras() +
    panel(
      "排位档案",
      stattiles([
        ["当前赛季", num(D.profile.rankedSeasonId)],
        ["当前段位", e(D.profile.rankedRankName || "—")],
        ["赛季最高", e(D.profile.highestSeasonRankedRankName || "—")],
        ["历史最高积分", num(D.profile.highestAllTimeRankedElo)],
        ["名望", e(D.profile.fameTierName || "—")],
        ["总威望等级", num(D.profile.totalPrestigeLevel)],
      ]),
    )
  );
}
function battles() {
  return panel(
    "已记录对局 · " + D.found,
    '<div class="toolbar">' +
      select("result", [["", "全部赛果"], ...Object.entries(results)]) +
      select("noted", [
        ["", "全部笔记状态"],
        ["1", "已有笔记"],
      ]) +
      exportLink("battles", "导出筛选结果 CSV") +
      "</div>" +
      recent(D.battles) +
      '<div class="pager">' +
      (D.page > 1 ? link("上一页", { page: D.page - 1 }, "btn") : "") +
      "<small>" +
      D.page +
      " / " +
      D.pages +
      "</small>" +
      (D.page < D.pages ? link("下一页", { page: D.page + 1 }, "btn") : "") +
      "</div>",
  );
}
function healthView() {
  const h = D.health,
    s = h.summary;
  return (
    panel(
      "数据覆盖",
      stattiles([
        ["归档批次内记录", h.raw],
        ["去重后对局", h.unique],
        ["重复观测", h.repeats],
        ["冲突时间戳", h.conflicts],
        ["有效胜负平", s.n],
        ["名次记录", s.ranks],
        ["其余排除", s.games - s.n - s.ranks],
        ["解析异常", h.malformed],
      ]) +
        caption(
          "对局 " +
            date(h.first) +
            " — " +
            date(h.last) +
            "。玩家快照 " +
            num(h.snapshots) +
            " 份，" +
            date(h.first_profile) +
            " — " +
            date(h.last_profile) +
            "。",
        ),
    ) +
    panel(
      "采集连续性",
      caption(
        "最近玩家同步 " +
          date(D.status.profile_at) +
          " · 最近对局同步 " +
          date(D.status.battle_at),
      ) +
        (h.gaps.length
          ? table(
              ["上一批最后比赛", "下一批最早比赛"],
              h.gaps.map((g) => g.map((t) => date(t))),
            )
          : blank("已归档批次间暂未发现无重叠断档。实际游玩总场数未知。")) +
        "<details><summary>最近采集错误（" +
        h.errors.length +
        "）</summary>" +
        table(
          ["时间", "错误"],
          h.errors.map((r) => [
            date(r.polled_at),
            e(r.profile_error || r.battle_error),
          ]),
        ) +
        "</details>",
      "half",
    ) +
    panel(
      "指标口径",
      caption(
        "胜率分母为有效胜、负、平总数。名次另计。地图和阵容参考个人其他同模式、同队列比赛。版本、对手强度和组队状态缺少可靠标记。",
      ) +
        "<details><summary>统计可靠性</summary><p>少于 10 场仅展示记录，10–29 场可探索，30–99 场可参考。Wilson 95% 区间采用独立近似，连续游玩与匹配机制会影响不确定性。</p></details>" +
        "<details><summary>原始归档与来源</summary>" +
        caption("导出范围为所有已归档时期，默认隐藏其他玩家标签。") +
        '<a class="btn" download href="/archive.ndjson">下载归档 NDJSON</a>' +
        table(
          ["来源", "最近成功", "状态"],
          h.sources.map((s) => [
            e(s.source),
            date(s.success_at),
            e(s.error || "正常"),
          ]),
        ) +
        "</details>",
      "half",
    ) +
    panel(
      "实际字段能力",
      table(
        ["字段", "有效 / 适用", "覆盖率", "首次有效", "最近有效", "模式"],
        h.fields.map((f) => [
          e(f.name),
          f.n + " / " + f.total,
          pct(f.total ? (100 * f.n) / f.total : null),
          date(f.first, true),
          date(f.last, true),
          e(f.modes.map(mode).join("、") || "—"),
        ]),
      ),
    )
  );
}

function practice() {
  return (
    panel(
      "本周复盘",
      stattiles([
        ["近 7 天已记录", D.week.games + " 场"],
        ["胜 / 负 / 平", wld(D.week)],
        ["本周使用英雄", D.week.heroes],
        ["对战时长", fmtDuration(D.week.duration)],
      ]) +
        caption(
          "按当前筛选条件及本地自然日统计，最近 7 天截至所选结束日期。此前独立 7 天已归档 " +
            D.week.prior.games +
            " 场，胜率 " +
            pct(D.week.prior.rate) +
            "（n=" +
            D.week.prior.n +
            "），使用 " +
            D.week.prior_heroes +
            " 位英雄。",
        ),
    ) +
    panel("可验证的训练观察", focus()) +
    panel(
      "我的训练目标",
      D.goals.length
        ? D.goals
            .map(
              (g) =>
                '<div class="focus"><div><h3>' +
                e(g.title) +
                "</h3>" +
                caption(
                  e(g.hypothesis) + " · " + e(g.from) + " 至 " + e(g.to),
                ) +
                "<p>" +
                num(g.count) +
                " / " +
                g.target +
                " 场 · " +
                g.reviews +
                " 场有复盘笔记 · " +
                e(g.state || "进行中") +
                '</p><progress max="' +
                g.target +
                '" value="' +
                g.count +
                '"></progress>' +
                caption(
                  "训练期间 " +
                    pct(g.during.rate) +
                    "（n=" +
                    g.during.n +
                    "），此前相同筛选的独立样本 " +
                    pct(g.before.rate) +
                    "（n=" +
                    g.before.n +
                    "）。",
                ) +
                link("查看关联对局", {
                  view: "battles",
                  period: "custom",
                  from: g.from,
                  to: g.to,
                  brawler: g.brawler,
                  map: g.map,
                  mode: g.mode,
                  queue: g.queue,
                  allies: "",
                  enemies: "",
                  lineup: "",
                  power: "",
                  result: "",
                  since: "",
                  until: "",
                }) +
                '</div><button class="textbtn goal" data-id="' +
                g.id +
                '">编辑</button></div>',
            )
            .join("")
        : blank(
            "还没有训练目标。可以写下一个假设，选择地图和英雄，再回看对应比赛。",
          ),
      "full",
      "book",
      btn("newGoal", "＋ 新建目标"),
    )
  );
}
function field(label, key, value = "", type = "text") {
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
  return (
    "<label>" +
    label +
    '<select name="' +
    key +
    '">' +
    options(items, value) +
    "</select></label>"
  );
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
      if (confirm("确认删除这条个人记录？")) {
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
function goalEditor(id) {
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: q.tz }),
    g = D.goals.find((v) => v.id === id) || {
      from: day,
      to: day,
      target: 20,
      mode: q.mode,
      map: q.map,
      brawler: q.brawler,
      queue: q.queue,
    };
  modal(
    (id ? "编辑训练目标" : "新建训练目标") + (deviceNotes ? " · 保存于本设备" : ""),
    '<form id="editor"><div class="formgrid">' +
      field("目标名称", "title", g.title) +
      field("观测指标", "metric", g.metric || "胜率与训练动作执行情况") +
      textArea("待验证的假设", "hypothesis", g.hypothesis) +
      field("开始日期", "from", g.from, "date") +
      field("结束日期", "to", g.to, "date") +
      choices("队列", "queue", Object.entries(queues), g.queue) +
      choices(
        "模式",
        "mode",
        [["", "全部"], ...D.options.mode.map((k) => [k, mode(k)])],
        g.mode,
      ) +
      choices(
        "地图",
        "map",
        [["", "全部"], ...D.options.map.map((k) => [k, k])],
        g.map,
      ) +
      choices(
        "英雄",
        "brawler",
        [["", "全部"], ...Object.entries(D.names)],
        g.brawler,
      ) +
      field("样本目标（场）", "target", g.target, "number") +
      choices(
        "状态",
        "state",
        [
          ["进行中", "进行中"],
          ["已完成", "已完成"],
        ],
        g.state,
      ) +
      textArea("训练笔记", "notes", g.notes) +
      formEnd(Boolean(id)),
  );
  formEvents("goal", { id }, Boolean(id));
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
    const info = [
      mode(b.mode),
      b.map,
      date(b.played_at),
      results[b.result] ||
        (b.placement ? "第 " + b.placement + " 名" : "未知赛果"),
      fmtDuration(b.duration),
      signed(b.trophy_change) + " 杯",
    ]
      .filter(Boolean)
      .join(" · ");
    const actual = teams
      .map(
        (team, i) =>
          '<h3 class="compact">' +
          (teams.length === 2
            ? team.some((p) => p.tag === D.tag)
              ? "我方阵容"
              : "对方阵容"
            : "参赛阵容 " + (i + 1)) +
          "</h3>" +
          table(
            [
              "玩家 / 英雄",
              "等级",
              "记录杯数",
              "击杀 / 阵亡",
              "伤害",
              "承伤",
              "治疗",
              "模式目标",
            ],
            team.map((p) => {
              const s = p.stats || {},
                h = p.brawler || {},
                obj = s.modeStat;
              return [
                e(p.name || "玩家") +
                  " / " +
                  e(
                    h.name ||
                      (p.brawlers || []).map((x) => x.name).join("、") ||
                      "—",
                  ),
                num(h.power),
                num(h.trophies),
                num(s.kills) + " / " + num(s.deaths),
                num(s.damageDealt),
                num(s.damageTaken),
                num(s.healing),
                obj ? e(obj.type) + " " + num(obj.value) : "—",
              ];
            }),
          ),
      )
      .join("");
    $("dialog-content").innerHTML =
      caption(e(info)) +
      (raw.starPlayer
        ? caption("最佳玩家 " + e(raw.starPlayer.name || "—"))
        : "") +
      actual +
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
      '<h3 class="compact">个人复盘笔记' + (deviceNotes ? " · 保存于本设备" : "") + '</h3><form id="editor"><div class="formgrid">' +
      field("标签（如选人、控图）", "tags", n.tags) +
      choices(
        "验证状态",
        "state",
        [
          ["待验证", "待验证"],
          ["已验证", "已验证"],
        ],
        n.state,
      ) +
      textArea("观察与下次验证方法", "text", n.text) +
      field("训练动作执行情况", "action", n.action) +
      field("回放链接", "replay", n.replay, "url") +
      formEnd(Boolean(b.note && Object.keys(b.note).length)) +
      "<details><summary>查看原始对局字段（标签已脱敏）</summary><pre>" +
      e(JSON.stringify(b.raw, null, 2)) +
      "</pre></details>";
    formEvents("note", { battle: id }, Object.keys(n).length > 0);
  } catch (err) {
    $("dialog-content").textContent = err.message;
  }
}
function bindCharts() {
  document.querySelectorAll("[data-chart]").forEach((node) => {
    const cfg = charts[+node.dataset.chart],
      rate = cfg.kind === "winrate";
    const pointInfo = (p) =>
      date(p.t) +
      " · " +
      (rate
        ? "第 " +
          p.i +
          " 局 · " +
          pct(p.value) +
          " · " +
          p.wins +
          "胜 " +
          p.losses +
          "负 " +
          p.draws +
          "平 · 窗口从 " +
          date(p.start) +
          " · " +
          scope() +
          (p.gap ? " · 可能非连续" : "")
        : num(p.value) + " " + cfg.unit + (p.tier ? " · " + p.tier : ""));
    const openPoint = (p) => {
      if (rate)
        go({
          view: "battles",
          period: "all",
          since: p.start,
          until: p.t,
          eligible: "1",
          result: "",
          noted: "",
        });
      else modal("快照详情", caption(e(pointInfo(p))));
    };
    disposers.push(
      chart(node, {
        points: cfg.series,
        kind: cfg.kind,
        unit: cfg.unit,
        axis: rate ? axis : "time",
        empty: cfg.empty,
        formatDate: (t) => date(t, true),
        explain: pointInfo,
        openPoint,
        inspect: () =>
          modal(
            rate ? "滚动胜率数据表" : "历史快照",
            caption("图示观测点 · " + scope()) +
              table(
                ["观测时间", "观测值", "窗口 / 段位"],
                cfg.series.map((p) => [
                  date(p.t),
                  rate ? pct(p.value) : num(p.value),
                  rate
                    ? link(p.wins + "胜 " + p.losses + "负 " + p.draws + "平", {
                        view: "battles",
                        period: "all",
                        since: p.start,
                        until: p.t,
                        eligible: "1",
                        result: "",
                        noted: "",
                      })
                    : e(p.tier || "—"),
                ]),
              ) +
              exportLink(rate ? "rolling" : "snapshots", "导出全部观测点 CSV"),
          ),
      }),
    );
  });
}
function render() {
  disposers.forEach((f) => f());
  disposers = [];
  charts = [];
  $("title").textContent = titles[view];
  document.title = titles[view] + " · Brawl Journal";
  $("nav").innerHTML = Object.entries(views)
    .filter(([v]) => v !== "health")
    .map(
      ([v, label]) =>
        '<a data-go href="' +
        e(
          url({
            view: v,
            page: "",
            result: "",
            noted: "",
            since: "",
            until: "",
            eligible: "",
          }),
        ) +
        '" ' +
        (view === v ? 'aria-current="page"' : "") +
        ">" +
        label +
        "</a>",
    )
    .join("");
  $("account").innerHTML =
    '<span class="avatar">' +
    e((D.profile.name || "J").slice(0, 1)) +
    "</span><b>" +
    e(D.profile.name || "个人档案") +
    "</b> " +
    e(D.tag);
  $("sync").textContent = "同步于 " + date(D.status.battle_at, true);
  $("filters").innerHTML = view === "health" ? "" : filters();
  const stale =
    !D.status.battle_at ||
    Date.now() - Date.parse(D.status.battle_at) > 15 * 60000;
  const err = D.status.latest?.battle_error || D.status.latest?.profile_error;
  const message =
    err ||
    (stale
      ? "最近同步已超过 15 分钟，可查看数据健康和采集状态。"
      : D.health.gaps.length
        ? "近期日志出现无重叠批次，部分窗口可能跨越采集缺口。"
        : "");
  $("message").hidden = !message;
  $("message").textContent = message;
  $("content").innerHTML =
    '<div class="grid">' +
    {
      overview,
      trends,
      heroes,
      maps: mapsView,
      battles,
      practice,
      health: healthView,
    }[view]() +
    "</div>";
  $("content").setAttribute("aria-busy", "false");
  if ($("advanced")) $("advanced").setAttribute("aria-expanded",String(advanced));
  bindCharts();
}
function errorState(err) {
  $("message").hidden = false;
  $("message").textContent = err.message + "。可点击刷新重试。";
  $("content").setAttribute("aria-busy", "false");
}
async function load() {
  read();
  const serial = ++requestId;
  request?.abort();
  request = new AbortController();
  $("content").setAttribute("aria-busy", "true");
  try {
    const res = await requestData("/api/journal" + url(), { signal: request.signal });
    if (!res.ok) throw Error("读取失败，请检查筛选日期和本机服务");
    const val = await res.json();
    if (serial !== requestId) return;
    D = val;
    render();
  } catch (err) {
    if (err.name !== "AbortError") errorState(err);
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
    heroscope: () => (heroScope = el.value),
    herosort: () => (sortHero = el.value),
    mapsort: () => (mapSort = el.value),
    minn: () => (minN = +el.value),
  };
  if (handlers[el.id]) {
    handlers[el.id]();
    render();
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
  if (el.classList.contains("match")) return detail(el.dataset.id);
  if (el.classList.contains("goal")) return goalEditor(+el.dataset.id);
  if (el.classList.contains("pin")) {
    const id = el.dataset.id;
    pins.has(id) ? pins.delete(id) : pins.add(id);
    localStorage.setItem("journal-pins", JSON.stringify([...pins]));
    render();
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
      case "axis":
        axis = v;
        break;
      case "heatType":
        heatType = v;
        break;
      case "activity":
        activity = v;
        break;
      case "cadence":
        cadence = v;
        break;
    }
    render();
    return;
  }
  switch (el.id) {
    case "advanced":
      advanced = !advanced;
      $("more").hidden = !advanced;
      el.setAttribute("aria-expanded",String(advanced));
      break;
    case "clear":
      go({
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
    case "newGoal":
      goalEditor();
      break;
    case "close":
      $("drawer").close();
      break;
    case "refresh":
      load();
      break;
    case "health":
    case "footerHealth":
      go({ view: "health" });
      break;
    case "settings":
      modal(
        "外观和时区",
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
          field("IANA 时区", "tz", q.tz) +
          '<button class="btn primary">应用</button><span id="themeErr"></span></div></form>',
      );
      $("appearance").onsubmit = (event) => {
        event.preventDefault();
        const settings = Object.fromEntries(new FormData(event.target));
        try {
          new Intl.DateTimeFormat("zh-CN", { timeZone: settings.tz });
        } catch {
          $("themeErr").textContent = "请输入有效时区";
          return;
        }
        theme = settings.theme;
        localStorage.setItem("journal-theme", theme);
        localStorage.setItem("journal-zone", settings.tz);
        applyTheme();
        go({ tz: settings.tz });
      };
      break;
  }
});
$("settings").innerHTML = icon("settings");
$("refresh").innerHTML = icon("refresh");
$("health").innerHTML = icon("health");
window.addEventListener("popstate", load);
load();
setInterval(() => {
  if (
    !document.hidden &&
    !$("drawer").open &&
    !document.activeElement?.matches("input,textarea,select")
  )
    load();
}, 60000);
