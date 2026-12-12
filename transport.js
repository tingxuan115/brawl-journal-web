export const deviceNotes=true;
const root="https://raw.githubusercontent.com/tingxuan115/brawl-journal-web/feed/";
const storageName="brawl-journal-device-records-v1";
let key,localReady,privateWriteError,feed,encodedFeed,worker,ready,lastCheck=0,checking,changes={notes:{},favorites:{}},sequence=0;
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
    const res=await fetch(root+"public-v2.json?minute="+Math.floor(Date.now()/60000),{cache:"no-store",referrerPolicy:"no-referrer"});
    if(!res.ok)throw Error("无法连接战绩同步源，请重试。");
    const text=await res.text();
    if(text!==encodedFeed){
      const updated=JSON.parse(text);
      if(updated.version!==2 || !Array.isArray(updated.shards))throw Error("数据版本已更新，请刷新网页。");
      stopWorker();feed=updated;encodedFeed=text;
    }
    lastCheck=Date.now();
  })();
  try{await checking;}finally{checking=null;}
}
// Start the public feed while the browser prepares the interface modules.
export function prepareOverview(){return refresh();}
async function loadDeviceNotes(){
  // Existing devices retain their own notes without a sign-in step.
  const stored=localStorage.getItem(storageName);
  const deviceKey="brawl-journal-device-key-v1";
  let code=localStorage.getItem(deviceKey);
  if(!code && stored){
    const legacy=localStorage.getItem("brawl-journal-access-v1");
    if(legacy)code=legacy.replaceAll("-","+").replaceAll("_","/");
    else throw Error("此设备的旧笔记密钥不可用，无法修改笔记。");
  }
  if(!code)code=encode(crypto.getRandomValues(new Uint8Array(32)));
  key=await crypto.subtle.importKey("raw",decode(code),"AES-GCM",false,["encrypt","decrypt"]);
  if(stored)changes=JSON.parse(new TextDecoder().decode(await clearText(decode(stored))));
  localStorage.setItem(deviceKey,code);
  localStorage.removeItem("brawl-journal-access-v1");
}
function rpc(payload){
  return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,...payload});});
}
function start(){
  if(!ready){
    worker=new Worker(new URL("./worker.js?v=7d80eb92eedbafd0",import.meta.url));
    worker.onmessage=({data})=>{const p=pending.get(data.id);if(!p)return;pending.delete(data.id);
      if(data.error)p.reject(Error(data.error));else p.resolve(data.value);};
    worker.onerror=()=>stopWorker();
    ready=rpc({init:{feed,root,changes}}).catch(err=>{stopWorker();throw err;});
  }
  return ready;
}
async function operate(route,query,body){
  localReady ??= loadDeviceNotes().catch(()=>{privateWriteError="此浏览器暂时无法保存私人记录。";});
  await Promise.all([refresh(),localReady]);
  if(route==="api/annotation" && privateWriteError)throw Error(privateWriteError);
  const summaryOnly=Object.keys(query).every(k=>["view","period","queue","window","tz","page"].includes(k));
  if(route==="api/journal" && summaryOnly && (query.view||"overview")==="overview" &&
      (query.queue||"all")==="all" && (query.window||"100")==="100" && Number(query.page||1)===1 &&
      (query.tz||"Asia/Shanghai")==="Asia/Shanghai" && feed.summary_schema===4){
    const summary=feed.periods?.[query.period||"all"];
    if(summary && feed.overview?.cup_periods?.day){
      // The overview already carries the daily totals used by the state detail page.
      const days=feed.overview.cup_periods.day.slice(-7);
      // The roster is shared across periods, so the publisher includes it only once.
      return {...summary,daily_pool:feed.overview.daily_pool,cup_periods:{day:days},published:feed.published};
    }
  }
  await start();
  const result=await rpc({request:{route,query,body}});
  if(route==="api/annotation"){
    changes[result.group]??={};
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
