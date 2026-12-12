/* Python, SQLite and the official observations remain on this device. */
importScripts("./runtime/pyodide.js");
let python;
async function init({feed, root, changes}) {
  python = await loadPyodide({indexURL:new URL("./runtime/",self.location).href});
  await python.loadPackage(["sqlite3","tzdata"]);
  const zip = await fetch("./analysis.zip?v=7d80eb92eedbafd0");
  if (!zip.ok) throw Error("分析模块加载失败");
  python.unpackArchive(await zip.arrayBuffer(),"zip",{extractDir:"/home/pyodide"});
  python.globals.set("player_tag",feed.tag);
  const source = await fetch("./browser.py?v=7d80eb92eedbafd0");
  await python.runPythonAsync(await source.text());
  const load = python.globals.get("import_shard");
  try {
    for (let start=0; start<feed.shards.length; start+=4) {
      const batch=await Promise.all(feed.shards.slice(start,start+4).map(async file=>{
        if(!/^public-v2\/[a-f0-9]{64}\.txt$/.test(file))throw Error("无效的数据索引");
        const res=await fetch(root+file);
        if(!res.ok)throw Error("战绩文件暂时不可用");
        const bytes=Uint8Array.from(atob(await res.text()),c=>c.charCodeAt(0));
        return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      }));
      for(const row of batch)load(row);
    }
  } finally {load.destroy();}
  python.runPython("db.commit()");
  python.globals.set("local_changes",JSON.stringify(changes));
  python.runPython("overlay_changes(json.loads(local_changes))");
}
let queue=Promise.resolve();
self.onmessage=({data})=>{
  queue=queue.then(async()=>{
    try{
      if(data.init){await init(data.init);self.postMessage({id:data.id,value:true});return;}
      python.globals.set("incoming",JSON.stringify(data.request));
      const value=JSON.parse(python.runPython("run_request(incoming)"));
      self.postMessage({id:data.id,value});
    }catch(err){self.postMessage({id:data.id,error:String(err.message||err)});}
  });
};
