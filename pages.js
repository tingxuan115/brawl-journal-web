import {unlock} from "./transport.js";
const main = document.querySelector("main"), brand = document.querySelector(".brand");
const fragment = new URLSearchParams(location.hash.slice(1));
const supplied = fragment.get("access");
if(supplied) history.replaceState({}, "", location.pathname + location.search);
const storageName="brawl-journal-access-v1";
async function enter(code){
  await unlock(code.trim());
  localStorage.setItem(storageName,code.trim());
  document.querySelector("#gate")?.remove();
  main.hidden=false;
  document.querySelector("header").hidden=false;
  await import("./app.js");
}
function gate(){
  document.querySelector("header").hidden=true;main.hidden=true;
  const box=document.createElement("section");box.id="gate";box.className="access-card";
  box.innerHTML='<img width="48" height="48" src="./favicon.svg" alt=""><h1>Brawl Journal</h1><p>用 iPhone 相机扫描电脑上的专属二维码，即可打开个人战绩。</p><form><label>看板访问码<input type="password" required autocomplete="off" spellcheck="false"></label><button class="btn primary">打开看板</button></form><p role="status" class="caption"></p>';
  document.body.prepend(box);return box;
}
const box=gate();
async function attempt(code){
 const status=box.querySelector('[role="status"]'),button=box.querySelector("button");
 button.disabled=true;status.textContent="正在读取加密战绩…";
 try{await enter(code);}catch(err){status.textContent=err.message||"读取失败，请重试。";button.disabled=false;}
}
box.querySelector("form").onsubmit=ev=>{ev.preventDefault();attempt(box.querySelector("input").value);};
const code=supplied||localStorage.getItem(storageName);
if(code)attempt(code);
