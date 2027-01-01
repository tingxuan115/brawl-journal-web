import {esc, icon, num, pct} from "./charts.js?v=9e9f8efd6e518c36";
import {roleNames} from "./combat.js?v=9e9f8efd6e518c36";

const fields = [
  ["kills","击杀"], ["deaths","阵亡"], ["damage_dealt","输出"],
  ["damage_taken","承伤"], ["healing","治疗"],
];
const decimal = new Intl.NumberFormat("zh-CN", {maximumFractionDigits:2});

function reading(metrics, key, label) {
  const metric = metrics?.[key];
  const n = metric?.n || 0;
  const mean = n && Number.isFinite(metric.total) ? metric.total / n : null;
  const large = mean >= 10000;
  const value = mean == null ? "—" : large ? decimal.format(mean/10000)
    : ["kills","deaths"].includes(key) ? decimal.format(mean) : num(Math.round(mean));
  const detail = mean == null ? "暂无记录" : decimal.format(mean) + "，记录 " + num(n) + " 场";
  return `<span class="deck-stat" aria-label="场均${label}，${detail}">
    <small>场均${label}</small><strong>${value}${large ? "<i>万</i>" : ""}</strong></span>`;
}

function card(item, index, count) {
  const {id, name, job, owned, cups, href, games=0, wins=0, metrics} = item;
  const rate = games ? pct(100*wins/games) : "—";
  const jobName = roleNames[job] || "英雄";
  const facts = [name, jobName, owned ? "已拥有" : "未拥有", owned ? num(cups)+" 杯" : "",
    num(games)+" 场", "胜率 "+rate, "第 "+(index+1)+" 位，共 "+count+" 位"].filter(Boolean).join("，");
  return `<a class="hero-tile deck-item" data-go href="${esc(href)}"
      aria-label="${esc(facts)}" data-id="${id}" aria-describedby="hero-means-${id}" draggable="false" tabindex="-1">
    <span class="deck-card" data-job="${esc(job)}">
      <span class="deck-poster${owned?"":" unowned"}">
        <img alt="" draggable="false" decoding="async" data-reel-art="${id}">
        <span class="tile-cups">${owned?icon("trophy")+num(cups):"未拥有"}</span>
      </span>
      <span class="deck-copy"><strong class="tile-name"${name.length>4?" data-long":""}>${esc(name)}</strong>
        <span class="deck-meta">${esc(jobName)}<span>${num(games)} 场</span></span>
      </span>
      <span class="deck-stats" id="hero-means-${id}">
        <span class="deck-stat deck-result"><small>胜率</small><strong>${games?rate.slice(0,-1)+"<i>%</i>":"—"}</strong></span>
        ${fields.map(([key,label]) => reading(metrics,key,label)).join("")}
      </span>
    </span>
  </a>`;
}

export function heroCards(items) {
  const turn = (step, text) => `<button type="button" data-deck-step="${step}" aria-label="${text}"
    aria-controls="heroGallery">${icon("arrow")}</button>`;
  return `<div class="hero-stack" role="region" aria-label="英雄图鉴" aria-roledescription="轮播">
    <div class="hero-lane" id="heroLane">
      <div class="hero-gallery" id="heroGallery">${items.map((it,i)=>card(it,i,items.length)).join("")}</div>
    </div>
    ${items.length>1 ? turn(-1,"上一位英雄")+turn(1,"下一位英雄") : ""}
    <span class="sr-only" aria-live="polite" aria-atomic="true" id="deckNotice"></span>
  </div>`;
}

// A sticky stage keeps the visual stack independent from the real horizontal
// scroll range. Touch and trackpad keep their native momentum and interruption.
export function mountHeroCards(root, {initial, remember, reduced}) {
  const lane = root.querySelector(".hero-lane");
  if (!lane) return;
  const cards = [...lane.querySelector(".hero-gallery").children];
  const max = cards.length-1;
  const arrows = root.querySelectorAll("[data-deck-step]");
  const notice = root.querySelector("#deckNotice");
  const events = new AbortController();
  const on = (el,type,fn,opts={}) => el.addEventListener(type,fn,{...opts,signal:events.signal});
  const clamp = i => Math.max(0, Math.min(max,i));
  let pitch, spacing, index=-1, frame, settle, requested, drag, idle;
  let touching=false, suppressClick=false;
  let visible = new Set();

  function select(next) {
    if (index === next) return;
    if (index >= 0) {
      const previous = cards[index];
      previous.tabIndex = -1;
      previous.classList.remove("in-view");
      if (previous.contains(document.activeElement)) cards[next].focus({preventScroll:true});
    }
    index = next;
    const current = cards[index];
    current.tabIndex = 0;
    current.classList.add("in-view");
    remember(current.dataset.id);
    if (!max) return;
    arrows[0].disabled = index === 0;
    arrows[1].disabled = index === max;
    clearTimeout(settle);
    settle = setTimeout(() => {
      notice.textContent = current.querySelector(".tile-name").textContent+"，第 "+(index+1)+" 位，共 "+cards.length+" 位";
    },180);
  }

  // All cards stay face-on. Separate the closest pair during a swipe so
  // exchanging their stacking order at the halfway mark has no visible seam.
  function paint(position) {
    const next = Math.round(position);
    const active = new Set();
    for (let i=clamp(next-3);i<=clamp(next+3);i++) {
      const offset = i-position;
      const d = Math.abs(offset);
      if (d>=3.5) continue;
      const item = cards[i];
      active.add(item);
      if (!visible.has(item)) {
        const img = item.querySelector("[data-reel-art]");
        if (!img.hasAttribute("src")) img.src = "./media/model-"+item.dataset.id+".webp";
        item.classList.add("on-stage");
      }
      const t = Math.min(d,1);
      const side = Math.sign(offset);
      const scale = 1-.16*t-.095*Math.max(0,d-1);
      const spread = .46;
      const shift = d<.5 ? d*spread*2 :
        spread+(t-.5)*2*(spacing-spread) + Math.max(0,d-1)*(.05+(spacing-.08)*.62);
      const opacity = d<1 ? 1-.19*d : Math.max(0,.81-(d-1)*.33);
      item.style.transform = `translateX(${shift*side*100}%) scale(${scale})`;
      item.firstElementChild.style.opacity = opacity;
      // On phones the exposed edge is narrow. Pan the portrait within its
      // frame and soften clipped figures without changing the card's proportions.
      const crop = Math.max(0,.64-spacing)*t;
      item.querySelector("img").style.translate = (side*crop*80)+"% 0";
      item.querySelector(".deck-stats").style.opacity = 1-crop*1.94;
      item.style.zIndex = 500-Math.round(d*100);
    }
    for (const item of visible) {
      if (active.has(item)) continue;
      item.classList.remove("on-stage");
      item.removeAttribute("style");
    }
    visible = active;
    select(next);
  }

  function sync() {
    frame = 0;
    const position = clamp(lane.scrollLeft/pitch);
    const atRest = Math.abs(position-Math.round(position))*pitch < 1;
    if (atRest && Math.round(position)===requested) requested=undefined;
    paint(atRest ? Math.round(position) : position);
  }
  function move(i, instant=false) {
    const next = clamp(i);
    const smooth = !instant && !reduced.matches && Math.abs(next-index)<=5;
    requested = smooth ? next : undefined;
    lane.scrollTo({left:next*pitch,behavior:smooth ? "smooth" : "instant"});
    if (!smooth) paint(next);
  }
  function align() {
    if (touching || drag) return;
    clearTimeout(idle);
    const target = clamp(Math.round(lane.scrollLeft/pitch));
    if (Math.abs(target*pitch-lane.scrollLeft)>1) move(target);
    else {
      requested = undefined;
      lane.classList.remove("coasting");
      paint(target);
    }
  }
  function scheduleAlignment() {
    clearTimeout(idle);
    if (!touching && !drag) idle=setTimeout(align,115);
  }
  function measure() {
    const width = cards[0].offsetWidth;
    if (!width) return;
    const room = (lane.clientWidth/width-1)/2;
    spacing = Math.max(.285,Math.min(.7,.155+.46*room));
    pitch = Math.round(width*.92);
    lane.style.setProperty("--travel",pitch*max+"px");
    move(index<0 ? cards.findIndex(c=>c.dataset.id===initial) : index,true);
  }
  const resize = new ResizeObserver(measure);
  resize.observe(lane);
  measure();
  on(lane,"scroll",()=>{
    lane.classList.add("coasting");
    if (!frame) frame = requestAnimationFrame(sync);
    scheduleAlignment();
  },{passive:true});
  on(lane,"scrollend",align);
  on(lane,"touchstart",()=>{touching=true;clearTimeout(idle);},{passive:true});
  for (const event of ["touchend","touchcancel"]) on(lane,event,ev=>{
    touching = ev.touches.length>0;
    scheduleAlignment();
  },{passive:true});
  on(lane,"wheel",ev=>{if (ev.deltaX || ev.shiftKey) requested=undefined;},{passive:true});
  for (const arrow of arrows) on(arrow,"click",()=>move((requested ?? index)+Number(arrow.dataset.deckStep)));
  on(lane,"keydown",ev=>{
    if (ev.altKey || ev.metaKey || ev.ctrlKey) return;
    const from = requested ?? index;
    const target = {ArrowLeft:from-1, ArrowRight:from+1, Home:0, End:max}[ev.key];
    if (target==null) return;
    ev.preventDefault();
    move(target);
  });

  // Mouse drags share the same surface, without changing vertical touch scrolling.
  on(lane,"pointerdown",ev=>{
    requested=undefined;
    suppressClick=lane.classList.contains("coasting");
    if (ev.pointerType!=="mouse" || ev.button!==0 || !max) return;
    drag={id:ev.pointerId,x:ev.clientX,origin:lane.scrollLeft,last:ev.clientX,t:ev.timeStamp,v:0};
  });
  on(lane,"pointermove",ev=>{
    if (!drag || ev.pointerId!==drag.id) return;
    if (!(ev.buttons&1)) return release(ev);
    const dx = drag.x-ev.clientX;
    if (!drag.moved && Math.abs(dx)<6) return;
    if (!drag.moved) {
      drag.moved=suppressClick=true;
      lane.setPointerCapture(ev.pointerId);
      lane.classList.add("dragging");
    }
    drag.v=(drag.last-ev.clientX)/Math.max(8,ev.timeStamp-drag.t);
    drag.last=ev.clientX;
    drag.t=ev.timeStamp;
    lane.scrollLeft=drag.origin+dx;
  });
  function release(ev) {
    if (!drag || ev.pointerId!==drag.id) return;
    if (drag.moved) {
      const v = ev.type==="pointerup" && ev.timeStamp-drag.t<90 ? drag.v : 0;
      const projected = lane.scrollLeft+Math.sign(v)*Math.min(4*pitch,Math.abs(v)*150);
      lane.classList.remove("dragging");
      move(Math.round(projected/pitch));
    }
    drag=null;
  }
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) on(lane,event,release);
  on(lane,"click",ev=>{
    const item = ev.target.closest(".deck-item");
    if (!item) return;
    const target = cards.indexOf(item);
    if ((suppressClick && ev.detail) || target!==index) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!suppressClick) move(target);
    }
    suppressClick=false;
  },{capture:true});
  return () => {
    events.abort();
    resize.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    clearTimeout(idle);
    lane.classList.remove("coasting","dragging");
  };
}
