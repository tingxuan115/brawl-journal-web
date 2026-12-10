import { esc as e, num, pct } from "./charts.js?v=ed62bb593b11012b";
import { choiceField } from "./choices.js?v=ed62bb593b11012b";

const rankNames = { 1: "第一", 2: "第二", 3: "第三", tie: "并列" };
const seriesNames = {
  win: "胜率",
  star: "明星率",
  first_loss: "败局队内第一率",
  first: "队内第一率",
};
const caseNames = {
  star: "我获得乱斗明星",
  all: "3v3 团队对局",
  loss: "团队败局",
  win: "团队胜局",
  "first-loss": "败局队内第一",
  "star-loss": "败局乱斗明星",
  first: "队内第一",
  scored: "六人可评分",
  "scored-loss": "可评分败局",
  "star-known": "明星归属明确",
  calibrated: "可核对明星归属",
};
export function caseName(key) {
  if (key?.startsWith("rank-"))
    return "队内" + (rankNames[key.slice(5)] || "排名");
  if (key?.startsWith("loss-rank-"))
    return "败局队内" + (rankNames[key.slice(10)] || "排名");
  if (key?.startsWith("streak-"))
    return "此前 " + (key.endsWith("5") ? "5+" : key.at(-1)) + " 连胜";
  return caseNames[key] || "团队对局";
}
function fraction(f) {
  return num(f.hit) + " / " + num(f.n) + " 场";
}
function amount(v) {
  return v != null && v >= 10000 ? num(v / 10000) + " 万" : num(v);
}
function rankText(r) {
  return r == null ? "—" : "第 " + num(r) + " 名";
}
function rankDistribution(s) {
  return (
    '<div class="rank-dist"><div class="rank-strip">' +
    Object.keys(rankNames)
      .map((k, i) =>
        s.ranks[k]
          ? '<i class="r' + i + '" style="flex:' + s.ranks[k] + '"></i>'
          : "",
      )
      .join("") +
    "</div><span>" +
    Object.entries(rankNames)
      .filter(([k]) => k !== "tie" || s.ranks[k])
      .map(([k, v]) => v + " " + s.ranks[k] + " 场")
      .join(" · ") +
    "</span></div>"
  );
}
function modelInfo(t) {
  return (
    '<details class="model-note"><summary>估算口径与校验</summary><p>参考 PL Prodigy 社区模型。基础分为输出伤害 + 10,000 × 击杀 − 2,000 × 阵亡。队友治疗仅在六人都有单独字段时计入。六人使用同一口径，缺少任一基础字段时整场跳过排名。队内第一率只计单独第一，并列另列。全场平均名次使用并列平均位次。</p>' +
    "<p>宝石争霸按最终持有数估算，每颗加 5,000 分，拾取和掉落过程未知。热区把 hotZoneTime 按秒解读，每单位加 200 分并按千取整。足球进球 × 30,000，金库伤害 × 5。六人缺少同一模式字段时仅使用基础项。总治疗含自疗，不能代替队友治疗，承伤单独展示。</p>" +
    "<p>估算全场单独第一与官方明星吻合 " +
    fraction(t.calibration) +
    "（" +
    pct(t.calibration.rate) +
    "）。分母是既有六人评分、又可定位明星的比赛，并列首位不算命中。</p>" +
    '<p><a href="https://powerleagueprodigy.com/blog/how-to-get-star-player-brawl-stars" target="_blank" rel="noopener noreferrer">社区模型原文 ↗</a>　<a href="https://support.supercell.com/brawl-stars/en/articles/star-player-2.html" target="_blank" rel="noopener noreferrer">官方明星说明 ↗</a></p></details>'
  );
}
function trioRows(t) {
  const labels = {
    kills: "击杀",
    deaths: "阵亡",
    damageDealt: "输出",
    damageTaken: "承伤",
    healing: "治疗",
  };
  return (
    '<div class="trio-table" role="table" aria-label="所选对局场均比较"><div class="trio-head" role="row">' +
    ["场均", "我", "队友人均", "对手人均"]
      .map((v) => '<span role="columnheader">' + v + "</span>")
      .join("") +
    "</div>" +
    Object.entries(labels)
      .map(([key, label]) => {
        const g = t.groups[key],
          top = Math.max(0, ...g.means.map((v) => v ?? 0));
        return (
          '<div class="trio-line" role="row"><span role="rowheader">' +
          label +
          (g.n !== t.games ? "<small>" + g.n + " 场</small>" : "") +
          "</span>" +
          g.means
            .map(
              (v, i) =>
                '<span role="cell"><b>' +
                amount(v) +
                '</b><i class="trio-bar b' +
                i +
                '" style="width:' +
                (top && v != null ? (100 * v) / top : 0) +
                '%"></i></span>',
            )
            .join("") +
          "</div>"
        );
      })
      .join("") +
    "</div>"
  );
}
export function teamPage(
  t,
  { panel, link, mode, date, plot, metric, window, outcome, period },
) {
  outcome = outcome || "all";
  const group = { all: "全部对局", victory: "胜局", defeat: "败局" }[outcome],
    selectedResult = outcome === "all" ? "" : outcome;
  const selector = choiceField(
    "统计范围",
    [
      ["100", "最近 100 场"],
      ["all", period === "全部历史" ? "全部历史对局" : period + "全部对局"],
    ],
    window || "100",
    { filter: "team_window", compact: true },
  );
  const switcher =
    '<div class="team-controls"><div class="seg" id="teamResult">' +
    Object.entries({ all: "全部", victory: "胜局", defeat: "败局" })
      .map(
        ([v, name]) =>
          '<button data-value="' +
          v +
          '" class="' +
          (outcome === v ? "on" : "") +
          '" aria-pressed="' +
          (outcome === v) +
          '">' +
          name +
          "</button>",
      )
      .join("") +
    "</div>" +
    selector +
    "</div>";
  if (!t?.games)
    return panel(
      "团队贡献",
      switcher +
        '<p class="quiet-empty">当前筛选下暂无可分析的 3v3 ' +
        (selectedResult ? group : "比赛") +
        "。</p>",
    );
  const s = t.all,
    l = t.losses,
    w = t.wins;
  const jump = (label, team_case, extra = {}) =>
    link(
      e(label),
      {
        view: "battles",
        since: t.start,
        until: t.end,
        team_case,
        eligible: "1",
        result: selectedResult,
        noted: "",
        session: "",
        ...extra,
      },
      "textbtn",
    );
  const ordered = Object.entries(s.ranks).sort((a, b) => b[1] - a[1]);
  const frequent =
    ordered[0][1] > 0 && ordered[0][1] > ordered[1][1]
      ? '<p class="team-verdict">' +
        (outcome === "defeat"
          ? "在败方三人中"
          : outcome === "victory"
            ? "在胜方三人中"
            : "在自己的队伍中") +
        "，你最常" +
        (ordered[0][0] === "tie"
          ? "与队友并列"
          : "排" + rankNames[ordered[0][0]]) +
        "。</p>"
      : "";
  const top = panel(
    "我的队内位置",
    switcher +
      '<p class="team-period">' +
      e(date(t.start, true)) +
      " — " +
      e(date(t.end, true)) +
      " · " +
      t.games +
      " 场 3v3 · " +
      group +
      "</p>" +
      '<div class="team-kpis"><div><small>队内单独第一率 · 估算</small><strong>' +
      pct(s.first.rate) +
      "</strong>" +
      jump(fraction(s.first) + " ›", "first") +
      "</div><div><small>官方乱斗明星率</small><strong>" +
      pct(s.star.rate) +
      "</strong>" +
      jump(fraction(s.star) + " · 查看比赛 ›", "star") +
      "</div></div>" +
      frequent +
      '<div class="rank-list">' +
      Object.entries(rankNames)
        .filter(([k]) => k !== "tie" || s.ranks.tie)
        .map(([k, v]) => jump(v + " · " + s.ranks[k] + " 场", "rank-" + k))
        .join("") +
      "</div>" +
      '<p class="caption">队内名次按同场三人的估算分排列，可评分 ' +
      s.first.n +
      " / " +
      t.games +
      " 场。点选名次可看对应比赛。</p>" +
      modelInfo(t),
    "full team-main",
  );
  const comparisons = panel(
    group + "场均表现",
    trioRows(t) +
      '<p class="caption">按场比较你、另外两位队友人均及三位对手人均。每行独立刻度。</p>' +
      '<div class="share-line"><span>队内输出占比 <b>' +
      pct(t.shares.damageDealt.mean) +
      "</b> · " +
      t.shares.damageDealt.n +
      " 场</span><span>击杀占比 <b>" +
      pct(t.shares.kills.mean) +
      "</b> · " +
      t.shares.kills.n +
      " 场</span></div>" +
      t.objectives
        .map(
          (o) =>
            '<p class="caption">' +
            e(mode(o.mode)) +
            " · " +
            e(
              {
                hotZoneTime: "占区记录",
                gemsHeld: "最终持有宝石",
                goalsScored: "进球",
              }[o.kind] || o.kind,
            ) +
            "占比 " +
            pct(o.mean) +
            "（" +
            o.n +
            " 场）</p>",
        )
        .join("") +
      jump("复盘这 " + t.games + " 场 ›", "all"),
    "half",
  );
  const splits = (
    outcome === "all"
      ? [
          [w, "胜局"],
          [l, "败局"],
        ]
      : [[s, group]]
  )
    .map(
      ([g, label]) =>
        "<h3>" +
        label +
        " · " +
        g.first.n +
        " 场可评分</h3>" +
        rankDistribution(g) +
        '<p class="caption">乱斗明星 ' +
        fraction(g.star) +
        " · " +
        pct(g.star.rate) +
        "</p>",
    )
    .join("");
  const ranks = panel(
    outcome === "all" ? "胜负局排名对照" : "排名明细",
    splits +
      '<div class="team-fact"><span>平均全场名次</span><b>' +
      rankText(s.mean_place) +
      " / 6</b></div>" +
      (outcome === "all"
        ? '<div class="team-fact"><span>队内第一时的胜率</span><b>' +
          pct(t.conversion.rate) +
          "</b></div>" +
          jump(
            "查看队内第一的比赛 · " +
              t.conversion.hit +
              " 胜 / " +
              t.conversion.n +
              " 场 ›",
            "first",
          )
        : "") +
      "<details><summary>看看模式目标对排名的影响</summary>" +
      t.modes
        .map(
          (m) =>
            "<h3>" +
            e(mode(m.mode)) +
            "</h3>" +
            rankDistribution(m.stats) +
            (m.adjusted
              ? '<p class="caption">有 ' +
                m.adjusted +
                " 场计入模式项，与只用基础项相比，" +
                m.changed +
                " 场你的队内名次发生变化。</p>"
              : '<p class="caption">本组使用基础项估算。</p>'),
        )
        .join("") +
      "</details>",
    "half",
  );
  const metrics =
    outcome === "all" ? ["win", "star", "first_loss"] : ["star", "first"];
  if (!metrics.includes(metric))
    metric = outcome === "all" ? "first_loss" : "first";
  const points = t.rolling[metric] || [],
    last = points.at(-1);
  const history = panel(
    "百局趋势",
    '<div class="toolbar">' +
      choiceField(
        "趋势指标",
        metrics.map((k) => [k, seriesNames[k]]),
        metric,
        { id: "teamTrend", compact: true },
      ) +
      "</div>" +
      (last
        ? '<div class="timeline-reading"><strong data-reading>' +
          num(last.value) +
          '</strong><span>%</span></div><p class="caption" data-chart-sub>' +
          last.hit +
          " / " +
          last.n +
          " 场</p>" +
          plot(
            points.map((p) => ({
              ...p,
              team_case: {
                win: "all",
                star: "star-known",
                first_loss: "scored-loss",
                first: "scored",
              }[metric],
              team_result: selectedResult,
            })),
            "winrate",
            "%",
            "",
            { big: true },
          )
        : '<p class="quiet-empty">' +
          (t.historical < 100
            ? "已记录 " + t.historical + " / 100 场合格的" + group + "。"
            : "当前日期范围暂无分母有效的完整窗口。") +
          "</p>") +
      '<p class="caption">每点取此前最近 100 场（含本场）相同条件的比赛。明星率使用可判断明星的场数，败局队内第一率使用窗口中可评分的败局数。</p>',
    "half",
  );
  const streaks = panel(
    outcome === "all" ? "连胜之后的下一局" : "这些" + group + "之前的连胜",
    '<p class="caption">按开局前该队列已记录的 3v3 连胜分组。此前状态未知 ' +
      t.unknown_streak +
      " 场。</p>" +
      '<div class="streak-table"><div><b>此前连胜</b><b>' +
      (outcome === "all" ? "下一局胜率" : "场数") +
      "</b><b>队友 / 对手等级</b></div>" +
      t.streaks
        .map(
          (g) =>
            "<div><span>" +
            (g.win.n
              ? jump(
                  (g.streak === 5 ? "5+" : g.streak) + " 连胜 ›",
                  "streak-" + g.streak,
                )
              : g.streak + (g.streak === 5 ? "+" : "") + " 连胜") +
            "</span><span>" +
            (outcome === "all"
              ? pct(g.win.rate) +
                "<small>" +
                g.win.hit +
                " 胜 / " +
                g.win.n +
                " 场</small>"
              : g.win.n + " 场") +
            "</span><span>" +
            num(g.power.means[1]) +
            " / " +
            num(g.power.means[2]) +
            "<small>" +
            g.power.n +
            " 场有等级</small></span></div>",
        )
        .join("") +
      "</div>" +
      "<details><summary>赛前可观测参照</summary><p>同场五人在开局前、同队列同模式各有至少 10 场本库记录时，才比较队友和对手的此前胜率。</p>" +
      (t.streaks.some((g) => g.prior_n)
        ? t.streaks
            .filter((g) => g.prior_n)
            .map(
              (g) =>
                "<p>" +
                g.streak +
                " 连胜 · 队友 " +
                pct(g.prior[0]) +
                " / 对手 " +
                pct(g.prior[1]) +
                "（" +
                g.prior_n +
                " 场）</p>",
            )
            .join("")
        : "<p>目前各组的赛前记录不足。</p>") +
      '<p class="caption">等级是出战英雄等级。这里只观察与你同场的比赛，隐藏 MMR、候选池和完整组队信息未知，赛后差异无法识别匹配意图。</p></details>',
    "half",
  );
  return (
    top +
    comparisons +
    ranks +
    history +
    '<details class="full extra-analysis streak-disclosure"><summary>查看连胜前后的匹配记录</summary>' +
    streaks +
    "</details>"
  );
}
export function matchRanking(players, heroName) {
  if (!players?.length) return "";
  const mine = players.find((p) => p.side === "我");
  if (!mine) return "";
  return (
    '<details class="match-estimate"><summary>社区模型估算 · 我在队内' +
    (mine.team_tie ? "并列" : "") +
    "第 " +
    mine.team_rank +
    ' 名</summary><p class="caption">基础项为输出 + 击杀加分 − 阵亡扣分。' +
    e(
      {
        gemsHeld: "本局按最终持有宝石 × 5,000 加分。",
        hotZoneTime: "本局占区记录按秒估算，每单位加 200 分并按千取整。",
        safeDamage: "本局金库伤害 × 5。",
        goalsScored: "本局进球 × 30,000。",
        base: "本局仅计可核对的战斗项。",
      }[mine.model] || "",
    ) +
    (mine.model === "gemsHeld"
      ? "你最终持有 " + num(mine.objective_value) + " 颗。"
      : "") +
    (mine.has_teammate_heal
      ? "已计入单列队友治疗。"
      : "本局缺少单列队友治疗，此项未计入。") +
    "官方明星标在对应英雄旁。</p>" +
    '<div class="estimate-table"><div><b>全场</b><b>英雄</b><b>队内</b><b>估算分</b></div>' +
    players
      .map(
        (p) =>
          '<div class="' +
          (p.side === "我" ? "is-me" : "") +
          '"><span>' +
          (p.tied ? "并列 " : "") +
          p.rank +
          "</span><span>" +
          e(heroName(p.brawler)) +
          "<small>" +
          p.side +
          (p.star ? " · 官方明星" : "") +
          "</small></span><span>" +
          (p.team_tie ? "并列 " : "") +
          p.team_rank +
          "</span><b>" +
          num(p.score) +
          "</b></div>",
      )
      .join("") +
    "</div></details>"
  );
}
