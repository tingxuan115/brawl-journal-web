import { ribbon, installTrails, groupsFor, openComparison, reviewSequence, reviewPosition, installReview, battleBoard, bindBoard } from "./replay.js?v=2c42b1b4b756711e";
import { shareDialog, shareModel } from "./souvenir.js?v=2c42b1b4b756711e";
import { teamPage, matchRanking, caseName } from "./team.js?v=2c42b1b4b756711e";
import { heroCards, mountHeroCards } from "./hero-cards.js?v=2c42b1b4b756711e";
import { dailyCard, lineupRanks, recentTopics, updateStamp, collectionWarning } from "./daily.js?v=2c42b1b4b756711e";
import { mapLabel, mapImage } from "./map-names.js?v=2c42b1b4b756711e";
import { requestData, deviceNotes, isStale, currentOverview } from "./transport.js?v=2c42b1b4b756711e";
import { esc as e, num, pct, signed, cupChange, battleCupChange, icon, chart, periodBars, shortDay, dailyWindow, dailyHistory, bindDailyHistory, recentActivity, activityBars, table } from "./charts.js?v=2c42b1b4b756711e";
import {
  combatSummary,
  comparisonsCard,
  exactCombat,
  historyDetail,
  roleNames,
  roleProfiles,
} from "./combat.js?v=2c42b1b4b756711e";
import { choiceField, dateField, confirmRemoval, installTooltips } from "./choices.js?v=2c42b1b4b756711e";
import { bindNavigation, showSkeleton, matchSkeleton, pageTitle, periodLabel, showPeriodRange, beijingDateLabel } from "./skeleton.js?v=2c42b1b4b756711e";
import {
  pages as views,
  journalZone,
  section,
  cleanRoute,
  activitySpan,
  isHeroGallery,
  screenKey,
  drill,
  href,
  localKeys,
  queueNames,
  queueLabel,
  normalizeQueue,
} from "./routes.js?v=2c42b1b4b756711e";
const $ = (id) => document.getElementById(id);
const dismissTooltip = installTooltips();
const tabs = [
  ["overview", "概览", "home"],
  ["analysis", "分析", "analysis"],
  ["battles", "日志", "book"],
  ["profile", "我的", "person"],
];
const mainRoutes = new Map();
// Tab resumes are local to this document. A link to a specific match or
// report must always open the URL it names, independent of these bookmarks.
const tabPages = new Map();
const position = new Map();
// Keep six exact queries in memory. An older edition can serve as a preview,
// never as the final answer after a newer edition has arrived.
const recentQueries = new Map();
let dataRevision = "", dataTag;
function rememberQuery(key, data) {
  const revision = JSON.stringify([data.tag, data.published, data.status.battle_at, data.status.profile_at]);
  if (data.tag !== dataTag) recentQueries.clear();
  dataTag = data.tag;
  dataRevision = revision;
  recentQueries.delete(key);
  recentQueries.set(key, {data, revision, time:Date.now(), day:beijingDay.format(new Date())});
  if (recentQueries.size > 6) recentQueries.delete(recentQueries.keys().next().value);
}
function positionKey(search) {
  const values = cleanRoute(Object.fromEntries(new URLSearchParams(search)));
  const params = new URLSearchParams({
    ...{
      queue: "all",
      window: "100",
      period: "all",
    },
    ...values,
    tz: journalZone,
  });
  params.sort();
  return params.toString();
}
// A route can change without changing the underlying query. Local controls
// (including all six team views) share the data for the exact same filters.
function journalQuery() {
  const source = {analysis:"overview", matchups:"maps", state:"trends"}[view] || view;
  const params = new URLSearchParams({...q, view:source});
  if (deviceNotes && view === "matchups") params.set("matchups","1");
  params.delete("metric");
  params.delete("context");
  if (view === "team") {
    params.delete("team_window");
    params.delete("team_result");
    params.set("team_views", "1");
  }
  params.sort();
  return params.toString();
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
let teamTrend = "first_loss";
let paintedRoute = "",
  loadedQuery = "",
  contentSignature = "",
  failedTarget = "";
const chartObservers = new Map(),
  chartInputs = new WeakMap(),
  cardSignatures = new WeakMap();
const media = new Set(JSON.parse($("mediaCatalog")?.textContent || "[]"));
// Support older local servers that still return the unexpanded template.
if (!$("mediaCatalog")) {
  fetch("./media/catalog.json?v=2c42b1b4b756711e")
    .then(r => r.ok ? r.json() : [])
    .then(ids => {
      for (const id of ids) media.add(id);
      if (D && paintedRoute === location.search && !$("drawer").open) render(true);
    })
    .catch(() => {});
}
// Game build 70.648: character InstanceID and its EN/CN localization key.
const brawlerNames = {
  16000000: ["SHELLY", "雪莉"],
  16000001: ["COLT", "柯尔特"],
  16000002: ["BULL", "公牛"],
  16000003: ["BROCK", "布洛克"],
  16000004: ["RICO", "瑞科"],
  16000005: ["SPIKE", "斯派克"],
  16000006: ["BARLEY", "巴利"],
  16000007: ["JESSIE", "杰西"],
  16000008: ["NITA", "妮塔"],
  16000009: ["DYNAMIKE", "爆破麦克"],
  16000010: ["EL PRIMO", "艾尔·普里莫"],
  16000011: ["MORTIS", "莫提斯"],
  16000012: ["CROW", "黑鸦"],
  16000013: ["POCO", "波克"],
  16000014: ["BO", "阿渤"],
  16000015: ["PIPER", "佩佩"],
  16000016: ["PAM", "帕姆"],
  16000017: ["TARA", "塔拉"],
  16000018: ["DARRYL", "达里尔"],
  16000019: ["PENNY", "潘妮"],
  16000020: ["FRANK", "弗兰肯"],
  16000021: ["GENE", "吉恩"],
  16000022: ["TICK", "迪克"],
  16000023: ["LEON", "里昂"],
  16000024: ["ROSA", "罗莎"],
  16000025: ["CARL", "卡尔"],
  16000026: ["BIBI", "比比"],
  16000027: ["8-BIT", "8比特"],
  16000028: ["SANDY", "沙迪"],
  16000029: ["BEA", "贝亚"],
  16000030: ["EMZ", "艾魅"],
  16000031: ["MR. P", "P先生"],
  16000032: ["MAX", "麦克斯"],
  16000034: ["JACKY", "雅琪"],
  16000035: ["GALE", "格尔"],
  16000036: ["NANI", "纳妮"],
  16000037: ["SPROUT", "芽芽"],
  16000038: ["SURGE", "瑟奇"],
  16000039: ["COLETTE", "科莱特"],
  16000040: ["AMBER", "琥珀"],
  16000041: ["LOU", "小罗"],
  16000042: ["BYRON", "拜伦"],
  16000043: ["EDGAR", "艾德加"],
  16000044: ["RUFFS", "拉夫"],
  16000045: ["STU", "斯图"],
  16000046: ["BELLE", "贝尔"],
  16000047: ["SQUEAK", "史魁克"],
  16000048: ["GROM", "格罗姆"],
  16000049: ["BUZZ", "巴兹"],
  16000050: ["GRIFF", "格里夫"],
  16000051: ["ASH", "阿拾"],
  16000052: ["MEG", "梅格"],
  16000053: ["LOLA", "萝拉"],
  16000054: ["FANG", "阿方"],
  16000056: ["EVE", "伊芙"],
  16000057: ["JANET", "珍妮特"],
  16000058: ["BONNIE", "邦妮"],
  16000059: ["OTIS", "奥蒂斯"],
  16000060: ["SAM", "山姆"],
  16000061: ["GUS", "格斯"],
  16000062: ["BUSTER", "巴斯特"],
  16000063: ["CHESTER", "切斯特"],
  16000064: ["GRAY", "戈雷"],
  16000065: ["MANDY", "曼迪"],
  16000066: ["R-T", "阿尔缇"],
  16000067: ["WILLOW", "薇洛"],
  16000068: ["MAISIE", "麦茜"],
  16000069: ["HANK", "汉克"],
  16000070: ["CORDELIUS", "科迪琉斯"],
  16000071: ["DOUG", "道格"],
  16000072: ["PEARL", "珀尔"],
  16000073: ["CHUCK", "查克"],
  16000074: ["CHARLIE", "查莉"],
  16000075: ["MICO", "米科"],
  16000076: ["KIT", "凯特"],
  16000077: ["LARRY & LAWRIE", "拉里和劳里"],
  16000078: ["MELODIE", "麦乐迪"],
  16000079: ["ANGELO", "安吉洛"],
  16000080: ["DRACO", "德拉科"],
  16000081: ["LILY", "莉莉"],
  16000082: ["BERRY", "拜瑞"],
  16000083: ["CLANCY", "克兰西"],
  16000084: ["MOE", "阿萌"],
  16000085: ["KENJI", "健次"],
  16000086: ["SHADE", "谢德"],
  16000087: ["JUJU", "珠珠"],
  16000088: ["BUZZ LIGHTYEAR", "巴斯光年"],
  16000089: ["MEEPLE", "谜宝"],
  16000090: ["OLLIE", "奥利"],
  16000091: ["LUMI", "露米"],
  16000092: ["FINX", "芬克斯"],
  16000093: ["JAE-YONG", "载勇"],
  16000094: ["KAZE", "风姬"],
  16000095: ["ALLI", "鳄梨"],
  16000096: ["TRUNK", "桩"],
  16000097: ["MINA", "蜜娜"],
  16000098: ["ZIGGY", "兹奇"],
  16000099: ["PIERCE", "皮尔斯"],
  16000100: ["GIGI", "琪琪"],
  16000101: ["GLOWY", "格鲁伊"],
  16000102: ["SIRIUS", "西里乌斯"],
  16000103: ["NAJIA", "娜吉亚"],
  16000104: ["DAMIAN", "达米安"],
  16000105: ["STARR NOVA", "丝塔诺娃"],
  16000106: ["BOLT", "博尔特"],
  16000107: ["NORI", "阿宪"],
  16000108: ["WENDY", "温蒂"],
  16000109: ["COSMO", "科斯莫"],
  16000110: ["VINCE", "文斯"],
  16000111: ["THUNDER FROGS", "雷电蛙"],
  16000112: ["REY", "雷伊"],
  16000113: ["RUBY", "露比"],
};
const brawlerNamesByEnglish = new Map(Object.values(brawlerNames));
function heroName(name, id) {
  return (
    brawlerNames[id]?.[1] ||
    brawlerNamesByEnglish.get(String(name || "").trim().toUpperCase()) ||
    (/\p{Script=Han}/u.test(name || "") ? name : "未知英雄")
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
        '"' +
        (/^16\d{6}$/.test(key) ? ' data-portrait="' + key + '"' : "") +
        ' src="./media/' +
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
function modeArt(key, cls) {
  const id = modeId(key);
  const label = e(mode(key));
  if (Number.isInteger(id) && $("mode-" + id))
    return '<svg class="' + cls + '" role="img" aria-label="' + label +
      '"><use width="100%" height="100%" href="#mode-' + id + '"/></svg>';
  if (!gameModes[id])
    return '<span role="img" aria-label="' + label + '" class="' + cls + ' neutral-art">' + icon("pool") + '</span>';
  const extension = deviceNotes || D.mode_ids ? ".svg" : ".webp";
  return '<img class="' + cls + '" data-mode-art="' + id + '" src="./media/mode-' + (48000000 + Number(id)) + extension +
    '" alt="' + label + '" loading="lazy" draggable="false">';
}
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
// Game mode variation IDs, localized client names and battle/event keys.
const gameModes = {
  0: ["宝石争霸", "gemGrab"],
  2: ["金库攻防", "heist"],
  3: ["赏金猎人", "bounty"],
  5: ["乱斗足球", "brawlBall"],
  6: ["单人荒野决斗", "soloShowdown", "showdown"],
  7: ["天选之战", "bigGame"],
  8: ["机甲入侵", "roboRumble"],
  9: ["双人荒野决斗", "duoShowdown"],
  10: ["首领之战", "bossFight"],
  11: ["唤灵之战", "spiritWars", "siege"],
  14: ["围攻首领", "takedown"],
  15: ["孤胆猎人", "loneStar"],
  16: ["夺礼奇兵", "presentPlunder", "cTF"],
  17: ["热区争夺", "hotZone", "kingOfHill"],
  18: ["怪兽大暴走", "superCityRampage", "bossFight_TownCrush"],
  19: ["ProtectKing", "protectKing"],
  20: ["乱斗淘汰赛", "knockout"],
  21: ["礼物之争", "carryTheGift", "holdTheBall"],
  22: ["乱斗篮球", "basketBrawl"],
  23: ["乱斗排球", "volleyBrawl"],
  24: ["车轮擂台赛", "duels", "tagTeam"],
  25: ["积分争夺赛", "wipeout", "deathmatch"],
  26: ["矿车竞速", "payload"],
  27: ["机甲天降", "botDrop", "invasion"],
  28: ["英雄追猎战", "hunters", "deathmatchFFA"],
  29: ["绝地反击战", "lastStand"],
  30: ["绝地反击战", "reachExit"],
  31: ["5对5积分争夺赛", "wipeout5v5", "deathmatch5v5"],
  32: ["5对5乱斗足球", "brawlBall5v5"],
  33: ["5对5宝石争霸", "gemGrab5v5"],
  34: ["夺杯飞逃", "trophyEscape", "extraction"],
  35: ["乱斗淘汰赛5对5", "knockout5v5"],
  36: ["哥斯拉城市大暴走", "godzillaCitySmash", "godzilla_TownCrush"],
  37: ["涂鸦乱斗", "paintBrawl", "paintBall"],
  38: ["三人荒野决斗", "trioShowdown"],
  39: ["全能挑战赛", "drumRoll", "gunGame"],
  40: ["夺魂之战", "soulCollector", "killConfirmed"],
  41: ["清洁行动", "cleaningDuty", "jellyCatch"],
  42: ["迷失域单人荒野决斗", "soloShowdownLimbo", "showdownLimbo"],
  43: ["迷失域乱斗淘汰赛", "knockoutLimbo"],
  44: ["三人荒野决斗", "trioShowdownLimbo"],
  45: ["乱斗冰球", "brawlHockey", "airHockey"],
  46: ["2对2宝石争霸", "gemGrab2v2"],
  47: ["特别派送", "specialDelivery", "payloadSingle"],
  48: ["乱斗竞技场", "brawlArena", "arena"],
  49: ["2对2乱斗足球", "brawlBall2v2"],
  50: ["2对2乱斗淘汰赛", "knockout2v2"],
  51: ["2对2热区争夺", "hotZone2v2", "kingOfHill2v2"],
  52: ["2对2乱斗篮球", "basketBrawl2v2"],
  53: ["2对2乱斗冰球", "brawlHockey2v2", "airHockey2v2"],
  54: ["2对2特别派送", "specialDelivery2v2", "payloadSingle2v2"],
  55: ["跑得快", "tokenRun", "uNO"],
  56: ["寻宝竞赛", "treasureHunt"],
  57: ["乱斗冰球", "airHockey5v5"],
  58: ["直取目标", "vipHunt", "kingHunt"],
  59: ["直取目标", "kingHuntShowdown"],
  60: ["武士出击", "samuraiSmash"],
  61: ["首领之战", "megaBoss"],
  62: ["武士出击", "samuraiSmash5v5"],
  63: ["乱斗躲避球", "dodgebrawl", "dodgeball"],
  64: ["地铁竞速", "subwayRun", "trailRun"],
  65: ["三人宝石争霸", "trioGemGrab", "gemGrab4x3"],
  66: ["三人积分争夺赛", "trioWipeout", "deathmatch4x3"],
  67: ["颠倒世界决斗", "roguelite"],
  68: ["爱心轰炸", "loveBombing", "dodgeball2v2"],
  69: ["双人超级首领", "duoMegaBoss", "megaBoss2P"],
  70: ["宝箱爆破", "safeBlast", "bombHeist"],
  71: ["Swarm", "swarm"],
  72: ["重装荒野决斗", "loadedShowdown"],
  73: ["驱逐魔影", "shadowSmash"],
  74: ["驱逐魔影", "shadowSmash5v5"],
  75: ["超级荒野决斗", "largeShowdown"],
  76: ["超级球星", "superBall", "brawlBallV2"],
  77: ["5人虚空首领", "5PlayerVoidBoss", "megaBoss5P"],
  78: ["双人重装荒野决斗", "loadedDuoShowdown"],
  79: ["超级冰球", "superHockey"],
  80: ["美食大战", "foodFight", "cooking"],
  81: ["机甲守卫", "mechaGuard", "mechaVan"],
  82: ["乱斗厨房", "combatCooking", "coopCooking"],
  83: ["捉迷藏", "hide&Seek", "hunterSurvivor"],
  84: ["20人超级首领多儿", "megaBossDuo(20Player)", "megaBoss20P"],
  85: ["亮灯行动", "searchAndDestroy", "counterlight"],
  86: ["超级双人荒野决斗", "largeShowdownDuo", "megaDuoShowdown"],
  90: ["GemHeist", "gemHeist"],
};
const modeIds = new Map();
for (const [id, [, ...keys]] of Object.entries(gameModes)) {
  for (const key of keys) modeIds.set(key.toLowerCase(), Number(id));
}
function modeId(key, eventId) {
  const id = eventId ?? D?.mode_ids?.[key] ?? modeIds.get(String(key).toLowerCase());
  return id >= 48000000 ? id - 48000000 : id;
}
function mode(key, eventId) {
  const id = modeId(key, eventId);
  if (key === "siege" && id === 11) return "机甲攻坚战";
  return gameModes[id]?.[0] || key || "未知模式";
}
const results = {
  victory: "胜利",
  defeat: "失败",
  draw: "平局",
};
function outcomeKey(battle) {
  if (Number.isInteger(battle.placement) && battle.placement > 0)
    return battle.placement <= 4 ? "victory" : "defeat";
  return battle.result;
}
const labels = {
  mode: "模式",
  map: "地图",
  brawler: "英雄",
  power: "等级",
  enemies: "敌方英雄",
  allies: "友方英雄",
  lineup: "我方组合",
};
const beijingDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: journalZone,
});
let q,
  D,
  view,
  request,
  charts = [],
  heroSearch = "",
  heroRole = "",
  roleSort = "games",
  sortHero = "games",
  mapSort = "games",
  matchupSort = "games",
  heatType = "map",
  activity = "games",
  activityMetric = "cups",
  cadence = "day";
let requestId = 0;
// Blocked storage or a corrupt preference must not prevent the app loading.
function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Keep session preferences. */ }
}
let theme = "light";
try {
  theme = localStorage.getItem("journal-theme") || "light";
} catch { /* Use defaults. */ }
const systemMotion = matchMedia("(prefers-reduced-motion:reduce)");
// Move the selection paint, never the link, its label or the focus target.
document.addEventListener("click", event => {
  if (systemMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const next = event.target.closest("#nav a, .seg button");
  if (!next) return;
  const selected = '[aria-current="page"],[aria-pressed="true"]';
  const old = next.parentElement.querySelector(selected);
  if (!old || old === next) return;
  const dx = old.offsetLeft - next.offsetLeft, dy = old.offsetTop - next.offsetTop;
  const scale = old.offsetWidth / next.offsetWidth;
  requestAnimationFrame(() => {
    if (!next.isConnected || !next.matches(selected) || systemMotion.matches) return;
    next.style.setProperty("--from-tab", `translate(${dx}px,${dy}px) scaleX(${scale})`);
    next.classList.add("slide-signal");
  });
}, true);
for (const type of ["animationend", "animationcancel"]) document.addEventListener(type, ev => {
  if (ev.animationName !== "signal-arrival") return;
  ev.target.classList.remove("slide-signal");
  ev.target.style.removeProperty("--from-tab");
});
if (theme === "system") {
  theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  savePreference("journal-theme", theme);
}
function themeAction() {
  return theme === "dark" ? "切换到浅色" : "切换到深色";
}
function applyTheme() {
  const dark = theme === "dark";
  document.documentElement.dataset.dark = String(dark);
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(document.documentElement).getPropertyValue("--cover").trim();
  const label = themeAction();
  const toggle = $("settings");
  toggle.dataset.tip = label;
  toggle.setAttribute("aria-label", label);
  toggle.innerHTML = icon(dark ? "settings" : "moon") + '<span class="rail-label">' + label + '</span>';
  if ($("appearanceButton")) $("appearanceButton").textContent = label;
}
applyTheme();
window.addEventListener("storage", event => {
  if (event.key === "journal-theme" && ["light", "dark"].includes(event.newValue)) {
    theme = event.newValue;
    applyTheme();
  }
});
function read() {
  const current = Object.fromEntries(new URLSearchParams(location.search));
  const clean = cleanRoute(current);
  if (
    Object.keys(current).some((key) => !(key in clean)) ||
    (current.view && current.view !== clean.view) || current.queue !== clean.queue || current.tz !== clean.tz
  )
    history.replaceState(history.state, "", href(clean));
  view = clean.view;
  q = {
    queue: "all",
    period: "all",
    window: "100",
    ...(view === "team" ? { team_window: "all" } : {}),
    ...clean,
    tz: journalZone,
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
    href({ view: v, period: v === "profile" ? undefined : "all", tz: journalZone })
  );
}
function navigate(target, tab, back = false) {
  const resume = tab && tab !== group() ? tabPages.get(tab) : null;
  const search = resume?.search || new URL(target, location.href).search;
  if ($("drawer").open) $("drawer").close();
  if (positionKey(search) === positionKey(location.search)) {
    if (document.body.dataset.phase === "error") load(false, true);
    else window.scrollTo({top:0,behavior:systemMotion.matches ? "instant" : "smooth"});
    return;
  }
  const different = screenKey(search) !== screenKey(location.search);
  saveGallery();
  rememberDirectory();
  rememberPage();
  const place = resume || (back && position.get(positionKey(search)));
  history.pushState(place?.state || {}, "", search);
  load(false, false, place || (different ? {y:0} : undefined));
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
bindNavigation(navigate);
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
const hero = (id) => heroName(D.names?.[id], id);
const wld = (s) => [s.w, s.l, s.d].map(num).join(" / ");
const delta = (v) => (v == null ? "—" : signed(v) + " 个百分点");
const changeTone = (v) => (v > 0 ? "positive" : v < 0 ? "negative" : "");
const fmtDuration = (s) =>
  s == null ? "—" : Math.floor(s / 60) + "分 " + (s % 60) + "秒";

function shortDuration(seconds) {
  if (seconds == null) return { value: "—", unit: "" };
  return seconds > 0 && seconds < 60
    ? { value: num(seconds), unit: "秒" }
    : { value: num(Math.floor(seconds / 60)), unit: "分钟" };
}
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
let detailId = 0, disposeReview, detailRequest;
function endReview() {
  detailRequest?.abort();
  detailRequest = null;
  disposeReview?.();
  disposeReview = null;
}
$("drawer").addEventListener("close", () => {
  if (!$("drawer").open) {
    ++detailId;
    endReview();
  }
});
function modal(title, body) {
  endReview();
  ++detailId;
  $("dialog-title").textContent = title;
  $("dialog-content").innerHTML = body;
  if (!$("drawer").open) $("drawer").showModal();
  // A closed dialog has no scroll box in WebKit.
  $("dialog-content").scrollTop = 0;
}
function scope() {
  return [
    queueLabel(q.queue),
    q.mode && mode(q.mode),
    mapLabel(q.map, q.mode),
    q.brawler && hero(q.brawler),
    q.period === "custom" ? q.from + " 至 " + q.to : periodName(),
  ]
    .filter(Boolean)
    .join(" · ");
}
function filterSheet() {
  const field = (label, key, items) =>
    choiceField(label, items, q[key] || "", { name: key });
  const heroes = [
    ["", "全部英雄"],
    ...Object.entries(D.names).map(([k, v]) => [k, heroName(v, k)]),
  ];
  modal(
    "筛选",
    '<form id="sheetFilters"><div class="filter-groups">' +
      '<fieldset><legend>时间与队列</legend><div class="formgrid">' +
      field("时间", "period", [
        ...(["24h","168h"].includes(q.period) ? [[q.period,periodName()]] : []),
        ["7", "近一周"],
        ["30", "近一月"],
        ["90", "近三月"],
        ["season", "本赛季"],
        ["all", "全部"],
        ["custom", "自定义"],
      ]) +
      field("队列", "queue", [["all", "全部对局"], ...Object.entries(queueNames)]) +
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
      '</div></div></fieldset>' +
      (view === "battles"
        ? '<fieldset><legend>赛果与记录</legend><div class="formgrid">' +
          field("赛果", "result", [
            ["", "全部赛果"],
            ...Object.entries(results),
          ]) +
          field("笔记", "noted", [
            ["", "所有比赛"],
            ["1", "已写笔记"],
          ]) + '</div></fieldset>'
        : "") +
      '<fieldset><legend>对战环境</legend><div class="formgrid">' +
      field("模式", "mode", [
        ["", "全部模式"],
        ...D.options.mode.map((k) => [k, mode(k)]),
      ]) +
      field("地图", "map", [
        ["", "全部地图"],
        ...D.options.map.map((k) => [k, mapLabel(k, q.mode)]),
      ]) +
      '</div></fieldset><fieldset><legend>英雄与阵容</legend><div class="formgrid">' +
      field("使用英雄", "brawler", heroes) +
      field("出战等级", "power", [
        ["", "全部等级"],
        ...Array.from({ length: 11 }, (_, i) => [i + 1, i + 1]),
      ]) +
      field("敌方英雄", "enemies", heroes) +
      field("友方英雄", "allies", heroes) +
      '</div></fieldset></div><p id="rangeError" role="alert" class="field-error"></p>' +
      '<div class="actions"><button type="button" id="clear" class="btn">重置</button>' +
      '<button class="btn primary">应用筛选</button></div></form>',
  );
  const form = $("sheetFilters"),
    dates = form.querySelector(".range-dates");
  function arrangeFields() {
    dates.hidden = form.elements.period.value !== "custom";
    $("rangeError").textContent = "";
    for (const field of form.querySelectorAll(".choice-field:not(.date-field)")) {
      const text = field.querySelector("[data-choice-text]").textContent;
      const units = [...text].reduce((n,ch)=>n+(ch.charCodeAt(0)>255 ? 1 : .6),0);
      field.classList.toggle("span",units>6 || text.includes("、"));
    }
  }
  arrangeFields();
  form.onchange = arrangeFields;
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const data = new FormData(form);
    const vals = Object.fromEntries(data);
    vals.queue = normalizeQueue(vals.queue);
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
      session_page: "",
      since: "",
      until: "",
      eligible: "",
      lineup: "",
    });
  };
}
function trendSwitch() {
  const current = q.metric || "winrate";
  return '<div class="trend-switch" role="navigation" aria-label="切换趋势">' +
    [["cups", "奖杯", "trophy"], ["winrate", "胜率", "trend"], ["elo", "排位", "ranked"]]
      .map(([key, label, symbol]) =>
        '<a data-go href="' + e(url({ metric: key })) + '"' +
        (key === current ? ' aria-current="page"' : "") + '>' +
        icon(symbol) + label + '</a>'
      ).join("") + '</div>';
}
function filters() {
  if (isHeroGallery(q) || ["overview", "profile", "analysis", "battles"].includes(view)) return "";
  if (view === "trends" && ["cups", "elo"].includes(q.metric))
    return '<div class="browse-tools">' + periodButtons() + "</div>";
  const active = [
    "brawler",
    "map",
    "mode",
    "enemies",
    "allies",
    "power",
    "lineup",
  ].filter((k) => q[k] && (k !== "brawler" || view !== "heroes")).length;
  return (
    '<div class="browse-tools">' +
    periodButtons() +
    '<button id="advanced" class="filter-trigger" aria-label="' +
    e(active ? "筛选 · " + active : queueLabel(q.queue) + "，筛选") + '">' +
    icon("filter") +
    "<span>" +
    e(active ? "筛选 · " + active : queueLabel(q.queue)) +
    "</span></button></div>" +
    filterContext(view !== "heroes")
  );
}
function periodName() {
  return periodLabel(q.period);
}
function coveredDates(dates) {
  if (!dates?.length) return "";
  const [first, last] = dates;
  const short = first.slice(0, 4) === last.slice(0, 4);
  const label = value => (short ? value.slice(5) : value).replaceAll("-", "/");
  return first === last ? label(first) : label(first) + " – " + label(last);
}
function periodButtons() {
  return seg(
    "period",
    { 7: "7 天", 30: "30 天", 90: "90 天", all: "全部" },
    q.period,
  );
}
function updateFilters() {
  setMarkup($("filters"), filters());
  return $("filters");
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
function pointLabel(point, kind, unit) {
  if (kind === "winrate") return "第 " + num(point.i) + " 局";
  return [date(point.t, true), num(point.value) + " " + unit, point.tier]
    .filter(Boolean)
    .join(" · ");
}
function plotHTML(
  series,
  kind,
  unit,
  empty = "",
  { big = false, compact = false } = {},
) {
  if (!series.length) return '<p class="quiet-empty">' + e(empty) + "</p>";
  const index = charts.length;
  // Downsampling retains the original local maxima. Only complete, continuous
  // rolling windows have a reviewable range. Team ratios use different series.
  const peak = kind === "winrate" && series.length > 1 && series[0].wins != null
    ? series.reduce((best, p) => !p.gap && p.start && (!best || p.value > best.value) ? p : best, null)
    : null;
  const marker = peak ? link(
    "峰值 " + num(peak.value) + "% · 第 " + num(peak.i) + " 局 " + '<span aria-hidden="true">›</span>',
    {view:"battles",period:"all",since:peak.start,until:peak.t,eligible:"1",result:"",noted:""},
    "rolling-peak") : "";
  charts.push({ series, kind, unit, empty, compact, peak });
  const readout = compact
    ? ""
    : '<div class="chart-readout"><span class="chart-date" aria-live="polite">' +
      e(pointLabel(series.at(-1), kind, unit)) +
      '</span><button class="chart-action">' +
      (kind === "winrate" ? "查看这些对局" : "查看记录") +
      " ›</button></div>";
  return (
    '<div data-chart="' +
    index +
    '"><div class="plot ' +
    (compact ? "compact-plot" : big ? "mainplot" : "") +
    '"><svg class="trend-plot" role="img"' +
    (compact ? "" : ' tabindex="0"') +
    "></svg>" + marker + "</div>" +
    readout +
    "</div>"
  );
}
function comparisonText(change, size) {
  if (change == null) return "";
  const n = Math.round(change * 10) / 10;
  return n === 0 ? "与前 " + size + " 局持平" :
    "比前 " + size + " 局" + (n > 0 ? "高 " : "低 ") + num(Math.abs(n)) + " 个百分点";
}
function windowChange(point, size) {
  return '<span class="window-change" data-window-change="' + size + '"' +
    (point.delta == null ? " hidden" : "") + '>' +
    comparisonText(point.delta, size) + '</span>';
}
function rollingCaption(size) {
  return '<div class="rolling-caption"><b>历史走势</b><span>每个点统计该局及此前 ' +
    (size - 1) + ' 局</span></div>';
}
function windowResults(w, l, d) {
  return (
    num(w + l + d) +
    " 局 · " +
    w +
    " 胜 · " +
    l +
    " 负" +
    (d ? " · " + d + " 平" : "")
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
        (b) => ["victory", "draw", "defeat"].includes(outcomeKey(b)),
      )
      .slice(0, size)
      .reverse()
      .map((b) => ({ t: b.played_at, result: outcomeKey(b) }));
  const value = last ? last.value : D.summary.rate;
  const unit = value == null ? "" : "%";
  const description = last
    ? windowResults(last.wins, last.losses, last.draws)
    : D.summary.n
      ? windowResults(D.summary.w, D.summary.l, D.summary.d)
      : "暂无赛果";
  const title = last ? "近 " + size + " 局胜率" : periodName() + "胜率";
  const summary =
    '<div class="feature-head"><div class="metric-title">' +
    icon("trend") +
    "<h2>" +
    title +
    '</h2></div><div class="trend-reading"><div class="feature-value"><strong data-reading>' +
    num(value) +
    "</strong><span>" +
    unit +
    "</span></div>" +
    (last ? windowChange(last, size) : "") +
    '</div><p class="feature-sub" data-chart-sub>' +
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
    ? plotHTML(r.points, "winrate", "%", "此日期范围暂无完整趋势", { big: true })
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
    "</div></details>";
  return (
    '<section class="feature-card full">' +
    summary +
    (last && r.points.length ? rollingCaption(size) : "") +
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
function timeline(key, title, kind, unit, current) {
  const pts = D.snap
    .filter((x) => Number.isFinite(x[key]))
    .map((x) => ({
      t: x.t,
      value: x[key],
      season: key === "elo" ? x.season : undefined,
      tier: key === "elo" ? tier(x.tier) : null,
    }));
  const flat = pts.length > 1 && pts.every((p) => p.value === pts[0].value);
  const daily = todayChangeLabel(key, unit);
  const note =
    key === "elo" && D.profile.rankedRankName
      ? daily + " · " + tier(D.profile.rankedRankName)
      : daily;
  const plot = plotHTML(pts, kind, unit, "所选日期范围暂无快照");
  return panel(
    title,
    '<div class="timeline-reading"><strong>' +
      num(current) +
      "</strong><span>" +
      unit +
      '</span></div><p class="caption today-change">' +
      e(note) +
      "</p>" +
      (flat
        ? '<details class="flat-history"><summary>查看 ' +
          pts.length +
          " 条历史记录</summary>" +
          plot +
          "</details>"
        : plot) + (key === "cups" ? cupAudit() : ""),
    "full timeline-card " + key,
    key === "elo" ? "ranked" : "trophy",
  );
}
function cupAudit() {
  const check = D.cup_audit;
  if (!check) return "";
  const difference = check.logged == null ? null : check.account - check.logged;
  return '<div class="cup-audit"><b>同一时段核对</b><small>' +
    e(date(check.start, true)) + " – " + e(date(check.end, true)) +
    '</small><div><span>账号净增 <b>' + cupChange(check.account) +
    '</b></span><span>已知逐局累计 <b>' + cupChange(check.logged) + '</b></span></div>' +
    '<small>有杯变记录 ' + num(check.known) + ' / ' + num(check.games) + ' 场奖杯对局' +
    (difference == null ? "" : difference === 0 ? " · 两项一致" : " · 未对齐 " + cupChange(difference)) +
    '</small><small>今日杯变按北京时间逐局累计，账号曲线按档案采集时间绘制。</small>' +
    (D.health.archive_count ? link("首份快照前 " + num(D.health.archive_count) + " 场仅存档 ›",
      {view:"battles", archive:"only", period:"all", queue:"all", mode:"", map:"", brawler:"",
        enemies:"", allies:"", lineup:"", power:""}, "archive-jump") : "") + "</div>";
}
function recent(rows) {
  if (!rows.length) return blank("当前日期范围没有符合条件的对局");
  const dayLabel = new Intl.DateTimeFormat("zh-CN", {
    timeZone: q.tz, month: "long", day: "numeric", weekday: "short",
  });
  let previousDay;
  return '<div class="battle-list">' + rows.map(b => {
    const day = dayLabel.format(new Date(b.played_at));
    const heading = day === previousDay ? "" : '<h3 class="day-heading">' + e(day) + "</h3>";
    previousDay = day;
    return heading + matchRow(b, true, "hero-recent");
  }).join("") + "</div>";
}
function todayData(metric) {
  const daily = D?.["today_" + metric];
  return daily?.day === beijingDay.format(new Date()) ? daily : null;
}
function todayChangeLabel(metric, unit) {
  const change = todayData(metric)?.change;
  if (unit === "杯") return "今日 " + cupChange(change);
  return Number.isFinite(change)
    ? "今日 " + signed(change) + " " + unit
    : "今日 —";
}
function growthPair() {
  const play = todayData("play");
  const duration = play?.seconds != null
    ? (play.timed != null && play.timed < play.games ? "已知实战 " : "实战 ") + fmtDuration(play.seconds).replace("分 ", "分")
    : "";
  return (
    '<div class="growth-pair"><a class="growth-tile scorecard" data-go href="' +
    e(url({ view: "trends", metric: "cups" })) +
    '"><div class="metric-title trophy">' +
    icon("trophy") +
    '<b>总奖杯</b><span class="chev" aria-hidden="true">›</span></div><strong class="large">' +
    num(D.profile.trophies) +
    '</strong><small class="today-change ' +
    changeTone(todayData("cups")?.change) +
    '">' +
    todayChangeLabel("cups", "杯") +
    '</small></a>' +
    '<div class="growth-tile today-play"><div class="metric-title">' +
    icon("time") +
    '<b>今日对战</b></div><strong class="large">' +
    num(play?.games) +
    (play ? ' <span class="play-unit">局</span>' : "") +
    "</strong>" +
    (duration ? "<small>" + duration + "</small>" : "") +
    "</div></div>"
  );
}
const replayUI = { date, mode, queue:queueLabel, heroName, art, choice:choiceField, duration:fmtDuration, modal, detail };
function getSession(key) {
  if (key === "twenty") return {timeline:D.last_twenty};
  if (key === "hero-recent") return {timeline:D.battles.slice(0,5)};
  if (D.selected_session?.id === key) {
    const s = D.selected_session;
    return s.timeline?.length ? s : {...s,preview:D.battles};
  }
  return D.sessions?.find(s=>s.id === key);
}
const trails = installTrails($("content"), (id, key) => detail(id, {source:getSession(key)}));

function formRibbon(outcomes) {
  if (!outcomes) return "";
  const labels = { W: "胜", L: "负", D: "平", "?": "未计" };
  const marks = [...outcomes].map(k => '<i class="mark-' +
    (k === "?" ? "unknown" : e(k)) + '"></i>').join("");
  return '<span class="form-ribbon" role="img" aria-label="从早到晚，' +
    [...outcomes].map(k => labels[k]).join("、") + '">' + marks + '</span>';
}
function recentResults(recent) {
  return sessionResults({
    w: recent.filter(m => m.result === "victory").length,
    l: recent.filter(m => m.result === "defeat").length,
    d: recent.filter(m => m.result === "draw").length,
  });
}
function lastTwenty(roll) {
  const recent = roll.recent?.slice(-20);
  if (!recent?.length) return "";
  const strip = recent.map(m => m.result === "victory" ? "W" : m.result === "defeat" ? "L" : "D").join("");
  const results = recentResults(recent);
  return link('<span>近 ' + recent.length + ' 局<b>' + results + '</b>' + icon("arrow") +
    '</span>', { view: "battles", period: "all", eligible: "1",
      since: recent[0].t, until: recent.at(-1).t }, "short-form") +
    (ribbon(D.last_twenty, "twenty", replayUI, D) || formRibbon(strip));
}
function homePerformance() {
  const s = D.summary,
    r = D.roll,
    last = r.last;
  const value = last ? last.value : s.rate;
  const label = last ? "近 100 局胜率" : periodName() + "胜率";
  const progress = Math.min(100, r.total);
  const spark = last
    ? plotHTML(r.points, "winrate", "%", "所选日期暂无趋势点", { compact: true })
    : '<div class="window-progress"><div><span>百局趋势进度</span><span>' +
      progress +
      ' / 100</span></div><progress aria-label="百局趋势进度" max="100" value="' +
      progress +
      '"></progress></div>';
  return (
    '<section class="home-performance full"><h2>' +
    link(
      label + '<span class="trend-jump">查看趋势 <span aria-hidden="true">›</span></span>',
      { view: "trends", metric: "winrate", window: 100 },
      "metric-title home-trend-link",
    ) +
    '</h2><div class="trend-reading"><div class="feature-value"><strong data-reading>' +
    num(value) +
    "</strong>" +
    (value != null ? "<span>%</span>" : "") +
    "</div>" +
    (last ? windowChange(last, r.size) : "") +
    "</div>" +
    spark + lastTwenty(r) +
    "</section>"
  );
}
function sessionsHeading(s) {
  if (s.archive_only) return "仅存档";
  return (
    [s.brawler_name && heroName(s.brawler_name, s.brawler), s.mode && mode(s.mode), mapLabel(s.map, s.mode)]
      .filter(Boolean)
      .join(" · ") ||
    (s.heroes || [])
      .slice(0, 2)
      .map((h) => heroName(h.name, h.id))
      .join("、") ||
    "游戏活动"
  );
}
function sessionResults(s) {
  return [
    s.w + " 胜",
    s.l + " 负",
    s.d ? s.d + " 平" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
function sessionFacts(s) {
  const duration = shortDuration(s.duration);
  const partial = Number.isFinite(s.duration_n) && s.duration_n < s.games;
  return num(s.games) + " 局" + (s.duration > 0
    ? " · " + (partial ? "已知实战 " : "实战 ") + duration.value + duration.unit
    : "");
}
function sessionLink(s) {
  return { view: "battles", session: s.id, session_page: "", page: "" };
}
function posterButton(kind,id="",label="分享战报") {
  return '<button type="button" class="share-trigger" data-poster="' + kind + '" data-group="' +
    e(id) + '" aria-label="' + label + '">' + icon("share") + '<span>' + label + '</span></button>';
}
function reviewButton(s) {
  const group = groupsFor(s)[0];
  if (!group) return "";
  const { brawler, name, matches } = group;
  return '<button class="review-open" type="button" data-group="' + e(s.id) + '">' + art(brawler, "") +
    '<span><b>同图胜负对照</b><small>' + e(heroName(name, brawler)) +
    " · " + e(mapLabel(group.map, group.mode)) + " · " + matches.length + ' 局</small></span>' + icon("arrow") + '</button>';
}
function sessionStrip(s) {
  return ribbon(s?.timeline,s?.id,replayUI,D,s?.group_games) || formRibbon(s?.outcomes);
}
function sessionAvatar(s) {
  // The session summary already sorts by appearances, then by most recent use.
  const list = (s.heroes || []).filter(h => /^\d+$/.test(h.id)).slice(0, 4);
  if (!list.length) return '<span class="browse-symbol" aria-label="暂无英雄记录">' + icon("pool") + "</span>";
  const names = list.map(h => heroName(h.name, h.id) + (h.games ? " " + h.games + " 场" : "")).join("、");
  const rows = list.length <= 2 ? [list] : [list.slice(0, -2), list.slice(-2)];
  const faces = rows.map(row => {
    const tiles = row.map(h => {
      const src = deviceNotes || D.mode_ids ? "face-" + h.id + ".svg" : h.id + ".webp";
      return '<span class="mosaic-face"><img data-face-id="' + h.id + '" src="./media/' +
        src + '" alt="" loading="lazy" draggable="false"></span>';
    }).join("");
    return '<span class="mosaic-row' + (row.length === 2 ? ' split' : '') + '">' + tiles + '</span>';
  }).join("");
  const seams = ["", "", "M62 0L38 100", "M0 50H100 M62 50L38 100",
    "M0 50H100 M62 0L38 50 M62 50L38 100"][list.length];
  return '<span class="session-mosaic mosaic-' + list.length + '" role="img" aria-label="' + e(names) +
    '" data-tip="' + e(names) + '">' + faces + (seams ? '<svg class="mosaic-seams" viewBox="0 0 100 100" aria-hidden="true"><path d="' + seams + '"/></svg>' : "") +
    '</span>';
}
function periodResults(s) {
  if (!s) return '<section class="period-results"><h2>近 7 天赛果</h2>' + caption("正在等待近7天统计") + '</section>';
  const results = [
    ["胜", s.w, "win"],
    ["负", s.l, "loss"],
    ["平", s.d, "draw"],
  ];
  const bar = results
    .filter(([, count]) => count > 0)
    .map(([, count, tone]) => '<span class="' + tone + '" style="flex:' + count + '"></span>')
    .join("");
  const totals = results
    .map(([label, count, tone]) =>
      '<div><dt><i class="' + tone + '" aria-hidden="true"></i>' + label +
      '</dt><dd>' + num(count) + '</dd></div>',
    )
    .join("");
  return (
    '<section class="period-results"><div class="home-heading"><h2>近 7 天赛果</h2><small>' +
    num(s.n) + ' 场</small></div>' +
    (s.dates?.length ? caption(coveredDates(s.dates)) : "") +
    (s.n
      ? '<div class="outcome-bar" aria-hidden="true">' + bar + '</div><dl>' + totals + '</dl>'
      : caption("近7天暂无赛果")) +
    '</section>'
  );
}
function scoreboardHero(hero) {
  if (!/^\d+$/.test(hero?.id ?? "")) {
    return D.health?.last ? '<span class="cover-brawler hero-fallback">英雄待同步</span>' : "";
  }
  const id = String(hero.id);
  const name = heroName(hero.name, hero.id);
  return '<figure class="cover-brawler" data-id="' + id + '">' +
    '<img class="scoreboard-hero" src="./media/model-' + id + '.webp" alt="最近一场使用的英雄 · ' +
    e(name) + '" loading="eager" fetchpriority="high" draggable="false">' +
    '<figcaption><span>上场</span> ' + e(name) + '</figcaption></figure>';
}
function frameHero(img) {
  if (!img.matches?.(".scoreboard-hero,.daily-art img,[data-reel-art]") || !img.naturalHeight) return;
  const ratio = img.naturalWidth / img.naturalHeight;
  img.dataset.shape = ratio > 1.04 ? "wide" : ratio < .66 ? "tall" : "compact";
}
document.addEventListener("load", e => frameHero(e.target), true);
document.addEventListener("error", ({ target }) => {
  if (target.matches?.("img[data-reel-art]")) {
    if (!target.isConnected || !target.hasAttribute("src")) return;
    const id = target.dataset.reelArt;
    if (!target.dataset.fallback) {
      target.dataset.fallback = "portrait";
      target.src = "./media/" + id + ".webp";
    } else if (target.dataset.fallback === "portrait") {
      target.dataset.fallback = "icon";
      target.src = "./media/face-" + id + ".svg";
    } else target.hidden = true;
    return;
  }
  if (target.matches?.("img[data-portrait]")) {
    // Standalone portraits and session mosaics use independent files.
    if (target.getAttribute("src").endsWith(".webp")) {
      target.src = "./media/face-" + target.dataset.portrait + ".svg";
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = target.className + " neutral-art";
      if (target.alt) {
        placeholder.setAttribute("role", "img");
        placeholder.setAttribute("aria-label", target.alt);
      } else placeholder.setAttribute("aria-hidden", "true");
      placeholder.innerHTML = icon("pool");
      target.replaceWith(placeholder);
    }
    return;
  }
  if (target.matches?.("img[data-model]")) {
    const id = target.dataset.model;
    delete target.dataset.model;
    target.src = "./media/" + id + ".webp";
    return;
  }
  if (target.matches?.("img[data-face-id]") && target.getAttribute("src").endsWith(".svg")) {
    target.src = "./media/" + target.dataset.faceId + ".webp";
    return;
  }
  if (target.matches?.("img.map-layout")) {
    const fallback = document.createElement("template");
    fallback.innerHTML = modeArt(target.dataset.mode, "map-art");
    target.replaceWith(fallback.content);
    return;
  }
  if (target.matches?.("img[data-mode-art]") && target.getAttribute("src").endsWith(".svg")) {
    target.src = "./media/mode-" + (48000000 + Number(target.dataset.modeArt)) + ".webp";
    return;
  }
  if (!target.matches?.("img.scoreboard-hero")) return;
  const figure = target.parentElement;
  figure.dataset.imageFailed = "true";
  const portrait = "./media/" + figure.dataset.id + ".webp";
  if (target.getAttribute("src") !== portrait) {
    target.setAttribute("src", portrait);
  } else {
    target.hidden = true;
    figure.classList.add("hero-fallback");
    figure.append("立绘暂不可用");
  }
}, true);
function retryCoverArt() {
  const figure = document.querySelector(".cover-brawler[data-image-failed]");
  if (figure && D?.last_played_brawler?.id) {
    figure.outerHTML = scoreboardHero(D.last_played_brawler);
  }
}
window.addEventListener("online", retryCoverArt);
// An already-running local server may still return the previous summary format.
async function lastLocalBrawler(data, signal) {
  const id = data.health?.last;
  if (!id) return null;
  let battle = data.battles?.find(row => row.played_at === id);
  if (!battle) {
    const res = await requestData("/api/battle?" + new URLSearchParams({ id }), { signal });
    if (res.ok) battle = await res.json();
  }
  return battle?.brawler_id ? { id: battle.brawler_id, name: battle.brawler_name } : null;
}
function quickMatch(m, session) {
  const identity = heroName(m.brawler_name, m.brawler);
  const outcome = m.placement ? "第 " + m.placement + " 名" :
    ({victory:"胜",defeat:"负",draw:"平"})[m.result] || "未计";
  const mark = {victory:"W",defeat:"L",draw:"D"}[m.result] || "unknown";
  const noted = D.noted?.includes(m.played_at) || D.bookmarks?.includes(m.played_at);
  return '<button type="button" class="match quick-game" data-stamp="' + e(m.played_at) + '" data-id="' + e(m.played_at) +
    '" data-group="' + e(session.id) + '">' + art(m.brawler, identity) +
    '<span class="row-body"><b>' + e(identity) + '</b><small>' + e(mode(m.mode, m.mode_id)) +
    (noted ? " · 有记录" : "") + '</small></span><span class="quick-result"><i class="mark-' +
    mark + '" aria-hidden="true"></i>' + e(outcome) + '</span><span class="chev" aria-hidden="true">›</span></button>';
}
function reviewActions(s, inSession = false) {
  const direct = inSession || s.games === 1;
  const latest = s.timeline?.at(-1)?.played_at || s.end;
  const title = inSession && s.games > 1 ? "复盘最新一局" : "复盘这 " + num(s.games) + " 局";
  const action = direct
    ? '<button type="button" data-id="' + e(latest) + '" data-group="' + e(s.id) +
      '" class="review-primary match">' + title + '</button>'
    : link(title, sessionLink(s), "review-primary");
  const compare = reviewButton(s);
  return (compare ? '<div class="review-compare">' + compare + '</div>' : "") +
    '<div class="recent-actions">' + action + posterButton("session",s.id,s.full_session ? "分享完整组" : "分享本组") + '</div>';
}
function recentCard() {
  const s = D.sessions?.[0];
  let recent = caption("当前日期范围没有记录");
  if (s) {
    const short = s.games <= 2 && s.timeline?.length === s.games;
    const meta = '<div class="recent-meta"><time>' + e(sessionTime(s)) + '</time><b>' +
      sessionResults(s) + '</b></div>';
    const sample = short
      ? '<div class="quick-games">' + s.timeline.map(m=>quickMatch(m,s)).join("") + '</div>'
      : link(sessionAvatar(s) + '<span class="row-body"><b>' + e(sessionsHeading(s)) +
          '</b><small>' + e(sessionFacts(s)) + '</small></span><span class="row-tail">' +
          sessionTrophy(s) + '</span><span class="chev">›</span>', sessionLink(s), "session-entry") + sessionStrip(s);
    recent = meta + sample + reviewActions(s);
  }
  return '<section class="recent-session"><div class="home-heading"><h2>最近一次游戏</h2>' +
    link("全部日志 ›", {view:"battles", period:"all"}, "home-journal-link") +
    '</div><div class="recent-session-body">' + recent + "</div></section>";
}
function recommendation(next = false) {
  return dailyCard(D, beijingDay.format(new Date()), heroName, link, next,
    key => ({ label: mode(key), id: modeId(key), art: modeArt(key, "pick-badge") }));
}
function updateDailyHero(current, next) {
  const card = document.createElement("template");
  card.innerHTML = recommendation(next);
  if (!card.content.firstElementChild) return;
  dismissTooltip(current);
  reconcile(current, card.content.firstElementChild);
  const art = current.querySelector(".daily-art img");
  if (art?.complete) frameHero(art);
  if (next && !systemMotion.matches) {
    current.querySelector(".daily-art")?.animate(
      [{opacity:.3,transform:"translateX(20px)"},{opacity:1,transform:"translateX(0)"}],
      {duration:300,easing:"cubic-bezier(.2,.8,.25,1)"});
    current.querySelector(".daily-copy")?.animate(
      [{opacity:.2,transform:"translateY(4px)"},{opacity:1,transform:"translateY(0)"}],
      {duration:220,easing:"ease-out"});
  }
  cardSignatures.delete(current);
}
let expiryTimer;
function scheduleHero() {
  clearTimeout(expiryTimer);
  const card = document.querySelector(".daily-pick");
  if (view === "overview" && card?.dataset.until) {
    expiryTimer = setTimeout(() => {
      if (!card.isConnected || view !== "overview" || !D) return;
      updateDailyHero(card, false);
      scheduleHero();
    }, Math.max(0, Number(card.dataset.until) - Date.now() + 10));
  }
}
function overview() {
  return (
    '<section class="home-current scoreboard full" aria-labelledby="homeCurrentTitle"><div class="home-heading">' +
    '<h2 id="homeCurrentTitle">当前状态</h2><span class="player-name">' + e(D.profile.name) + '</span></div>' +
    scoreboardHero(D.last_played_brawler) +
    growthPair() +
    '</section>' +
    '<section class="home-history full" aria-labelledby="homeHistoryTitle">' +
    '<h2 id="homeHistoryTitle" class="history-title">近期表现</h2><div class="history-panels">' +
    homePerformance() +
    '<div class="history-aside">' + recentCard() +
    periodResults(D.week_results ?? D.week) +
    "</div></div></section>" + recommendation()
  );
}
function shortList(rows) {
  if (!rows.length) return blank("此日期范围暂无相关比赛");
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
                ? mapLabel(s.map, s.mode)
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
          "</b></span> ›",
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
// Search only the current result set. Keep its local reading position separate
// from the filters used by the log, so opening a row still selects exact games.
let directory = {term:"", limits:{}};
let matrixTerm = "";
const hasDirectory = () => view === "maps" || view === "matchups";
function directoryState() {
  return {...directory, view, mapSort, matchupSort, matrixTerm, heatType};
}
function rememberDirectory() {
  if (!hasDirectory() || paintedRoute !== location.search) return;
  try {
    history.replaceState({...history.state,directory:directoryState()}, "");
  } catch (err) {
    if (err.name !== "SecurityError") throw err;
  }
}
function searchBox(id, label, value) {
  return `<label class="hero-search"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
    <circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></svg>
    <input id="${id}" type="search" aria-label="${label}" placeholder="${label}"
      autocomplete="off" value="${e(value)}"></label>`;
}
function directoryMatch(term = directory.term) {
  const fold = value => value.normalize("NFKC").toLowerCase().replace(/[\s·.'’_-]/gu,"");
  const words = term.trim().split(/[\s+、，,]+/u).map(fold).filter(Boolean);
  if (!words.length) return () => true;
  return fields => {
    const text = fold(fields.join("|"));
    return words.every(word => text.includes(word));
  };
}
const heroAliases = id => [hero(id), brawlerNames[id]?.[0] || "", id].join("|");
const limits = {enemies:5,allies:5,lineup:5,maps:8};
function directoryRows(key, rows, item) {
  const total = rows.length, limit = directory.limits[key] || limits[key];
  const remaining = total-limit;
  const content = rows.slice(0,limit).map(item).join("");
  const empty = directory.term.trim() ? "没有匹配的记录" : "当前范围暂无记录";
  const label = {maps:"张地图",lineup:"组阵容",enemies:"位对手英雄",allies:"位队友英雄"}[key];
  const more = remaining > 0 ? `<button type="button" class="directory-more" data-more="${key}" aria-label="查看更多，已显示 ${num(limit)} / ${num(total)} ${label}">
    查看更多<span>已显示 ${num(limit)} / ${num(total)}</span></button>` : "";
  return `<div data-directory="${key}"><span role="status" class="sr-only">共 ${num(total)} ${label}</span>
    ${!total ? caption(empty) : key === "maps" ? '<div class="map-gallery">'+content+'</div>' : content}
    ${more}</div>`;
}
function matchupList(side) {
  const match = directoryMatch();
  if (side === "lineup") {
    const list = D.co.lineups.filter(s=>match(s.key.split("+").map(heroAliases)));
    return directoryRows(side, list, s => link(
      '<span class="row-body"><b>' + e(s.key.split("+").map(hero).join(" · ")) +
      "</b><small>" + sessionResults(s) + " · " + s.n + " 场</small></span><b>" +
      pct(s.rate) + "</b> ›", { view:"battles", lineup:s.key, eligible:"1" }, "mode-row"));
  }
  const list = D.co[side].filter(s=>match([heroAliases(s.hero)])).sort((a,b)=>
    (matchupSort === "rate" ? (a.rate ?? Infinity) - (b.rate ?? Infinity) : 0) ||
    b.n - a.n || b.last.localeCompare(a.last) || Number(a.hero) - Number(b.hero));
  return directoryRows(side, list, s=>link(
    art(s.hero, "") + '<span class="row-body"><b>' + e(hero(s.hero)) +
    "</b><small>" + sessionResults(s) + " · " + s.n +
    ' 场</small></span><span class="row-tail"><b>' + pct(s.rate) + "</b></span> ›",
    { view:"battles", [side]:s.hero, eligible:"1" }, "mode-row"));
}
function matchups() {
  return '<div class="full matchup-order">' +
    searchBox("directorySearch","搜索英雄或组合",directory.term) +
    seg("matchupSort", { games:"遇到次数", rate:"胜率从低到高" }, matchupSort) +
    "</div>" + panel("面对这些英雄时",matchupList("enemies"),"half") +
    panel("和这些英雄做队友时",matchupList("allies"),"half") +
    (D.co.lineups.length ? panel("共同出战的阵容",matchupList("lineup")) : "");
}

function updateDirectory(key) {
  const before = document.querySelector('[data-directory="'+key+'"]');
  if (!before || !D || paintedRoute !== location.search) return;
  const next = document.createElement("template");
  next.innerHTML = key === "maps" ? mapList() : matchupList(key);
  const parent = before.closest(".panel");
  reconcile(before, next.content.firstElementChild);
  cardSignatures.delete(parent);
}

let unmountDeck, deckItems, deckKey, deckHero, deckOffset=0;
function galleryState() {
  return {heroRole,heroSearch,sortHero,roleSort,deckHero,deckOffset};
}
function saveGallery() {
  // Keep the resting position on this history entry only. The browser can
  // recreate the document both on Back and when it reloads a discarded tab.
  if (!isHeroGallery(q) || paintedRoute!==location.search) return;
  const gallery=galleryState();
  try {
    history.replaceState({...history.state,gallery}, "");
  } catch (error) {
    // A browser may rate-limit history writes. Navigation still works
    // and the in-memory position remains available for Back.
    if (error.name!=="SecurityError") throw error;
  }
}
function galleryKey() {
  return JSON.stringify([journalQuery(),heroRole,heroSearch,heroRole ? roleSort : sortHero]);
}
function syncDeck() {
  unmountDeck?.();
  unmountDeck = null;
  const root = $("herorows");
  if (!root) { deckItems=null; return; }
  const key = galleryKey();
  const changed = deckKey !== key;
  if (changed) { deckHero=null; deckOffset=0; }
  deckKey = key;
  unmountDeck = mountHeroCards(root, {
    items:deckItems, initial:deckHero, offset:deckOffset, reduced:systemMotion, save:saveGallery,
    remember:(id,offset)=>{ deckHero=id; deckOffset=offset; },
  });
  if (changed && history.state?.gallery) saveGallery();
}
function orderedHeroes(ids, owned, used) {
  const term = heroSearch.trim().toLocaleLowerCase();
  const sort = heroRole ? roleSort : sortHero;
  const value = (id) =>
    sort === "games"
      ? used.get(id)?.games || 0
      : sort === "recent"
        ? Date.parse(used.get(id)?.last || "") || 0
        : (owned.get(id)?.trophies ?? -1);
  return ids
    .filter(
      (id) =>
        id && (!heroRole || roles[id] === heroRole) &&
        (hero(id) + " " + (D.names[id] || ""))
          .toLocaleLowerCase()
          .includes(term),
    )
    .sort((a,b) => value(b) - value(a) || a.localeCompare(b));
}
function heroRows() {
  const owned = new Map(D.owned.map(b => [String(b.id),b]));
  const used = new Map(D.hero_stats.map(row => [String(row.brawler),row]));
  const ids = Object.keys(D.names).filter(id=>/^\d+$/.test(id));
  const list = orderedHeroes(ids,owned,used);
  deckItems = list.map(id => ({
    ...used.get(id), id, name:hero(id), original:brawlerNames[id]?.[0] || D.names[id], job:roles[id] || "",
    owned:owned.has(id), cups:owned.get(id)?.trophies,
    href:url({view:"heroes",brawler:id,page:""}),
  }));
  return deckItems.length ? heroCards(deckItems) : blank("没有找到符合条件的英雄");
}
// Watch both the available column and the natural text width. Transforms do
// not change either observation or move the next row when the font loads.
const readingWidths = new WeakMap();
const readingColumns = ".growth-pair .growth-tile";
const readingSizer = new ResizeObserver(entries => {
  const columns = new Set();
  for (const {target, contentRect, borderBoxSize} of entries) {
    const column = target.matches(readingColumns);
    // Respect the divider's inset and the italic number's trailing padding.
    readingWidths.set(target, column ? contentRect.width : borderBoxSize?.[0]?.inlineSize ?? target.offsetWidth);
    columns.add(column ? target : target.parentElement);
  }
  for (const column of columns) {
    const room = readingWidths.get(column);
    for (const line of column.children) {
      const width = readingWidths.get(line);
      line.style.transform = room && width > room ? `scaleX(${room / width})` : "";
    }
  }
});
function observeReadings() {
  readingSizer.disconnect();
  for (const column of document.querySelectorAll(readingColumns)) {
    readingSizer.observe(column);
    for (const line of column.children) readingSizer.observe(line);
  }
}
let roles = JSON.parse($("heroRoles")?.textContent || "{}");
const combatUnits = new Map();
// Older local servers may still serve the unexpanded HTML template.
if (!$("heroRoles")) {
  fetch("./media/roles.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data?.roles) return;
      roles = data.roles;
      if (view === "heroes" && paintedRoute === location.search && D) render(true);
    })
    .catch(() => {});
}
// Keep the profile and comparison tools available for a future opt-in view.
const showRoleInsights = false;
function activeRole() {
  return roleProfiles(D.hero_stats, roles).find(group => group.key === heroRole);
}
function roleMean(metric, digits = 0) {
  return metric ? metric.mean.toLocaleString("zh-CN", {minimumFractionDigits:digits,maximumFractionDigits:digits}) : "—";
}
function roleCard() {
  if (!heroRole) return "";
  const {key, main, games, n, w, count, rate, change, share, metrics} = activeRole();
  const name = main ? hero(main.id) : "";
  const figure = main && /^\d+$/.test(main.id) ? '<div class="role-art" aria-hidden="true">' +
    '<img class="role-model" src="./media/model-' + main.id + '.webp" data-model="' + main.id + '" alt=""></div>' : "";
  const record = games ? num(games) + " 场 · 出场占比 " + pct(share) : "当前筛选下暂无出场";
  const cover = '<div class="role-cover"><div class="role-copy"><h3>' +
    roleNames[key] + '</h3><span>' + record + '</span></div>' + figure +
    (main ? link(e(name) + " · " + num(main.games) + " 场",
      { view:"heroes", brawler:main.id }, "role-lead") : "") + '</div>';
  const facts = stattiles([
    ["胜率", pct(rate)], ["逐局净杯", cupChange(change)], ["出场英雄", num(count) + " 位"],
    ["场均输出", roleMean(metrics.damage_dealt)], ["场均击杀", roleMean(metrics.kills,2)],
    ["场均阵亡", roleMean(metrics.deaths,2)],
  ]);
  const otherN = n - (main?.n || 0);
  const insight = !main ? "图鉴保留该职业的全部英雄" :
    otherN && main.n ? e(name) + "胜率 " + pct(main.w*100/main.n) +
      "，其余 " + (count-1) + " 位合计 " + pct((w-main.w)*100/otherN) :
    e(name) + "占该职业场次的 " + pct(main.games*100/games);
  return cover + '<div class="role-summary">' + facts +
    '<div class="role-meta"><span>' + insight +
    '</span><button type="button" class="textbtn" id="roleStats">统计明细 ›</button></div></div>';
}
function showRoleStats() {
  const {games,n,w,main,metrics} = activeRole();
  const rows = [["输出伤害","damage_dealt"],["击杀","kills"],["阵亡","deaths"],
    ["承受伤害","damage_taken"],["治疗","healing"]].map(([label,key])=>{
    const metric = metrics[key];
    return [label, num(metric?.n ?? 0), num(metric?.total), roleMean(metric,2)];
  });
  modal(roleNames[heroRole] + " · 统计明细",
    caption(num(games) + " 场出场 · " + num(n) + " 场有效赛果 · " + num(w) + " 胜") +
    (main ? '<p class="role-focus">' + e(hero(main.id)) + "占该职业出场的 " + pct(main.games*100/games) + "。</p>" : "") +
    table(["数据","记录场次","合计","场均"],rows) +
    caption("场均只计算该项有记录的对局，零值计入，缺失不计。"));
}
const roleSymbols = {
  "":"pool", "Damage Dealer":"fire", Assassin:"bolt", Marksman:"sight",
  Controller:"controls", Tank:"guard", Support:"plus", Artillery:"bomb",
};
function roleSection() {
  if (!Object.keys(roles).length) return "";
  const choices = [["", "全部"], ...Object.entries(roleNames)].map(([key,label]) =>
    '<button type="button" data-hero-role="' + key + '" aria-pressed="' + (key === heroRole) +
    '" aria-controls="herorows">' + icon(roleSymbols[key]) + label + '</button>'
  ).join("");
  return '<div class="role-section"><div class="role-switch" role="group" aria-label="按职业筛选英雄">' +
    choices + '</div></div>';
}
function compareRoles() {
  const profiles = roleProfiles(D.hero_stats, roles);
  const focus = heroRole ? profiles.find(g => g.key === heroRole) : profiles[0];
  const concentration = focus.main
    ? roleNames[focus.key] + "出场 " + num(focus.games) + " 场，其中" + e(hero(focus.main.id)) +
      "占 " + pct(focus.main.games*100/focus.games) + "。"
    : "当前职业暂无出场记录。";
  const owned = new Set(D.owned.map(b => String(b.id)));
  const rows = profiles.map(g => {
    const leader = g.main ? art(g.main.id,hero(g.main.id),owned.has(g.main.id) ? "role-face" : "role-face unowned") :
      '<span class="role-face">' + icon("pool") + '</span>';
    return '<button type="button" class="role-row" data-hero-role="' + g.key + '" aria-pressed="' +
      (g.key === heroRole) + '"><span>' + leader + roleNames[g.key] + '</span>' +
      '<span>' + num(g.games) + '</span><span>' + pct(g.share) + '</span>' +
      '<strong>' + pct(g.rate) + '</strong><span>' + cupChange(g.change) + '</span></button>';
  }).join("");
  modal("职业对比", '<div class="role-comparison"><p class="role-focus">' + concentration + '</p>' +
    '<div class="role-row role-head"><span>职业</span><span>场次</span><span>占比</span><span>胜率</span><span>净杯</span></div>' +
    rows + caption("点选职业查看画像和图鉴。占比按当前选人场次计算，胜率只计有效胜负平，净杯只累加已记录的奖杯变化。") + '</div>');
}
function selectHeroRole(key) {
  const fromDialog = $("drawer").open;
  if (fromDialog) $("drawer").close();
  if (key === heroRole) return;
  heroRole = key;
  roleSort = "games";
  heroSearch = "";
  $("herosearch").value = "";
  render(true);
  if (fromDialog) document.querySelector(".role-switch").scrollIntoView({block:"nearest"});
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
    const b = D.owned.find((h) => String(h.id) === q.brawler) || {},
      s = D.summary,
      c = D.combat,
      role = roles[q.brawler];
    const unit =
      combatUnits.get(q.brawler) ||
      (role === "Marksman" ? "per_minute" : "mean");
    const identity =
      '<div class="fighter-identity">' +
      art(q.brawler, hero(q.brawler), b.id ? "portrait" : "portrait unowned") +
      "<div><h2>" +
      e(hero(q.brawler)) +
      "</h2><p>" +
      e(
        [roleNames[role], queueLabel(q.queue), q.mode && mode(q.mode)]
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
      timeline("hero", "英雄奖杯", "trophy", "杯", b.trophies) +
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
  const search = searchBox("herosearch","搜索英雄",heroSearch);
  const sort = choiceField("排序", [["cups","奖杯"],["games","使用次数"],["recent","最近使用"]],
    heroRole ? roleSort : sortHero, {id:"herosort",compact:true,prefix:icon("sort")});
  const insights = showRoleInsights ? '<div class="gallery-actions">' +
    (heroRole ? '<button type="button" id="roleOverview" class="textbtn">职业画像</button>' : "") +
    '<button type="button" id="compareRoles" class="textbtn">职业对比</button></div>' : "";
  return '<section class="full panel hero-collection" aria-label="英雄图鉴">' +
    '<div class="toolbar hero-toolbar">' + search + sort + '</div>' + roleSection() + insights +
    '<div id="herorows">' + heroRows() + '</div></section>';
}
let heatObserver, heatRow;
function heatmap() {
  const byMap = heatType === "map";
  const all = byMap ? D.cells : (D.hero_modes || []);
  const match = directoryMatch(matrixTerm);
  const keys = matrixTerm.trim() ? all.filter(s=>match([
    heroAliases(s.brawler), s.mode, mode(s.mode), ...(byMap ? [s.map,mapLabel(s.map,s.mode)] : [])
  ])) : all;
  const column = s => byMap ? s.mode + " / " + s.map : s.mode;
  const cols = [...new Map(keys.map(s=>[column(s),s]))];
  const ids = [...new Set(keys.map(s=>s.brawler))].filter(Boolean);
  if (!cols.length || !ids.length) return blank(matrixTerm.trim() ? "没有匹配的组合，试试其他关键词。" : "当前筛选暂无选人记录。");
  const lookup = new Map(keys.map(s=>[s.brawler+"|"+column(s),s]));
  const headers = cols.map(([,s]) => "<th scope=col>" +
    e(mode(s.mode) + (byMap ? " / " + mapLabel(s.map,s.mode) : "")) + "</th>").join("");
  function value(id, s) {
    if (!s) return '<span class="heat heat-empty" aria-label="无对局">—</span>';
    const comparable = Number.isFinite(s.delta);
    const tone = !comparable || s.n < 10 ? "heat-neutral" : s.delta > 0 ? "heat-up" : s.delta < 0 ? "heat-down" : "";
    const name = hero(id) + " · " + (mapLabel(s.map, s.mode) || mode(s.mode));
    const difference = comparable ? delta(s.delta) : "—";
    return '<button type="button" class="heat ' + tone + '" data-tip-toggle aria-pressed="false"' +
      ' aria-label="' + e(name + " · 差值 " + difference + " · " + num(s.n) + " 场") + '" data-tip-heading="' + e(name) +
      '" data-tip-rate="' + e(pct(s.rate)) + '" data-tip-base="' + e(pct(s.baseline) + " · " + num(s.ref_n) + " 场") +
      '" data-tip-base-label="' + (byMap ? "历史地图胜率" : "历史地图加权胜率") +
      '" data-tip-delta="' + e(difference) + '" data-tip="' +
      e(s.w + " 胜 · " + s.l + " 负 · " + s.d + " 平 · " + s.n + " 场") +
      '">' + difference + '<small>' + num(s.n) + ' 场</small></button>';
  }
  // Keep all hero labels searchable and reserve the full scroll range.
  // Materialize only the nearby cells, leaving visited rows in place.
  heatRow = id => cols.map(([key])=>"<td>"+value(id,lookup.get(id+"|"+key))+"</td>").join("");
  const rows = ids.map((id,i) => {
    const cells = i<14 ? heatRow(id) :
      `<td colspan="${cols.length}" data-pending-hero="${e(id)}" aria-hidden="true"></td>`;
    return `<tr><td role="rowheader">${e(hero(id))}</td>${cells}</tr>`;
  });
  return `<div class="scroll" role="region" tabindex="0" aria-label="英雄胜率差值">
    <table><thead><tr><th scope="col">英雄</th>${headers}</tr></thead>
    <tbody>${rows.join("")}</tbody></table></div>`;
}
function bindHeatmap() {
  heatObserver?.disconnect();
  heatObserver = null;
  const root = $("content").querySelector(".map-matrix .scroll");
  const build = heatRow;
  heatRow = null;
  if (!root || !build) return;
  const fill = cell => {
    if (root.contains(cell)) cell.outerHTML = build(cell.dataset.pendingHero);
  };
  const pending = () => root.querySelectorAll("[data-pending-hero]");
  if (!("IntersectionObserver" in window)) return pending().forEach(fill);
  heatObserver = new IntersectionObserver((entries,observer)=>{
    for (const entry of entries) {
      if (!entry.isIntersecting || observer !== heatObserver) continue;
      observer.unobserve(entry.target);
      fill(entry.target);
    }
  },{root,rootMargin:"200px 0px"});
  pending().forEach(cell=>heatObserver.observe(cell));
  // A keyboard user must be able to Tab across gaps in sparse data.
  root.onkeydown = ev => {
    if (ev.key !== "Tab") return;
    heatObserver?.disconnect();
    pending().forEach(fill);
    root.onkeydown = null;
  };
}
function mapList() {
  const match = directoryMatch();
  const list = D.maps.filter(s=>match([s.map, mapLabel(s.map,s.mode),s.mode,mode(s.mode)]));
  if (mapSort === "rate")
    list.sort((a,b)=>(b.rate ?? -1)-(a.rate ?? -1) || b.n-a.n);
  return directoryRows("maps",list,s=>{
    const src = mapImage(s);
    const thumb = src.startsWith("./media/") ?
      `<img class="map-layout" data-mode="${e(s.mode)}" alt="" src="${e(src)}" loading="lazy" decoding="async">` :
      modeArt(s.mode,"map-art");
    return link(thumb + `<span class="row-body"><b>${e(mapLabel(s.map,s.mode))}</b>
      <small>${e(mode(s.mode))} · ${num(s.n)} 场</small></span>
      <span class="map-record"><b>${pct(s.rate)}</b><small>${sessionResults(s)}</small></span>
      <span class="chev" aria-hidden="true">›</span>`,
      {view:"battles",map:s.map,mode:s.mode},"map-tile");
  });
}
function mapsView() {
  return (
    panel(
      "模式表现",
      '<div class="mode-list">' +
        D.modes
          .map((s) =>
            link(
              modeArt(s.mode, "mode-art") +
                '<span class="row-body"><b>' +
                e(mode(s.mode)) +
                "</b><small>" +
                num(s.games) + " 场 · " + sessionResults(s) +
                '</small></span><span class="row-tail">' +
                pct(s.rate) +
                '</span><span class="chev" aria-hidden="true">›</span>',
              { view: "maps", mode: s.mode, map: "" },
              "mode-row",
            ),
          )
          .join("") +
        "</div>",
      "full", "", '<button class="textbtn" id="jumpMaps">查地图 ↓</button>',
    ) +
    panel(
      "地图表现",
      '<div class="toolbar directory-tools">' + searchBox("directorySearch","搜索地图或模式",directory.term) +
        choiceField("排序", [["games","出战次数"],["rate","胜率"]],mapSort,
          {id:"mapsort",compact:true,prefix:icon("sort")}) + "</div>" + mapList(),
      "full map-list-panel", "", '<button class="textbtn" id="jumpHeat">地图与英雄 ↓</button>',
    ) +
    panel(
      "地图与英雄表现",
      seg("heatType", { map: "按地图", mode: "按模式" }, heatType) +
        caption((heatType === "map" ? "与该图历史胜率相比。" : "与同模式各图加权历史胜率相比。") +
          "不足 10 场不标高低，点数字看详情。") +
        searchBox("matrixSearch", heatType === "map" ? "搜索英雄、地图或模式" : "搜索英雄或模式", matrixTerm) +
        '<div id="matrixRows">' + heatmap() + '</div>',
      "full map-matrix",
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
function activityHours() {
  const byRate = activity === "rate";
  const rows = [];
  let busiest;
  let hasValues = false;
  const maximum = Math.max(1, ...Object.values(D.hours).map(s=>s.games));
  const grid = ["一", "二", "三", "四", "五", "六", "日"].map((day, weekday) => {
    const cells = Array.from({ length: 24 }, (_, hour) => {
      const key = weekday + "-" + hour;
      const stats = D.hours[key];
      const label = "周" + day + " " + String(hour).padStart(2, "0") + ":00";
      if (!stats) return '<span class="hour" data-tip="' + label + ' · 暂无记录"></span>';

      if (!busiest || stats.games > busiest.games) busiest = {...stats, label};
      const hasRate = stats.n > 0 && Number.isFinite(stats.rate);
      const rate = hasRate ? pct(stats.rate) : "—";
      rows.push([label, num(stats.games), num(stats.w) + " / " + num(stats.n), rate]);
      const detail = label + " · " + num(stats.games) + " 场 · " + (hasRate
        ? "胜率 " + rate + "（" + num(stats.w) + " 胜 / " + num(stats.n) + " 场）"
        : "暂无赛果");
      if (byRate && !hasRate) return '<span class="hour" data-tip="' + detail + '"></span>';

      hasValues = true;
      const intensity = byRate ? 20 + stats.rate * 0.7 : 20 + 70 * stats.games / maximum;
      return '<button type="button" class="hour" data-hour="' + key + '" data-tip-toggle aria-pressed="false" aria-label="' + detail + '" data-tip="' + detail +
        '" style="background:color-mix(in srgb,var(--winrate) ' + intensity + '%,var(--subtle))"></button>';
    });
    return {day,cells};
  });
  // One copy of each hour. CSS wraps after 8, 12 or 24 columns and
  // exposes the weekday labels at the beginning of each visible block.
  const columns = Array.from({length:24}, (_,hour) => {
    const days = hour % 8 === 0 || hour === 12
      ? '<div class="hour-block day-labels start-' + hour + '" aria-hidden="true"><span></span>' +
        grid.map(({day})=>"<span>周" + day + "</span>").join("") + "</div>" : "";
    return days + '<div class="hour-block"><span class="hour-axis" aria-hidden="true">' +
      String(hour).padStart(2,"0") + "</span>" + grid.map(row=>row.cells[hour]).join("") + "</div>";
  }).join("");
  const note = busiest
    ? '<div class="hour-peak">对局最多的时段<b>' + busiest.label + ' – ' +
      busiest.label.slice(-5,-2) + ':59</b><span>' + num(busiest.games) + ' 场' +
      (byRate && busiest.n ? ' · ' + pct(busiest.rate) : '') + '</span></div>'
    : "";
  const legend = '<div class="hour-key"><span>' + (byRate ? "无赛果" : "无记录") + '</span><i></i>' +
    '<span>' + (byRate ? "低" : "少") + '</span>' +
    [20,43,67,90].map(n=>'<i style="--intensity:' + n + '%"></i>').join("") +
    '<span>' + (byRate ? "高" : "多") + '</span></div>';
  return '<section class="panel half period-panel hours-panel"><div class="cardhead"><h2>活跃时间</h2>' +
    seg("activity", { games: "场数", rate: "胜率" }, activity) + '</div>' + note +
    '<div class="hour-map">' + columns + '</div>' + (hasValues ? legend : caption(byRate ? "暂无胜率记录" : "暂无对局记录")) +
    '<details><summary>时间分布数据表</summary>' +
    table(["星期 / 小时", "场数", "胜场 / 有效场数", "胜率"], rows) + '</details></section>';
}
let activityPage = 0, activityScope = "", activityDay, activityWindow;
function activityView() {
  const scope = cadence + ":" + journalQuery();
  if (activityScope !== scope) {
    activityScope = scope;
    activityPage = 0;
    activityDay = null;
  }
  const buckets = D.cup_periods[cadence];
  const span = activitySpan(q);
  activityWindow = cadence==="day" && span ? dailyWindow(buckets,span) : null;
  const count = activityWindow?.length;
  const range = count ? '<small class="day-range">' + shortDay(activityWindow[0].day) +
    (count>1 ? " – " + shortDay(activityWindow.at(-1).day) : "") + " · " + count + " 天</small>" : "";
  return (
    '<section class="panel half period-panel"><div class="cardhead"><div><h2>对局量与杯变</h2>' + range + '</div>' +
      seg("cadence", { day: "按日", week: "按周" }, cadence) + "</div>" +
      (activityWindow ? dailyHistory(activityWindow) : periodBars(buckets, cadence, activityPage)) +
        '<details><summary>周期数据明细</summary><p class="caption">对局按对战时间归属，快照按采集时间归属。跨日采集时，两列可能不同。</p>' +
        table(
          ["周期起点", "场数", "对局净杯", "快照差额"],
          buckets.map((v) => [
            v.day,
            v.games,
            cupChange(v.change),
            cupChange(v.snapshot),
          ]),
        ) +
        "</details></section>" +
    activityHours()
  );
}
function placementCard() {
  if (!D.placements?.length) return "";
  return panel(
    "排名制对局",
    select(
      "top",
      Array.from({ length: 10 }, (_, i) => [i + 1, "前 " + (i + 1) + " 名"]),
      q.top || 4,
    ) +
      table(
        [
          "模式",
          "参赛队伍 / 玩家",
          "已知名次",
          "平均名次",
          "第一名率",
          "前 " + (Number(q.top) || 4) + " 名率 · 场数",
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
      "对局表现",
      stattiles([
        [
          "当前序列",
          r.current ? (results[r.result] || "") + " × " + r.current : "—",
        ],
        ["最长连胜 / 连败", r.wins + " / " + r.losses],
        [
          "乱斗明星率",
          pct(s.star_player_n ? (100 * s.star_player) / s.star_player_n : null),
        ],
        ["明星记录", s.star_player_n + " / " + s.games + " 场"],
      ]),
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
  const matchNumbers = percent && points.every((p) => Number.isFinite(p.i));
  const xs = points.map((p, index) =>
    percent ? (matchNumbers ? p.i : index) : Date.parse(p.t),
  );
  const start = xs[0],
    span = xs.at(-1) - start;
  const values = points.map((p) => p.value);
  const low = percent ? 0 : Math.min(...values);
  const high = percent ? 100 : Math.max(...values);
  const width = wide ? 320 : 100;
  const xy = points.map((p, index) => [
    span ? 3 + ((width - 6) * (xs[index] - start)) / span : width / 2,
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
  const range = percent
    ? matchNumbers
      ? pointLabel(first, "winrate") + " 至 " + pointLabel(last, "winrate")
      : "按对局顺序"
    : date(first.t, true) + " 至 " + date(last.t, true);
  const description =
    range + "，" + num(first.value) + unit + " 至 " + num(last.value) + unit;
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

function activityTile(head, params) {
  const days = D.cup_periods?.day || [];
  const end = D.period_end || D.published;
  const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: q.tz });
  const firstDay = D.health.first && calendar.format(new Date(D.health.first));
  const activity = recentActivity(days, firstDay, end && calendar.format(new Date(end)));
  const games = activity.reduce((sum, day) => sum + day.games, 0);
  const changes = activity.map(day => day.change).filter(Number.isFinite);
  const net = changes.length ? changes.reduce((sum, value) => sum + value, 0) : null;
  const today = calendar.format(Date.now());
  const metrics = [
    ["cups", "逐局净杯", net === 0 ? "+0" : signed(net), net === null ? "" : "杯"],
    ["games", "对局数", num(games), "场"],
  ];
  const controls = metrics.map(([key, label, value, unit]) =>
    '<button type="button" class="activity-stat" data-activity-metric="' + key +
    '" aria-controls="daily-' + key + '" aria-pressed="' + (key === activityMetric) + '">' +
    '<span class="activity-label">' + label + '</span><span class="hub-reading"><strong>' + value +
    '</strong>' + (unit ? '<small>' + unit + '</small>' : '') + '</span></button>'
  ).join("");
  const previews = metrics.map(([key, label]) =>
    '<div id="daily-' + key + '" class="activity-preview" role="group" aria-label="每日' + label + '"' +
    (key === activityMetric ? '' : ' hidden') + '>' + activityBars(activity, key, today) + '</div>'
  ).join("");
  const range = activity.length ? coveredDates([activity[0].day, activity.at(-1).day]) : "";
  return '<div class="hub-tile hub-wide metric-state">' +
    link(head + '<small>' + e(range) + '</small><span class="chev" aria-hidden="true">›</span>', params, "activity-title") +
    '<div class="activity-summary" role="group" aria-label="切换图表指标">' + controls + '</div>' +
    link(previews, params, "activity-detail") + '</div>';
}

function analysisTile({
  title,
  params,
  symbol,
  tone = "",
  value,
  unit = "",
  note,
  noteTone = "",
  basis = "",
  curve = "",
  portrait = "",
  range = [],
  rangeChange = null,
  detailParams,
  side = "",
  rank = "",
  criterion = "",
  nextLabel = "",
}) {
  const head =
    '<span class="hub-tile-title">' +
    icon(symbol) +
    "<b>" +
    e(title) +
    "</b></span>";
  if (tone === "metric-state") return activityTile(head, params);
  const reading =
    '<span class="hub-reading"><strong>' +
    e(value) +
    "</strong>" +
    (unit ? "<small>" + e(unit) + "</small>" : "") +
    "</span>";
  const foot =
    '<span class="hub-tile-foot ' +
    noteTone +
    '"><span class="tile-context">' +
    "<span>" +
    e(note) +
    "</span></span>" +
    (basis ? "<small>" + e(basis) + "</small>" : "") +
    "</span>";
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
          ? '<span class="trophy-range">' +
            timestamps[0] +
            (rangeChange == null
              ? ""
              : "<span>账号净增 " + cupChange(rangeChange) + "</span>") +
            (timestamps[1] || "") +
            "</span>"
          : ""),
      params,
      "hub-tile hub-wide metric-cups",
    );
  }
  if (detailParams) {
    const swap = nextLabel ? '<button id="swapLineup" type="button" aria-label="切换到' +
      e(nextLabel) + '">' + icon("refresh") + '</button>' : "";
    return '<div class="hub-tile topic-tile topic-' + symbol + '"' +
      (side ? ' data-side="' + side + '" data-rank="' + rank + '"' : "") + '>' +
      link(head + '<span aria-hidden="true">' + (swap ? "" : "›") + '</span>', params, "topic-index") + swap +
      link('<span class="topic-figure" aria-hidden="true">' + portrait + '</span>' +
        reading + (criterion ? '<span class="topic-criterion">' + criterion + '</span>' : '') +
        foot, detailParams, "topic-detail") + "</div>";
  }
  return link(
    head + (portrait ? '<span class="topic-figure" aria-hidden="true">' + portrait + '</span>' : "") +
      reading + curve + foot,
    params,
    "hub-tile " + (tone || "topic-tile"),
  );
}
function analysisSection(title, tiles, note = "", extra = "") {
  return (
    '<section class="analysis-section full"><div class="analysis-heading"><h2>' +
    e(title) +
    "</h2>" +
    (note ? "<small>" + e(note) + "</small>" : "") +
    '</div><div class="analysis-tiles">' +
    tiles.map(analysisTile).join("") +
    "</div>" + extra + "</section>"
  );
}
function performanceReading(sample, name, hours) {
  return sample
    ? {
        value: num(sample.rate),
        unit: "%",
        note: name,
        basis: hours + "h · " + sample.w + " 胜 / " + sample.n + " 局",
      }
    : { value: "—", note: "暂无对局", basis: "过去 " + hours + " 小时" };
}
let lineupRank = "frequent_ally", lineupTimer, topicExpiry;
function lineupOrder(topics) {
  const options = lineupRanks.filter(([key])=>topics[key]);
  const index = Math.max(0,options.findIndex(([key])=>key===lineupRank));
  return [options[index], options.length>1 ? options[(index+1)%options.length] : null];
}
function lineupTopic(topics) {
  const [current,next] = lineupOrder(topics);
  const [rank,side,criterion] = current || [];
  const pick = topics[rank];
  const role = key => key==="allies" ? "队友" : "对手";
  return {
    title:"阵容分析", params:{view:"matchups"}, symbol:"person", side, rank, criterion,
    nextLabel:next ? role(next[1])+" · "+next[2] : "",
    detailParams: pick && {view:"battles", [side]:pick.hero, period:"168h", asof:topics.asof, eligible:"1"},
    ...performanceReading(pick,role(side) + " · " + heroName(pick?.name, pick?.hero),168),
    portrait: pick ? art(pick.hero, "", "tile-portrait") : "",
  };
}
function swapLineup() {
  const tile = $("swapLineup")?.closest(".topic-person");
  if (!tile || view !== "analysis" || !D) return;
  const topics = recentTopics(D.analysis_tiles);
  const [,next] = lineupOrder(topics);
  if (!next) return render(true);
  lineupRank = next[0];
  const template = document.createElement("template");
  template.innerHTML = analysisTile(lineupTopic(topics));
  reconcile(tile, template.content.firstElementChild);
  cardSignatures.delete(tile.closest(".analysis-section"));
  if (!systemMotion.matches) {
    tile.querySelectorAll(".topic-detail > span").forEach(el=>el.animate(
      [{opacity:0.5,translate:"0 5px"},{opacity:1,translate:"0 0"}],
      {duration:210,easing:"ease-out"}));
  }
  scheduleTopics();
}
function scheduleTopics() {
  clearTimeout(lineupTimer);
  clearTimeout(topicExpiry);
  if (view !== "analysis" || !D?.analysis_tiles) return;
  const topics = recentTopics(D.analysis_tiles);
  if (Number.isFinite(topics.next)) {
    topicExpiry = setTimeout(()=>{
      if (view === "analysis" && D && paintedRoute === location.search) render(true);
    }, Math.max(0,topics.next-Date.now()+5));
  }
  const tile = $("swapLineup")?.closest(".topic-person");
  if (!tile) return;
  const [,next] = lineupOrder(topics);
  const other = next && topics[next[0]];
  if (other && media.has(String(other.hero))) {
    const img = new Image();
    img.src = "./media/" + other.hero + ".webp";
  }
  if (systemMotion.matches) return;
  lineupTimer = setTimeout(()=>{
    if (view !== "analysis" || !tile.isConnected || !D) return;
    const bounds = tile.getBoundingClientRect();
    const busy = document.hidden || document.querySelector("dialog[open]") ||
      tile.querySelector(".topic-detail:is(:active,:focus-visible)") ||
      (matchMedia("(hover:hover)").matches && tile.querySelector(".topic-detail:hover"));
    if (!busy && bounds.bottom > 0 && bounds.top < innerHeight) swapLineup();
    else scheduleTopics();
  },3000);
}
function spotlightCard(pair) {
  if (!pair) return recentCard();
  const loss = pair.matches.find(m=>m.played_at===pair.loss);
  const win = pair.matches.find(m=>m.played_at===pair.win);
  const diff = loss.damage_dealt - win.damage_dealt;
  return '<button id="spotlight" class="spot-card" type="button">' +
    '<span class="spot-title">' + icon("compare") + '同图复盘' + icon("arrow") + '</span>' +
    '<span class="spot-player">' + art(pair.brawler, "") + '<span><b>' +
    e(heroName(pair.name,pair.brawler)) + ' · ' + e(mapLabel(pair.map,pair.mode)) + '</b><small>' +
    e(mode(pair.mode)) + ' · ' + e(date(loss.played_at,true)) + '</small></span></span>' +
    '<span class="spot-reading">败局多打了 <b>' + num(diff) + '</b> 点伤害</span>' +
    '<span class="spot-foot">对照这两局，看看目标完成情况</span></button>';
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
  const period = showPeriodRange(q) ? periodName() : "";
  const topics = recentTopics(a);
  const best = topics.frequent_hero, map = topics.frequent_map;
  const trends = analysisSection(
    "竞技趋势",
    [
      {
        title: "竞技状态",
        params: { view: "state" },
        symbol: "health",
        tone: "metric-state",
      },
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
        note: todayChangeLabel("cups", "杯"),
        noteTone: changeTone(todayData("cups")?.change),
        rangeChange: cups.length > 1 ? cups.at(-1).value - cups[0].value : null,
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
            ? s.n + " 场"
            : "暂无赛果",
      },
      {
        title: "排位趋势",
        params: { view: "trends", metric: "elo" },
        symbol: "ranked",
        tone: "metric-elo",
        value: num(p.rankedElo),
        unit: "分",
        curve: miniCurve(elo, " 分"),
        note: todayChangeLabel("elo", "分"),
        noteTone: changeTone(todayData("elo")?.change),
      },
    ],
    period,
  );
  return (
    trends +
    analysisSection("游戏理解", [
      {
        title: "英雄表现",
        params: { view: "heroes" },
        symbol: "pool",
        detailParams: best && { view: "heroes", brawler: best.brawler, period:"24h", asof:topics.asof },
        ...performanceReading(best, "我用" + heroName(best?.brawler_name, best?.brawler),24),
        portrait: best ? art(best.brawler, "", "tile-portrait") : "",
      },
      {
        title: "地图与模式",
        params: { view: "maps" },
        symbol: "analysis",
        detailParams: map && { view: "battles", mode: map.mode, map: map.map, eligible: "1",period:"24h",asof:topics.asof },
        portrait: map ? modeArt(map.mode, "topic-mode") : "",
        ...performanceReading(map, mapLabel(map?.map, map?.mode),24),
      },
      lineupTopic(topics),
      {
        title: "团队贡献",
        params: { view: "team", team_window: "100" },
        symbol: "star",
        tone: "topic-tile topic-star",
        portrait: icon("star"),
        value: a.star_games ? num((100 * a.stars) / a.star_games) : "—",
        unit: a.star_games ? "%" : "",
        note: a.star_games ? "乱斗明星率" : "暂无明星记录",
        basis: a.star_games
          ? "近 " + num(a.star_games) + " 场 3v3 · " + num(a.stars) + " 次"
          : "",
      },
    ], "点击数字查看明细", '<div class="analysis-recap">' + spotlightCard(a.spotlight) + '</div>')
  );
}
function trends() {
  if (q.metric === "cups")
    return timeline("cups", "总奖杯", "trophy", "杯", D.profile.trophies);
  if (q.metric === "elo")
    return timeline("elo", "排位积分", "ranked", "分", D.profile.rankedElo);
  return trendCard();
}
function filterContext(showHero = true) {
  const parts = [
    view === "battles" && q.queue !== "all" && queueLabel(q.queue),
    q.team_case && caseName(q.team_case),
    showHero && q.brawler && hero(q.brawler),
    q.mode && mode(q.mode),
    mapLabel(q.map, q.mode),
    q.enemies && "对方 " + hero(q.enemies),
    q.allies && "队友 " + hero(q.allies),
    q.lineup && "阵容 " + q.lineup.split("+").map(hero).join("、"),
    q.power && "等级 " + q.power,
    q.result && results[q.result],
    q.noted && "有笔记",
    q.favorite && "已收藏",
    q.eligible && "有效胜负平",
    q.archive === "only" && "仅存档",
    q.archive === "exclude" && "计入统计",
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
function battleReading(b) {
  if (b.conflict || b.round_only) return "";
  if (b.queue === "league") return "排位";
  return Number.isFinite(b.trophy_change) ? battleCupChange(b) : "";
}
function matchRow(b, showHero, group) {
  const result = outcomeKey(b);
  const outcome = b.placement > 0 ? "第 " + num(b.placement) + " 名" : results[result] || "—";
  const tone = result === "victory" ? "positive" : result === "defeat" ? "negative" : "neutral";
  const modeName = e(mode(b.mode, b.mode_id));
  const mapName = e(mapLabel(b.map,b.mode) || "地图未知");
  const name = heroName(b.brawler_name, b.brawler_id);
  const when = date(b.played_at, true);
  return (
    '<button class="log-match match" data-group="' + e(group) + '" data-id="' + e(b.played_at) + '">' +
    (showHero ? '<span class="match-stamp" data-tip="' + e(name) + '">' +
      art(b.brawler_id, name, "match-portrait") + '</span>' : "") +
    '<span class="row-body"><b class="match-heading ' + tone + '">' +
    '<span class="match-mode" data-tip-clip>' + modeName + '</span>' +
    '<span class="match-result">· ' + e(outcome) + '</span></b>' +
    '<small class="match-map" data-tip-clip>' + mapName + '</small></span>' +
    '<span class="row-tail">' + battleReading(b) +
    (b.archive_only || b.conflict || b.round_only ? '<small class="archive-tag">' +
      (b.archive_only ? "仅存档" : b.conflict ? "记录冲突" : "单回合") + '</small>' : '') +
    '<time datetime="' + e(b.played_at) + '" data-tip="' + e(when) + '">' + e(when.slice(-5)) + '</time></span>' +
    '<span class="chev" aria-hidden="true">›</span></button>'
  );
}
function sessionRows(rows, s) {
  return rows.map(b => matchRow(b, !s.brawler, s.id)).join("");
}
function sessionTime(s, withinDay = false) {
  const start = date(s.start, true),
    end = date(s.end, true);
  const beginning = withinDay ? start.slice(-5) : start;
  if (start === end) return beginning;
  const day = t => Date.parse(beijingDay.format(new Date(t)) + "T00:00:00Z");
  const days = (day(s.end) - day(s.start)) / 86400000;
  const finish = !days ? end.slice(-5) : days === 1 && withinDay ? "次日 " + end.slice(-5) : end;
  return beginning + " – " + finish;
}
function sessionTrophy(s) {
  const change = s.trophy_change;
  return change == null
    ? ""
    : '<b class="session-cups ' +
        changeTone(change) +
        '">' +
        cupChange(change) +
        "</b>";
}
function sessionContext(s) {
  const all = s.all_results;
  if (!all) return "";
  const cups = all.trophy_change == null ? "" : " · " + cupChange(all.trophy_change);
  return link(
    "同组 " + all.games + " 局 · " + sessionResults(all) + cups + " ›",
    { ...sessionLink(s), result: "" }, "session-context",
  );
}
function sessionMeta(s) {
  if (s.archive_only) return caption(e(sessionTime(s)) + " · " + s.games + " 局 · 仅存档");
  return (
    '<div class="session-meta"><span>' +
    e(sessionTime(s)) +
    "</span><span>" +
    e(sessionFacts(s)) +
    "</span><span>" +
    sessionResults(s) +
    (s.rate == null || s.all_results ? "" : " · " + pct(s.rate) + " 胜率") +
    "</span>" +
    sessionTrophy(s) +
    "</div>"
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
  const archiveInfo = D.archive_count > 0 && q.archive !== "only"
    ? '<div class="archive-info">' +
      link("计入统计 " + num(D.found - D.archive_count) + " 场", {archive:"exclude", session_page:""}) +
      link("仅存档 " + num(D.archive_count) + " 场 ›", {archive:"only", session_page:""}) +
      '</div>' : "";
  const tools =
    '<div class="log-tools"><span>' +
    num(D.found) +
    ' 场已记录对局</span>' + archiveInfo +
    '<div class="log-actions"><button id="onlyFavorites" class="filter-trigger" aria-pressed="' +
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
        sessionMeta(s) + sessionStrip(s) + sessionContext(s) +
          (s.archive_only ? "" : reviewActions(s, true)) +
          sessionRows(D.battles, s) +
          half +
          pager(D.page, D.pages, "page"),
        "full session-card",
      ) +
      "</section>"
    );
  }
  const groups = D.sessions || [];
  const localDay = new Intl.DateTimeFormat("sv-SE", { timeZone: q.tz });
  const dateTitle = new Intl.DateTimeFormat("zh-CN", {
    timeZone: q.tz,
    month: "long",
    day: "numeric",
    weekday: "short",
  });
  const today = localDay.format(new Date());
  const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400000)
    .toISOString()
    .slice(0, 10);
  let lastDay = "";
  return (
    '<section class="full journal-section">' +
    tools +
    extra +
    (groups.length
      ? groups
          .map((s, i) => {
            const start = new Date(s.start);
            const day = localDay.format(start);
            const dayLabel =
              day === today
                ? "今天"
                : day === yesterday
                  ? "昨天"
                  : dateTitle.format(start);
            const heading =
              day === lastDay
                ? ""
                : '<h2 class="session-day">' + e(dayLabel) + "</h2>";
            lastDay = day;
            const context = [
              !q.brawler && s.brawler_name && heroName(s.brawler_name, s.brawler),
              !q.mode && s.mode && mode(s.mode),
              !q.map && mapLabel(s.map,s.mode),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              heading +
              '<article class="session-card" data-session="' + e(s.id) + '"><details ' +
              (i === 0 ? "open" : "") +
              "><summary>" +
              (s.archive_only ? '<span class="browse-symbol">' + icon("book") + '</span>' : sessionAvatar(s)) +
              '<span class="row-body"><b>' +
              e(sessionTime(s, true)) +
              "</b>" +
              (context ? "<small>" + e(context) + "</small>" : "") +
              "<small>" +
              e(sessionFacts(s)) +
              '</small></span><span class="row-tail">' +
              sessionTrophy(s) +
              (s.archive_only ? '<small class="archive-tag">仅存档</small>' : s.all_results
                ? "<small>匹配 " + s.games + " 局</small>"
                : s.rate == null
                ? ""
                : "<small>" + pct(s.rate) + " 胜率</small>") +
              '</span><span class="chev">⌄</span></summary>' +
              '<div class="session-results">' +
              (s.archive_only ? "首份账号快照前的对局，不计入统计" : e(sessionResults(s))) +
              "</div>" +
              (s.all_results ? sessionContext(s) : sessionStrip(s)) +
              sessionRows(s.preview, s) +
              link(
                "复盘本组 " + num(s.games) + " 局 ›",
                sessionLink(s),
                "row-action",
              ) +
              "</details></article>"
            );
          })
          .join("")
      : blank("当前条件下没有已记录的比赛。")) +
    pager(D.session_page, D.session_pages, "session_page") +
    "</section>"
  );
}
function journalRecords(c) {
  if (!c?.games) return "";
  const tiles = [];
  function record(symbol, title, value, caption, params) {
    tiles.push(link('<span class="record-symbol">' + icon(symbol) + '</span><span class="record-name">' +
      e(title) + '</span><b>' + e(value) + '</b><small>' + e(caption) + '</small>' + icon("arrow"),
      params, "record-link"));
  }
  const logs = {view:"battles", period:"all", queue:"all", archive:"exclude"};
  if (c.run) record("fire", "最长连胜", num(c.run.n) + " 连胜",
    date(c.run.since, true).slice(0,5) + " · 查看赛程",
    {...logs, since:c.run.since, until:c.run.until, eligible:"1"});
  if (c.best_day) record("trophy", "单日最高净杯", cupChange(c.best_day.change),
    c.best_day.day.slice(5).replace("-", "/") + " · " + c.best_day.n + " 局有杯变",
    {...logs, queue:"trophy", period:"custom", from:c.best_day.day, to:c.best_day.day});
  if (c.hero) record("medal", "出场最多", heroName(D.names?.[c.hero.key], c.hero.key),
    num(c.hero.n) + " 战 · " + num(c.hero.w) + " 胜", {view:"heroes", brawler:c.hero.key, period:"all"});
  if (c.arena) record("target", "最常玩的地图", mapLabel(c.arena.key),
    num(c.arena.n) + " 战 · " + num(c.arena.w) + " 胜", {...logs, map:c.arena.key, eligible:"1"});
  return '<section class="full personal-records"><div class="section-line"><h2>个人纪录</h2><small>统计期内 · ' +
    num(c.active_days) + ' 个对战日</small></div><div class="record-grid">' + tiles.join("") +
    '</div></section>';
}

function milestoneList(events) {
  const item = m => {
    const title = m.kind === "hero" ? heroName(D.names?.[m.brawler],m.brawler) + " 突破 " + num(m.cups) + " 杯" :
      m.kind === "crossing" ? "突破 " + num(m.cups) + " 杯" : "开始记录战绩";
    const body = '<i></i><span><b>' + e(title) + '</b><small>' + e(date(m.t)) + '</small></span>';
    if (!m.since) return '<div class="milestone-row">' + body + '</div>';
    return link(body + icon("arrow"), {view:"battles",period:"all",archive:"exclude",
      since:m.since,until:m.t,brawler:m.brawler || ""}, "milestone-row");
  };
  if (!events.length) return blank("首份玩家记录到达后开始累积。");
  return events.slice(0,4).map(item).join("") + (events.length > 4 ?
    '<details class="more-events"><summary>其余 ' + (events.length-4) + ' 条记录</summary>' +
    events.slice(4).map(item).join("") + '</details>' : "") +
    (events.some(m=>m.since) ? caption("点开查看两份快照之间的对局") : "");
}

function personalLinks() {
  return '<div class="journal-links">' +
    link(icon("bookmark")+"收藏对局 <b>"+num(D.bookmarks?.length || 0)+"</b>"+icon("arrow"),
      {view:"battles",period:"all",favorite:"1",archive:""}, "library-link") +
    link(icon("pencil")+"复盘笔记 <b>"+num(D.noted?.length || 0)+"</b>"+icon("arrow"),
      {view:"battles",period:"all",noted:"1",archive:""}, "library-link") +
    '</div>';
}


function profileView() {
  const p = D.profile,
    events = [...(D.milestones || []), ...(D.career?.crossings || [])].sort((a,b)=>b.t.localeCompare(a.t));
  const identity =
    '<div class="career-name">' +
    art("profile-" + p.icon?.id, "玩家头像", "career-avatar") +
    "<div><h2>" +
    e(p.name || "个人档案") +
    '</h2><small>' +
    e(D.tag) +
    "</small><p>" +
    e(tier(p.rankedRankName)) +
    " · 赛季 " +
    num(p.rankedSeasonId) +
    "</p></div>" + (D.career?.games ? posterButton("career","","分享生涯") : "") + "</div>";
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
    journalRecords(D.career) +
    panel("生涯里程碑", milestoneList(events), "half") +
    panel(
      "英雄收藏",
      '<div class="collection">' +
        (D.collection_preview || [])
          .map((b) =>
            link(
              art(b.id, heroName(b.name, b.id)) +
                "<small>" +
                e(heroName(b.name, b.id)) +
                "</small><b>" + num(b.trophies) + " 杯</b>",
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
    '<div class="full profile-footer">' +
    panel("我的复盘", personalLinks(), "full journal-library") +
    panel(
      "偏好与关于",
      btn(
        "appearanceButton",
        themeAction(),
      ) +
        caption("战绩更新于 " + date(updateStamp(D)) + " · 北京时间") +
        '<details><summary>关于 Brawl Journal</summary><p>本应用为独立粉丝作品，未经 Supercell 背书。游戏美术 © Supercell，素材来自 Brawlify CDN。数字字体为 Barlow Semi Condensed。</p>' +
        '<p>地图胜率来自 <a href="https://www.brawlplanet.com/maps" target="_blank" rel="noopener noreferrer">Brawl Planet</a> 的社区奖杯对局。排除最新三位英雄后，每张图从已拥有且胜率高于 50% 的英雄中取前 10 位，等概率轮换。</p>' +
        '<p>宝石争霸占 50%，其他地图和久未出场的英雄平分 45%。另外 5% 来自 <a href="https://www.brawlplanet.com/powerleague/masters" target="_blank" rel="noopener noreferrer">大师及以上排位榜</a>，按场均段位达到大师 I 的全模式胜率选取前十。其他推荐缺数据时，优先由当前宝石图补位。</p></details>',
      "full",
    ) + "</div>"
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
// Keep unsubmitted notes only in memory, keyed by the archived match.
const noteDrafts = new Map();
async function save(obj, form) {
  const pending = noteDrafts.get(obj.battle);
  const res = await requestData("/api/annotation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  });
  const val = await res.json();
  if (!res.ok) throw Error(val.error || "保存失败");
  recentQueries.clear();
  loadedQuery = "";
  if (pending === noteDrafts.get(obj.battle)) noteDrafts.delete(obj.battle);
  if (!form.isConnected || !$("drawer").open) return;
  $("drawer").close();
  await load();
}
function formEvents(type, extra, removable, savedNote, revealDraft = true) {
  const form = $("editor");
  const id = extra.battle;
  const draft = noteDrafts.get(id);
  if (deviceNotes) extra.expected = draft?.expected ?? savedNote;
  const status = form.querySelector(".draft-status");
  const revert = form.querySelector(".draft-revert");
  const fields = ["text", "tags", "replay"].map(k => form.elements.namedItem(k));
  function track() {
    const dirty = fields.some(f => f.value !== f.defaultValue);
    if (dirty) noteDrafts.set(id, {...Object.fromEntries(fields.map(f => [f.name, f.value])), expected:extra.expected});
    else noteDrafts.delete(id);
    status.textContent = dirty ? "草稿未保存 · 刷新后清除" : "";
    revert.hidden = !dirty;
  }
  form.addEventListener("input", track);
  revert.onclick = () => {
    form.reset();
    if (deviceNotes) extra.expected=savedNote;
    form.querySelector(".note-conflict")?.remove();
    form.querySelector("#formerr").textContent="";
    track();
    fields[0].focus({ preventScroll: true });
  };
  if (draft) {
    for (const field of fields) field.value = draft[field.name];
    track();
    form.closest("details").open = true;
    if (revealDraft) form.scrollIntoView({ block: "nearest" });
  }
  async function submit(obj) {
    const submitButton = form.querySelector(".primary");
    if (submitButton.disabled) return;
    submitButton.disabled = true;
    for (const field of fields) field.readOnly = true;
    revert.disabled = true;
    try {
      await save(obj, form);
    } catch (err) {
      form.querySelector("#formerr").textContent = err.message;
      if (err.savedNote && form.isConnected) {
        form.querySelector(".note-conflict")?.remove();
        const box=document.createElement("div");
        box.className="note-conflict";
        const values=fields.map(f=>err.savedNote[f.name] || "");
        box.innerHTML = '<b>另一页保存的版本</b><p></p><button type="button" class="btn">保留当前输入，核对后再保存</button>';
        box.querySelector("p").textContent=values.filter(Boolean).join("\n") || "另一页已删除这局笔记。";
        box.querySelector("button").onclick=()=>{
          savedNote=extra.expected=err.savedNote;
          fields.forEach((f,i)=>{f.defaultValue=values[i];});
          box.remove();
          form.querySelector("#formerr").textContent="请核对当前输入，保存后将替换另一页的版本。";
          track();
          fields[0].focus();
        };
        form.prepend(box);
        box.scrollIntoView({block:"nearest"});
      }
    } finally {
      submitButton.disabled = false;
      for (const field of fields) field.readOnly = false;
      revert.disabled = false;
    }
  }
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    await submit({ type, ...extra, ...Object.fromEntries(new FormData(form)) });
  };
  if (removable)
    $("removeEntry").onclick = async () => {
      if (await confirmRemoval($("removeEntry"))) await submit({ type, ...extra, delete: true });
    };
}
function formEnd(removable) {
  return (
    '</div><div class="actions"><button class="btn primary">保存</button>' +
    '<button class="draft-revert textbtn" type="button" hidden>撤销编辑</button>' +
    (removable
      ? '<button type="button" class="btn" id="removeEntry">删除</button>'
      : "") +
    '<span id="formerr" role="status"></span></div><small class="draft-status" role="status"></small></form>'
  );
}
// Delay only the placeholder, never the request or the finished screen.
// Old controls must not be actionable under the new URL or match selection.
function deferPlaceholder(container, signal, show) {
  container.inert = true;
  const timer = show && setTimeout(() => {
    release();
    show();
  }, 120);
  function release() {
    clearTimeout(timer);
    signal.removeEventListener("abort", release);
    container.inert = false;
  }
  signal.addEventListener("abort", release, {once:true});
  return release;
}
function detail(id, options = {}) {
  const matches = reviewSequence(options.source, id);
  modal("单场复盘", "");
  const position = reviewPosition($("dialog-content"));
  const show = (stamp, direction) => {
    if (direction) position.capture();
    const match = matches.find(m => m.played_at === stamp);
    trails.select(stamp);
    ++detailId;
    loadReview(stamp, {...options, write:options.write && !direction}, direction,
      () => show(stamp, direction), match, position);
  };
  const removeControls = installReview($("drawer"), matches, id, replayUI, show);
  disposeReview = () => { position.dispose(); removeControls(); };
  show(id, 0);
}

async function loadReview(id, options, direction, retry, match, position) {
  const serial = detailId;
  detailRequest?.abort();
  detailRequest = new AbortController();
  const panel = $("dialog-content");
  const placeholder = () => {
    if (direction && panel.querySelector(".arena-sheet")) {
      // Keep the scroller at its current height for slow requests.
      panel.inert = true;
      panel.dataset.reviewPending = "正在读取这一局…";
    } else panel.innerHTML = matchSkeleton(match);
  };
  const release = direction && panel.querySelector(".arena-sheet")
    ? deferPlaceholder(panel, detailRequest.signal, placeholder) : placeholder();
  try {
    const res = await requestData("/api/battle?" + new URLSearchParams({ id }), {signal:detailRequest.signal});
    if (!res.ok) throw Error("读取对局失败");
    const b = await res.json();
    if (serial !== detailId || !$("drawer").open) return;
    release?.();
    delete panel.dataset.reviewPending;
    const raw = b.raw?.battle || {};
    const n = b.note || {};
    const sides = Array.isArray(raw.teams) && raw.teams.length ? raw.teams : [raw.players];
    const teams = sides.filter(side => Array.isArray(side) && side.length)
      .map(side => side.map(player => player && typeof player === "object" ? player : {}));
    const ordered = teams
      .slice()
      .sort(
        (a, b) =>
          Number(b.some((p) => p.tag === D.tag)) -
          Number(a.some((p) => p.tag === D.tag)),
      );
    const myTeam = ordered.find((t) => t.some((p) => p.tag === D.tag));
    const result = outcomeKey(b);
    const outcome = b.placement > 0 ? "第 " + num(b.placement) + " 名" : results[result] || "—";
    const change = b.queue === "trophy" ? battleReading(b) : "";
    const tone = result === "victory" ? "positive" : result === "defeat" ? "negative" : "";
    const board = battleBoard(b, ordered, myTeam, D.tag, replayUI, {outcome, tone, change});
    const compare =
      ordered.length === 2 && myTeam && ordered.flat().some(p => Number.isFinite(p.stats?.kills))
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
              const sum = vals.every(Number.isFinite) ? vals[0] + vals[1] : 0;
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
    const comparisons = groupsFor(options.source);
    const index = comparisons.findIndex(g => g.matches.some(m => m.played_at === id));
    const back = options.back || (index < 0 ? null : () =>
      openComparison(comparisons, replayUI, index, {[b.result]:id}));
    panel.innerHTML =
      '<div class="review-reading"><div class="arena-sheet" data-id="' + e(id) + '">' + board + '</div>' +
      (b.archive_only ? '<p class="archive-notice">仅存档 · 首份账号快照前的对局，不计入统计</p>' : "") +
      (b.conflict || b.round_only ? '<p class="archive-notice">' + (b.conflict ? "来源记录冲突" : "单回合记录") +
        " · 不计入胜率及逐局净杯</p>" : "") +
      (back ? '<button class="pair-return" type="button">‹ ' +
        (options.back ? "返回胜负对照" : "对照同图胜负") + '</button>' : "") +
      matchRanking(b.team_ranking, heroName) +
      compare +
      (raw.starPlayer
        ? caption("最佳玩家 · " + e(heroName(raw.starPlayer.brawler?.name, raw.starPlayer.brawler?.id)))
        : "") +
      '</div><div class="actions">' +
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
      (D.noted?.length && b.brawler_id && b.map ? link("同图同英雄笔记", {
        view:"battles",period:"all",queue:"all",brawler:b.brawler_id,map:b.map,mode:b.mode,
        result:"",eligible:"",archive:"",noted:"1",favorite:"",since:"",until:"",
        session:"",team_case:"",lineup:"",power:"",enemies:"",allies:"",
      }) : "") +
      "</div>" +
      '<details class="note-editor"><summary>' +
      (Object.keys(n).length ? "查看个人笔记" : "添加复盘笔记") +
      "</summary>" +
      caption(D.record_warning || (deviceNotes ? "仅保存在当前浏览器" : "保存在本机")) +
      '<form id="editor"><div class="formgrid">' +
      textArea("这局想记下什么", "text", n.text) +
      field("标签", "tags", n.tags) +
      field("回放链接", "replay", n.replay, "url") +
      formEnd(Boolean(Object.keys(n).length)) +
      "</details>";
    bindBoard(panel);
    if (direction && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      panel.querySelector(".review-reading").animate(
        [{opacity:.75,transform:`translateX(${direction*12}px)`},{opacity:1,transform:"none"}],
        {duration:165,easing:"cubic-bezier(.2,.7,.3,1)"});
    if (back) document.querySelector(".pair-return").onclick = back;
    $("shareSingle").onclick = () => shareDialog(shareModel("game", b, replayUI), D.profile.name,
      modal, () => detail(id, options));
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
        recentQueries.clear();
        loadedQuery = "";
        b.favorite = !b.favorite;
        button.setAttribute("aria-pressed", String(b.favorite));
        button.querySelector("span").textContent = b.favorite
          ? "已收藏"
          : "收藏这场对局";
        if (serial === detailId && $("bookmarkStatus"))
          $("bookmarkStatus").textContent = b.favorite
            ? "已保存在本设备"
            : "已取消收藏";
        if (q.favorite || document.querySelector(".match-trail,.journal-library")) {
          if ($("drawer").open)
            $("drawer").addEventListener("close", refreshAfterBookmark, { once: true });
          else load();
        }
      } catch {
        if (serial === detailId && $("bookmarkStatus"))
          $("bookmarkStatus").textContent = "保存失败，请重试。";
      } finally {
        button.disabled = false;
      }
    };
    formEvents("note", { battle: id }, Object.keys(n).length > 0, n, !direction);
    position.restore();
    if (!direction && (options.write || (q.noted && Object.keys(n).length))) {
      const field = $("editor").elements.namedItem("text");
      $("editor").closest("details").open = true;
      if (options.write) field.focus({preventScroll:true});
      field.scrollIntoView({block:"center"});
    }
  } catch (err) {
    if (serial === detailId && $("drawer").open) {
      release?.();
      delete panel.dataset.reviewPending;
      $("dialog-content").innerHTML = '<p class="caption">暂时无法读取这局战绩。</p><button class="btn" id="retryMatch">重试</button>';
      $("retryMatch").onclick = retry;
    }
  }
}
function refreshAfterBookmark() {
  load();
}
function bindCharts() {
  document.querySelectorAll("[data-chart]").forEach((node) => {
    if (chartObservers.has(node)) return;
    const cfg = charts[+node.dataset.chart],
      rate = cfg.kind === "winrate";
    const card = node.closest("section"),
      reading = card.querySelector("[data-reading]"),
      sub = card.querySelector("[data-chart-sub]"),
      change = card.querySelector("[data-window-change]");
    let selected = cfg.series.at(-1);
    const inspect = (p) => {
      selected = p;
      if (reading) reading.textContent = num(p.value);
      node.querySelector(".chart-date").textContent = pointLabel(
        p,
        cfg.kind,
        cfg.unit,
      );
      if (sub && rate)
        sub.textContent = p.team_case
          ? p.hit + " / " + p.n + " 场" + (p.gap ? " · 记录可能间断" : "")
          : windowResults(p.wins, p.losses, p.draws) +
            (p.gap ? " · 记录可能间断" : "");
      if (change) {
        change.hidden = p.delta == null;
        change.textContent = comparisonText(p.delta, Number(change.dataset.windowChange));
        const title = card.querySelector(".feature-head .metric-title h2");
        if (title) title.textContent = p === cfg.series.at(-1)
          ? "近 " + change.dataset.windowChange + " 局胜率"
          : "截至第 " + num(p.i) + " 局的 " + change.dataset.windowChange + " 局胜率";
      }
    };
    const action = node.querySelector(".chart-action");
    const prior = history.state?.trendPoint;
    const restore = rate && action && prior?.query === location.search && prior.chart === node.dataset.chart
      ? cfg.series.findIndex(p => p.t === prior.until && p.start === prior.since) : -1;
    if (action)
      action.onclick = () => {
        if (rate) {
          // Save once on drill-down. Pointer movement must never write history.
          const trendPoint = {query:location.search, chart:node.dataset.chart, since:selected.start, until:selected.t};
          try { history.replaceState({...history.state, trendPoint}, ""); } catch { /* Optional restoration. */ }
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
        } else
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
    chartInputs.set(node, {
      signature: JSON.stringify(cfg),
      selection: () => rate && action && selected && selected !== cfg.series.at(-1)
        ? {query:paintedRoute, chart:node.dataset.chart, since:selected.start, until:selected.t} : null,
      restore: () => { if (!cfg.compact && selected !== cfg.series.at(-1)) inspect(selected); }
    });
    chartObservers.set(
      node,
      chart(node, {
        points: cfg.series,
        peak: cfg.peak,
        kind: cfg.kind,
        unit: cfg.unit,
        interactive: !cfg.compact,
        timeZone: q.tz,
        initialIndex: restore,
        inspect,
      }),
    );
    if (restore >= 0 && document.activeElement === document.body)
      node.querySelector(".trend-plot")?.focus({preventScroll:true});
  });
}
function group() {
  return section(view);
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
  if (old.hasAttribute("data-chart") && next.hasAttribute("data-chart")) {
    const mounted = chartInputs.get(old);
    if (mounted && mounted.signature === JSON.stringify(charts[+next.dataset.chart])) {
      if (old.dataset.chart !== next.dataset.chart) old.dataset.chart = next.dataset.chart;
      mounted.restore();
      return;
    }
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
  if (selectedValue !== null && old.value !== selectedValue) old.value = selectedValue;
}
function reconcileChildren(parent, next) {
  const old = [...parent.childNodes],
    fresh = [...next.childNodes];
  // Keep a portrait attached to its hero when sorting or narrowing the gallery.
  if (parent.matches(".hero-gallery,.map-gallery") && old.length === parent.children.length &&
      fresh.length === next.children.length) {
    const key = node => node.getAttribute("href") || node.dataset.id;
    const existing = new Map([...parent.children].map(node=>[key(node),node]));
    [...next.children].forEach((node,i)=>{
      const match = existing.get(key(node));
      const before = parent.children[i] || null;
      if (!match) return parent.insertBefore(node,before);
      existing.delete(key(node));
      if (match !== before) parent.insertBefore(match,before);
      if (!match.isEqualNode(node)) reconcile(match,node);
    });
    for (const node of existing.values()) node.remove();
    return;
  }
  fresh.forEach((node, i) => {
    if (old[i]) reconcile(old[i], node);
    else parent.append(node);
  });
  old.slice(fresh.length).forEach((node) => node.remove());
}
function setMarkup(el, markup) {
  if (!markup && !el.hasChildNodes()) return;
  const next = document.createElement("template");
  next.innerHTML = markup;
  reconcileChildren(el, next.content);
}
function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}
function setHidden(el, hidden) {
  if (el.hidden !== hidden) el.hidden = hidden;
}
function showRange(dates) {
  const range = $("rangeCoverage");
  setHidden(range,!showPeriodRange(q));
  if (range.hidden) return setText(range,"");
  let coverage = coveredDates(dates);
  const end = Date.parse(q.asof);
  if (Number.isFinite(end) && ["24h","168h"].includes(q.period)) {
    coverage = date(end-parseInt(q.period)*3600000,true)+" – "+date(end,true);
  }
  setText(range, periodName() + (coverage ? " · " + coverage : ""));
}
function updateTabs(tab) {
  // A quick page response can arrive halfway through the highlight motion.
  // Preserve the live links and their animation state across that handoff.
  const links = $("nav").querySelectorAll("a[data-tab]");
  if (links.length === tabs.length) {
    for (const a of links) {
      const key = a.dataset.tab, href = topLink(key);
      if (a.getAttribute("href") !== href) a.setAttribute("href",href);
      if (tab !== key) a.removeAttribute("aria-current");
      else if (!a.hasAttribute("aria-current")) a.setAttribute("aria-current","page");
    }
    return;
  }
  setMarkup(
    $("nav"),
    tabs
      .map(
        ([v, label, key]) =>
          '<a data-go data-tab="' + v + '" href="' +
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
}
function shellChrome() {
  const tab = group(),
    child = tab !== view || (view === "battles" && q.session);
  const depth = child ? "detail" : "root";
  if (document.body.dataset.view !== view) document.body.dataset.view = view;
  if (document.body.dataset.depth !== depth) document.body.dataset.depth = depth;
  const title = pageTitle(q);
  setText($("title"),title);
  if (document.title !== title + " · Brawl Journal") document.title = title + " · Brawl Journal";
  updateTabs(tab);
  setHidden($("account"),view !== "overview");
  if (view === "overview")
    setText($("account"),beijingDateLabel.format(new Date()));
  else setHidden($("overviewUpdated"),true);
  setHidden($("backSection"),!child);
  if (child) {
    const back = $("backSection"), href = topLink(tab);
    if (back.getAttribute("href") !== href) back.setAttribute("href", href);
    setText(back, "‹ " + views[tab]);
  }
  setMarkup($("subnav"), view === "trends" ? trendSwitch() : "");
}
// Keep only these two small summaries. Never retain a log, roster or detail
// screen. An inactive grid is detached, with no duplicate IDs in the document.
const summaryGrids = new Map();
const isSummary = () => view === "overview" || view === "analysis";
let renderedDay, displayedCups, homeFrame;
function finishVisuals(quiet) {
  document.querySelectorAll(".scoreboard-hero,.daily-art img").forEach(frameHero);
  if (!systemMotion.matches && !quiet) {
    document.querySelectorAll(".chart-series,.chart-area").forEach(p=>p.classList.add("plot-entrance"));
    document.querySelectorAll(".recent-session .trail-track").forEach(rail=>{
      [...rail.children].forEach((b,i)=>b.style.setProperty("--delay",Math.min(12*i,270)+"ms"));
      rail.classList.add("appear");
    });
  }
  if (view !== "overview") return;
  const el=document.querySelector(".scorecard .large"), end=D.profile.trophies, start=displayedCups;
  displayedCups=end;
  if (systemMotion.matches || !el || !Number.isFinite(start) || !Number.isFinite(end) || start === end) return;
  const now=performance.now();
  function update(t) {
    if (!el.isConnected || end !== displayedCups) return;
    const f=Math.min(1, Math.max(0,(t-now)/420));
    el.textContent=num(Math.round(end-(end-start)*(1-f)**3));
    if(f<1)requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}
function render(quiet = false) {
  if (!D) return;
  dismissTooltip();
  renderedDay = beijingDay.format(new Date());
  showRange(D.observed_dates);
  setMarkup(
    $("profileShortcut"),
    art("profile-" + D.profile.icon?.id, "", "avatar-img") +
      '<span class="rail-label">' + e(D.profile.name || "我的档案") + '</span>',
  );
  const galleryTime = isHeroGallery(q) && isStale(D);
  if (view === "overview" || view === "heroes") {
    const updated = $("overviewUpdated");
    // The previous public cache format didn't retain the edition's timestamp.
    const showStamp = view === "overview" ? !deviceNotes || D.published : galleryTime;
    const stamp = showStamp ? updateStamp(D) : null;
    setHidden(updated,!stamp);
    if (stamp) {
      if (updated.dateTime !== stamp) updated.dateTime = stamp;
      const short = date(stamp, true);
      const today = beijingDay.format(new Date(stamp)) === beijingDay.format(new Date());
      setText(updated, "最近更新 " + (today ? short.slice(-5) : short) + " · 北京时间");
    }
  }
  if (!quiet) updateFilters();
  const message =
    collectionWarning(D) || (isStale(D) && view !== "overview" && !galleryTime
        ? "最近更新 " + date(updateStamp(D), true) + " · 北京时间"
        : D.health.gaps.length
          ? "部分日期的对局可能记录不全。"
          : "");
  if (!$("message").dataset.networkError) {
    setHidden($("message"),!message);
    setText($("message"),message);
  }
  if (D.offline) {
    $("message").dataset.networkError = "true";
    $("message").innerHTML = '正在显示已缓存的战绩。 <button class="textbtn" id="retry">重试</button>';
    $("message").hidden = false;
  }
  const content = $("content"), current = content.firstElementChild;
  const retained = summaryGrids.get(view);
  const reuse = retained || (quiet && current?.matches(".grid:not(.sk-layout)") ? current : null);
  const grid = reuse || document.createElement("div");
  if (!reuse) grid.className = "grid";
  renderCards(grid, current);
  if (isSummary()) summaryGrids.set(view, grid);
  if (grid !== current) {
    // CSS animations restart when a detached element is inserted again.
    if (retained) {
      grid.querySelectorAll(".plot-entrance").forEach(el => el.classList.remove("plot-entrance"));
      grid.querySelectorAll(".trail-track.appear").forEach(el => el.classList.remove("appear"));
    }
    content.replaceChildren(grid);
  }
  for (const [node, dispose] of chartObservers) {
    if (!node.isConnected && ![...summaryGrids.values()].some(saved => saved.contains(node))) {
      dispose();
      chartObservers.delete(node);
    }
  }
  restoreJournal();
  bindHeatmap();
  bindCharts();
  const historyPlot = content.querySelector(".daily-history");
  if (historyPlot) bindDailyHistory(historyPlot, activityWindow, activityDay, day=>{activityDay=day;});
  syncDeck();
  observeReadings();
  trails.refresh();
  // Even the first visit to Overview from Analysis already has its data.
  // Drawing the line from zero here looks like another loading cycle.
  finishVisuals(quiet || Boolean(retained) || (isSummary() && current?.matches(".grid:not(.sk-layout)")));
  scheduleHero();
  scheduleTopics();
}
function renderCards(grid, current) {
  // An exact, still-current return can remount the cards and chart directly.
  // Day changes, expired recommendations and new data still use reconciliation.
  if (view === "overview" && grid !== current && homeFrame?.data === D &&
      homeFrame.day === renderedDay && homeFrame.grid === grid) {
    const until = grid.querySelector(".daily-pick")?.dataset.until;
    if (!until || Number(until) > Date.now()) {
      charts = homeFrame.charts;
      return;
    }
  }
  charts = [];
  const html = {
    overview,
    analysis: analysisHome,
    matchups,
    team: () =>
      teamPage(D.team_views?.[q.team_window]?.[q.team_result || "all"] ?? D.team, {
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
    profile: profileView,
  }[view]();
  // An inert template avoids fetching images for cards we are about to reuse.
  const next = document.createElement("template");
  next.innerHTML = html;
  const old = [...grid.children],
    fresh = [...next.content.children];
  fresh.forEach((card, i) => {
    // Include off-screen data too. The first visible heatmap cells alone
    // cannot detect updates to a hero lower in the table.
    const signature =
      card.outerHTML + (card.classList.contains("map-matrix")
        ? JSON.stringify(heatType === "map" ? D.cells : D.hero_modes) : "") +
      JSON.stringify(
        [...card.querySelectorAll("[data-chart]")].map(
          (n) => charts[+n.dataset.chart],
        ),
      );
    if (old[i] && cardSignatures.get(old[i]) === signature) return;
    cardSignatures.set(card, signature);
    if (old[i]) {
      reconcile(old[i], card);
      if (old[i].parentNode === grid) cardSignatures.set(old[i], signature);
    } else grid.append(card);
  });
  old.slice(fresh.length).forEach((el) => el.remove());
  if (view === "overview") homeFrame = {data:D, day:renderedDay, grid, charts};
}
const SUMMARY_TAG = "#8RGR8UJP";
function summaryKey() {
  return "bj.summary.v5:" + [SUMMARY_TAG, q.tz, q.period, "all"].join("/");
}
function readSummary() {
  if (view !== "overview") return null;
  try {
    const entry = JSON.parse(localStorage.getItem(summaryKey()));
    if (entry?.data?.tag !== SUMMARY_TAG || !entry.data.sessions || entry.schema !== 5) return null;
    const data = entry.data;
    if (!("last_played_brawler" in data) && data.health?.last) {
      // Older cached summaries only identify the last pick when the last match
      // is in the preview or every match in that session used one brawler.
      const session = data.sessions.find(s => s.end === data.health.last);
      const match = session?.preview?.find(row => row.played_at === data.health.last);
      if (match?.brawler_id) data.last_played_brawler = { id: match.brawler_id, name: match.brawler_name };
      else if (session?.brawler) data.last_played_brawler = { id: session.brawler, name: session.brawler_name };
    }
    return entry;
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
    "published",
    "health",
    "sessions",
    "milestones",
    "snap",
    "collection_size",
    "analysis_tiles",
    "today_cups",
    "today_elo",
    "today_play",
    "daily_pool",
    "map_picks",
    "ranked_picks",
    "last_twenty",
    "last_played_brawler",
    "week_results",
    "observed_dates",
    "mode_ids",
  ];
  const projection = Object.fromEntries(fields.map((k) => [k, data[k]]));
  projection.noted = [];
  try {
    localStorage.setItem(
      summaryKey(),
      JSON.stringify({
        schema: 5,
        time: updateStamp(data) || new Date().toISOString(),
        data: projection,
      }),
    );
  } catch {}
}
// A journal opens the newest group by default. Only a user's other
// disclosures and active gestures need to defer a background refresh.
function readingBusy() {
  return document.hidden || document.activeElement?.matches("input,textarea,select") ||
    document.querySelector("dialog[open], .trend-plot:focus, .trend-plot:active, .day-scrub:active, #heroLane.dragging, .match-trail:active, #content details[open]:not(.session-card > details)");
}
const journalStates = new Map();
function rememberJournal() {
  const groups = document.querySelectorAll("#content article[data-session]");
  if (!groups.length) return;
  const key = positionKey(paintedRoute);
  const state = new Map([...groups].map(g => [g.dataset.session, g.querySelector("details").open]));
  journalStates.delete(key);
  journalStates.set(key, state);
  if (journalStates.size > 20) journalStates.delete(journalStates.keys().next().value);
}
function restoreJournal() {
  if (view !== "battles" || q.session) return;
  const state = journalStates.get(positionKey(paintedRoute));
  if (!state) return;
  for (const group of $("content").querySelectorAll("article[data-session]"))
    if (state.has(group.dataset.session)) group.querySelector("details").open = state.get(group.dataset.session);
}
const journalRows = () => $("content").querySelectorAll(".log-match[data-id],article[data-session] > details > summary");
const journalRowKey = n => n.dataset.id ? "game/"+n.dataset.id : "group/"+n.closest("article").dataset.session;
function journalAnchor() {
  if (view !== "battles" || !scrollY) return null;
  const header = document.querySelector("header");
  const top = getComputedStyle(header).position === "sticky" ? header.getBoundingClientRect().bottom : 0;
  const visible = [...journalRows()].find(n => {
    const r = n.getBoundingClientRect();
    return r.height && r.bottom > top && r.top < innerHeight;
  });
  return visible && {key:journalRowKey(visible), top:visible.getBoundingClientRect().top};
}
function restoreJournalAnchor(anchor) {
  if (!anchor || view !== "battles") return;
  const current = [...journalRows()].find(n => journalRowKey(n) === anchor.key);
  if (current?.offsetHeight) window.scrollBy(0,current.getBoundingClientRect().top-anchor.top);
}
function rememberPage() {
  if (!D || document.body.dataset.phase !== "ready" || $("filters").dataset.pending) return;
  rememberJournal();
  const state = {};
  if (isHeroGallery(q)) state.gallery = galleryState();
  if (hasDirectory()) state.directory = directoryState();
  for (const node of $("content").querySelectorAll("[data-chart]")) {
    const point = chartInputs.get(node)?.selection();
    if (point) state.trendPoint = point;
  }
  const place = {
    search:paintedRoute, state, y:scrollY, anchor:journalAnchor(),
    panels:view === "battles" ? [] : [...$("content").querySelectorAll("details")].map(el=>el.open),
    scrolls:[...$("content").querySelectorAll(".scroll")].map(el=>[el.scrollLeft, el.scrollTop])
  };
  tabPages.set(group(), place);
  const key = positionKey(paintedRoute);
  position.delete(key);
  position.set(key, place);
  if (position.size > 32) position.delete(position.keys().next().value);
}
function restorePage(place) {
  if (place?.panels?.length) $("content").querySelectorAll("details").forEach((el,i)=>{
    if (i < place.panels.length) el.open = place.panels[i];
  });
  if (place?.scrolls?.length) $("content").querySelectorAll(".scroll").forEach((el,i)=>{
    if (place.scrolls[i]) el.scrollTo(...place.scrolls[i]);
  });
  window.scrollTo(0, place?.y || 0);
  restoreJournalAnchor(place?.anchor);
}
let lastRead = 0;
async function load(background = false, retry = false, destination) {
  if (background && ($("content").getAttribute("aria-busy") === "true" || (!retry && readingBusy()))) return;
  read();
  if (hasDirectory() && paintedRoute !== location.search) {
    const saved = history.state?.directory;
    directory = saved?.view === view ? saved : {term:"",limits:{}};
    mapSort = directory.mapSort || "games";
    matchupSort = directory.matchupSort || "games";
    matrixTerm = directory.matrixTerm || "";
    heatType = directory.heatType || "map";
  }
  if (isHeroGallery(q) && paintedRoute !== location.search && history.state?.gallery) {
    ({heroRole,heroSearch,sortHero,roleSort,deckHero,deckOffset=0} = history.state.gallery);
    deckKey = galleryKey();
  }
  const route = location.search,
    serial = ++requestId;
  request?.abort();
  request = new AbortController();
  const sameScreen = Boolean(D) && screenKey(paintedRoute) === screenKey(route);
  const place = destination || position.get(positionKey(route));
  const query = journalQuery();
  const prior = recentQueries.get(query);
  const previous = prior?.day === beijingDay.format(new Date()) && Date.now()-prior.time < 1800000 ? prior : null;
  const cached = previous && previous.revision === dataRevision && Date.now()-previous.time < 55000 &&
    !$("message").dataset.networkError;
  const inPlace = D && query === loadedQuery;
  const navigating = !background && !retry && (!D || paintedRoute !== route || $("filters").dataset.pending);
  const visibleGrid = $("content").firstElementChild?.matches(".grid:not(.sk-layout)");
  const home = navigating && visibleGrid && view === "overview" && !inPlace && !cached &&
    !$("message").dataset.networkError && currentOverview();
  if (navigating && (inPlace || cached || home)) {
    const pending = $("filters").dataset.pending;
    failedTarget = "";
    delete $("filters").dataset.pending;
    setText($("switchStatus"), "");
    if (!inPlace) {
      D = home || previous.data;
      if (home) rememberQuery(query, home);
      loadedQuery = query;
      contentSignature = "";
    }
    paintedRoute = route;
    if (document.body.dataset.phase !== "ready") document.body.dataset.phase = "ready";
    if (!sameScreen || view === "battles" || view === "trends") shellChrome();
    if (sameScreen && (view !== "team" || !inPlace || pending)) updateFilters();
    render(sameScreen);
    if ($("content").getAttribute("aria-busy") === "true") $("content").setAttribute("aria-busy","false");
    if (!sameScreen) restorePage(place);
    // Navigation superseded the previous reader. If a poll is due, attach
    // to the transport's shared refresh without clearing the visible grid.
    if (isSummary() && !cached) refreshVisible();
    return;
  }
  const switching =
    sameScreen && positionKey(route) !== positionKey(paintedRoute);
  let preview = false, release;
  if (!background) {
    failedTarget = "";
    if (sameScreen) {
      // Leave the current header and readings in place until the response is
      // ready. Only the active control and the progress indicator change now.
      if (view === "battles" || view === "trends") shellChrome();
      const filterControl = updateFilters();
      if (switching) {
        filterControl.dataset.pending = "true";
        $("switchStatus").textContent = "正在更新筛选结果";
      }
    } else {
      loadedQuery = "";
      const saved = previous || readSummary();
      if (saved) {
        shellChrome();
        preview = true;
        document.body.dataset.phase = "ready";
        D = saved.data;
        paintedRoute = route;
        render();
        restorePage(place);
      } else {
        D = null;
        const placeholder = () => {
          shellChrome();
          $("message").hidden = true;
          showRange();
          $("overviewUpdated").hidden = true;
          showSkeleton(q);
          window.scrollTo(0, 0);
        };
        if (visibleGrid) {
          updateTabs(group());
          setText($("switchStatus"), "正在加载" + pageTitle(q));
          // Leave the last real frame in place when returning home even if
          // the local API or the device record store is slow. Tabs stay live.
          release = deferPlaceholder(document.querySelector("main"), request.signal,
            view === "overview" ? null : placeholder);
        } else placeholder();
      }
    }
    $("content").setAttribute("aria-busy", "true");
  }
  try {
    const res = await requestData("/api/journal?" + query, {
      signal: request.signal, background: background || preview, retry,
    });
    if (!res.ok) throw Error("暂时无法加载战绩。");
    const val = await res.json();
    if (view === "overview" && !deviceNotes && !("last_played_brawler" in val)) {
      val.last_played_brawler = await lastLocalBrawler(val, request.signal).catch(() => null);
    }
    if (serial !== requestId) return;
    const stale = isStale(val);
    const sign = JSON.stringify({
      ...val,
      status: {
        warnings: [
          collectionWarning(val),
        ],
        stale,
        updated: view === "overview" || view === "profile" || stale ? updateStamp(val) : undefined,
      },
      period_end: undefined,
      published: undefined,
      health: { gaps: val.health.gaps },
    });
    if (background && !retry && readingBusy()) return;
    if (release) {
      release();
      shellChrome();
    }
    lastRead = Date.now();
    if (view === "overview") saveSummary(val);
    const changed = !D || route !== paintedRoute || document.body.dataset.phase !== "ready";
    if (document.body.dataset.phase !== "ready") document.body.dataset.phase = "ready";
    D = val;
    loadedQuery = query;
    rememberQuery(query, val);
    if (!changed && background && sign === contentSignature) {
      if (view === "overview") retryCoverArt();
      if ($("message").dataset.networkError && !D.offline) {
        $("message").hidden = true;
        delete $("message").dataset.networkError;
      }
      return;
    }
    delete $("message").dataset.networkError;
    const keepPlace = !changed && view === "battles";
    const restore = keepPlace ? journalAnchor() : null;
    if (keepPlace) rememberJournal();
    contentSignature = sign;
    paintedRoute = route;
    render(sameScreen || preview || (background && !changed));
    restoreJournalAnchor(restore);
    // Animate the new page only. Keep the persistent hit area stationary
    // when returning from a dialog and switching tabs in quick succession.
    if (changed && !sameScreen && !preview && !release && !isSummary() && !systemMotion.matches)
      $("content").firstElementChild?.animate(
        [{ opacity: 0.65 }, { opacity: 1 }],
        { duration: 160, easing: "ease-out" },
      );
    if (changed && !sameScreen) restorePage(place);
  } catch (err) {
    if (err.name !== "AbortError" || !request.signal.aborted) {
      if (serial !== requestId) return;
      if (release) {
        release();
        shellChrome();
        showRange();
        window.scrollTo(0, 0);
      }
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
          updateFilters();
        }
      }
      document.body.dataset.phase = D ? "ready" : "error";
      const notice = $("message");
      notice.dataset.networkError = "true";
      notice.hidden = !D;
      if (!D) {
        notice.replaceChildren();
        $("filters").replaceChildren();
        $("content").innerHTML =
          '<section class="empty-state" role="status"><img src="./media/journal-symbol-7d23889d06be3135.svg" alt=""><h2>暂时无法加载战绩</h2>' +
          '<p>请检查网络连接，稍后再试。</p><div class="actions"><button type="button" class="btn primary" id="retry">重试</button>' +
          (view === "battles" && (q.context || q.session || q.period !== "all" || q.favorite || q.noted)
            ? '<a class="textbtn" data-go href="' + e(href({view:"battles",tz:journalZone})) + '">查看全部对局</a>' : "") +
          '</div></section>';
      } else {
        notice.innerHTML = '暂时无法更新，正在显示上次记录。 <button class="textbtn" id="retry">重试</button>';
      }
      $("content").setAttribute("aria-busy", "false");
    }
  } finally {
    if (serial === requestId) {
      delete $("filters").dataset.pending;
      setText($("switchStatus"), "");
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
    herosort: () => {
      if (heroRole) {
        roleSort = el.value;
      } else sortHero = el.value;
    },
    mapsort: () => (mapSort = el.value),
  };
  if (handlers[el.id]) {
    handlers[el.id]();
    if (el.id === "mapsort") rememberDirectory();
    render(true);
  }
});
// A horizontal swipe pages the same time range as the two arrow controls.
let periodGesture;
$("content").addEventListener("pointerdown", ev => {
  const target = ev.target.closest(".period-groups");
  periodGesture = target && ev.isPrimary ? { target, x:ev.clientX, y:ev.clientY, id:ev.pointerId } : null;
});
$("content").addEventListener("pointercancel", () => { periodGesture = null; });
$("content").addEventListener("pointerup", ev => {
  const g=periodGesture;
  periodGesture=null;
  if (!g || g.id!==ev.pointerId || !g.target.isConnected) return;
  const dx=ev.clientX-g.x;
  if (Math.abs(dx)<40 || Math.abs(dx)<1.5*Math.abs(ev.clientY-g.y)) return;
  const page = activityPage + (dx>0 ? 1 : -1);
  const button=g.target.closest(".period-chart").querySelector('[data-activity-page="'+page+'"]');
  if (button && !button.disabled) {
    const cancel=event=>{ if (g.target.contains(event.target)) { dismissTooltip(); event.stopImmediatePropagation(); } };
    document.addEventListener("click",cancel,true);
    setTimeout(()=>document.removeEventListener("click",cancel,true),300);
    button.click();
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "matrixSearch") {
    matrixTerm = ev.target.value;
    setMarkup($("matrixRows"),heatmap());
    bindHeatmap();
    rememberDirectory();
  }
  if (ev.target.id === "directorySearch") {
    directory = {term:ev.target.value, limits:{}};
    for (const list of $("content").querySelectorAll("[data-directory]"))
      updateDirectory(list.dataset.directory);
    rememberDirectory();
  }
  if (ev.target.id === "herosearch") {
    heroSearch = ev.target.value;
    refreshGallery();
  }
});
function refreshGallery() {
  const rows = $("herorows");
  setMarkup(rows,heroRows());
  syncDeck();
  cardSignatures.delete(rows.closest(".hero-collection"));
}
document.addEventListener("submit", (ev) => {
  if (ev.target.id === "dates") {
    ev.preventDefault();
    go(Object.fromEntries(new FormData(ev.target)));
  }
});
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button");
  if (!el) return;
  if (el.dataset.more) {
    const key = el.dataset.more;
    const count = directory.limits[key] || limits[key];
    directory.limits[key] = count + (key==="maps" ? 12 : 25);
    const list = el.closest("[data-directory]");
    updateDirectory(key);
    rememberDirectory();
    list.querySelectorAll("a[data-go]")[count]?.focus({preventScroll:true});
    return;
  }
  if (el.id === "compareRoles") return compareRoles();
  if (el.id === "roleOverview") return modal("职业画像", '<div id="roleProfile">'+roleCard()+'</div>');
  if (el.id === "roleStats") return showRoleStats();
  if (el.hasAttribute("data-hero-role")) return selectHeroRole(el.dataset.heroRole);
  if (el.hasAttribute("data-activity-page")) {
    activityPage = Number(el.dataset.activityPage);
    render(true);
    return;
  }
  if (el.dataset.activityMetric) {
    if (el.dataset.activityMetric === activityMetric) return;
    activityMetric = el.dataset.activityMetric;
    for (const button of el.parentElement.children) {
      button.setAttribute("aria-pressed", String(button === el));
      $(button.getAttribute("aria-controls")).hidden = button !== el;
    }
    return;
  }
  if (el.classList.contains("review-open"))
    return openComparison(groupsFor(getSession(el.dataset.group)),replayUI);
  if (el.dataset.poster) {
    const data = el.dataset.poster === "career" ? D : getSession(el.dataset.group);
    if (data) shareDialog(shareModel(el.dataset.poster, data, replayUI, D.health?.gaps), D.profile.name, modal);
    return;
  }
  if (el.dataset.historyField) {
    modal(
      "历史表现变化",
      historyDetail(D.combat, el.dataset.historyField, date),
    );
    return;
  }
  if (el.classList.contains("match")) {
    const key = el.dataset.group || el.closest(".session-card")?.querySelector("[data-trail]")?.dataset.trail;
    return detail(el.dataset.id, {source:key ? getSession(key) : null});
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
      case "heatType":
        if (v === heatType) return;
        heatType = v;
        matrixTerm = "";
        rememberDirectory();
        document.querySelector(".map-matrix .scroll")?.scrollTo(0,0);
        break;
      case "matchupSort":
        matchupSort = v;
        rememberDirectory();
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
    case "swapLineup":
      swapLineup();
      break;
    case "spotlight": {
      const pair = D.analysis_tiles.spotlight;
      openComparison([pair], replayUI, 0, {defeat:pair.loss,victory:pair.win});
      break;
    }
    case "nextHero":
      updateDailyHero(el.closest(".daily-pick"), true);
      scheduleHero();
      break;
    case "jumpMaps":
      $("directorySearch")?.closest("section")?.scrollIntoView({block:"start"});
      $("directorySearch")?.focus({preventScroll:true});
      break;
    case "jumpHeat":
      $("heatType")?.closest("section")?.scrollIntoView({ block: "start" });
      $("heatType")?.querySelector("button.on")?.focus({ preventScroll: true });
      break;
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
      navigate(topLink("profile"), "profile");
      break;
    case "clearContext":
      go({
        ...Object.fromEntries(localKeys.map((key) => [key, ""])),
        ...(view === "battles" ? { queue: "all" } : {}),
        ...(view === "heroes" ? { brawler: q.brawler } : {}),
      });
      break;
    case "clear":
      go({
        archive: "",
        context: "",
        team_case: "",
        session: "",
        session_page: "",
        period: "all",
        queue: "all",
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
        favorite: "",
      });
      break;
    case "retry":
      if (failedTarget) {
        const target = failedTarget;
        failedTarget = "";
        navigate(target);
      } else load(false, true);
      break;
    case "close":
      $("drawer").close();
      break;
    case "appearanceButton":
    case "settings":
      theme = theme === "dark" ? "light" : "dark";
      savePreference("journal-theme", theme);
      applyTheme();
      break;
  }
});
let recordsTimer;
window.addEventListener("journal-records-changed", () => {
  recentQueries.clear();
  loadedQuery="";
  lastRead=0;
  clearTimeout(recordsTimer);
  const sync=()=>{ if (!readingBusy()) load(true); };
  if ($("drawer").open) $("drawer").addEventListener("close",sync,{once:true});
  else recordsTimer=setTimeout(sync,80);
});
window.addEventListener("online", () => {
  if ($("message").dataset.networkError && !failedTarget && !$("drawer").open) load(true, true);
});
window.addEventListener("popstate", () => {
  rememberPage();
  if ($("drawer").open) $("drawer").close();
  load();
});
load();
function refreshVisible() {
  if (!readingBusy() && !failedTarget && Date.now()-lastRead >= 55000) {
    if (
      D &&
      paintedRoute === location.search &&
      renderedDay !== beijingDay.format(new Date())
    ) {
      if (view === "overview")
        $("account").textContent = beijingDateLabel.format(new Date());
      render(true);
    }
    load(true);
  }
}
// Mobile browsers suspend timers while the app is in the background.
document.addEventListener("visibilitychange", refreshVisible);
window.addEventListener("pageshow", event => { if (event.persisted) refreshVisible(); });
setInterval(refreshVisible, 60000);
