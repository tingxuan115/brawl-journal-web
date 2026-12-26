/* Python, SQLite and the official observations remain on this device. */
importScripts("./runtime/pyodide.js");
let python;
let loaded = new Set();
async function init({tag, changes}) {
  python = await loadPyodide({indexURL:new URL("./runtime/",self.location).href});
  await python.loadPackage(["sqlite3","tzdata"]);
  const zip = await fetch("./analysis.zip?v=491fc3ecd7ba31cc");
  if (!zip.ok) throw Error("分析模块加载失败");
  python.unpackArchive(await zip.arrayBuffer(),"zip",{extractDir:"/home/pyodide"});
  python.globals.set("player_tag",tag);
  const source = await fetch("./browser.py?v=491fc3ecd7ba31cc");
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
      // Use the same verified, cached, two-source reader as the page.
      const channel = new MessageChannel();
      return new Promise((resolve, reject) => {
        channel.port1.onmessage = ({data}) => {
          channel.port1.close();
          if (data.error) reject(Error(data.error));
          else resolve([file,data.text]);
        };
        self.postMessage({packet:file}, [channel.port2]);
      });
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
      if (data.changes) {
        const edits = JSON.stringify(data.changes);
        if (python.globals.get("local_changes") !== edits) {
          python.globals.set("local_changes", edits);
          python.runPython("overlay_changes(json.loads(local_changes))");
        }
      }
      python.globals.set("incoming",JSON.stringify(data.request));
      const value=JSON.parse(python.runPython("run_request(incoming)"));
      self.postMessage({id:data.id,value});
    }catch(err){self.postMessage({id:data.id,error:String(err.message||err)});}
  });
};
