import { esc as e, icon, num, cupChange, objectiveName } from "./charts.js?v=6e3cf40d128dcb11";
import { mapLabel, mapImage } from "./map-names.js?v=6e3cf40d128dcb11";

const mark = { victory:"W", defeat:"L", draw:"D" };
const outcome = { victory:"胜", defeat:"负", draw:"平" };
const clock = (m, date) => date(m.played_at, true).slice(-5);
const points = m => !m.conflict && !m.round_only && m.queue === "trophy" && Number.isFinite(m.trophy_change) ? cupChange(m.trophy_change) : "";
const nameOf = (m, ui) => ui.heroName(m.brawler_name, m.brawler);

export function reviewGroups(matches) {
  const groups = new Map();
  for (const m of matches.slice().reverse()) {
    if (!m.trio || !m.brawler || !m.map || !m.mode || !["victory","defeat"].includes(m.result)) continue;
    const key = JSON.stringify([m.queue,m.mode,m.map,m.brawler]);
    if (!groups.has(key)) groups.set(key, { ...m, name:m.brawler_name, matches:[] });
    groups.get(key).matches.push(m);
  }
  return [...groups.values()].filter(g => g.matches.some(m=>m.result !== g.matches[0].result));
}

export function groupsFor(s) {
  const groups = reviewGroups(s?.timeline || []);
  return groups.length ? groups : s?.review ? [s.review] : [];
}

function describe(m, ui) {
  return [clock(m, ui.date), nameOf(m,ui), ui.mode(m.mode, m.mode_id),
    m.placement ? "第 " + m.placement + " 名" : outcome[m.result] || "未计", points(m)].filter(Boolean).join(" · ");
}

function interrupted(matches, i, gaps) {
  return i > 0 && gaps.some(([,cut])=>matches[i-1].played_at < cut && cut <= matches[i].played_at);
}
export function longestRun(matches, gaps = []) {
  let run = 0, longest = 0;
  matches.forEach((m,i)=>{
    run = m.result === "victory" ? (interrupted(matches,i,gaps) ? 1 : run + 1) : 0;
    longest = Math.max(longest, run);
  });
  return longest;
}

// Keep individual marks usable on small screens. Dragging is handled by the
// parent so the preview follows a finger even when a mark is only a few px wide.
export function ribbon(matches, key, ui, data, groupGames) {
  if (!matches?.length) return "";
  const marked = new Set([...(data.noted || []), ...(data.bookmarks || [])]);
  const parts = [];
  const gaps = data.health?.gaps || [];
  const summary = key === "twenty";
  for (const [i,m] of matches.entries()) {
    const cut = interrupted(matches,i,gaps);
    const noted = marked.has(m.played_at);
    const label = describe(m,ui) + (noted?" · 有记录":"");
    parts.push('<button type="button" class="play-mark mark-' + (mark[m.result] || "unknown") +
      (noted ? " annotated" : "") + (cut ? " cut" : "") +
      '" tabindex="' + (i===0 ? 0 : -1) + '" aria-label="' + e(label) +
      '" data-pos="' + i + '" data-stamp="' + e(m.played_at) + '"><i></i></button>');
  }
  let legend = "";
  if (!summary) {
    const partial = groupGames > matches.length;
    const longest = partial ? 0 : longestRun(matches, gaps);
    const caption = partial ? "筛选 " + matches.length + " / " + groupGames + " 局" : longest >= 2 ? "最高 " + longest + " 连胜" : "逐局记录";
    legend = '<div class="trail-legend"><span>点按复盘 · 滑动预览</span><span>' + caption + '</span></div>';
  }
  return '<div class="match-trail" data-trail="' + e(key) + '">' +
    '<div class="trail-track" ' + (summary ? 'id="twenty-track" ' : '') + 'role="group" aria-label="逐局赛果，由早到晚。点按复盘，滑动预览">' +
    parts.join("") + '</div>' + legend + '<div class="trail-preview" hidden></div></div>';
}

export function installTrails(container, open) {
  let active, selected, gesture, blankTap, timer, blockedBy;
  const target = el => el?.closest?.(".play-mark");
  const cursor = stamp => container.querySelector(".compact-plot .trend-plot")?.setMatchCursor?.(stamp);
  // Selection belongs to a battle, not to focus or a position in a rolling list.
  function syncSelection() {
    container.querySelectorAll(".play-mark,.quick-game").forEach(b=>{
      if (b.dataset.stamp === selected) b.setAttribute("aria-current","true");
      else b.removeAttribute("aria-current");
    });
    cursor(active?.dataset.stamp ?? selected);
  }
  function select(stamp) {
    clearTimeout(timer);
    clear();
    selected=stamp;
    syncSelection();
  }
  function preview(button) {
    if (!button || active === button) return;
    clear();
    active=button;
    const trail = button.closest(".match-trail");
    const tip = trail.querySelector(".trail-preview");
    tip.textContent = button.getAttribute("aria-label");
    tip.hidden = false;
    button.classList.add("inspecting");
    const stamp = button.dataset.stamp;
    container.querySelectorAll(".play-mark").forEach(b => {
      if (b.dataset.stamp === stamp) b.classList.add("paired-mark");
    });
    cursor(stamp);
  }
  function clear() {
    if (!active) return;
    active.closest(".match-trail")?.querySelector(".trail-preview")?.setAttribute("hidden","");
    active.classList.remove("inspecting");
    container.querySelectorAll(".paired-mark").forEach(b=>b.classList.remove("paired-mark"));
    cursor(selected);
    active=null;
  }
  document.addEventListener("pointerdown",ev=>{
    if(!ev.isPrimary || ev.button!==0) return;
    blockedBy=null;
    blankTap=null;
    if(ev.target.closest("dialog") || (!selected && !active && !ev.target.closest(".match-trail")))return;
    // Mobile browsers can retarget a tap under the strip to a nearby button.
    // Use the actual contact point, and never treat a dialog/backdrop as blank.
    const hit=ev.pointerType==="touch" ? document.elementFromPoint(ev.clientX,ev.clientY) : ev.target;
    if(!hit?.closest("dialog,button,a,input,label,select,textarea,summary,[role=button]")) {
      blankTap={x:ev.clientX,y:ev.clientY,id:ev.pointerId};
      return;
    }
    const b=target(ev.target);
    if(!b || !container.contains(b)) return;
    const rail=b.parentElement;
    gesture={rail,x:ev.clientX,y:ev.clientY,id:ev.pointerId};
    clearTimeout(timer);
    timer=setTimeout(()=>{ if (gesture) {blockedBy="gesture";preview(b);} },340);
  });
  container.addEventListener("pointermove",ev=>{
    if(!gesture) {
      if(ev.pointerType==="mouse") preview(target(ev.target));
      return;
    }
    if(gesture.id!==ev.pointerId)return;
    const dx=Math.abs(ev.clientX-gesture.x), dy=Math.abs(ev.clientY-gesture.y);
    if (Math.max(dx,dy)<6 && !blockedBy) return;
    blockedBy="gesture"; clearTimeout(timer);
    if(dy>dx && dy>12) { clear();return; }
    const nodes=gesture.rail.children;
    const hit=target(document.elementFromPoint(ev.clientX,ev.clientY) || {});
    if (hit?.parentElement === gesture.rail) preview(hit);
    else {
      // Keep following the nearest mark across gaps and slanted edges.
      let nearest, distance = Infinity;
      for (const node of nodes) {
        const box = node.getBoundingClientRect();
        const d = Math.abs(ev.clientX - box.x - box.width/2);
        if (d < distance) { distance = d; nearest = node; }
      }
      preview(nearest);
    }
  });
  function end(ev) {
    if(blankTap?.id===ev.pointerId) {
      const tap=blankTap;
      blankTap=null;
      blockedBy="blank";
      if(ev.type==="pointerup" && Math.hypot(ev.clientX-tap.x,ev.clientY-tap.y)<10) {
        target(document.activeElement)?.blur();
        if(selected || active)select(null);
      }
      return;
    }
    if(!gesture || ev.pointerId!==gesture.id)return;
    gesture=null;clearTimeout(timer);
    if(ev.type==="pointercancel") {blockedBy="gesture";clear();}
    else if(ev.pointerType!=="mouse") timer=setTimeout(clear,1400);
  }
  window.addEventListener("pointerup",end);
  window.addEventListener("pointercancel",end);
  container.addEventListener("pointerout",ev=>{
    if(!gesture && ev.pointerType==="mouse" && target(ev.target) && !target(ev.relatedTarget || {})) clear();
  });
  container.addEventListener("focusin",ev=>{
    const b=target(ev.target);
    // WebKit may restore focus-visible to the opener on dialog dismissal.
    if(b?.matches(":focus-visible") && b.dataset.stamp!==selected)preview(b);
  });
  container.addEventListener("focusout",ev=>{if(target(ev.target))clear();});
  container.addEventListener("keydown",ev=>{
    const b=target(ev.target); if(!b)return;
    if(ev.key==="Escape") {clear();return;}
    const next={ArrowRight:b.nextElementSibling,ArrowLeft:b.previousElementSibling,
      Home:b.parentElement.firstElementChild,End:b.parentElement.lastElementChild}[ev.key];
    if(!next) return;
    ev.preventDefault();b.tabIndex=-1;next.tabIndex=0;next.focus();preview(next);
  });
  container.addEventListener("click", ev=>{
    const b=target(ev.target);if(!b)return;
    ev.preventDefault();ev.stopPropagation();
    if (blockedBy && ev.detail) {
      if(blockedBy==="blank")b.blur();
      return;
    }
    open(b.dataset.stamp,b.closest(".match-trail").dataset.trail);
  });
  return {select, refresh(){if(selected)syncSelection();}};
}

export function contrast(loss, win, kind) {
  const fields = [["damage_dealt","伤害"],["deaths","次阵亡"],["kills","次击杀"]];
  const evidence=fields.find(([k])=>Number.isFinite(loss[k]) && Number.isFinite(win[k]) && loss[k]!==win[k]);
  let lead = "";
  if(evidence) {
    const [k,unit]=evidence, diff=loss[k]-win[k];
    lead = "败局" + (diff>0?"多":"少") + (k==="damage_dealt"?"打了 ":"了 ") +
      num(Math.abs(diff)) + (k==="damage_dealt"?" 点":" ")+unit;
    if (k!=="deaths" && Number.isFinite(loss.deaths) && loss.deaths===win.deaths)
      lead+="，两局都阵亡 "+num(loss.deaths)+" 次";
    lead+="。";
  }
  const question = {
    gemsHeld:"最后一次抢宝石时，你离持宝石的队友有多远？",
    hotZoneTime:"最后一次进圈前，队友能覆盖你的路线吗？",
    goalsScored:"最后一次攻防转换时，球和对手各在什么位置？",
    safeDamage:"最后一波交手时，什么时机适合转火金库？",
    bountyStars:"领先或落后时，你选择交战的位置有什么不同？",
  }[kind] || "两局第一次交手时，你和队友的站位有什么不同？";
  return {lead, question};
}

export function openComparison(groups, ui, groupIndex=0, chosen={}) {
  const g = groups[groupIndex];
  if (!g) return;
  const matches = g.matches.slice().reverse();
  const selected = {};
  for(const type of ["defeat","victory"]) selected[type]=matches.find(m=>m.played_at===chosen[type] && m.result===type) ||
    matches.filter(m=>m.result===type).at(-1);
  const title = m => ui.heroName(m.name,m.brawler) + " · " + mapLabel(m.map,m.mode);
  const picker=groups.length>1 ? ui.choice("同图对照",groups.map((v,i)=>[i,title(v)+" · "+ui.queue(v.queue)]),groupIndex,{id:"review-group",compact:true})
    : "<b>"+e(title(g))+"</b>";
  const description = e(ui.mode(g.mode))+" · "+e(ui.queue(g.queue))+" · "+
    matches.filter(m=>m.result==="victory").length+" 胜 "+matches.filter(m=>m.result==="defeat").length+" 负";
  const marks=matches.map((m,i)=>'<button class="pick-result '+m.result+'" data-pair="'+i+
    '" type="button"><b>'+outcome[m.result]+'</b><time>'+clock(m,ui.date)+'</time></button>').join("");
  ui.modal("同图胜负对照",'<div class="review-head">'+ui.art(g.brawler, "")+
    '<div>'+picker+'<small>'+description+'</small></div></div>'+
    (matches.length > 2 ? '<div class="pick-caption">点选一胜一负<span>按时间排列</span></div>' : '')+
    '<div class="review-select" role="group" aria-label="点选胜局和败局"' + (matches.length===2 ? ' hidden' : '') + '>'+marks+
    '</div><div id="review-values" aria-live="polite"></div>');
  const $=id=>document.getElementById(id);
  const rail=document.querySelector(".review-select");
  if ($("review-group")) $("review-group").onchange=ev=>openComparison(groups,ui,Number(ev.target.value));
  const returnHere=()=>openComparison(groups,ui,groupIndex,{
    victory:selected.victory.played_at,defeat:selected.defeat.played_at
  });
  function draw(){
    const {defeat:loss,victory:win}=selected;
    for (const [i,b] of [...rail.children].entries())
      b.setAttribute("aria-pressed",String(selected[matches[i].result]===matches[i]));
    const row = (label, a, b, format = num) => {
      const max = Math.max(a, b);
      const bar = v => format === num && v >= 0 && max > 0 && a != null && b != null
        ? '<i style="width:' + (100 * v / max) + '%"></i>' : "";
      return '<div><strong>' + format(a) + bar(a) + '</strong><span>' + label +
        '</span><strong>' + format(b) + bar(b) + '</strong></div>';
    };
    const kind = loss.objective?.type || win.objective?.type;
    const metric = m => m.objective?.type === kind ? m.objective.value : null;
    const {lead, question} = contrast(loss,win,kind);
    const open = (m, title) => '<button type="button" class="btn" data-id="' +
      e(m.played_at) + '">' + title + ' ›</button>';
    const sameDay = ui.date(loss.played_at).slice(0,-5) === ui.date(win.played_at).slice(0,-5);
    const heading = (m,label) => {
      const date = ui.date(m.played_at,true);
      return '<b><span>'+label+'</span><time datetime="'+e(m.played_at)+'">'+
        e(sameDay ? date.slice(-5) : date)+'</time></b>';
    };
    $("review-values").innerHTML = '<div class="compare-legend">'+heading(loss,"败局")+heading(win,"胜局")+'</div>'+
      '<div class="review-metrics">' +
      (kind ? row(objectiveName(kind), metric(loss), metric(win)) : "") +
      row("阵亡", loss.deaths, win.deaths) + row("击杀", loss.kills, win.kills) +
      row("输出伤害", loss.damage_dealt, win.damage_dealt) +
      (loss.duration > 0 && win.duration > 0 ? row("时长", loss.duration, win.duration, ui.duration) : "") +
      (g.queue === "trophy" && [loss,win].some(m=>Number.isFinite(m.trophy_change))
        ? row("杯变", loss.trophy_change, win.trophy_change, cupChange) : "") +
      '</div><div class="review-actions">' + open(loss, "复盘败局") + open(win, "复盘胜局") + '</div>'+
      '<div class="review-prompt">'+(lead?'<strong>'+e(lead)+'</strong>':'')+
      '<p>'+e(question)+'</p><button type="button" class="write-pair">'+icon("pencil")+'记下败局要点</button></div>';
    $("review-values").onclick=ev=>{
      const b=ev.target.closest("button");if(!b)return;
      ui.detail(b.dataset.id || loss.played_at, {source:{timeline:matches}, back:returnHere, write:!b.dataset.id});
    };
  }
  rail.onclick=ev=>{
    const b=ev.target.closest("[data-pair]");if(!b)return;
    const m=matches[+b.dataset.pair];selected[m.result]=m;draw();
  };
  draw();
  const active=rail.querySelector('[aria-pressed="true"]:last-of-type') || [...rail.querySelectorAll('[aria-pressed="true"]')].at(-1);
  if (active) rail.scrollLeft=Math.max(0,active.offsetLeft-rail.offsetLeft-rail.clientWidth+active.offsetWidth+4);
}

// Keep one navigation surface while individual detail requests come and go.
// The originating list (including its filters) is the whole review boundary.
export function reviewSequence(source, stamp) {
  const rows = source?.timeline?.length ? source.timeline : source?.archive_matches || source?.preview || [];
  const matches = [...new Map(rows.filter(m => m.played_at).map(m => [m.played_at, m])).values()];
  return matches.some(m => m.played_at === stamp)
    ? matches.sort((a,b) => a.played_at.localeCompare(b.played_at)) : [];
}

// One reading position belongs to the open sequence, not to each game.
// Keep the requested landmark even across games that have no such section.
export function reviewPosition(panel) {
  let active = false, place = null, y = 0, height = 0, width = 0;
  const expanded = new Set();
  const sections = [".match-estimate", ".note-editor"];
  const landmarks = [".arena-summary", ".arena-roster", ".match-estimate", ".squad-label", ".note-editor"];
  function onScroll() {
    // A taller viewport can clamp scrollTop before ResizeObserver is called.
    // That is not a request to change the user's reading position.
    if (!active || panel.clientHeight !== height || panel.clientWidth !== width) return;
    const next = Math.max(0,Math.min(panel.scrollTop,panel.scrollHeight-height));
    if (Math.abs(next-y) < 1) return;
    y = next;
    place = null;
  }
  function capture() {
    if (!active) return; // Another step while a previous request is pending.
    onScroll();
    if (!place) {
      place = {y};
      const top = panel.getBoundingClientRect().top;
      // Prefer the section being read, not a fragment of the preceding row.
      if (y > 0) for (const selector of landmarks) {
        const node = panel.querySelector(selector);
        if (!node) continue;
        const offset = node.getBoundingClientRect().top - top;
        if (offset <= height * .4) place = {y,selector,offset};
      }
    }
    for (const selector of sections) {
      const section = panel.querySelector(selector);
      if (section) section.open ? expanded.add(selector) : expanded.delete(selector);
    }
    active = false;
  }
  function move(target) {
    panel.style.removeProperty("--review-space");
    height = panel.clientHeight;
    width = panel.clientWidth;
    // Absorb a missing caption or temporary toolbar movement near the end.
    // Never manufacture a screen of empty space for a much shorter match.
    const missing = Math.ceil(target + height - panel.scrollHeight);
    if (missing > 0 && missing <= Math.min(140,height*.35))
      panel.style.setProperty("--review-space",missing+"px");
    panel.scrollTop = Math.max(0,target);
    y = panel.scrollTop;
  }
  function restore() {
    for (const selector of expanded) {
      const section = panel.querySelector(selector);
      if (section) section.open = true;
    }
    const anchor = place?.selector && panel.querySelector(place.selector);
    const target = anchor ? panel.scrollTop + anchor.getBoundingClientRect().top -
      panel.getBoundingClientRect().top - place.offset : place?.y ?? panel.scrollTop;
    move(target);
    active = true;
  }
  const resize = new ResizeObserver(() => {
    if (!active || (height === panel.clientHeight && width === panel.clientWidth)) return;
    const editing = panel.contains(document.activeElement) && document.activeElement.matches("textarea,input,select");
    move(editing ? panel.scrollTop : y);
  });
  resize.observe(panel);
  panel.addEventListener("scroll",onScroll,{passive:true});
  return {capture, restore, dispose() {
    resize.disconnect();
    panel.removeEventListener("scroll",onScroll);
    panel.style.removeProperty("--review-space");
    panel.removeAttribute("data-review-pending");
    panel.inert = false;
  }};
}

export function installReview(drawer, matches, stamp, ui, show) {
  const panel = drawer.querySelector("#dialog-content");
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const count = matches.length;
  let current = matches.findIndex(m => m.played_at === stamp);
  let nav, track, zoom;
  drawer.classList.add("in-review");
  function dispose() {
    lifetime.abort();
    nav?.remove();
    track?.remove();
    zoom?.close();
    drawer.classList.remove("in-review", "has-sequence");
  }
  panel.addEventListener("click", ev => {
    const opener = ev.target.closest(".arena-map");
    if (opener) zoom = enlargeMap(opener);
  }, {signal});
  if (count < 2) return dispose;
  drawer.classList.add("has-sequence");
  nav = document.createElement("div");
  nav.className = "review-steps";
  nav.innerHTML = `<button type="button" aria-label="上一局">${icon("arrow")}<span>上一局</span></button>
    <b aria-live="polite" aria-atomic="true"></b>
    <button type="button" aria-label="下一局"><span>下一局</span>${icon("arrow")}</button>`;
  drawer.querySelector("#close").before(nav);
  const [prev, counter, next] = nav.children;
  track = document.createElement("div");
  track.className = "review-track";
  track.innerHTML = `<div tabindex="0" role="slider" aria-label="逐局赛果，由早到晚" aria-valuemin="1"
    aria-valuemax="${count}">${matches.map(m =>
      '<i aria-hidden="true" class="mark-' + (mark[m.result] || "unknown") + '"></i>').join("")}</div>
    <output hidden></output>`;
  panel.before(track);
  const [rail, tip] = track.children;
  let pointer, lit;
  function highlight(index, preview = false) {
    lit?.classList.remove("here");
    lit = rail.children[index];
    lit.classList.add("here");
    const game = matches[index];
    const label = describe({...game, brawler:game.brawler || game.brawler_id}, ui);
    rail.setAttribute("aria-valuenow",index+1);
    rail.setAttribute("aria-valuetext",`第 ${index+1} 局 · ${label}`);
    tip.hidden = !preview;
    if (preview) tip.textContent = `${index+1} / ${count}　${label}`;
  }
  function select(index) {
    if (!matches[index] || !drawer.open) return;
    highlight(index);
    const delta = index - current;
    current = index;
    if ((index === 0 && document.activeElement === prev) || (index === count-1 && document.activeElement === next))
      rail.focus({preventScroll:true});
    prev.disabled = index === 0;
    next.disabled = index === count-1;
    counter.innerHTML = `${index+1} <span>/ ${count}</span>`;
    if (delta) {
      if (panel.contains(document.activeElement)) rail.focus({preventScroll:true});
      show(matches[index].played_at, Math.sign(delta));
    }
  }
  select(current);
  prev.onclick = () => select(current-1);
  next.onclick = () => select(current+1);
  function at(ev) {
    const rect = rail.getBoundingClientRect();
    return Math.max(0,Math.min(count-1,Math.floor((ev.clientX-rect.left)*count/rect.width)));
  }
  rail.onpointerdown = ev => {
    if (!ev.isPrimary || ev.button !== 0) return;
    pointer = ev.pointerId;
    rail.setPointerCapture(pointer);
    highlight(at(ev),true);
  };
  rail.onpointermove = ev => {
    if (pointer === ev.pointerId && lit !== rail.children[at(ev)]) highlight(at(ev),true);
  };
  rail.onpointerup = ev => {
    if (pointer !== ev.pointerId) return;
    pointer = null;
    select(at(ev));
  };
  rail.onlostpointercapture = rail.onpointercancel = ev => {
    if (ev.target !== rail) return;
    pointer = null;
    highlight(current);
  };
  drawer.addEventListener("keydown", ev => {
    if (zoom?.open || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey ||
        ev.target.closest("input,textarea,select,form,[contenteditable]") || pointer != null) return;
    const index = {ArrowLeft:current-1, ArrowRight:current+1, Home:0, End:count-1}[ev.key];
    if (Number.isInteger(index)) {
      ev.preventDefault();
      select(index);
    }
  },{signal});
  bindSwipe(panel, delta => select(current + delta), signal);
  return dispose;
}

function bindSwipe(panel, step, signal) {
  let drag, blockClick = false;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  panel.addEventListener("pointerdown", ev => {
    blockClick = false;
    const sheet = ev.target.closest(".review-reading");
    if (!ev.isPrimary || ev.button !== 0 || !sheet ||
        ev.target.closest("button:not(.arena-map),a,input,textarea,select,summary")) return;
    drag = {x:ev.clientX, y:ev.clientY, id:ev.pointerId, sheet};
  },{signal});
  panel.addEventListener("pointermove", ev => {
    if (ev.pointerId !== drag?.id) return;
    const dx = ev.clientX-drag.x, dy = ev.clientY-drag.y;
    if (!drag.moving) {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 9) return;
      if (Math.abs(dx) < Math.abs(dy)*1.35) { drag=null; return; }
      panel.setPointerCapture(ev.pointerId);
      drag.moving = blockClick = true;
    }
    if (!quiet.matches)
      drag.sheet.style.transform = `translateX(${Math.tanh(dx/120)*30}px)`;
  }, {signal});
  function finish(ev) {
    // Touch implicitly captures the target row before capture moves to the panel.
    if (ev.type === "lostpointercapture" && ev.target !== panel) return;
    if (ev.pointerId !== drag?.id) return;
    const dx = ev.clientX-drag.x;
    const {sheet, moving} = drag;
    drag = null;
    sheet.style.transform = "";
    if (moving && sheet.isConnected && ev.type === "pointerup" &&
        Math.abs(dx) >= Math.min(68,panel.clientWidth*.12)) step(dx < 0 ? 1 : -1);
  }
  for (const type of ["pointerup","pointercancel","lostpointercapture"])
    panel.addEventListener(type,finish,{signal});
  panel.addEventListener("click", ev => {
    if (blockClick && ev.detail) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      blockClick = false;
    }
  }, {capture:true,signal});
}

function enlargeMap(opener) {
  const preview = document.createElement("dialog");
  preview.className = "map-preview";
  preview.setAttribute("aria-label","地图示意");
  const image = opener.querySelector("img");
  preview.innerHTML = `<header><b>${e(image.alt)}</b><button class="dialog-close" type="button" aria-label="关闭地图">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
    <div></div><small>地图示意 · Brawlify　地形可能随版本变化</small>`;
  preview.querySelector("div").append(image.cloneNode());
  document.body.append(preview);
  preview.querySelector("button").onclick = () => preview.close();
  preview.addEventListener("click",ev => {
    if (ev.target === preview) preview.close();
  });
  preview.addEventListener("close", () => preview.remove(), {once:true});
  preview.showModal();
  return preview;
}

const playerHero = player => player?.brawler || player?.brawlers?.[0] || {};

function starOf(players, star) {
  if (!star) return null;
  // Local data may have the same masked tag for several players. Mirrors
  // with ambiguous identity must not get two star badges.
  const id = playerHero(star).id;
  const candidates = players.filter(p => (!id || String(playerHero(p).id) === String(id)) &&
    (!star.tag || p.tag === star.tag));
  return (star.tag || id) && candidates.length === 1 ? candidates[0] : null;
}

const mainStats = [
  {key:"damageDealt", label:"输出"},
  {key:"damageTaken", label:"承伤"},
  {key:"healing", label:"治疗"},
];

function matchCups(queue, teams, myTeam, tag) {
  if (queue !== "trophy" || !myTeam || teams.length !== 2 || teams.some(t => t.length !== 3)) return "";
  const allies = myTeam.filter(p => p.tag !== tag);
  const rivals = teams.find(t => t !== myTeam);
  if (allies.length !== 2 || !teams.flat().every(p => Number.isFinite(playerHero(p).trophies))) return "";
  const mean = team => num(Math.round(team.reduce((sum,p) => sum + playerHero(p).trophies,0) / team.length));
  return `<dl class="arena-cups" aria-label="本局英雄平均杯数，取整">
    <div><dt>队友均杯</dt><dd>${mean(allies)}</dd></div>
    <div><dt>对手均杯</dt><dd>${mean(rivals)}</dd></div></dl>`;
}

function battleSummary(b, ui, {outcome, tone, change}, cups, url) {
  const map = mapLabel(b.map,b.mode) || "地图未知";
  const mode = ui.mode(b.mode,b.raw.event?.modeId);
  const queue = ui.queue(b.queue || "");
  return `<div class="arena-summary${b.placement > 0 ? " placement" : ""}">
    ${url ? `<button class="arena-map" type="button" aria-haspopup="dialog" aria-label="放大地图 · ${e(map)}">
      <img draggable="false" referrerpolicy="no-referrer" src="${e(url)}" alt="${e(map)} · ${e(mode)}">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6"/></svg>
    </button>` : ""}
    <div class="match-outcome"><strong class="${e(tone)}">${e(outcome)}</strong>
      ${change ? "<span>"+e(change)+"</span>" : ""}</div>
    <div class="arena-tools">
      <button id="bookmarkMatch" type="button" class="bookmark" aria-pressed="${Boolean(b.favorite)}">
        ${icon("star")}<span>${b.favorite ? "已收藏" : "收藏这场对局"}</span></button>
      <button class="match-share" id="shareSingle" type="button">${icon("share")}<span>分享战报</span></button>
    </div>
    <div class="arena-place"><b>${e(map)}</b><span>${e(mode)}</span></div>
    <div class="arena-when">${queue ? "<span>"+e(queue)+"</span>" : ""}
      <time datetime="${e(b.played_at)}">${e(ui.date(b.played_at,true))}</time>
      ${b.duration > 0 ? "<span>"+e(ui.duration(b.duration))+"</span>" : ""}</div>
    ${cups}
  </div><span id="bookmarkStatus" class="caption" role="status"></span>`;
}

export function battleBoard(b, teams, myTeam, tag, ui, result) {
  const url = mapImage(b);
  const players = teams.flat();
  const star = starOf(players, b.raw?.battle?.starPlayer);
  const columns = mainStats.filter(c => players.some(p => Number.isFinite(p.stats?.[c.key])));
  const hasKD = players.some(p => Number.isFinite(p.stats?.kills) || Number.isFinite(p.stats?.deaths));
  // Some solo results have a roster but no combat statistics.
  const ratingsOnly = !hasKD && !columns.length;
  if (ratingsOnly) {
    if (b.queue === "trophy" && players.some(p => Number.isFinite(playerHero(p).trophies)))
      columns.push({key:"trophies",label:"奖杯"});
    if (players.some(p => Number.isFinite(playerHero(p).power)))
      columns.push({key:"power",label:"等级"});
  }
  const kd = s => hasKD ? `<span role="${s ? "cell" : "columnheader"}" class="arena-kd">${s
    ? `<span>${num(s.kills)}</span><i>/</i><span>${num(s.deaths)}</span>`
    : "击杀/阵亡"}</span>` : "";
  const cells = s => columns.map(c => `<span role="${s ? "cell" : "columnheader"}" class="arena-cell" data-stat="${c.key}"
      title="${c.label}">${s ? num(s[c.key]) : c.label}</span>`).join("");
  function playerRow(p) {
    const h = playerHero(p), s = p.stats || {};
    const self = p.tag && p.tag === tag;
    const name = ui.heroName(h.name, h.id);
    const cups = b.queue === "trophy" && Number.isFinite(h.trophies);
    const power = Number.isFinite(h.power) ? num(h.power) + "级" : "";
    const ratings = ratingsOnly ? "" : (cups ? icon("trophy") + '<span><span class="sr-only">奖杯</span>' + num(h.trophies) + '</span>' : "") +
      (power ? (cups ? '<i>·</i>' : "") + '<span>' + power + '</span>' : "");
    return `<div class="arena-row squad-player${self ? " is-self" : ""}" role="row">
        <span class="arena-player" role="rowheader">
          <span class="arena-face">${ui.art(h.id, "")}${p===star ? '<em role="img" aria-label="最佳玩家">'+icon("star")+'</em>' : ""}</span>
          <span><b class="${name.length > 4 ? "long-name" : ""}" title="${e(name)}">${e(name)}${self ? '<em>我</em>' : ""}</b>
            <span class="arena-ratings">${ratings}</span></span>
        </span>${kd(s)}${cells(ratingsOnly ? h : s)}
      </div>`;
  }
  const groups = teams.map((team,i) => {
    const label = teams.length === 2 && myTeam ? (team===myTeam ? "我方" : "对方")
      : (teams.length === 1 ? "参赛英雄" : "阵容 " + (i+1));
    return `<section class="arena-team" role="table" aria-label="${label}">
      <div class="arena-row arena-head" role="row"><strong role="columnheader">${label}</strong>
      ${kd()}${cells()}</div>${team.map(playerRow).join("")}</section>`;
  }).join("");
  return `<div class="arena-board${url ? "" : " no-map"}">
    ${battleSummary(b, ui, result, matchCups(b.queue,teams,myTeam,tag), url)}
    <div class="arena-roster${hasKD ? " has-kd" : ""}${ratingsOnly ? " ratings-only" : ""}">
      ${groups || '<p class="caption">这场对局未记录阵容。</p>'}
    </div></div>`;
}

export function bindBoard(panel) {
  const image = panel.querySelector(".arena-map img");
  if (!image) return;
  const unavailable = () => {
    image.closest(".arena-board").classList.add("no-map");
    image.closest(".arena-map").remove();
  };
  if (image.complete && !image.naturalWidth) unavailable();
  else image.addEventListener("error",unavailable,{once:true});
}
