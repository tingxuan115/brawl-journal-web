export const pages = {
  overview: "概览",
  analysis: "分析",
  trends: "胜率趋势",
  heroes: "英雄表现",
  maps: "地图与模式",
  matchups: "阵容分析",
  state: "竞技状态",
  battles: "日志",
  practice: "训练计划",
  profile: "我的",
};
export function section(view) {
  if (
    ["analysis", "trends", "heroes", "maps", "matchups", "state"].includes(view)
  )
    return "analysis";
  return view === "practice" ? "battles" : view;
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
  "since",
  "until",
  "eligible",
  "session",
  "context",
  "session_page",
  "page",
];
export function cleanRoute(values) {
  const q = { ...values };
  q.view = Object.hasOwn(pages, q.view) ? q.view : "overview";
  if (["overview", "analysis", "profile"].includes(q.view)) {
    for (const k of Object.keys(q))
      if (!["view", "period", "tz"].includes(k)) delete q[k];
    if (q.view === "profile") delete q.period;
    else if (!["7", "30", "90", "all"].includes(q.period)) delete q.period;
  } else {
    if (q.view !== "trends") delete q.metric;
    if (q.view !== "battles")
      for (const k of [
        "session",
        "session_page",
        "context",
        "until",
        "since",
        "noted",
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
export function href(values) {
  return "?" + new URLSearchParams(cleanRoute(values));
}
export function drill(current, updates) {
  const target = updates.view || current.view;
  const cross = section(target) !== section(current.view);
  const base = cross
    ? { period: current.period, queue: current.queue, tz: current.tz }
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
    if (localKeys.some((k) => k !== "page" && next[k])) next.context = "1";
  }
  return href(next);
}
