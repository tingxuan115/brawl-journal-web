import {esc, icon, num, pct} from "./charts.js?v=6d0a9be4d82f60f2";
import {roleNames} from "./combat.js?v=6d0a9be4d82f60f2";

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

// The two closest cards meet edge to edge at a half-step (2 × .43 = .86).
// Their centres move monotonically even on a phone where the sides overlap.
function centreOffset(distance, spacing) {
  if (distance >= 1) return spacing + (distance-1)*spacing*.59;
  if (distance <= .5) {
    const u = distance*2;
    return u*(.46 + u*(.27 - .30*u));
  }
  const u = 2*distance-1;
  return .43 + (spacing-.43)*u;
}

const smoothstep = t => t*t*(3-2*t);

export function mountHeroCards(root, {initial, remember, reduced}) {
  const lane = root.querySelector(".hero-lane");
  if (!lane) return;
  const cards = [...lane.querySelector(".hero-gallery").children].map(el => ({
    el, face:el.firstElementChild, img:el.querySelector("img"), name:el.querySelector(".tile-name").textContent,
  }));
  const max = cards.length-1;
  const arrows = root.querySelectorAll("[data-deck-step]");
  const notice = root.querySelector("#deckNotice");
  const events = new AbortController();
  const on = (el,type,fn,opts={}) => el.addEventListener(type,fn,{...opts,signal:events.signal});
  const clamp = i => Math.max(0, Math.min(max,i));
  let pitch, spacing, index=-1, frame=0, drag, glide, wheelTimer, announce, suppressClick=false;
  let position=clamp(cards.findIndex(c=>c.el.dataset.id===initial));
  let input=position;

  function warm(i) {
    const card=cards[i];
    if (!card || card.img.hasAttribute("src")) return;
    card.img.src="./media/model-"+card.el.dataset.id+".webp";
    card.img.decode?.().catch(()=>{}); // The shared image error handler supplies a fallback.
  }

  // Only touch membership, layer order, focus and resources when crossing a slot.
  function select(next) {
    const old=index;
    if (old===next) return;
    const previous=cards[old]?.el;
    if (previous) {
      previous.tabIndex=-1;
      previous.classList.remove("in-view");
      for (let i=clamp(old-3);i<=clamp(old+3);i++) {
        if (Math.abs(i-next)>3) cards[i].el.classList.remove("on-stage");
      }
    }
    index=next;
    const current=cards[index].el;
    warm(index);
    for (let i=clamp(index-3);i<=clamp(index+3);i++) {
      warm(i);
      cards[i].el.classList.add("on-stage");
      cards[i].el.style.zIndex=4-Math.abs(i-index);
    }
    // Decode the next two portraits ahead of a fast flick, not the entire roster.
    const direction=next<old ? -1 : 1;
    warm(next+direction*4);
    warm(next+direction*5);
    current.tabIndex=0;
    current.classList.add("in-view");
    if (previous?.matches(":focus-visible")) current.focus({preventScroll:true});
    remember(current.dataset.id);
    if (!max) return;
    arrows[0].disabled=index===0;
    arrows[1].disabled=index===max;
    clearTimeout(announce);
    announce=setTimeout(()=>{
      notice.textContent=cards[index].name+"，第 "+(index+1)+" 位，共 "+cards.length+" 位";
    },200);
  }

  // No geometry reads or work on the contents of a card in an animation frame.
  function paint(value) {
    position=value;
    select(Math.round(value));
    for (let i=clamp(index-3);i<=clamp(index+3);i++) {
      const delta=i-value, d=Math.abs(delta);
      const shift=Math.sign(delta)*centreOffset(d,spacing);
      const scale=d<1 ? 1-.28*smoothstep(d) : .72-.08*(d-1);
      const opacity=d<1 ? 1-.2*smoothstep(d) : Math.max(0,.8-.32*(d-1));
      const {el,face}=cards[i];
      el.style.transform=d===0 ? "none" : "translate3d("+shift*100+"%,0,0) scale("+scale+")";
      face.style.opacity=opacity;
    }
  }

  function redraw() {
    if (!frame) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=0;
    if (!glide) return paint(input);
    const {from,to,start,duration,slope}=glide;
    const t=Math.min(1,Math.max(0,(now-start)/duration));
    if (t===1 || reduced.matches) return finish(to);
    // Match the release velocity, decelerating directly to the exact card centre.
    const progress=smoothstep(t)+slope*t*(1-t)*(1-t);
    paint(from+(to-from)*progress);
    redraw();
  }
  function stop() {
    clearTimeout(wheelTimer);
    cancelAnimationFrame(frame);
    frame=0;
    glide=null;
    lane.classList.remove("coasting");
  }
  function finish(to) {
    stop();
    input=to;
    paint(to);
  }
  function move(i,velocity=0) {
    const to=clamp(i), distance=to-position;
    stop();
    if (reduced.matches || Math.abs(distance)<.002 || Math.abs(distance)>10) return finish(to);
    warm(to);
    warm(to-1);
    warm(to+1);
    const duration=Math.min(600,160+82*Math.abs(distance));
    const slope=velocity ? Math.max(1,Math.min(3,velocity*duration/distance)) : 2.5;
    glide={from:position,to,start:performance.now(),duration,slope};
    lane.classList.add("coasting");
    redraw();
  }
  function measure() {
    const width=cards[0].el.offsetWidth;
    if (!width) return;
    const room=(lane.clientWidth/width-1)/2;
    pitch=Math.round(width*.92);
    spacing=Math.max(.445,Math.min(.72,.285+.36*room));
    paint(position);
  }
  const resize=new ResizeObserver(measure);
  resize.observe(lane);
  measure();

  for (const arrow of arrows) on(arrow,"click",()=>move((glide?.to ?? index)+Number(arrow.dataset.deckStep)));
  on(lane,"keydown",ev=>{
    if (ev.altKey || ev.metaKey || ev.ctrlKey) return;
    const from=glide?.to ?? index;
    const target={ArrowLeft:from-1, ArrowRight:from+1, Home:0, End:max}[ev.key];
    if (target==null) return;
    ev.preventDefault();
    if (ev.key==="Home" || ev.key==="End") finish(target);
    else move(target);
  });

  // pan-y leaves vertical page scrolling and pinch zoom to the browser.
  on(lane,"pointerdown",ev=>{
    if (ev.button!==0 || !ev.isPrimary || !max) return;
    suppressClick=!!glide;
    stop();
    input=position;
    drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,origin:position,last:ev.clientX,t:ev.timeStamp,v:0};
  });
  on(window,"pointermove",ev=>{
    if (!drag || drag.id!==ev.pointerId) return;
    const dx=drag.x-ev.clientX;
    if (!drag.moved) {
      if (Math.abs(dx)<4) return;
      if (Math.abs(dx)<Math.abs(ev.clientY-drag.y)) return release(ev);
      drag.moved=suppressClick=true;
      if (ev.pointerType==="mouse" && ev.isTrusted) lane.setPointerCapture(ev.pointerId);
      lane.classList.add("dragging");
    }
    const dt=ev.timeStamp-drag.t;
    if (dt>0) {
      const v=(drag.last-ev.clientX)/dt;
      drag.v=dt>80 || drag.v*v<=0 ? v : drag.v*.42+v*.58;
      drag.last=ev.clientX;
      drag.t=ev.timeStamp;
    }
    input=clamp(drag.origin+dx/pitch);
    redraw();
  },{passive:true});
  function release(ev) {
    if (!drag || drag.id!==ev.pointerId) return;
    const {moved,v,t}=drag;
    drag=null;
    lane.classList.remove("dragging");
    if (moved) {
      const velocity=ev.type==="pointerup" && ev.timeStamp-t<85 ? v/pitch : 0;
      const coast=Math.sign(velocity)*Math.min(8,Math.abs(velocity)*165);
      move(Math.round(input+coast),velocity);
    } else if (suppressClick) move(Math.round(position));
  }
  for (const type of ["pointerup","pointercancel"]) on(window,type,release);
  on(lane,"lostpointercapture",ev=>{ if (ev.target===lane) release(ev); });
  on(lane,"wheel",ev=>{
    if (drag || !max || ev.ctrlKey || (!ev.shiftKey && Math.abs(ev.deltaX)<=Math.abs(ev.deltaY))) return;
    ev.preventDefault();
    if (glide) { stop(); input=position; }
    const delta=ev.deltaX || ev.deltaY;
    input=clamp(input+delta*(ev.deltaMode===1?16:ev.deltaMode===2?pitch:1)/pitch);
    redraw();
    clearTimeout(wheelTimer);
    wheelTimer=setTimeout(()=>move(Math.round(input)),75);
  },{passive:false});
  on(lane,"click",ev=>{
    const item=ev.target.closest(".deck-item");
    if (!item) return;
    const target=cards.findIndex(card=>card.el===item);
    if ((suppressClick && ev.detail) || target!==index) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!suppressClick) move(target);
    }
    suppressClick=false;
  },{capture:true});
  return ()=>{
    events.abort();
    resize.disconnect();
    stop();
    lane.classList.remove("dragging");
    clearTimeout(announce);
  };
}
