export const journalZone = "Asia/Shanghai";
export const pages = {
  overview: "概览",
  analysis: "分析",
  trends: "胜率趋势",
  heroes: "英雄表现",
  maps: "地图与模式",
  matchups: "阵容分析",
  team: "团队贡献",
  state: "竞技状态",
  battles: "日志",
  profile: "我的",
};
export const queueNames = { trophy: "奖杯对局", league: "排位对局" };
export function normalizeQueue(value) {
  const keys = Object.keys(queueNames);
  const requested = value.split(",").map(k => k === "other" ? "trophy" : k);
  const selected = keys.filter(k => requested.includes(k));
  return requested.includes("all") || !selected.length || selected.length === keys.length
    ? "all" : selected.join(",");
}
export function queueLabel(value) {
  return value === "all" ? "全部对局" : value.split(",").map(k => queueNames[k]).join("、");
}
export function section(view) {
  if (
    [
      "analysis",
      "trends",
      "heroes",
      "maps",
      "matchups",
      "team",
      "state",
    ].includes(view)
  )
    return "analysis";
  return view;
}
export const localKeys = [
  "mode",
  "map",
  "brawler",
  "enemies",
  "allies",
  "power",
  "lineup",
  "result",
  "noted",
  "favorite",
  "since",
  "until",
  "eligible",
  "archive",
  "session",
  "context",
  "session_page",
  "team_case",
  "page",
];
export function activitySpan(q) {
  return q.view === "state" && ["30", "90"].includes(q.period) ? Number(q.period) : 0;
}
export function isHeroGallery(q) {
  return q.view === "heroes" && !q.brawler;
}
export function cleanRoute(values) {
  const q = { ...values };
  if ("tz" in q) q.tz = journalZone;
  if (!["24h","168h"].includes(q.period)) delete q.asof;
  if (q.view === "practice" || q.view === "insights") q.view = "analysis";
  q.view = Object.hasOwn(pages, q.view) ? q.view : "overview";
  if (isHeroGallery(q) || ["overview", "analysis", "profile"].includes(q.view)) {
    for (const k of Object.keys(q))
      if (!["view", "period", "tz"].includes(k)) delete q[k];
    // Overview and the hero gallery always open on full history, also from old links.
    if (q.view !== "analysis" || !["7", "30", "90", "all"].includes(q.period)) delete q.period;
  } else {
    if (q.queue) q.queue = normalizeQueue(q.queue);
    if (q.view !== "battles" || !["only", "exclude"].includes(q.archive)) delete q.archive;
    if (q.view !== "trends" || !["cups", "winrate", "elo"].includes(q.metric)) delete q.metric;
    if (q.view !== "team") {
      delete q.team_window;
      delete q.team_result;
    } else {
      if (!["100","all"].includes(q.team_window)) delete q.team_window;
      if (!["victory","defeat","all"].includes(q.team_result)) delete q.team_result;
    }
    if (q.view !== "heroes" || !q.brawler) delete q.compare_mode;
    if (q.view !== "battles")
      for (const k of [
        "session",
        "session_page",
        "team_case",
        "context",
        "until",
        "since",
        "noted",
        "favorite",
        "eligible",
        "result",
      ])
        delete q[k];
  }
  return Object.fromEntries(
    Object.entries(q).filter(
      ([, v]) => v !== null && v !== undefined && String(v) !== "",
    ),
  );
}
// Period, queue, sort, page and other filters update the current screen in place.
export function screenKey(search) {
  const q = cleanRoute(Object.fromEntries(new URLSearchParams(search)));
  if (q.view === "trends") return "trends/" + (q.metric || "winrate");
  if (q.view === "heroes") return "heroes/" + (q.brawler || "collection");
  if (q.view === "battles") {
    const page = (q.session ? q.page : q.session_page) || "1";
    return "battles/" + (q.session || "journal") + "/" + page;
  }
  return q.view;
}

export function href(values) {
  return "?" + new URLSearchParams(cleanRoute(values));
}
export function drill(current, updates) {
  const target = updates.view || current.view;
  const cross = section(target) !== section(current.view);
  const base = cross
    ? { period: current.period, asof: current.asof, queue: current.queue, tz: current.tz }
    : current;
  const next = {
    ...base,
    page: "",
    session_page: "",
    ...updates,
    view: target,
  };
  if (target === "battles" && cross) {
    for (const k of [
      "brawler",
      "mode",
      "map",
      "power",
      "enemies",
      "allies",
      "lineup",
    ]) {
      if (!(k in updates) && current[k]) next[k] = current[k];
    }
    if (localKeys.some((k) => k !== "page" && next[k])) {
      next.context = "1";
      // The personal library explicitly includes notes on archive-only games.
      if (!next.eligible && !next.session && !("archive" in updates)) next.archive = "exclude";
    }
  }
  return href(next);
}
