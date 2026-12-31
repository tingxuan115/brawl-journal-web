// Discard the obsolete fragment from previously saved invitations.
if (new URLSearchParams(location.hash.slice(1)).has("access")) {
  history.replaceState(null, "", location.pathname + location.search);
}
const transport = import("./transport.js?v=eccfdc22b3f1e089");
transport.then(module=>module.prepareOverview()).catch(()=>{});
if ("serviceWorker" in navigator) {
  // The first paint may have fetched the model before a worker controlled this
  // page. Give the new worker that one URL so it can serve the next offline visit.
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const hero = document.querySelector("img.scoreboard-hero");
    if (hero && !hero.hidden) fetch(hero.src, { cache: "force-cache" }).catch(() => {});
  });
}
await import("./app.js?v=eccfdc22b3f1e089");
if("serviceWorker" in navigator) {
  window.addEventListener("pageshow",register,{once:true});
  function register(){navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>{});}
  if(document.readyState==="complete")register();
}
