// This small entry runs before app.js, so direct links and in-app navigation
// use the same layout even when the analysis modules are still downloading.
import { cleanRoute, activitySpan, isHeroGallery, pages, section, journalZone, href } from "./routes.js?v=2c42b1b4b756711e";

const titles = { ...pages, overview:"战绩概览", analysis:"战绩分析", battles:"对局日志", profile:"生涯档案" };
export function pageTitle(q) {
  if (q.view === "trends") return {cups:"奖杯趋势", elo:"排位趋势"}[q.metric] || "胜率趋势";
  if (q.view === "battles" && q.session) return "这次游戏";
  return titles[q.view];
}
export function showPeriodRange(q) {
  return q.view!=="profile" && !!q.period && q.period!=="all" && !activitySpan(q);
}
export function periodLabel(period = "all") {
  return {all:"全部历史", season:"本赛季", custom:"自选日期", "24h":"过去 24 小时",
    "168h":"过去 168 小时"}[period] || "近" + period + "天";
}
export const beijingDateLabel = new Intl.DateTimeFormat("zh-CN", {
  month:"long", day:"numeric", weekday:"long", timeZone:journalZone,
});

// Only fixed UI labels and shapes go in the placeholders. No sample stats,
// user-provided HTML, artificial delay, interactive controls or image requests.
const repeat = (n, build) => Array.from({length:n}, (_, i) => build(i)).join("");
const line = (w, h = 12) => `<i class="sk-ink" style="width:${typeof w === "number" ? w+"px" : w};height:${h}px"></i>`;
const face = size => `<i class="sk-ink sk-face" style="width:${size}px"></i>`;
const pair = (a, b) => `<div class="sk-stack">${line(a,15)}${line(b,10)}</div>`;
const split = (a, b) => `<div class="sk-split">${a}${b}</div>`;
const controls = (n, width) => `<div class="sk-controls" style="--control-span:${width}">${line("62%").repeat(n)}</div>`;
const heading = title => `<div class="cardhead"><h2>${title}</h2></div>`;
const panel = (title, body, cls="half") => `<section class="panel ${cls}">${heading(title)}${body}</section>`;
const stats = (n, labels = []) => `<div class="sk-stats" style="--slots:${n}">${repeat(n, i =>
  `<div class="sk-stack">${labels[i] ? `<small>${labels[i]}</small>` : line("64%",10)}${line("78%",20)}</div>`)}</div>`;
const rows = (n, size = 0) => repeat(n, i =>
  `<div class="sk-row">${size ? face(size) : ""}${pair([86,70,96,63,78][i%5], [134,112,122,143,96][i%5])}${line(46,14)}</div>`);
const graph = '<div class="sk-graph">' + line("100%",1).repeat(5) + '</div>';
const strip = '<div class="sk-strip">' + line("100%",14).repeat(3) + '</div>';
const cover = (title,body) => `<section class="sk-cover">${heading(title)}${body}</section>`;

function overview() {
  const metrics = ["总奖杯","今日对战"].map(label =>
    `<div class="sk-stack"><small>${label}</small>${line("88%",29)}${line("60%",11)}</div>`).join("");
  return `<section class="full home-current scoreboard sk-dark">
    <div class="home-heading"><h2>当前状态</h2>${line(48)}</div>
    <span class="cover-brawler sk-cover-art">${line(63,16)}</span>
    <div class="growth-pair sk-growth">${metrics}</div>
  </section>
  <section class="full home-history">
    <h2 class="history-title">近期表现</h2>
    <div class="history-panels">
      ${cover("近 100 局胜率",split(line("26%",39),line("40%"))+graph+split(line(71),line(74))+strip)}
      <div class="sk-aside">
        ${cover("最近一次游戏",split(line(94),line(64))+rows(1,40)+strip+split(line("74%",44),face(34)))}
        ${cover("近 7 天赛果",stats(3))}
      </div>
    </div>
  </section>
  <section class="full sk-pick">
    <div class="daily-heading"><h2>推荐英雄</h2>${line(76)}</div>
    <div class="sk-split"><div class="sk-stack">${line(81,23)}${line(117)}${line(66)}${line(88)}</div>${face(98)}</div>
  </section>`;
}

function analysis(q) {
  const tile = (name, extra="") => `<div class="hub-tile ${extra}"><b>${name}</b>
    ${line("57%",29)}${line("100%",21)}${line("70%",10)}</div>`;
  const block = (name, body) => `<section class="analysis-section full">
    <div class="analysis-heading"><h2>${name}</h2>${name==="竞技趋势" && !showPeriodRange(q) ? "" : line(68)}</div>
    <div class="analysis-tiles">${body}</div></section>`;
  return block("竞技趋势",
    `<div class="hub-tile hub-wide metric-state"><b>竞技状态</b>${stats(2)}${graph}</div>` +
    tile("奖杯趋势","metric-cups hub-wide sk-dark") + tile("胜率趋势") + tile("排位趋势")) +
    block("游戏理解",["英雄表现","地图与模式","阵容分析","团队贡献"].map(t=>tile(t)).join(""));
}

function team(q) {
  const group = {victory:"胜局",defeat:"败局"}[q.team_result] || "全部对局";
  const ranks = ["第一","第二","第三","并列"].map(label =>
    `<div class="sk-stack"><small>${label}</small>${line(43,14)}</div>`).join("");
  const summary = `<div class="team-controls">${controls(3,"48%")}<div class="sk-select">${line(78)}</div></div>
    <div class="team-period">${line(156)}${line(116)}</div>
    <div class="team-kpis">${["估算队内第一率","乱斗明星率"].map(label =>
      `<div class="sk-stack"><small>${label}</small>${line(98,31)}${line(70)}</div>`).join("")}</div>
    <div class="team-verdict">${line(149,15)}</div>
    <div class="rank-list">${ranks}</div>`;
  const compare = `<div class="sk-table">
    ${["场均","我","队友人均","对手人均"].map(label=>`<small>${label}</small>`).join("")}
    ${["击杀","阵亡","输出","承伤","治疗"].map(label=>
      `<span>${label}</span>`+line("65%").repeat(3)).join("")}
    </div>${pair("86%","63%")}${pair("67%","74%")}${pair("71%","57%")}`;
  return panel("我的队内位置",summary,"full team-main") +
    panel(group+"场均表现",compare,"half sk-compare") +
    panel(group==="全部对局" ? "胜负局排名对照" : "排名明细",rows(5)) +
    panel("百局趋势",controls(2,"192px")+graph);
}

function trends(q) {
  const timeline = ["cups","elo"].includes(q.metric);
  const name = timeline ? (q.metric==="elo" ? "排位积分" : "总奖杯") : "胜率";
  const reading = split(line(timeline?123:81,36),timeline ? "" : pair(72,60));
  const footer = q.metric==="cups" ? `<div class="sk-audit">${pair(122,188)}${rows(2)}</div>`
    : timeline ? "" : `<div class="sk-setting">${line(118)}</div>`;
  return panel(name,`<div class="sk-stack">${reading}${line(130)}</div>
    ${graph}${split(line(101),line(83))}${footer}`,"full timeline-card sk-trend" + (timeline ? " sk-timeline" : ""));
}

function state(q) {
  const head = title => split('<h2>'+title+'</h2>', controls(2,"106px"));
  const daily = activitySpan(q);
  return '<section class="panel half sk-activity">' + head("对局量与杯变") +
    (daily ? line("100%",42) : line(123)) + line(90,16) + graph + line(94,16) + graph + line(116) + '</section>' +
    '<section class="panel half sk-activity">' + head("活跃时间") + line("72%") +
    '<div class="sk-hours">'+line("100%",25).repeat(7)+'</div></section>' +
    panel("对局表现",stats(4),"full");
}

function heroes(q) {
  if (q.brawler) {
    const head = `<section class="panel full fighter-head">
      <div class="sk-row">${face(64)}${pair(87,115)}${line(48)}</div>
      ${stats(3,["胜率","当前奖杯","期间使用占比"])}
      <div class="sk-fold">${line(136,14)}</div></section>`;
    return head + panel("战斗表现",line(94)+stats(3,["击杀","阵亡","K/D"])+rows(5),"full sk-combat");
  }
  const cards = repeat(3, () => `<div class="deck-item"><div class="deck-card">
    <div class="deck-poster sk-ink"></div><div class="deck-copy sk-dark">${line("48%",19)}${line("21%",11)}</div>
    <div class="deck-stats">${repeat(6,()=>pair("50%","64%"))}</div></div></div>`);
  return `<section class="full panel hero-collection">
      <div class="toolbar hero-toolbar">${line("100%",44)}${line("100%",44)}</div>
      <div class="role-section"><div class="role-switch">${line(52,13).repeat(8)}</div></div>
      <div class="hero-stack"><div class="hero-lane"><div class="hero-gallery">${cards}</div></div>
      <span class="deck-index">${line(46,9)}</span></div>
    </section>`;
}

function matchups() {
  const list = rows(5,46)+line(103);
  return `<div class="full matchup-order">${line("100%",44)}${controls(2,"199px")}</div>`+
    panel("面对这些英雄时",list,"half sk-matchups")+
    panel("和这些英雄做队友时",list,"half sk-matchups")+
    panel("共同出战的阵容",rows(5),"full");
}

function maps() {
  return panel("模式表现",`<div class="mode-list">${rows(10,32)}</div>`,"full sk-modes")+
    panel("地图表现",split(line("60%",44),line("36%",44)) + `<div class="map-gallery">${rows(8,40)}</div>`,"full");
}

function battles(q) {
  const preview = `<div class="sk-log-summary">${face(52)}${pair(113,91)}${pair(55,66)}</div>`;
  const ribbon = strip + split(line(100),line(75));
  if (q.session) return `<section class="full panel session-card sk-session">${line(114,20)}
    ${split(line(148),line(87))}${split(line(110),line(53,18))}${ribbon}
    ${line("100%",49)}${rows(9)}</section>`;
  const archive = !q.archive && !q.eligible && !q.team_case && !q.since;
  const extra = hasContext(q) || q.brawler || q.since || q.until || q.archive;
  return `<section class="full journal-section">
    <div class="log-tools">${line(109,13)}${archive ? `<div class="archive-info">${line(181)}</div>` : ""}
      <div class="log-actions">${line(54)}${line(54)}</div></div>
    ${extra ? `<div class="context-strip">${line("60%")}</div>` : ""}
    <div class="session-day">${line(50,13)}</div>
    <section class="session-card">${preview}${q.archive==="only"?"":line(94)+ribbon}${rows(3)}${line(109)}</section>
    ${repeat(2,()=>`<section class="session-card">${preview}</section>`)}
    </section>`;
}

function profile() {
  return `<section class="panel full career">
    <div class="career-name sk-dark">${face(52)}${pair(96,83)}</div>
    <div class="statgrid">${["历史最高杯","历史最高排位","3v3 累计胜场","累计威望等级"].map(label=>
      `<div class="sk-stack"><small>${label}</small>${line("65%",19)}</div>`).join("")}</div>
    </section>
    <section class="full personal-records"><h2 class="history-title">个人纪录</h2>
      <div class="record-grid">${repeat(4,()=>`<div class="record-link sk-stack">${line("67%")}${line("52%",21)}${line("80%",10)}</div>`)}</div>
    </section>` + panel("生涯里程碑",rows(4,24))+panel("英雄收藏",stats(4));
}

export function matchSkeleton(match) {
  const players = /5v5/i.test(match?.mode) ? 5 : /2v2/i.test(match?.mode) ? 2 : 3;
  const solo = Boolean(match?.placement);
  const fields = line("64%",11).repeat(solo ? 2 : 4);
  const squad = `<section class="arena-team">
    <div class="arena-row arena-head">${line(42,14)}${fields}</div>
    ${repeat(solo ? 10 : players,()=>`<div class="arena-row sk-lineup">
      <div class="arena-player"><i class="sk-ink sk-face"></i>${line("52%",15)}</div>${fields}
    </div>`)}</section>`;
  return `<span class="sr-only" role="status">正在读取单场复盘</span>
    <div class="sk-review arena-board" aria-hidden="true" inert>
      <div class="arena-summary${solo ? " placement" : ""}">
        <i class="arena-map sk-ink"></i><div class="match-outcome">${line(90,25)}</div>
        <div class="arena-tools">${line(34,34).repeat(2)}</div>
        <div class="arena-place">${line(120,16)}</div><div class="arena-when">${line(158)}</div>
        ${solo ? "" : `<div class="arena-cups">${line("85%",16).repeat(2)}</div>`}
      </div><div class="arena-roster${solo ? " ratings-only" : " has-kd"}">${squad.repeat(solo ? 1 : 2)}</div>
    </div>`;
}

const layouts = {overview, analysis, trends, state, heroes, maps, matchups, team, battles, profile};
const byId = id => document.getElementById(id);
const currentRoute = () => cleanRoute(Object.fromEntries(new URLSearchParams(location.search)));
const hasContext = q => (q.queue && q.queue !== "all") ||
  ["mode","map","power","enemies","allies","lineup","favorite","noted","result","team_case","eligible"].some(key=>q[key]);

function loadingFilters(q) {
  if (isHeroGallery(q) || ["overview","analysis","profile","battles"].includes(q.view)) return "";
  const timeOnly = q.view==="trends" && ["cups","elo"].includes(q.metric);
  const context = !timeOnly && (hasContext(q) || (q.view!=="heroes" && q.brawler));
  return `<div aria-hidden="true" inert>
    <div class="browse-tools">${controls(4,"230px")}${timeOnly ? "" : line(72,14)}</div>
    ${context ? `<div class="context-strip">${line("54%")}</div>` : ""}
  </div>`;
}

let lastPath;
export function showSkeleton(q) {
  const content = byId("content");
  document.body.dataset.phase = "loading";
  content.setAttribute("aria-busy","true");
  byId("switchStatus").textContent = "正在加载" + pageTitle(q);
  // The app can remove obsolete query parameters during startup without
  // changing the layout already on screen.
  const path = href(currentRoute());
  if (lastPath === path && content.firstElementChild?.classList.contains("sk-layout")) return;
  lastPath = path;
  byId("filters").innerHTML = loadingFilters(q);
  const grid = document.createElement("div");
  grid.className = "grid sk-layout";
  grid.dataset.skeleton = q.view === "heroes" && q.brawler ? "hero" :
    q.view === "battles" && q.session ? "session" : q.view;
  grid.setAttribute("inert","");
  grid.setAttribute("aria-hidden","true");
  grid.innerHTML = layouts[q.view](q);
  content.replaceChildren(grid);
}

function firstPaint() {
  const q = currentRoute();
  const tab = section(q.view);
  const detail = tab !== q.view || Boolean(q.session);
  try {
    const theme = localStorage.getItem("journal-theme");
    document.documentElement.dataset.dark = String(theme==="dark" ||
      (theme==="system" && matchMedia("(prefers-color-scheme: dark)").matches));
  } catch { /* Storage is optional. */ }
  document.body.dataset.view = q.view;
  document.body.dataset.depth = detail ? "detail" : "root";
  byId("title").textContent = pageTitle(q);
  for (const item of document.querySelectorAll("header a[data-go]")) {
    const view = new URL(item.href).searchParams.get("view");
    item.href = href({view, tz:journalZone});
    if (item.closest("nav") && view === tab) item.setAttribute("aria-current","page");
    else item.removeAttribute("aria-current");
  }
  const back = byId("backSection");
  back.hidden = !detail;
  if (detail) {
    back.href = href({view:tab,tz:journalZone});
    back.textContent = "‹ " + pages[tab];
  }
  byId("account").hidden = q.view !== "overview";
  if (q.view === "overview") byId("account").textContent = beijingDateLabel.format(new Date());
  byId("rangeCoverage").hidden = !showPeriodRange(q);
  if (showPeriodRange(q)) byId("rangeCoverage").textContent = periodLabel(q.period);
  byId("subnav").innerHTML = q.view === "trends" ? controls(3,"100%") : "";
  showSkeleton(q);
}

// The header is usable before the rest of the application has downloaded.
// Route those taps in this document too, including Back during startup.
let navigate;
function followLink(event) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
      event.shiftKey || event.altKey) return;
  const link = event.target.closest?.("a[data-go]");
  if (!link || link.target || link.hasAttribute("download") ||
      link.origin !== location.origin || link.pathname !== location.pathname) return;
  event.preventDefault();
  if (navigate) return navigate(link.href, link.dataset.tab, link.id === "backSection");
  if (link.search !== location.search) {
    history.pushState({}, "", link.search);
    firstPaint();
  }
  window.scrollTo(0, 0);
}

export function bindNavigation(handler) {
  navigate = handler;
  window.removeEventListener("popstate", firstPaint);
}

if (typeof document !== "undefined") {
  // Claim ordinary tab taps on the persistent bar before any icon or child
  // handler can stop bubbling and let the browser follow the document URL.
  byId("nav")?.addEventListener("click", followLink, true);
  document.addEventListener("click", followLink);
  if (document.body.dataset.phase === "loading") {
    window.addEventListener("popstate", firstPaint);
    firstPaint();
  }
}
