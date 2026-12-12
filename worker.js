/* Python, SQLite and the official observations remain on this device. */
importScripts("./runtime/pyodide.js");
let python, server;
let loaded = new Set();
async function init({tag, root, changes}) {
  server = root;
  python = await loadPyodide({indexURL:new URL("./runtime/",self.location).href});
  await python.loadPackage(["sqlite3","tzdata"]);
  const zip = await fetch("./analysis.zip?v=e15c1bc4e50a50f6");
  if (!zip.ok) throw Error("分析模块加载失败");
  python.unpackArchive(await zip.arrayBuffer(),"zip",{extractDir:"/home/pyodide"});
  python.globals.set("player_tag",tag);
  const source = await fetch("./browser.py?v=e15c1bc4e50a50f6");
  await python.runPythonAsync(await source.text());
  python.globals.set("local_changes",JSON.stringify(changes));
  python.runPython("overlay_changes(json.loads(local_changes))");
}
async function sync(files) {
  const next = new Set(files);
  const removed = [...loaded].filter(file => !next.has(file));
  const missing = [...next].filter(file => !loaded.has(file));
  if (!removed.length && !missing.length) return;
  // Fully fetch & inflate the delta before mutating the working database.
  const added = [];
  for (let i=0; i<missing.length; i+=4) {
    const batch = await Promise.all(missing.slice(i,i+4).map(async file => {
      if (!/^public-v2\/[a-f0-9]{64}\.txt$/.test(file)) throw Error("无效的数据索引");
      const res = await fetch(server + file, {cache:"force-cache", referrerPolicy:"no-referrer"});
      if (!res.ok) throw Error("战绩文件暂时不可用");
      const bytes = Uint8Array.from(atob(await res.text()), c => c.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return [file, await new Response(stream).text()];
    }));
    added.push(...batch);
  }
  const replace = python.globals.get("sync_shards");
  try {
    replace(removed, added);
    loaded = next;
  } finally { replace.destroy(); }
}

let queue=Promise.resolve();
self.onmessage=({data})=>{
  queue=queue.then(async()=>{
    try{
      if(data.init){await init(data.init);self.postMessage({id:data.id,value:true});return;}
      await sync(data.shards);
      python.globals.set("incoming",JSON.stringify(data.request));
      const value=JSON.parse(python.runPython("run_request(incoming)"));
      self.postMessage({id:data.id,value});
    }catch(err){self.postMessage({id:data.id,error:String(err.message||err)});}
  });
};
