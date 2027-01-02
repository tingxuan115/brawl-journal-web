import {esc as e, num, pct, signed, icon} from "./charts.js?v=c7bbd2ce970a1c22";
import { mapLabel } from "./map-names.js?v=c7bbd2ce970a1c22";
import { longestRun } from "./replay.js?v=c7bbd2ce970a1c22";

const label = {victory:"胜利",defeat:"失败",draw:"平局"};
const cap = (x,n=24) => Array.from(String(x || "")).slice(0,n).join("");
const netCups = value => value === 0 ? "+0" : signed(value);
function picture(src) {
  if(!src)return Promise.resolve(null);
  const img=new Image();
  img.src=src;
  return new Promise(resolve=>{
    const t=setTimeout(()=>resolve(null),3500);
    img.onload=()=>{clearTimeout(t);resolve(img);};
    img.onerror=()=>{clearTimeout(t);resolve(null);};
    if(img.complete && img.naturalWidth){clearTimeout(t);resolve(img);}
  });
}

function sessionMetric(s, gaps) {
  if (Number.isFinite(s.trophy_change)) return ["已知净杯",netCups(s.trophy_change)];
  if (s.duration > 0) {
    const minutes = Math.floor(s.duration / 60), seconds = s.duration % 60;
    return ["实战时长", minutes ? minutes + "分" + (seconds ? seconds + "秒" : "") : seconds + "秒"];
  }
  const matches = s.timeline || [...(s.outcomes || "")].map(v=>({result:v==="W" ? "victory" : null}));
  return ["最高连胜", num(longestRun(matches, gaps)) + " 场"];
}

export function shareModel(kind, data, ui, gaps = []) {
  // Intentionally project only public facts. Never serialize the profile, a
  // player tag, another player, private annotations, or a link onto the canvas.
  if(kind==="game") {
    const r=data;
    return {kind, id:r.brawler_id, title:ui.heroName(r.brawler_name,r.brawler_id),
      sub:[ui.mode(r.mode),mapLabel(r.map,r.mode)].filter(Boolean).join(" · "), date:ui.date(r.played_at,true).slice(0,5),
      value:r.placement?"第 "+num(r.placement)+" 名":label[r.result] || "对局记录",
      unit:!r.conflict && !r.round_only && r.queue==="trophy" && r.trophy_change!=null ? netCups(r.trophy_change)+" 杯" : "",
      stats:[["击杀",num(r.kills)],["阵亡",num(r.deaths)],["输出伤害",num(r.damage_dealt)]],
      kicker:r.archive_only?"仅存档":r.conflict?"记录冲突":r.round_only?"单回合":"单场战报", ribbon:""};
  }
  if(kind==="career") {
    const r=data.career, star=r.hero;
    return {kind,id:star?.key,title:star?ui.heroName(data.names?.[star.key],star.key):"个人档案",
      sub:star?"常用英雄  /  "+num(star.n)+" 场 · "+pct(star.w*100/star.n):"生涯概览",
      date:data.observed_dates?.map(d=>d.replaceAll("-",".")).join(" – ") || "",
      value:num(data.profile?.trophies),unit:"账号总奖杯", kicker:"生涯记录",
      stats:[["记录场次",num(r.games)],["胜率",pct(r.games?r.wins*100/r.games:null)],["最长连胜",num(r.run?.n || 0)]],
      ribbon:"",record:r.best_day ? "单日最高净杯  "+netCups(r.best_day.change)+" 杯" :
        "累计胜场  "+num(r.wins)+" 场"};
  }
  const s=data.full_session || data, star=s.heroes?.[0];
  return {kind:"session", id:star?.id,
    title:star?ui.heroName(star.name,star.id):"本组对局",
    sub:[s.mode?ui.mode(s.mode):"多模式",mapLabel(s.map,s.mode),star?"出场 "+star.games+" 局":""].filter(Boolean).join(" · "),
    date:ui.date(s.start,true).slice(0,5),value:pct(s.rate),unit:"本组胜率",kicker:data.full_session ? "完整组战报" : "本组战报",
    scope:data.full_session ? "共 " + num(s.games) + " 局 · " + s.w + " 胜 " + s.l + " 负" +
      (s.d ? " " + s.d + " 平" : "") + " · " + pct(s.rate) : "",
    stats:[["对局",num(s.games)],["胜 / 负",s.w+" / "+s.l],sessionMetric(s, gaps)],
    ribbon:s.outcomes || ""};
}

// Compose in 3:4 design units. Render type, paths and artwork directly at 2x.
const width = 1080, height = 1440, scale = 2;
const exportWidth = width * scale, exportHeight = height * scale;

function loadArtwork(id) {
  return Promise.all([
    picture(document.querySelector(".brand img").src),
    picture(/^\d+$/.test(id) ? "./media/model-"+id+".webp":null),
    document.fonts.load('italic 800 100px "BJ Display"').catch(()=>{}),
    document.fonts.load('800 64px "BJ Display"').catch(()=>{}),
  ]);
}

export async function drawCard(canvas, model, alias, artwork) {
  const {title,sub,date,unit,value,stats,ribbon,kicker}=model;
  const [symbol,hero] = artwork ?? await loadArtwork(model.id);
  if (canvas.width !== exportWidth) canvas.width = exportWidth;
  if (canvas.height !== exportHeight) canvas.height = exportHeight;
  const c=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
  const ink="#1e211f",yellow="#ffd229",white="#f9f7ef",mint="#71e0c9";
  c.setTransform(scale,0,0,scale,0,0);
  c.textAlign="left";
  c.imageSmoothingQuality="high";
  function box(x,y,width,height,fill,skew=0) {
    c.fillStyle=fill;c.beginPath();c.moveTo(x+skew,y);c.lineTo(x+width+skew,y);
    c.lineTo(x+width,y+height);c.lineTo(x,y+height);c.closePath();c.fill();
  }
  function text(s,x,y,size,col,max=930,style="",weight=800){
    c.fillStyle=col;
    do {c.font=style+" "+weight+" "+size+'px "BJ Display", "PingFang SC","Microsoft Yahei",sans-serif';size-=2;}
    while(size>19 && c.measureText(s).width>max);
    c.fillText(s,x,y,max);
  }
  box(0,0,width,height,ink);
  if(symbol)c.drawImage(symbol,64,55,89,89);
  text("BRAWL JOURNAL",172,122,63,white,500,"italic");
  c.textAlign="right";text(kicker,1010,115,39,yellow,280);c.textAlign="left";
  box(64,174,952,3,"#51544b");
  const top=207, split=925, center=(top+split)/2;
  c.save();
  c.beginPath();c.moveTo(717,top);c.lineTo(width,top);c.lineTo(width,split);c.lineTo(509,split);c.clip();
  const g=c.createLinearGradient(720,top,835,split);g.addColorStop(0,"#fff080");g.addColorStop(1,yellow);
  box(490,top,590,split-top,g);
  for(let i=0;i<20;i++){c.beginPath();c.moveTo(865,center);
    for(const a of [i*.314,i*.314+.14])c.lineTo(865+790*Math.cos(a),center+790*Math.sin(a));
    c.fillStyle="#ffffff48";c.fill();}
  for(let x=500;x<width;x+=14)for(let y=210;y<split;y+=14){c.fillStyle="#4826112b";c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();}
  c.restore();
  box(481,top,10,split-top,yellow,208);
  let valueWidth=458;
  if(hero) {
    c.save();c.beginPath();c.rect(460,top,620,split-top);c.clip();
    const ratio=Math.min(605/hero.naturalWidth,728/hero.naturalHeight);
    const heroWidth=hero.naturalWidth*ratio,heroHeight=hero.naturalHeight*ratio;
    const heroLeft=807-heroWidth/2;
    // Reserve room for italic overhang when a wide hero reaches into the score.
    valueWidth=Math.min(valueWidth,heroLeft-53-22);
    c.drawImage(hero,heroLeft,Math.max(top+28,center-heroHeight/2),heroWidth,heroHeight);c.restore();
  } else if(symbol)c.drawImage(symbol,702,409,315,315);
  text(alias?cap(alias):"PLAYER RECORD",66,301,38,mint,430,alias?"":"italic");
  text(title,61,461,109,white,435);
  text(cap(sub,36),66,537,34,"#dbddd4",430,"",600);
  text(value,53,762,174,yellow,valueWidth,"italic");
  text(unit,68,836,40,white,360);
  box(0,split,width,height-split,white);
  stats.forEach(([name,val],i)=>{
    const x=64+330*i;
    if(i)box(x-32,995,3,125,"#d6d5ca");
    text(name,x,1028,33,"#575d54",282,"",600);text(val,x,1123,79,ink,277);
  });
  const runs=ribbon.slice(-32);
  if(runs){
    const step=Math.min(85,946/runs.length);
    [...runs].forEach((v,i)=>{
      const x=64+i*step;
      box(x,1190,step-6,34,v==="W"?yellow:v==="L"?ink:v==="D"?"#9b9a91":"#d6d5ca",7);
      if(v==="L")for(let off=7;off<step-10;off+=12) box(x+off,1190,3,34,"#62665f",7);
    });
    text(ribbon.length>32?"本组最后 32 局":"本组赛果",64,1271,26,ink,300,"",600);
    const notes = ["黄 · 胜", "深色 · 负", runs.includes("D") && "灰 · 平", runs.includes("?") && "浅灰 · 未计"];
    c.textAlign="right";text(notes.filter(Boolean).join("    "),1010,1271,26,ink,610,"",600);c.textAlign="left";
  }else{
    box(64,1198,45,45,yellow,8);box(120,1198,24,45,ink,8);
    text(model.record || "MATCH REPORT",175,1236,44,ink,820,model.record?"":"italic");
  }
  box(64,1313,952,3,"#d6d5ca");text(date,65,1384,35,ink,520);
  c.textAlign="right";text("非官方玩家日志  /  游戏美术 © Supercell",1014,1383,23,"#5b605a",410,"",500);
}

export function shareDialog(model, player, modal, back) {
  modal("分享战报",'<div class="poster-layout"><div class="poster-frame"><canvas width="'+exportWidth+'" height="'+exportHeight+'" aria-label="'+e(model.kicker)+'预览"></canvas></div>'+
    '<div class="poster-tools"><b>'+e(model.kicker)+'</b>'+
      (model.scope ? '<p>'+e(model.scope)+'</p>' : '')+'<p>默认匿名，不含玩家标签、笔记或他人资料。</p>'+
    (player?'<label><input type="checkbox" id="includeAlias"> 显示我的昵称</label>':'')+
    '<div class="poster-actions"><a class="btn primary" id="savePoster" download="Brawl-Journal-'+model.kind+'.png" aria-disabled="true">'+icon("save")+'保存图片</a>'+
    '<button class="btn" id="sendPoster" hidden>'+icon("share")+'系统分享</button></div>'+
    '<div class="poster-footer"><small id="posterStatus" role="status">正在生成…</small>'+
    (back?'<button class="textbtn" id="posterBack">返回复盘</button>':'')+'</div></div></div>');
  const el=document.querySelector(".poster-layout"),canvas=el.querySelector("canvas"),toggle=el.querySelector("input"),
    save=el.querySelector("#savePoster"),send=el.querySelector("#sendPoster"),status=el.querySelector("#posterStatus");
  const drawer=document.getElementById("drawer"), artwork=loadArtwork(model.id);
  let file,objectURL,generation=0;
  function release() {
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=null;
    file=null;
    save.removeAttribute("href");
    save.setAttribute("aria-disabled","true");
    send.disabled=true;
  }
  function dispose() {
    drawer.removeEventListener("close",dispose);
    generation++;
    release();
    canvas.width=0;
  }
  drawer.addEventListener("close",dispose);
  if(back)el.querySelector("#posterBack").onclick=()=>{dispose();back();};
  async function render() {
    const seq=++generation;
    const current=()=>el.isConnected && seq===generation;
    release();
    status.textContent="正在生成…";
    try {
      const art=await artwork;
      if(!current())return;
      // One full-resolution canvas for preview and export, even on high-DPI phones.
      await drawCard(canvas,model,toggle?.checked?player:"",art);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!current())return;
      if(!blob)throw Error("PNG");
      objectURL=URL.createObjectURL(blob);save.href=objectURL;save.removeAttribute("aria-disabled");
      status.textContent="3:4 · "+exportWidth+" × "+exportHeight+" · PNG";
      if(navigator.canShare && navigator.share) {
        file=new File([blob],save.download,{type:"image/png"});
        send.hidden=!navigator.canShare({files:[file]});
        send.disabled=send.hidden;
      }
    }catch {if(current())status.textContent="生成失败，请重新打开战报。";}
  }
  send.onclick=async()=>{
    if (!file || send.hidden) return;
    try{await navigator.share({files:[file]});}catch(err){if(err.name!=="AbortError")status.textContent="暂时无法分享，请先保存图片。";}
  };
  if(toggle)toggle.onchange=render;
  render();
}
