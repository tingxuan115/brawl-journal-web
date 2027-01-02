import {esc, icon, num, pct} from "./charts.js?v=2c42b1b4b756711e";
import {roleNames} from "./combat.js?v=2c42b1b4b756711e";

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

// Native scrolling needs the full set of links and their dimensions. Only
// the small window of covers near the reader needs the stat rows and badges.
function slot({id,name,job,owned,cups,href,games=0,rate}, index, count) {
  const facts = [name, roleNames[job] || "英雄", owned ? "已拥有" : "未拥有", owned ? num(cups)+" 杯" : "",
    num(games)+" 场", "胜率 "+pct(rate), "第 "+(index+1)+" 位，共 "+count+" 位"].filter(Boolean).join("，");
  return `<a class="hero-tile deck-item" data-go href="${esc(href)}"
      aria-label="${esc(facts)}" data-id="${id}" draggable="false" tabindex="-1">
    <span class="deck-card" data-job="${esc(job)}">
      <span class="deck-poster${owned?"":" unowned"}">
        <img alt="" draggable="false" decoding="async" data-reel-art="${id}">
      </span>
    </span>
  </a>`;
}

function fillCover(card) {
  const {el,face,img,item} = card;
  const {id,name,job,owned,cups,games=0} = item;
  const rate = pct(item.rate);
  const jobName = roleNames[job] || "英雄";
  const word = /^[a-z .&'-]{2,10}$/i.test(item.original || "") ? item.original.toUpperCase() : "";
  if (word) img.insertAdjacentHTML("beforebegin", `<span class="deck-word" aria-hidden="true">${esc(word)}</span>`);
  img.insertAdjacentHTML("afterend", `<span class="tile-cups">${owned?icon("trophy")+num(cups):"未拥有"}</span>`);
  face.insertAdjacentHTML("beforeend", `<span class="deck-info">
      <span class="deck-copy"><strong class="tile-name"${name.length>4?" data-long":""}>${esc(name)}</strong>
        <span class="deck-meta">${esc(jobName)}<span>${num(games)} 场</span></span>
      </span>
      <span class="deck-stats" id="hero-means-${id}">
        <span class="deck-stat deck-result"><small>胜率</small><strong>${Number.isFinite(item.rate)?rate.slice(0,-1)+"<i>%</i>":"—"}</strong></span>
        ${fields.map(([key,label]) => reading(item,key,label)).join("")}
      </span>
    </span>`);
  card.info=face.querySelector(".deck-info");
  card.cups=face.querySelector(".tile-cups");
  card.level=-1;
  el.setAttribute("aria-describedby","hero-means-"+id);
}

function emptyCover(card) {
  card.el.removeAttribute("aria-describedby");
  card.info?.remove();
  card.cups?.remove();
  card.face.querySelector(".deck-word")?.remove();
  card.info=card.cups=null;
}

export function heroCards(items) {
  const turn = (step, text) => `<button type="button" data-deck-step="${step}" aria-label="${text}"
    aria-controls="heroGallery">${icon("arrow")}</button>`;
  return `<div class="hero-stack" role="region" aria-label="英雄图鉴" aria-roledescription="轮播">
    <div class="hero-lane" id="heroLane">
      <div class="hero-gallery" id="heroGallery">${items.map((it,i)=>slot(it,i,items.length)).join("")}</div>
    </div>
    ${items.length>1 ? turn(-1,"上一位英雄")+turn(1,"下一位英雄") : ""}
    <span class="deck-index" aria-hidden="true"><b>01</b> / ${items.length}</span>
    <span class="sr-only" aria-live="polite" aria-atomic="true" id="deckNotice"></span>
  </div>`;
}

// Progress is measured in card pitches. Each knot contains distance from
// the centre, value, and slope per pitch. Matching the slopes on both sides
// keeps the edges smooth at full size as well as during a handoff.
const sizes=[[0,1,0],[.5,.81,-.5],[1,.66,-.06],[4,.48,-.06]];
const shades=[[0,1,0],[.5,.95,-.255],[1,.78,-.30],[3,.18,-.30],[4,0,0]];
// The rail moves 85% of a card per pitch. Both front cards track it 1:1;
// outside the handoff the inward correction increases to a constant speed.
const shifts=[[0,0,0],[.54,0,0],[.76,.11,1],[4,3.35,1]];

function sample(curve,d) {
  let i=1;
  while (curve[i][0]<d) i++;
  const [x,a,u]=curve[i-1], [y,b,v]=curve[i], t=(d-x)/(y-x);
  return a+(b-a)*t*t*(3-2*t)+(y-x)*t*(1-t)*(u*(1-t)-v*t);
}

// One cubic per interval, with a linear time axis. Separate translate and
// scale tracks share one animation, so rounding one cannot distort the other.
function track(curve,property,format) {
  const points=curve.slice(1).reverse().map(([d,y,s])=>[-d,y,-s]).concat(curve);
  return points.map(([d,y,s],i)=>{
    const frame={offset:(d+4)/8,[property]:format(d,y)};
    const next=points[i+1];
    if (next && next[1]!==y) {
      const k=(next[0]-d)/(3*(next[1]-y));
      frame.easing="cubic-bezier(.333333,"+s*k+",.666667,"+(1-next[2]*k)+")";
    }
    return frame;
  });
}

function coverFrames(fold) {
  const size=track(sizes,"transform",(_,s)=>"scale("+s+")");
  const shift=track(shifts,"translate",(d,x)=>Math.sign(d)*x*fold+"%");
  return {move:size.concat(shift).sort((a,b)=>a.offset-b.offset),fade:track(shades,"opacity",(_,a)=>a)};
}
// Reuse compressed files through filters, sorting and detail round trips.
// Keep decoded images and object URLs scoped to the current gallery. A new
// service worker has a different asset manifest and gets its own file map.
const filesByController=new WeakMap();
function portraitFiles(controller) {
  if (!controller) return;
  if (!filesByController.has(controller)) filesByController.set(controller,new Map());
  return filesByController.get(controller);
}

// Real overflow owns touch and trackpad scrolling. Only explicit navigation
// requests a centre position. An arbitrary resting offset is a valid selection.
export function mountHeroCards(root, {items, initial, offset=0, remember, save, reduced}) {
  const lane = root.querySelector(".hero-lane");
  if (!lane) return;
  const cards = [...lane.querySelector(".hero-gallery").children].map((el,i)=>({
    el, face:el.firstElementChild, img:el.querySelector("img"), item:items[i],
  }));
  const max = cards.length-1;
  const arrows = root.querySelectorAll("[data-deck-step]");
  const notice = root.querySelector("#deckNotice");
  const ordinal = root.querySelector(".deck-index b");
  const events = new AbortController();
  const on = (el,type,fn,opts={}) => el.addEventListener(type,fn,{...opts,signal:events.signal});
  const clamp = i => Math.max(0, Math.min(max,i));
  let timeline;
  if (max && typeof ScrollTimeline==="function" && "rangeStart" in Animation.prototype &&
      CSS.supports("translate","1%")) {
    try { timeline=new ScrollTimeline({source:lane,axis:"inline"}); }
    catch { /* The same curve can be applied from scroll events. */ }
  }
  let pitch, fold, frames, index=-1, drag, requested, idle, checkpoint, suppressClick=false;
  let position=clamp(cards.findIndex(c=>c.el.dataset.id===initial)+offset);
  let worker,prefetch,preparing=false;
  try { worker=navigator.serviceWorker; } catch { /* Storage disabled. */ }
  let files=portraitFiles(worker?.controller);

  // Reuse one local URL per visited portrait. Issuing new blob URLs on
  // every pass creates a new image cache entry each time in WebKit.
  const source=id=>"./media/model-"+id+".webp";
  function releaseArt() {
    for (const card of cards) {
      if (!card.url) continue;
      if (card.img.getAttribute("src")===card.url) {
        if (events.signal.aborted) card.img.removeAttribute("src");
        else card.img.src=source(card.el.dataset.id);
      }
      URL.revokeObjectURL(card.url);
      card.url=null;
    }
  }

  // Keep a bounded set of image sources, including during long flings and
  // jumps to the ends. Hiding a card alone keeps its decoded portrait alive.
  const portraits=new Set();
  cards.forEach(({img},i)=>{if (img.hasAttribute("src")) portraits.add(i);});
  function warm(i) {
    const card=cards[i];
    if (!card) return;
    if (!card.info) fillCover(card);
    if (portraits.has(i)) return;
    portraits.add(i);
    const id=card.el.dataset.id;
    const file=files?.get(id);
    if (file && !card.url) card.url=URL.createObjectURL(file);
    card.img.src=card.url || source(id);
  }
  function trimPortraits(center) {
    for (const i of portraits) {
      if (Math.abs(i-center)<=5) continue;
      const {img}=cards[i];
      portraits.delete(i);
      emptyCover(cards[i]);
      img.removeAttribute("src");
      delete img.dataset.fallback;
      img.hidden=false;
    }
  }

  // Reassign a fixed set of effects. Creating a new pair for every hero
  // visited on a long fling steadily grows WebKit's working set.
  const slots=[];
  function clearEffects() {
    for (const pair of slots) if (pair) for (const animation of pair) animation.cancel();
    slots.length=0;
  }
  function place(i) {
    const delta=i-position,d=Math.min(4,Math.abs(delta));
    const x=-Math.sign(delta)*fold*sample(shifts,d);
    cards[i].el.style.transform="translateX("+x+"%) scale("+sample(sizes,d)+")";
    cards[i].face.style.opacity=sample(shades,d);
  }
  function bindCover(i) {
    if (!timeline) return;
    // An incoming animation can be pending for one paint, especially after
    // a long jump. Its underlying style must already match the new range.
    place(i);
    const slot=i%9, {el,face}=cards[i];
    const rangeStart=100*(i-4)/max+"%", rangeEnd=100*(i+4)/max+"%";
    try {
      if (!slots[slot]) {
        const timing={timeline,fill:"both",rangeStart,rangeEnd};
        const pair=slots[slot]=[];
        pair.push(el.animate(frames.move,timing));
        pair.push(face.animate(frames.fade,timing));
        return;
      }
      // WebKit resolves percentage ranges against the target. Bind it first.
      slots[slot][0].effect.target=el;
      slots[slot][1].effect.target=face;
      for (const animation of slots[slot]) {
        animation.rangeStart=rangeStart;
        animation.rangeEnd=rangeEnd;
        animation.play();
      }
    } catch {
      // Partial implementations can reject a range extending past an edge.
      timeline=null;
      clearEffects();
    }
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
        if (Math.abs(i-next)<=4) continue;
        const {el,face}=cards[i];
        if (slots[i%9]) for (const animation of slots[i%9]) {
          animation.cancel();
          animation.effect.target=null;
        }
        el.classList.remove("on-stage");
        el.style.transform=el.style.zIndex=face.style.opacity="";
      }
    }
    index=next;
    trimPortraits(index);
    warm(index);
    for (let i=clamp(index-4);i<=clamp(index+4);i++) {
      warm(i);
      const entering=old<0 || Math.abs(i-old)>4;
      if (entering) {
        cards[i].el.classList.add("on-stage");
        bindCover(i);
      }
      if (entering || (i-old)*(i-next)<=0)
        cards[i].el.style.zIndex=i===next ? max+2 : i<next ? i+1 : max-i+1;
    }
    warm(next+(next<old ? -5 : 5));
    const current=cards[index].el;
    current.tabIndex=0;
    current.classList.add("in-view");
    ordinal.textContent=String(index+1).padStart(2,"0");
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
    // Returning to the same rounded pixel after a swipe must recover the
    // same logical slot, too. This only affects resize math, not scrollLeft.
    const nearest=Math.round(x/pitch);
    if (x === Math.round(nearest*pitch)) position=clamp(nearest);
    else if (Math.abs(position*pitch-x)>.5) position=clamp(x/pitch);
    select(Math.round(position));
    remember(cards[index].el.dataset.id,position-index);
    // A per-card CSS transition allocates hundreds of animations on a long
    // fling. Fade just the incoming/outgoing information with the rail itself.
    for (let i=clamp(index-4);i<=clamp(index+4);i++) {
      const card=cards[i], distance=Math.abs(i-position);
      const level=Math.min(1,Math.max(0,(.92-distance)/.42));
      if (level!==card.level) {
        card.level=level;
        card.info.style.opacity=card.cups.style.opacity=String(level);
      }
      if (!timeline) place(i);
    }
  }

  function settled() {
    clearTimeout(idle);
    requested=null;
    notice.textContent=cards[index].item.name+"，第 "+(index+1)+" 位，共 "+cards.length+" 位";
    // Save only at rest. Some engines fire scrollend for each mouse move.
    clearTimeout(checkpoint);
    checkpoint=setTimeout(save,300);
  }
  function measure() {
    const nextPitch=max ? (lane.scrollWidth-lane.clientWidth)/max : 1;
    if (!nextPitch) return;
    const nextFold=parseFloat(getComputedStyle(lane).getPropertyValue("--fold"));
    if (nextFold!==fold) {
      fold=nextFold;
      if (timeline) {
        frames=coverFrames(fold);
        for (const pair of slots) if (pair) {
          pair[0].effect.setKeyframes(frames.move);
          pair[1].effect.setKeyframes(frames.fade);
        }
      }
    }
    if (nextPitch===pitch) return sync();
    pitch=nextPitch;
    // A resize can arrive between an explicit step and its first scroll
    // event. Carry the requested slot across it, or the exact free offset.
    lane.scrollLeft=Math.round((requested ?? position)*pitch);
    sync();
  }
  function move(i) {
    // Clicks and keys can run before ResizeObserver delivers the new width.
    measure();
    const to=clamp(i);
    requested=to;
    lane.scrollTo({left:Math.round(to*pitch),behavior:reduced.matches || Math.abs(to-index)>4 ? "instant" : "smooth"});
  }

  const resize=new ResizeObserver(measure);
  resize.observe(lane);
  measure();
  // The service worker supplies compressed files across visits. With two
  // low-priority readers we can finish warming a new gallery after the
  // first screen, without decoding all the files or competing with a swipe.
  async function readArt() {
    const network=navigator.connection;
    if (preparing || !worker.controller || document.hidden || !navigator.onLine ||
        network?.saveData || network?.effectiveType?.includes("2g")) return;
    const {signal}=events;
    const ordered=cards.slice(index).concat(cards.slice(0,index).reverse()).values();
    const hint=cards.length>=64 ? "?gallery" : "";
    const controller=worker.controller;
    files=portraitFiles(controller);
    async function consume() {
      for (const card of ordered) {
        if (signal.aborted || document.hidden || worker.controller!==controller) return;
        const id=card.el.dataset.id;
        if (files.has(id)) continue;
        const response=await fetch(source(id)+hint,{priority:"low",signal});
        if (!response.ok || !response.headers.get("Content-Type")?.startsWith("image/")) continue;
        const file=await response.blob();
        if (!signal.aborted && controller===worker.controller) files.set(id,file);
      }
    }
    preparing=true;
    await Promise.allSettled([consume(),consume()]);
    preparing=false;
  }
  function prepareArt() {
    clearTimeout(prefetch);
    if (!worker.controller || document.hidden) return;
    // Give the first visible portrait priority. Don't make fast connections
    // wait out the full grace period after the leading artwork has loaded.
    prefetch=setTimeout(readArt,cards[index]?.img.complete ? 150 : 850);
  }
  if (worker) {
    if (index>=0 && !cards[index].img.complete)
      on(cards[index].img,"load",prepareArt,{once:true});
    on(worker,"controllerchange",()=>{
      releaseArt();
      files=portraitFiles(worker.controller);
      prepareArt();
    });
    on(window,"online",prepareArt);
    on(document,"visibilitychange",prepareArt);
    if (worker.controller) prepareArt();
  }
  on(lane,"scroll",()=>{
    clearTimeout(checkpoint);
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
    releaseArt();
    clearEffects();
    // A filter or in-place refresh may reuse the slot for this same hero.
    for (const i of portraits) emptyCover(cards[i]);
    clearTimeout(idle);
    clearTimeout(checkpoint);
    clearTimeout(prefetch);
    lane.classList.remove("dragging");
  };
}
