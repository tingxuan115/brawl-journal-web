import { esc as e, num, pct, signed, objectiveName } from "./charts.js?v=491fc3ecd7ba31cc";
import { choiceField } from "./choices.js?v=491fc3ecd7ba31cc";

export const roleNames = {
  "Damage Dealer": "火力手",
  Assassin: "突袭者",
  Marksman: "射手",
  Controller: "控场",
  Tank: "坦克",
  Support: "辅助",
  Artillery: "投弹手",
};

// Reuse the filtered hero sample. Win rates use eligible games, not an
// average of hero percentages. Missing trophy changes stay unknown.
export function roleProfiles(rows, roles) {
  const groups = new Map(Object.keys(roleNames).map(key => [key, {
    key, games: 0, w: 0, n: 0, change: null, heroes: new Map(), metrics: {},
  }]));
  let total = 0;
  for (const row of rows) {
    if (!row.brawler || !row.games) continue;
    total += row.games;
    const group = groups.get(roles[row.brawler]);
    if (!group) continue;
    const id = String(row.brawler);
    const member = group.heroes.get(id) || { id, games: 0, w: 0, n: 0 };
    for (const item of [group, member]) {
      item.games += row.games;
      item.w += row.w;
      item.n += row.n;
    }
    group.heroes.set(id, member);
    if (Number.isFinite(row.trophy_change))
      group.change = (group.change ?? 0) + row.trophy_change;
    for (const key of ["damage_dealt","kills","deaths","damage_taken","healing"]) {
      const value = row[key], n = row[key + "_n"];
      if (!Number.isFinite(value) || !(n > 0)) continue;
      const metric = group.metrics[key] ??= { total: 0, n: 0 };
      metric.total += value;
      metric.n += n;
    }
  }
  return [...groups.values()].map(group => {
    const members = [...group.heroes.values()].sort((a,b) => b.games-a.games || a.id.localeCompare(b.id));
    for (const metric of Object.values(group.metrics)) metric.mean = metric.total / metric.n;
    return {
      key: group.key, games: group.games, w: group.w, n: group.n, change: group.change,
      count: members.length, main: members[0], metrics: group.metrics,
      share: total ? group.games * 100 / total : null,
      rate: group.n ? group.w * 100 / group.n : null,
    };
  }).sort((a,b) => b.games-a.games || b.n-a.n);
}
const labels = {
  kills: "击杀",
  deaths: "阵亡",
  damage_dealt: "输出伤害",
  damage_taken: "承受伤害",
  healing: "治疗",
};
const compact = (value) =>
  value == null
    ? "—"
    : Math.abs(value) >= 10000
      ? num2(value / 10000) + " 万"
      : num(value);
const num2 = (value) =>
  new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value);
const small = (value) => (value == null ? "—" : num2(value));
const perMinute = value => Number.isFinite(value)
  ? value.toLocaleString("zh-CN", {minimumFractionDigits:2, maximumFractionDigits:2}) : "—";

function changeTone(field, delta) {
  if (!Number.isFinite(delta) || Math.abs(delta) < 0.05) return "";
  const improves = field === "deaths" ? delta < 0 : delta > 0;
  return improves ? "improved" : "declined";
}
function priorities(role) {
  return role === "Support"
    ? ["healing", "damage_dealt", "damage_taken"]
    : role === "Tank"
      ? ["damage_taken", "damage_dealt", "healing"]
      : ["damage_dealt", "damage_taken", "healing"];
}
export function combatSummary(combat, unit, role, modeName) {
  const { sample } = combat;
  if (!sample.measured)
    return '<section class="panel full"><h2>战斗表现</h2><p class="quiet-empty">所选范围暂无个人战后统计。</p></section>';
  const pair = (key) =>
    "<div><small>" +
    labels[key] +
    "</small><strong>" +
    (unit === "per_minute" ? perMinute : small)(sample.metrics[key][unit]) +
    "</strong></div>";
  const kd = sample.kd == null ? "—" : num2(sample.kd);
  const countLabel =
    sample.measured +
    " 场有战斗记录" +
    (sample.measured !== sample.games ? " / 共 " + sample.games + " 场" : "");
  const obj = combat.objectives.length
    ? '<div class="objectives"><h3>模式目标</h3>' +
      combat.objectives
        .map(
          (o) =>
            '<div class="combat-row"><span>' +
            e(modeName(o.mode)) +
            " · " +
            objectiveName(o.metric) +
            "<small>场均 · " +
            o.n +
            " 场" +
            "</small></span><b>" +
            small(o.average) +
            "</b></div>",
        )
        .join("") +
      "</div>"
    : "";
  return (
    '<section class="panel full combat-card"><div class="cardhead"><h2>战斗表现</h2><div class="seg" id="combatUnit">' +
    [
      ["mean", "场均"],
      ["per_minute", "每分钟"],
    ]
      .map(
        ([k, l]) =>
          '<button data-value="' +
          k +
          '" class="' +
          (unit === k ? "on" : "") +
          '" aria-pressed="' +
          (unit === k) +
          '">' +
          l +
          "</button>",
      )
      .join("") +
    "</div></div>" +
    '<p class="caption">' +
    e(countLabel) +
    '</p><div class="combat-pair">' +
    pair("kills") +
    pair("deaths") +
    '<div class="kd"><small>K/D</small><strong>' +
    kd +
    "</strong><small>" +
    (sample.paired && !sample.paired_deaths
      ? "0 阵亡"
      : sample.paired !== sample.measured
        ? sample.paired + " 场"
        : "") +
    "</small></div></div>" +
    '<div class="combat-metrics">' +
    priorities(role)
      .map(
        (k) =>
          '<div class="combat-row"><span>' +
          labels[k] +
          "</span><strong>" +
          compact(sample.metrics[k][unit]) +
          "</strong></div>",
      )
      .join("") +
    "</div>" +
    obj +
    "</section>"
  );
}
function spark(values) {
  if (!values.length) return '<span class="spark-empty">—</span>';
  const min = Math.min(...values),
    max = Math.max(...values),
    points = values.map((v, i) => [
      3 + (76 * i) / (values.length - 1),
      max === min ? 14 : 24 - ((v - min) / (max - min)) * 20,
    ]);
  return (
    '<svg class="spark" viewBox="0 0 82 28" role="img" aria-label="由早到晚，每五场一个观测值：' +
    e(values.map(small).join("、")) +
    '"><polyline points="' +
    points.map((p) => p.join(",")).join(" ") +
    '"/></svg>'
  );
}
function historySection(c, role, link) {
  if (!c.history)
    return (
      '<p class="history-progress">已记录 <b>' +
      c.available +
      "</b> / 40 场</p>"
    );
  const h = c.history,
    keys = ["kills", "deaths", role === "Support" ? "healing" : "damage_dealt"];
  return (
    '<div class="compare-head"><span>最近 20 场 / 此前 20 场</span></div>' +
    keys
      .map((k) => {
        const m = h.metrics[k],
          tone = changeTone(k, m.delta),
          format = k === "kills" || k === "deaths" ? small : compact,
          complete = m.before_n === 20 && m.after_n === 20;
        const tag = m.points.length ? "button" : "div",
          action = m.points.length
            ? ' type="button" data-history-field="' + k + '"'
            : "";
        return (
          "<" +
          tag +
          ' class="history-metric" data-change="' + tone + '"' +
          action +
          "><span><b>" +
          (k === "kills" || k === "deaths" ? "场均" : "每分钟") +
          labels[k] +
          "</b><small>" +
          format(m.after) +
          " / " +
          format(m.before) +
          "</small></span>" +
          spark(m.points) +
          "<span>" + (tone ? '<span class="sr-only">' + (tone === "improved" ? "改善 " : "回落 ") + '</span>' : "") +
          (m.delta != null
            ? signed(m.delta) + "%"
            : complete
              ? "基准为 0"
              : "有效 " + m.after_n + " / " + m.before_n + " 场") +
          "</span></" +
          tag +
          ">"
        );
      })
      .join("") +
    '<div class="combat-links">' +
    link("最近 20 场 ›", {
      view: "battles",
      mode: c.mode,
      period: "all",
      since: h.recent[0],
      until: h.recent[1],
      result: "",
      eligible: "",
      noted: "",
    }) +
    link("此前 20 场 ›", {
      view: "battles",
      mode: c.mode,
      period: "all",
      since: h.prior[0],
      until: h.prior[1],
      result: "",
      eligible: "",
      noted: "",
    }) +
    "</div>"
  );
}
function winLoss(c, role, link) {
  const w = c.wins,
    l = c.losses;
  const links =
    '<div class="combat-links">' +
    (w.games
      ? link("回看 " + w.games + " 场胜局 ›", {
          view: "battles",
          mode: c.mode,
          result: "victory",
          eligible: "1",
          noted: "",
          since: "",
          until: "",
        })
      : "") +
    (l.games
      ? link("回看 " + l.games + " 场败局 ›", {
          view: "battles",
          mode: c.mode,
          result: "defeat",
          eligible: "1",
          noted: "",
          since: "",
          until: "",
        })
      : "") +
    "</div>";
  if (!w.games || !l.games)
    return (
      '<p class="caption">这段时间记录了 ' +
      w.games +
      " 胜、" +
      l.games +
      " 负</p>" +
      links
    );
  const keys = [
    "kills",
    "deaths",
    "damage_dealt",
    role === "Tank" ? "damage_taken" : "healing",
  ];
  const bars = keys
    .map((k) => {
      const perTime = k !== "kills" && k !== "deaths",
        u = perTime ? "per_minute" : "mean",
        n = perTime ? "timed_n" : "n";
      const a = w.metrics[k],
        b = l.metrics[k],
        v = a[u],
        z = b[u],
        scale = Math.max(v || 0, z || 0);
      if (v == null && z == null) return "";
      const metric = (perTime ? "每分钟" : "场均") + labels[k],
        fmt = perTime ? compact : small;
      const incomplete = a[n] !== w.games || b[n] !== l.games;
      return (
        '<div class="duel-row"><div><b>' +
        fmt(v) +
        "</b><span>" +
        metric +
        "</span><b>" +
        fmt(z) +
        '</b></div><div class="duel-track" aria-hidden="true"><span><i style="width:' +
        (scale && v != null ? (100 * v) / scale : 0) +
        '%"></i></span><span><i style="width:' +
        (scale && z != null ? (100 * z) / scale : 0) +
        '%"></i></span></div>' +
        (incomplete
          ? "<small>胜局 " +
            a[n] +
            " 场，败局 " +
            b[n] +
            " 场</small>"
          : "") +
        "</div>"
      );
    })
    .join("");
  const deadW = w.metrics.deaths,
    deadL = l.metrics.deaths;
  const clue =
    deadW.n >= 3 && deadL.n >= 3 && Math.abs(deadL.mean - deadW.mean) >= 0.5
      ? '<p class="combat-clue">败局场均阵亡 ' +
        small(deadL.mean) +
        " 次，胜局 " +
        small(deadW.mean) +
        " 次</p>"
      : "";
  return (
    '<div class="duel-legend"><b>胜局 · ' +
    w.games +
    " 场</b><b>败局 · " +
    l.games +
    " 场</b></div>" +
    bars +
    clue +
    links
  );
}
export function comparisonsCard(c, role, modeName, link, lockedMode) {
  if (!c.mode) return "";
  const scope =
    lockedMode || c.modes.length < 2
      ? '<span class="compare-mode">' + e(modeName(c.mode)) + "</span>"
      : choiceField(
          "对比模式",
          c.modes.map((k) => [k, modeName(k)]),
          c.mode,
          { filter: "compare_mode", compact: true },
        );
  return (
    '<section class="panel full combat-compare"><div class="cardhead"><h2>同模式对照</h2>' +
    scope +
    "</div><h3>表现变化</h3>" +
    historySection(c, role, link) +
    '<div class="combat-division"><h3>胜负局对比</h3>' +
    winLoss(c, role, link) +
    "</div></section>"
  );
}
export function historyDetail(c, field, date) {
  const m = c.history?.metrics[field];
  if (!m?.points.length) return "";
  const label =
    (field === "kills" || field === "deaths" ? "场均" : "每分钟") +
    labels[field];
  return (
    '<div class="history-plot" data-change="' + changeTone(field,m.delta) + '">' +
    spark(m.points) +
    '</div><div class="scroll"><table><thead><tr><th>区段</th><th>记录时间</th><th>' +
    e(label) +
    "</th></tr></thead><tbody>" +
    c.history.bins
      .map(
        ([start, end], i) =>
          "<tr><td>" +
          (i < 4 ? "此前" : "最近") +
          " · " +
          ((i % 4) + 1) +
          "</td><td>" +
          e(date(start, true)) +
          " – " +
          e(date(end, true)) +
          "</td><td>" +
          num2(m.points[i]) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
export function exactCombat(sample) {
  return (
    '<details class="exact-stats"><summary>战斗数据明细</summary><div class="scroll"><table><thead><tr><th>项目</th><th>合计</th><th>场均</th><th>场数</th><th>每分钟</th></tr></thead><tbody>' +
    Object.entries(sample.metrics)
      .map(
        ([k, m]) =>
          "<tr><td>" +
          labels[k] +
          "</td><td>" +
          num(m.total) +
          "</td><td>" +
          (m.mean == null ? "—" : num2(m.mean)) +
          "</td><td>" +
          m.n +
          "</td><td>" +
          (k === "kills" || k === "deaths" ? perMinute(m.per_minute) : small(m.per_minute)) +
          "</td></tr>",
      )
      .join("") +
    '</tbody></table></div></details>'
  );
}
