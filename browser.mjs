const $=id=>document.getElementById(id);
const offline=$('offlineStatus');
if('serviceWorker' in navigator&&window.isSecureContext){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  function reflect(){
   if(reg.waiting&&navigator.serviceWorker.controller){
    offline.textContent='Update ready. Use Recent changes → Check for updates → Update to latest version.';
    reg.waiting.postMessage({type:'realm-release-query'});
   }
   else if(navigator.serviceWorker.controller)offline.textContent='Ready for offline play in this browser.';
  }
  const watch=()=>{
   const worker=reg.installing;
   worker?.addEventListener('statechange',()=>{
    reflect();
    if(worker.state==='redundant'&&!navigator.serviceWorker.controller)
     offline.textContent='Offline setup did not finish. Use Check for updates under Recent changes while online, then choose Update to latest version.';
   });
  };
  reg.addEventListener('updatefound',watch);
  watch();
  navigator.serviceWorker.addEventListener('controllerchange',reflect);
  reflect();
  void reg.update().catch(()=>{});
 }).catch(()=>{offline.textContent='Offline cache unavailable in this browser. You can still play online.';});
}else offline.textContent='Offline caching requires HTTPS and a compatible browser.';
