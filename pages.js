// Discard the obsolete fragment from previously saved invitations.
if (new URLSearchParams(location.hash.slice(1)).has("access")) {
  history.replaceState(null, "", location.pathname + location.search);
}
const transport = import("./transport.js?v=d6b26ac4b9cb289e");
transport.then(module=>module.prepareOverview()).catch(()=>{});
await import("./app.js?v=d6b26ac4b9cb289e");
if("serviceWorker" in navigator) {
  window.addEventListener("pageshow",register,{once:true});
  function register(){navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>{});}
  if(document.readyState==="complete")register();
}
