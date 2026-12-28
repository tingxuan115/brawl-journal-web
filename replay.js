import { esc as e, icon, num, cupChange, objectiveName } from "./charts.js?v=1831aca4512e8886";
import { mapLabel } from "./map-names.js?v=1831aca4512e8886";

const mark = { victory:"W", defeat:"L", draw:"D" };
const outcome = { victory:"胜", defeat:"负", draw:"平" };
const clock = (m, date) => date(m.played_at, true).slice(-5);
const points = m => m.queue === "trophy" && Number.isFinite(m.trophy_change) ? cupChange(m.trophy_change) : "";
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
export function ribbon(matches, key, ui, data) {
  if (!matches?.length) return "";
  const marked = new Set([...(data.noted || []), ...(data.bookmarks || [])]);
  const parts = [];
  const gaps = data.health?.gaps || [];
  const longest = key === "twenty" ? 0 : longestRun(matches, gaps);
  let last = "";
  for (const [i,m] of matches.entries()) {
    const cut = interrupted(matches,i,gaps);
    const noted = marked.has(m.played_at);
    const label = describe(m,ui) + (noted?" · 有记录":"");
    parts.push('<button type="button" class="play-mark mark-' + (mark[m.result] || "unknown") +
      (noted ? " annotated" : "") + (cut ? " cut" : "") +
      '" tabindex="' + (i===0 ? 0 : -1) + '" aria-label="' + e(label) +
      '" data-pos="' + i + '" data-stamp="' + e(m.played_at) + '"><i></i></button>');
    last = clock(m,ui.date);
  }
  const caption = key === "twenty" ? "点按复盘" :
    longest >= 2 ? "最高 " + longest + " 连胜" : "逐局记录";
  const firstDay = ui.date(matches[0].played_at,true).slice(0,5);
  const lastDay = ui.date(matches.at(-1).played_at,true).slice(0,5);
  const changes = key === "twenty"
    ? (firstDay !== lastDay ? firstDay+" – "+lastDay :
       parts.length > 1 ? clock(matches[0],ui.date) + ' – ' + last : last)
    : "点按复盘 · 滑动预览";
  const expandable = key === "twenty" && parts.length > 10;
  const expand = expandable
    ? '<button type="button" class="expand-trail" aria-expanded="false" aria-controls="twenty-track">展开逐局</button>'
    : "";
  return '<div class="match-trail" data-trail="' + e(key) + '">' +
    '<div class="trail-track" ' + (expandable ? 'id="twenty-track" ' : '') + 'role="group" aria-label="逐局赛果，由早到晚。点按复盘，滑动预览">' +
    parts.join("") + '</div><div class="trail-legend"><span>' + e(changes) +
    (expandable ? '<span class="trail-gesture"> · 滑动预览</span>' : "") +
    '</span><span class="trail-hint">' + caption + '</span>' + expand + '</div><div class="trail-preview" hidden></div></div>';
}

export function installTrails(container, open) {
  let active, selected, gesture, blankTap, timer, blockedBy;
  let expanded = false;
  function syncExpansion() {
    const toggle = container.querySelector(".expand-trail");
    if (!toggle) return;
    toggle.closest(".match-trail").classList.toggle("expanded", expanded);
    toggle.setAttribute("aria-expanded",String(expanded));
    const label = expanded ? "收起逐局" : "展开逐局";
    if (toggle.textContent !== label) toggle.textContent = label;
  }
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
      // Gaps and slanted edges are resolved in both dimensions in two-row mode.
      let nearest, distance = Infinity;
      for (const node of nodes) {
        const box = node.getBoundingClientRect();
        const d = (ev.clientX - box.x - box.width/2)**2 + (ev.clientY - box.y - box.height/2)**2;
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
    const twoRows = b.parentElement.id==="twenty-track" && getComputedStyle(b.parentElement).display==="grid";
    const next={ArrowRight:b.nextElementSibling,ArrowLeft:b.previousElementSibling,
      ArrowUp:twoRows && b.parentElement.children[Number(b.dataset.pos)-10],
      ArrowDown:twoRows && b.parentElement.children[Number(b.dataset.pos)+10],
      Home:b.parentElement.firstElementChild,End:b.parentElement.lastElementChild}[ev.key];
    if(!next) return;
    ev.preventDefault();b.tabIndex=-1;next.tabIndex=0;next.focus();preview(next);
  });
  container.addEventListener("click", ev=>{
    if (ev.target.closest(".expand-trail")) {
      clearTimeout(timer);
      clear();
      expanded=!expanded;
      syncExpansion();
      if (expanded) {
        // Keep the lower row and the collapse control above the fixed tab bar.
        const trail = ev.target.closest(".match-trail");
        const nav = document.getElementById("nav");
        const edge = getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : innerHeight;
        const overflow = trail.getBoundingClientRect().bottom + 14 - edge;
        if (overflow > 0) window.scrollBy(0, Math.ceil(overflow));
      }
      return;
    }
    const b=target(ev.target);if(!b)return;
    ev.preventDefault();ev.stopPropagation();
    if (blockedBy && ev.detail) {
      if(blockedBy==="blank")b.blur();
      return;
    }
    open(b.dataset.stamp,b.closest(".match-trail").dataset.trail);
  });
  return {select, refresh(){syncExpansion();if(selected)syncSelection();}};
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
    '<div class="pick-caption">' + (matches.length > 2 ? '点选一胜一负' : '同条件的两局') + '<span>按时间排列</span></div>'+
    '<div class="review-select" role="group" aria-label="点选胜局和败局">'+marks+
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
    const when = m => ui.date(m.played_at,true);
    $("review-values").innerHTML = '<div class="compare-legend"><b>负 · '+e(when(loss))+'</b><b>胜 · '+e(when(win))+'</b></div>'+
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
      ui.detail(b.dataset.id || loss.played_at, {back:returnHere, write:!b.dataset.id});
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
