import { esc as e, num, pct, signed } from "./charts.js?v=1766f67b64dd2121";
import { choiceField } from "./choices.js?v=1766f67b64dd2121";

export const roleNames = {
  Assassin: "刺客",
  Tank: "坦克",
  Support: "辅助",
  Marksman: "射手",
  "Damage Dealer": "输出",
  Controller: "控制",
  Artillery: "投掷",
};
const labels = {
  kills: "击杀",
  deaths: "阵亡",
  damage_dealt: "输出伤害",
  damage_taken: "承受伤害",
  healing: "治疗",
};
const objectiveNames = {
  gemsHeld: "持有宝石",
  hotZoneTime: "占区时间",
  goalsScored: "进球",
  damageToSafe: "金库伤害",
};
const compact = (value) =>
  value == null
    ? "—"
    : Math.abs(value) >= 10000
      ? num2(value / 10000) + " 万"
      : num(value);
const num2 = (value) =>
  new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value);
const small = (value) => (value == null ? "—" : num(value));
function priorities(role) {
  return role === "Support"
    ? ["healing", "damage_dealt", "damage_taken"]
    : role === "Tank"
      ? ["damage_taken", "damage_dealt", "healing"]
      : ["damage_dealt", "damage_taken", "healing"];
}
function unitName(unit) {
  return unit === "per_minute" ? "每分钟" : "场均";
}
export function combatSummary(combat, unit, role, modeName) {
  const { sample } = combat;
  if (!sample.measured)
    return '<section class="panel full"><h2>战斗表现</h2><p class="quiet-empty">所选范围暂无个人战后统计。</p></section>';
  const perTime = unit === "per_minute",
    count = perTime ? "timed_n" : "n",
    un = unitName(unit);
  const pair = (key) =>
    "<div><small>" +
    labels[key] +
    "</small><strong>" +
    small(sample.metrics[key][unit]) +
    "</strong></div>";
  const kd = sample.kd == null ? "—" : num2(sample.kd);
  const countLabel =
    sample.measured +
    " 场有战斗记录" +
    (sample.measured !== sample.games ? " / 共 " + sample.games + " 场" : "");
  const coverage = Object.entries(sample.metrics)
    .filter(([, m]) => m[count] !== sample.measured)
    .map(([k, m]) => labels[k] + " " + m[count] + " 场");
  const obj = combat.objectives.length
    ? '<div class="objectives"><h3>模式目标</h3>' +
      combat.objectives
        .map(
          (o) =>
            '<div class="combat-row"><span>' +
            e(modeName(o.mode)) +
            " · " +
            e(objectiveNames[o.metric] || o.metric) +
            "<small>场均 · " +
            o.n +
            " 场" +
            (o.metric === "hotZoneTime" ? " · 官方记录值" : "") +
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
      ? "共同样本 0 阵亡"
      : sample.paired !== sample.measured
        ? sample.paired + " 场共同样本"
        : "击杀 / 阵亡") +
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
    (coverage.length
      ? '<p class="caption">' +
        un +
        "可用记录 · " +
        e(coverage.join("、")) +
        "</p>"
      : "") +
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
      "</b> 场，同条件再积累 " +
      Math.max(0, 40 - c.available) +
      " 场，可比较最近 20 场与此前 20 场。</p>"
    );
  const h = c.history,
    keys = ["kills", "deaths", role === "Support" ? "healing" : "damage_dealt"];
  return (
    '<div class="compare-head"><span>最近 20 场 / 此前 20 场</span><small>每个趋势点含 5 场</small></div>' +
    keys
      .map((k) => {
        const m = h.metrics[k],
          format = k === "kills" || k === "deaths" ? small : compact,
          complete = m.before_n === 20 && m.after_n === 20;
        const tag = m.points.length ? "button" : "div",
          action = m.points.length
            ? ' type="button" data-history-field="' + k + '"'
            : "";
        return (
          "<" +
          tag +
          ' class="history-metric"' +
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
          "<span>" +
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
      " 负，双方都有样本后显示对照。</p>" +
      links
    );
  const keys = [
    "kills",
    "deaths",
    "damage_dealt",
    role === "Tank" ? "damage_taken" : "healing",
  ];
  let shared = 0;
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
      if (v != null && z != null) shared++;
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
          ? "<small>有效记录：胜局 " +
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
      ? "败局场均阵亡 " +
        small(deadL.mean) +
        " 次，胜局 " +
        small(deadW.mean) +
        " 次。各选一场，复看进场时机和撤退选择。"
      : "可各选一场，观察相近阵容下的存活和目标处理。";
  return (
    '<div class="duel-legend"><b>胜局 · ' +
    w.games +
    " 场</b><b>败局 · " +
    l.games +
    " 场</b></div>" +
    bars +
    '<p class="combat-clue">' +
    (shared ? clue : "部分字段缺少可对照的记录。") +
    "</p>" +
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
    '<p class="caption">' +
    e(label) +
    " · 连续两个独立的 20 场样本，每 5 场一个观测值。</p>" +
    '<div class="history-plot">' +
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
    '<details class="exact-stats"><summary>累计数据与覆盖场数</summary><div class="scroll"><table><thead><tr><th>项目</th><th>合计</th><th>场均</th><th>有效场数</th><th>每分钟</th><th>计时场数</th></tr></thead><tbody>' +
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
          (m.per_minute == null ? "—" : num2(m.per_minute)) +
          "</td><td>" +
          m.timed_n +
          "</td></tr>",
      )
      .join("") +
    '</tbody></table></div><p class="caption">每分钟采用有效总量除以相同场次的总分钟数。K/D 使用同时记录击杀与阵亡的 ' +
    sample.paired +
    " 场。</p></details>"
  );
}
