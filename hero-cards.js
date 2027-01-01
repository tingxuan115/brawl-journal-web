import {esc, icon, num, pct} from "./charts.js?v=f79bceec4320f287";
import {roleNames} from "./combat.js?v=f79bceec4320f287";

const fields = [
  ["kills","击杀"], ["deaths","阵亡"], ["damage_dealt","输出"],
  ["damage_taken","承伤"], ["healing","治疗"],
];
const decimal = new Intl.NumberFormat("zh-CN", {maximumFractionDigits:2});

function reading(metrics, key, label) {
  const n = metrics[key+"_n"];
  const mean = n > 0 && Number.isFinite(metrics[key]) ? metrics[key] / n : null;
  const large = mean >= 10000;
  const value = mean == null ? "—" : large ? decimal.format(mean/10000)
    : ["kills","deaths"].includes(key) ? decimal.format(mean) : num(Math.round(mean));
  const detail = mean == null ? "暂无记录" : decimal.format(mean) + "，记录 " + num(n) + " 场";
  return `<span class="deck-stat" aria-label="场均${label}，${detail}">
    <small>场均${label}</small><strong>${value}${large ? "<i>万</i>" : ""}</strong></span>`;
}

function card(item, index, count) {
  const {id, name, job, owned, cups, href, games=0} = item;
  const rate = pct(item.rate);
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
        <span class="deck-stat deck-result"><small>胜率</small><strong>${Number.isFinite(item.rate)?rate.slice(0,-1)+"<i>%</i>":"—"}</strong></span>
        ${fields.map(([key,label]) => reading(item,key,label)).join("")}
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

// Real overflow owns touch and trackpad scrolling. Only explicit navigation
// requests a centre position. An arbitrary resting offset is a valid selection.
export function mountHeroCards(root, {initial, offset=0, remember, reduced}) {
  const lane = root.querySelector(".hero-lane");
  if (!lane) return;
  const cards = [...lane.querySelector(".hero-gallery").children].map(el=>({
    el, face:el.firstElementChild, img:el.querySelector("img"), name:el.querySelector(".tile-name").textContent,
  }));
  const max = cards.length-1;
  const arrows = root.querySelectorAll("[data-deck-step]");
  const notice = root.querySelector("#deckNotice");
  const events = new AbortController();
  const on = (el,type,fn,opts={}) => el.addEventListener(type,fn,{...opts,signal:events.signal});
  const clamp = i => Math.max(0, Math.min(max,i));
  const native = CSS.supports("animation-timeline: view(inline)") && CSS.supports("view-timeline-inset: 0px");
  let pitch, index=-1, drag, requested, idle, suppressClick=false;
  let position=clamp(cards.findIndex(c=>c.el.dataset.id===initial)+offset);

  function warm(i) {
    const card=cards[i];
    if (!card || card.img.hasAttribute("src")) return;
    card.img.src="./media/model-"+card.el.dataset.id+".webp";
    card.img.decode?.().catch(()=>{}); // The shared image handler provides the fallback.
  }

  // Keep a small prepared window. The two front cards do not overlap when
  // the stack order changes. Only compositor-friendly properties interpolate.
  function select(next) {
    const old=index;
    if (old===next) return;
    const previous=cards[old]?.el;
    const followFocus=previous===document.activeElement && previous.matches(":focus-visible");
    if (previous) {
      previous.tabIndex=-1;
      previous.classList.remove("in-view");
      for (let i=clamp(old-4);i<=clamp(old+4);i++) {
        if (Math.abs(i-next)>4) cards[i].el.classList.remove("on-stage");
      }
    }
    index=next;
    warm(index);
    for (let i=clamp(index-4);i<=clamp(index+4);i++) {
      warm(i);
      if (old<0 || Math.abs(i-old)>4) cards[i].el.classList.add("on-stage");
      cards[i].el.style.zIndex=5-Math.abs(i-index);
    }
    warm(next+(next<old ? -5 : 5));
    const current=cards[index].el;
    current.tabIndex=0;
    current.classList.add("in-view");
    if (followFocus) current.focus({preventScroll:true});
    if (max) {
      arrows[0].disabled=index===0;
      arrows[1].disabled=index===max;
    }
  }

  function sync() {
    if (!pitch) return;
    // A browser can report scrollLeft in whole pixels. Don't accumulate that
    // rounding error across orientation changes, or ever scroll on release.
    const x=lane.scrollLeft;
    if (Math.abs(position*pitch-x)>.5) position=clamp(x/pitch);
    select(Math.round(position));
    remember(cards[index].el.dataset.id,position-index);
    if (native) return;
    // Older engines scrub the same paused CSS keyframes. The track itself
    // always moves with the browser, independently of this decoration.
    for (let i=clamp(index-4);i<=clamp(index+4);i++) {
      const delay=-Math.min(1,Math.max(0,.5+(position-i)/8))+"s";
      cards[i].el.style.animationDelay=delay;
      cards[i].face.style.animationDelay=delay;
    }
  }

  function settled() {
    clearTimeout(idle);
    requested=null;
    notice.textContent=cards[index].name+"，第 "+(index+1)+" 位，共 "+cards.length+" 位";
  }
  function measure() {
    const nextPitch=max ? (lane.scrollWidth-lane.clientWidth)/max : 1;
    if (!nextPitch || nextPitch===pitch) return;
    pitch=nextPitch;
    lane.scrollLeft=Math.round(position*pitch);
    sync();
  }
  function move(i) {
    const to=clamp(i);
    requested=to;
    warm(to);
    lane.scrollTo({left:Math.round(to*pitch),behavior:reduced.matches || Math.abs(to-index)>4 ? "instant" : "smooth"});
  }

  const resize=new ResizeObserver(measure);
  resize.observe(lane);
  measure();
  on(lane,"scroll",()=>{
    sync();
    if (!("onscrollend" in lane)) {
      clearTimeout(idle);
      idle=setTimeout(settled,150);
    }
  },{passive:true});
  on(lane,"scrollend",settled);
  on(lane,"wheel",()=>{requested=null;},{passive:true});
  for (const arrow of arrows) on(arrow,"click",()=>move((requested ?? index)+Number(arrow.dataset.deckStep)));
  on(lane,"keydown",ev=>{
    if (ev.altKey || ev.metaKey || ev.ctrlKey) return;
    const from=requested ?? index;
    const target={ArrowLeft:from-1, ArrowRight:from+1, Home:0, End:max}[ev.key];
    if (target==null) return;
    ev.preventDefault();
    move(target);
  });

  // A mouse needs a drag-to-scroll adapter. Touch has no move/up handler.
  on(lane,"pointerdown",ev=>{
    requested=null;
    suppressClick=false;
    if (ev.pointerType!=="mouse" || ev.button!==0 || !max) return;
    drag={id:ev.pointerId,x:ev.clientX,origin:lane.scrollLeft};
  },{passive:true});
  on(lane,"pointermove",ev=>{
    if (!drag || drag.id!==ev.pointerId) return;
    if (!(ev.buttons&1)) return release(ev);
    const dx=drag.x-ev.clientX;
    if (!drag.moved) {
      if (Math.abs(dx)<4) return;
      drag.moved=suppressClick=true;
      lane.setPointerCapture(ev.pointerId);
      lane.classList.add("dragging");
    }
    lane.scrollLeft=drag.origin+dx;
  },{passive:true});
  function release(ev) {
    if (!drag || drag.id!==ev.pointerId) return;
    drag=null;
    lane.classList.remove("dragging");
  }
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) on(lane,type,release);
  on(lane,"click",ev=>{
    const item=ev.target.closest(".deck-item");
    if (!item) return;
    const target=cards.findIndex(card=>card.el===item);
    // At the midpoint either fully exposed card can be opened directly.
    if ((suppressClick && ev.detail) || Math.abs(target-position)>.6) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!suppressClick) move(target);
    }
    suppressClick=false;
  },{capture:true});
  return ()=>{
    events.abort();
    resize.disconnect();
    clearTimeout(idle);
    lane.classList.remove("dragging");
  };
}
