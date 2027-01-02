// Browse the same edition that supplied the clicked link. The publisher fixes
// session boundaries and team evidence before any device-specific filtering.
const decoded = new WeakMap();
function groups(index) {
  if (!decoded.has(index)) {
    decoded.set(index, index.groups.map(([id, rows]) => [id, rows.map(values => {
      const row = Object.fromEntries(index.fields.map((k, i) => [k, values[i]]));
      row.brawler_id = row.brawler ? Number(row.brawler) : null;
      row.brawler_name = index.names[row.brawler] || null;
      row.valid = !row.archive_only && !row.conflict && !row.round_only &&
        ["victory","defeat","draw"].includes(row.result);
      return row;
    })]));
  }
  return decoded.get(index);
}

function dateFilter(q, index, day, now) {
  const period = q.period || "all";
  if (period === "all") return () => true;
  if (period === "season") return r => r.played_at >= index.season;
  if (period === "24h" || period === "168h") {
    const end = q.asof ? Math.min(now, Date.parse(q.asof)) : now;
    if (!Number.isFinite(end)) throw Error("时间范围无效");
    const start = end - parseInt(period) * 3600000;
    return r => {
      const t = Date.parse(r.played_at);
      return t >= start && t <= end;
    };
  }
  if (period === "custom") {
    if (!q.from || !q.to || q.from > q.to) throw Error("日期范围无效");
    return r => {
      const d = day(r.played_at);
      return d >= q.from && d <= q.to;
    };
  }
  if (!["7","30","90"].includes(period)) throw Error("时间范围无效");
  const first = new Date(Date.parse(day(now) + "T00:00:00Z") - (Number(period)-1)*86400000);
  const start = first.toISOString().slice(0, 10);
  return r => day(r.played_at) >= start;
}

function lineup(row) {
  return [row.brawler, ...row.allies].sort().join("+");
}
function totals(rows) {
  let w = 0, l = 0, d = 0, cups = 0, cupCount = 0, duration = 0, timed = 0;
  for (const r of rows) {
    if (r.archive_only || r.conflict || r.round_only) continue;
    if (r.valid) {
      if (r.result === "victory") w++;
      else if (r.result === "defeat") l++;
      else d++;
    }
    if (r.queue === "trophy" && r.trophy_change != null) {
      cups += r.trophy_change;
      cupCount++;
    }
    if (r.duration != null) {
      duration += r.duration;
      timed++;
    }
  }
  const n = w + l + d;
  return {games:rows.length, w, l, d, n, rate:n ? 100*w/n : null,
    trophy_change:cupCount ? cups : null, trophy_change_n:cupCount,
    duration:timed ? duration : null, duration_n:timed};
}
function summary({id, rows, unfiltered, original}, detail) {
  const shared = key => rows.every(r => r[key] === rows[0][key]) ? rows[0][key] : null;
  const base = {id, start:rows[0].played_at, end:rows.at(-1).played_at,
    preview:rows.slice(-3).reverse(), mode:shared("mode"), map:shared("map")};
  if (rows[0].archive_only)
    return {...base, archive_only:true, games:rows.length, heroes:[], brawler:null, archive_matches:rows};
  const heroes = new Map();
  for (const [last, row] of rows.entries()) {
    const id = row.brawler;
    if (id) heroes.set(id, {id, name:row.brawler_name, games:(heroes.get(id)?.games || 0)+1, last});
  }
  const timeline = rows.map(r => ({...r, result:r.valid ? r.result : null,
    trophy_change:r.conflict || r.round_only || r.queue !== "trophy" ? null : r.trophy_change,
    trio:!r.placement && r.allies.length === 2 && r.enemies.length === 3}));
  const result = {...base, ...totals(rows), queue:shared("queue"), brawler:shared("brawler"),
    brawler_name:shared("brawler_name"), timeline,
    outcomes:timeline.map(m => ({victory:"W",defeat:"L",draw:"D"})[m.result] || "?").join(""),
    heroes:[...heroes.values()].sort((a,b)=>b.games-a.games || b.last-a.last).slice(0,4)};
  if (original?.length > rows.length) {
    result.group_games = original.length;
    if (detail) result.full_session = summary({id, rows:original}, false);
  }
  if (unfiltered) result.all_results = totals(unfiltered);
  if (detail && rows.length >= 6) {
    const mid = Math.floor(rows.length/2);
    result.halves = [totals(rows.slice(0,mid)), totals(rows.slice(mid))];
  }
  return result;
}

function cooccurrence(rows) {
  const by = (keys, name) => {
    const bins = new Map();
    for (const r of rows) for (const k of keys(r)) {
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k).push(r);
    }
    return [...bins].map(([k, games]) => ({[name]:k, ...totals(games), last:games.at(-1).played_at}))
      .sort((a,b) => b.games-a.games);
  };
  return {allies:by(r=>r.allies,"hero"), enemies:by(r=>r.enemies,"hero"),
    lineups:by(r=>r.allies.length && r.enemies.length ? [lineup(r)] : [],"key")};
}

export function browse(index, q, changes, now = Date.now()) {
  if (index?.version !== 1) return;
  const matchups = q.view === "maps" && q.matchups === "1";
  if (!matchups && q.view !== "battles") return;
  const calendar = new Intl.DateTimeFormat("sv-SE",{timeZone:q.tz || "Asia/Shanghai"});
  const day = value => calendar.format(new Date(value));
  const inRange = dateFilter(q,index,day,now);
  const all = groups(index);
  const queues = (q.queue || "all").split(",").map(k=>k==="other" ? "trophy" : k);
  const evidence = index.cases.indexOf(q.team_case);
  const archived = !matchups && !q.eligible && !q.team_case && q.archive !== "exclude";
  let mode = q.mode;
  if (mode && !index.options.mode.includes(mode)) {
    const aliases = new Set(all.flatMap(([,rows])=>rows.filter(r=>r.legacy_mode===mode).map(r=>r.mode)));
    if (aliases.size === 1) mode = [...aliases][0];
  }
  const accepts = r =>
    (!r.archive_only || archived) && (q.archive !== "only" || r.archive_only) &&
    (queues.includes("all") || queues.includes(r.queue)) &&
    (!mode || mode === r.mode) && (!q.map || q.map === r.map) &&
    (!q.brawler || q.brawler === r.brawler) && (!q.power || q.power === String(r.brawler_power)) &&
    (!q.allies || r.allies.includes(q.allies)) && (!q.enemies || r.enemies.includes(q.enemies)) &&
    (!q.lineup || lineup(r) === q.lineup) && inRange(r);
  const selected = [], observed = [];
  for (const [id, games] of all) {
    const rows = games.filter(accepts);
    if (!rows.length) continue;
    observed.push(...rows);
    if (matchups) continue;
    const candidates = rows.filter(r =>
      (!q.eligible || r.valid) && (!q.team_case || r.cases.includes(evidence)) &&
      (!q.noted || changes.notes[r.played_at]) && (!q.favorite || changes.favorites[r.played_at]) &&
      (!q.since || r.played_at >= q.since) && (!q.until || r.played_at <= q.until));
    const filtered = candidates.filter(r => !q.result || r.result === q.result ||
      (q.result === "placement" && r.placement != null));
    if (filtered.length) selected.push({id,rows:filtered,original:games,unfiltered:q.result ? candidates : null});
  }
  // Sessions are newest first but events within each session are chronological.
  observed.sort((a,b) => a.played_at < b.played_at ? -1 : a.played_at > b.played_at ? 1 : 0);
  const common = {options:index.options, names:index.names, observed_dates:observed.length ?
    [day(observed[0].played_at),day(observed.at(-1).played_at)] : []};
  if (matchups) return {...common, co:cooccurrence(observed)};
  const focus = q.session && selected.find(s=>s.id===q.session);
  const listed = q.session ? focus?.rows || [] : selected.flatMap(s=>s.rows);
  const pages = Math.max(1,Math.ceil(listed.length/20));
  const page = Math.max(1,Math.min(Number(q.page)||1,pages));
  const session_pages = Math.max(1,Math.ceil(selected.length/8));
  const session_page = Math.max(1,Math.min(Number(q.session_page)||1,session_pages));
  return {...common, found:listed.length, archive_count:listed.filter(r=>r.archive_only).length,
    session_page, session_pages, page, pages,
    sessions:selected.slice((session_page-1)*8,session_page*8).map(s=>summary(s,false)),
    selected_session:focus ? summary(focus,true) : null,
    battles:focus ? [...listed].reverse().slice((page-1)*20,page*20) : []};
}
