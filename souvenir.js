import {esc as e, num, pct, signed, icon} from "./charts.js?v=e8564f6b5c6729c4";
import { mapLabel } from "./map-names.js?v=e8564f6b5c6729c4";
import { longestRun } from "./replay.js?v=e8564f6b5c6729c4";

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
      unit:r.queue==="trophy" && r.trophy_change!=null ? netCups(r.trophy_change)+" 杯" : "",
      stats:[["击杀",num(r.kills)],["阵亡",num(r.deaths)],["输出伤害",num(r.damage_dealt)]],
      kicker:r.archive_only?"仅存档":"单场战报", ribbon:""};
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
  const s=data, star=s.heroes?.[0];
  return {kind:"session", id:star?.id,
    title:star?ui.heroName(star.name,star.id):"本组对局",
    sub:[s.mode?ui.mode(s.mode):"多模式",mapLabel(s.map,s.mode),star?"出场 "+star.games+" 局":""].filter(Boolean).join(" · "),
    date:ui.date(s.start,true).slice(0,5),value:pct(s.rate),unit:"本组胜率",kicker:"本组战报",
    stats:[["对局",num(s.games)],["胜 / 负",s.w+" / "+s.l],sessionMetric(s, gaps)],
    ribbon:s.outcomes || ""};
}

export async function drawCard(canvas, model, alias) {
  const {title,sub,date,unit,value,stats,ribbon,kicker,id}=model;
  const [symbol,hero] = await Promise.all([
    picture(document.querySelector(".brand img").src),
    picture(/^\d+$/.test(id) ? "./media/model-"+id+".webp":null),
    document.fonts.load('italic 800 100px "BJ Display"').catch(()=>{}),
    document.fonts.load('800 64px "BJ Display"').catch(()=>{}),
  ]);
  const w=1080, h=1350;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext("2d"),ink="#1e211f",yellow="#ffd229",white="#f9f7ef",mint="#71e0c9";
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
  box(0,0,w,h,ink);
  if(symbol)c.drawImage(symbol,64,55,89,89);
  text("BRAWL JOURNAL",172,122,63,white,500,"italic");
  c.textAlign="right";text(kicker,1010,115,39,yellow,280);c.textAlign="left";
  box(64,174,952,3,"#51544b");
  c.save();
  c.beginPath();c.moveTo(717,207);c.lineTo(1080,207);c.lineTo(1080,865);c.lineTo(509,865);c.clip();
  const g=c.createLinearGradient(720,215,835,856);g.addColorStop(0,"#fff080");g.addColorStop(1,yellow);
  box(490,207,590,658,g);
  for(let i=0;i<20;i++){c.beginPath();c.moveTo(865,535);
    for(const a of [i*.314,i*.314+.14])c.lineTo(865+790*Math.cos(a),535+790*Math.sin(a));
    c.fillStyle="#ffffff48";c.fill();}
  for(let x=500;x<w;x+=14)for(let y=210;y<865;y+=14){c.fillStyle="#4826112b";c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();}
  c.restore();
  box(481,207,10,658,yellow,208);
  if(hero) {
    c.save();c.beginPath();c.rect(460,198,620,667);c.clip();
    const ratio=Math.min(605/hero.naturalWidth,728/hero.naturalHeight);
    const width=hero.naturalWidth*ratio,height=hero.naturalHeight*ratio;
    c.drawImage(hero,807-width/2,Math.max(209,532-height/2),width,height);c.restore();
  } else if(symbol)c.drawImage(symbol,702,379,315,315);
  text(alias?cap(alias):"PLAYER RECORD",66,286,38,mint,570,alias?"":"italic");
  text(title,61,435,109,white,510);
  text(cap(sub,36),66,509,34,"#dbddd4",485,"",600);
  text(value,53,716,174,yellow,model.kind==="career" ? 458 : 483,"italic");
  text(unit,68,785,40,white,360);
  box(0,865,w,485,white);
  stats.forEach(([name,val],i)=>{
    const x=64+330*i;
    if(i)box(x-32,928,3,125,"#d6d5ca");
    text(name,x,961,33,"#575d54",282,"",600);text(val,x,1054,79,ink,277);
  });
  const runs=ribbon.slice(-32);
  if(runs){
    const step=Math.min(85,946/runs.length);
    [...runs].forEach((v,i)=>{
      const x=64+i*step;
      box(x,1115,step-6,34,v==="W"?yellow:v==="L"?ink:v==="D"?"#9b9a91":"#d6d5ca",7);
      if(v==="L")for(let off=7;off<step-10;off+=12) box(x+off,1115,3,34,"#62665f",7);
    });
    text(ribbon.length>32?"本组最后 32 局":"本组赛果",64,1193,26,ink,300,"",600);
    const notes = ["黄 · 胜", "深色 · 负", runs.includes("D") && "灰 · 平", runs.includes("?") && "浅灰 · 未计"];
    c.textAlign="right";text(notes.filter(Boolean).join("    "),1010,1193,26,ink,610,"",600);c.textAlign="left";
  }else{
    box(64,1120,45,45,yellow,8);box(120,1120,24,45,ink,8);
    text(model.record || "MATCH REPORT",175,1158,44,ink,820,model.record?"":"italic");
  }
  box(64,1226,952,3,"#d6d5ca");text(date,65,1294,35,ink,560);
  c.textAlign="right";text("非官方玩家日志  /  游戏美术 © Supercell",1014,1293,23,"#5b605a",505,"",500);
}

export function shareDialog(model, player, modal, back) {
  modal("分享战报",'<div class="poster-layout"><div class="poster-frame"><canvas width="1080" height="1350" aria-label="战报预览"></canvas></div>'+
    '<div class="poster-tools"><b>'+e(model.kicker)+'</b><p>默认匿名。战报不会包含玩家标签、笔记或其他玩家资料。</p>'+
    (player?'<label><input type="checkbox" id="includeAlias"> 显示我的昵称</label>':'')+
    '<a class="btn primary" id="savePoster" download="Brawl-Journal-'+model.kind+'.png" aria-disabled="true">'+icon("save")+'保存图片</a>'+
    '<button class="btn" id="sendPoster" hidden>'+icon("share")+'系统分享</button>'+
    (back?'<button class="textbtn" id="posterBack">返回复盘</button>':'')+
    '<small id="posterStatus" role="status">正在生成…</small></div></div>');
  const el=document.querySelector(".poster-layout"),canvas=el.querySelector("canvas"),toggle=el.querySelector("input"),
    save=el.querySelector("#savePoster"),send=el.querySelector("#sendPoster"),status=el.querySelector("#posterStatus");
  let file,objectURL,generation=0;
  const revoke=()=>{if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;};
  document.getElementById("drawer").addEventListener("close",()=>{generation++;revoke();},{once:true});
  if(back)el.querySelector("#posterBack").onclick=()=>{revoke();back();};
  async function render() {
    const seq=++generation;
    revoke();send.hidden=true;save.removeAttribute("href");save.setAttribute("aria-disabled","true");
    status.textContent="正在生成…";
    const buffer=document.createElement("canvas");
    try {
      await drawCard(buffer,model,toggle?.checked?player:"");
      const blob=await new Promise(resolve=>buffer.toBlob(resolve,"image/png"));
      if(!el.isConnected || seq!==generation)return;
      if(!blob)throw Error("PNG");
      canvas.getContext("2d").drawImage(buffer,0,0);
      objectURL=URL.createObjectURL(blob);save.href=objectURL;save.removeAttribute("aria-disabled");
      status.textContent="1080 × 1350 · PNG";
      if(navigator.canShare && navigator.share) {
        file=new File([blob],save.download,{type:"image/png"});
        send.hidden=!navigator.canShare({files:[file]});
      }
    }catch {if(el.isConnected)status.textContent="生成失败，请重新打开战报。";}
  }
  send.onclick=async()=>{
    if (!file || send.hidden) return;
    try{await navigator.share({files:[file]});}catch(err){if(err.name!=="AbortError")status.textContent="暂时无法分享，请先保存图片。";}
  };
  if(toggle)toggle.onchange=render;
  render();
}
