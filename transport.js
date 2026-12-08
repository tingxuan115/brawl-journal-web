export const deviceNotes=true;
const root="https://raw.githubusercontent.com/tingxuan115/brawl-journal-web/feed/";
const storageName="brawl-journal-device-records-v1";
let key,feed,encodedFeed,worker,ready,lastCheck=0,checking,changes={notes:{},goals:{}},sequence=0;
const pending=new Map();
const decode=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const encode=b=>{let s="";for(const x of b)s+=String.fromCharCode(x);return btoa(s);};
async function clearText(bytes){
  return crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12)},key,bytes.slice(12));
}
function stopWorker(){
  worker?.terminate();worker=null;ready=null;
  for(const task of pending.values())task.reject(new Error("数据已更新，请重试"));
  pending.clear();
}
async function refresh(){
  if(checking)return checking;
  if(feed && Date.now()-lastCheck<55000)return;
  checking=(async()=>{
    const res=await fetch(root+"feed.txt?minute="+Math.floor(Date.now()/60000),{cache:"no-store",referrerPolicy:"no-referrer"});
    if(!res.ok)throw Error("无法连接战绩同步源，请重试。");
    const encrypted=await res.text();lastCheck=Date.now();
    if(encrypted===encodedFeed)return;
    let clear;
    try{clear=await clearText(decode(encrypted));}catch{throw Error("访问码无法解锁此看板，请重新扫描专属二维码。");}
    const updated=await new Response(new Blob([clear]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
    if(updated.version!==1)throw Error("数据版本已更新，请刷新网页。");
    stopWorker();feed=updated;encodedFeed=encrypted;
  })();
  try{await checking;}finally{checking=null;}
}
export async function unlock(code){
  if(!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error("请使用电脑端手机访问页中的看板访问码。");
  key=await crypto.subtle.importKey("raw",decode(code.replaceAll("-","+").replaceAll("_","/")),"AES-GCM",false,["encrypt","decrypt"]);
  await refresh();
  const stored=localStorage.getItem(storageName);
  if(stored)changes=JSON.parse(new TextDecoder().decode(await clearText(decode(stored))));
}
function rpc(payload){
  return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,...payload});});
}
function start(){
  if(!ready){
    worker=new Worker(new URL("./worker.js",import.meta.url));
    worker.onmessage=({data})=>{const p=pending.get(data.id);if(!p)return;pending.delete(data.id);
      if(data.error)p.reject(Error(data.error));else p.resolve(data.value);};
    worker.onerror=()=>stopWorker();
    ready=rpc({init:{feed,root,key,changes}}).catch(err=>{stopWorker();throw err;});
  }
  return ready;
}
async function operate(route,query,body){
  await refresh();
  const defaultQuery=Object.keys(query).every(k=>["view","queue","period","window","tz","page"].includes(k));
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai"});
  if(route==="api/journal" && defaultQuery && (query.view||"overview")==="overview" &&
     (query.period||"30")==="30" && (query.queue||"trophy")==="trophy" && (query.window||"100")==="100" &&
     (query.tz||"Asia/Shanghai")==="Asia/Shanghai" && Number(query.page||1)===1 &&
     today.format(new Date())===today.format(new Date(feed.published)) && !Object.keys(changes.notes).length)
    return feed.overview;
  await start();
  const result=await rpc({request:{route,query,body}});
  if(route==="api/annotation"){
    changes[result.group][result.key]=result.record;
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(changes))));
    const buffer=new Uint8Array(12+data.length);buffer.set(iv);buffer.set(data,12);
    localStorage.setItem(storageName,encode(buffer));
  }
  return result;
}
export async function requestData(address,options={}){
  const u=new URL(address,"https://local.invalid/");
  const result=await operate(u.pathname.slice(1),Object.fromEntries(u.searchParams),options.body?JSON.parse(options.body):null);
  if(options.signal?.aborted)throw new DOMException("Aborted","AbortError");
  return Response.json(result);
}
document.addEventListener("click",async ev=>{
 const a=ev.target.closest("a[download]");if(!a)return;
 const url=new URL(a.href),route=url.pathname.split("/").pop();
 if(!["journal.csv","archive.ndjson"].includes(route))return;
 ev.preventDefault();
 try{
   const result=await operate(route,Object.fromEntries(url.searchParams));
   const link=document.createElement("a");link.download=route;link.href=URL.createObjectURL(new Blob([result],{type:"application/octet-stream"}));
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
 }catch(err){alert(err.message);}
});
