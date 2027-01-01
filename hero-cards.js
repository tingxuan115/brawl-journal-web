import {esc, icon, num, pct} from "./charts.js?v=3d7bd311a209135d";
import {choiceField} from "./choices.js?v=3d7bd311a209135d";
import {roleNames} from "./combat.js?v=3d7bd311a209135d";

const fields = [
  ["kills", "击杀"], ["deaths", "阵亡"], ["damage_dealt", "输出"],
  ["damage_taken", "承伤"], ["healing", "治疗"],
];
const decimal = new Intl.NumberFormat("zh-CN", {maximumFractionDigits:2});

function reading(metrics, key, label) {
  const metric = metrics[key];
  const count = metric?.n || 0;
  const mean = count && Number.isFinite(metric.total) ? metric.total / count : null;
  const large = mean >= 10000;
  const shown = mean == null ? "—" : large ? decimal.format(mean / 10000)
    : ["kills","deaths"].includes(key) ? decimal.format(mean) : num(Math.round(mean));
  const detail = mean == null ? "暂无记录" : decimal.format(mean) + "，有记录 " + num(count) + " 场";
  return `<span class="deck-stat" aria-label="场均${label}，${detail}">
    <small>${label}</small><strong>${shown}${large ? "<i>万</i>" : ""}</strong></span>`;
}

function card(item, index, count) {
  const {id, name, job, cups, href, games, wins, draws, metrics} = item;
  const rate = pct(100 * wins / games);
  return `<a class="deck-item" href="${esc(href)}" data-go data-id="${id}" draggable="false"
      tabindex="${index ? -1 : 0}">
    <span class="sr-only">第 ${index+1} 位，共 ${count} 位。3v3，${wins} 胜 ${games-wins-draws} 负 ${draws} 平。</span>
    <span class="deck-card" data-job="${esc(job)}">
      <span class="deck-poster">
        <span class="deck-art" aria-hidden="true"><img alt="" draggable="false" decoding="async" data-reel-art="${id}"></span>
        <span class="deck-copy">
          <span class="deck-meta">${esc(roleNames[job] || "英雄")} · ${num(games)} 场</span>
          <strong class="deck-name"${name.length>4 ? " data-long" : ""}>${esc(name)}</strong>
          <span class="deck-result"><b>${rate.slice(0,-1)}<i>%</i></b>胜率</span>
        </span>
        ${Number.isFinite(cups) ? `<span class="deck-cups">${icon("trophy")}<span class="sr-only">当前奖杯</span>${num(cups)}</span>` : ""}
      </span>
      <span class="deck-stats">${fields.map(([key,label]) => reading(metrics,key,label)).join("")}</span>
    </span>
  </a>`;
}

export function heroCards(items) {
  const n = items.length;
  const head = '<h2 id="deckTitle">3v3 场均表现</h2>';
  if (!n) return `<div class="deck-head">${head}</div>
    <p class="deck-empty">当前范围暂无匹配的 3v3 对局</p>`;
  const options = items.map(d => [d.id, d.name + " · " + num(d.games) + " 场"]);
  const turn = (step, text) => `<button type="button" data-deck-step="${step}" aria-label="${text}"
    aria-controls="heroLane">${icon("arrow")}</button>`;
  const controls = n > 1 ? `<div class="deck-controls">
    ${choiceField("切换英雄",options,items[0].id,{id:"deckJump",compact:true,prefix:'<span class="deck-position"></span>'})}
    ${turn(-1,"上一位英雄")}${turn(1,"下一位英雄")}
  </div>` : "";
  return `<div class="deck-head">${head}${controls}</div>
    <div class="hero-lane" id="heroLane" data-size="${Math.min(3,n)}">
      ${items.map((item,i) => card(item,i,n)).join("")}
    </div>
    ${n > 1 ? `<input type="range" class="deck-scrub" aria-label="快速浏览英雄" aria-controls="heroLane"
      min="1" max="${n}" step="1" value="1">` : ""}
    <span class="sr-only" aria-live="polite" aria-atomic="true" id="deckNotice"></span>`;
}

// Native touch and trackpad inertia. Only a mouse needs a drag implementation.
export function mountHeroCards(root, {initial, remember, reduced}) {
  const lane = root.querySelector(".hero-lane");
  if (!lane) return;
  const cards = [...lane.children];
  const jump = root.querySelector("#deckJump");
  const trigger = jump?.nextElementSibling;
  const arrows = root.querySelectorAll("[data-deck-step]");
  const slider = root.querySelector(".deck-scrub");
  const notice = root.querySelector("#deckNotice");
  const events = new AbortController();
  const on = (el,type,fn,opts={}) => el?.addEventListener(type,fn,{...opts,signal:events.signal});
  let pitch, inset, max, shown, index = -1, frame, settle, requested, drag;
  let touching = false, idle;
  const clamp = i => Math.max(0, Math.min(max,i));
  const left = i => i === 0 ? 0 : i === max ? lane.scrollWidth-lane.clientWidth : i*pitch-inset;
  const label = i => cards[i].querySelector(".deck-name").textContent;
  const range = i => (shown > 1 ? (i+1)+"–"+(i+shown) : String(i+1)) + " / " + cards.length;

  function select(next) {
    if (index === next) return;
    const old = index;
    index = next;
    if (old >= 0) {
      for (const c of cards.slice(old,old+shown)) {
        c.tabIndex = -1;
        c.classList.remove("in-view");
      }
    }
    for (const c of cards.slice(index,index+shown)) {
      c.tabIndex = 0;
      c.classList.add("in-view");
    }
    remember(cards[index].dataset.id);
    if (!jump) return;
    jump.value = cards[index].dataset.id;
    trigger.querySelector(".deck-position").textContent = range(index);
    trigger.setAttribute("aria-label","切换英雄，"+label(index)+"，"+range(index));
    arrows[0].disabled = index === 0;
    arrows[1].disabled = index === max;
    slider.value = index+1;
    slider.setAttribute("aria-valuetext", label(index)+"，"+range(index));
    clearTimeout(settle);
    settle = setTimeout(() => {
      notice.textContent = cards.slice(index,index+shown).map((_,i) => label(index+i)).join("、")+"，"+range(index);
    },180);
  }
  const nearest = () => clamp(Math.round((lane.scrollLeft+inset)/pitch));
  function sync() {
    frame = 0;
    const next = nearest();
    if (next === requested) requested = undefined;
    select(next);
  }
  function move(i, instant = false) {
    const next = clamp(i);
    const smooth = !instant && !reduced.matches && Math.abs(next-index) <= 4;
    requested = smooth ? next : undefined;
    lane.scrollTo({left:left(next),behavior:smooth ? "smooth" : "instant"});
    if (!smooth) select(next);
  }
  // Some browsers constrain even a high-velocity fling to a single snap point.
  // Let the platform coast freely. Only correct the remaining fraction of a card.
  function align() {
    if (touching || drag || requested != null || !lane.classList.contains("coasting")) return;
    clearTimeout(idle);
    const target = nearest();
    if (Math.abs(left(target)-lane.scrollLeft) > 1) {
      move(target);
      scheduleAlignment();
    } else lane.classList.remove("coasting");
  }
  function scheduleAlignment() {
    clearTimeout(idle);
    if (!touching && lane.classList.contains("coasting")) idle = setTimeout(align,110);
  }
  function freePan() {
    requested = undefined;
    lane.classList.add("coasting");
    scheduleAlignment();
  }
  function measure() {
    const first = cards[0].getBoundingClientRect();
    if (!first.width) return;
    pitch = cards.length > 1
      ? (cards.at(-1).getBoundingClientRect().left-first.left)/(cards.length-1) : first.width;
    shown = Math.min(cards.length, Math.max(1, Math.round(lane.clientWidth/pitch)));
    max = cards.length-shown;
    inset = shown === 1 ? (lane.clientWidth-first.width)/2 : 0;
    const previous = index < 0 ? cards.findIndex(c=>c.dataset.id===initial) : index;
    if (jump) {
      slider.max = max+1;
      slider.hidden = !max;
      root.querySelector(".deck-controls").hidden = !max;
    }
    for (const c of lane.querySelectorAll(".in-view")) {
      c.tabIndex = -1;
      c.classList.remove("in-view");
    }
    index = -1;
    move(previous,true);
  }

  const resize = new ResizeObserver(measure);
  resize.observe(lane);
  measure();
  const art = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target;
      const id = img.dataset.reelArt;
      img.src = "./media/model-" + id + ".webp";
      art.unobserve(img);
    }
  }, {root:lane,rootMargin:"0px 75%"});
  for (const img of lane.querySelectorAll("[data-reel-art]")) art.observe(img);
  on(lane,"scroll",()=>{
    if (!frame) frame = requestAnimationFrame(sync);
    scheduleAlignment();
  },{passive:true});
  on(lane,"scrollend", align);
  on(lane,"touchstart",()=>{touching=true; freePan();},{passive:true});
  for (const event of ["touchend","touchcancel"]) on(lane,event,ev=>{
    touching = ev.touches.length > 0;
    scheduleAlignment();
  },{passive:true});
  on(lane,"wheel",ev=>{if (ev.deltaX || ev.shiftKey) freePan();},{passive:true});
  for (const arrow of arrows) on(arrow,"click",()=>move((requested ?? index)+Number(arrow.dataset.deckStep)));
  on(jump,"change",()=>{
    const target = jump.selectedIndex;
    move(target, true);
    cards[target].focus({preventScroll:true});
  });
  on(slider,"input",()=>move(slider.valueAsNumber-1,true));
  on(lane,"keydown",ev=>{
    const from = cards.indexOf(ev.target.closest(".deck-item"));
    if (from<0 || ev.altKey || ev.metaKey || ev.ctrlKey) return;
    const target = {ArrowLeft:from-1, ArrowRight:from+1, Home:0, End:cards.length-1}[ev.key];
    if (target == null) return;
    ev.preventDefault();
    if (!cards[target]) return;
    if (target < index || target >= index+shown) move(target < index ? target : target-shown+1);
    cards[target].focus({preventScroll:true});
  });

  let suppressClick = false;
  on(lane,"pointerdown",ev=>{
    requested = undefined;
    suppressClick = false;
    if (ev.pointerType!=="mouse" || ev.button!==0 || !max) return;
    drag = {id:ev.pointerId,x:ev.clientX,origin:lane.scrollLeft,last:ev.clientX,t:ev.timeStamp,v:0};
  });
  on(lane,"pointermove",ev=>{
    if (!drag || ev.pointerId!==drag.id) return;
    if (!(ev.buttons&1)) return release(ev);
    const dx = drag.x-ev.clientX;
    if (!suppressClick && Math.abs(dx)<6) return;
    if (!suppressClick) {
      suppressClick = true;
      lane.setPointerCapture(ev.pointerId);
      lane.classList.add("dragging");
    }
    drag.v = (drag.last-ev.clientX)/Math.max(8,ev.timeStamp-drag.t);
    drag.last = ev.clientX;
    drag.t = ev.timeStamp;
    lane.scrollLeft = drag.origin+dx;
  });
  function release(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    if (suppressClick) {
      const v = ev.type==="pointerup" && ev.timeStamp-drag.t<90 ? drag.v : 0;
      const projected = lane.scrollLeft + Math.sign(v)*Math.min(3*pitch,Math.abs(v)*150);
      lane.classList.remove("dragging");
      move(Math.round((projected+inset)/pitch));
    }
    drag = null;
  }
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) on(lane,event,release);
  on(lane,"click",ev=>{
    if (suppressClick && ev.detail) { ev.preventDefault(); ev.stopPropagation(); }
    suppressClick = false;
  },{capture:true});
  return () => {
    events.abort();
    resize.disconnect();
    art.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    clearTimeout(idle);
    lane.classList.remove("coasting","dragging");
  };
}
