// On a normal website visit, stage updates in the background, then apply them
// only while the title screen is untouched. Never reload a running realm.
const $=id=>document.getElementById(id);
const offline=$('offlineStatus'),status=$('releaseCheckStatus'),check=$('releaseCheck'),pull=$('releasePull');
const launch=document.querySelector('#lobby .lobby-launch');
const say=text=>{offline.textContent=text;if(status)status.textContent=text;};
if('serviceWorker' in navigator&&window.isSecureContext){
 const sw=navigator.serviceWorker,seen=new WeakSet();
 let interacted=false,applying=false,checked=false,attempted=null,registration,lastFailure='';
 const touch=()=>{interacted=true;};
 for(const type of ['pointerdown','keydown','input','wheel'])document.addEventListener(type,touch,{capture:true,passive:true});
 const atTitle=()=>!interacted&&!document.hidden&&!$('lobby')?.hidden&&document.body.dataset.playing!=='true'&&
  !$('dialog')?.open&&!$('characterCreator')?.open&&!$('originPicker')?.open&&
  $('partyJoin')?.hidden!==false&&!window.location.hash;
 function request(worker,message,ms=8000){
  return new Promise((resolve,reject)=>{
   const channel=new MessageChannel();
   const finish=(fn,value)=>{clearTimeout(timer);channel.port1.close();fn(value);};
   const timer=setTimeout(()=>finish(reject,new Error('Update response timed out')),ms);
   channel.port1.onmessage=e=>finish(resolve,e.data);
   try{worker.postMessage(message,[channel.port2]);}catch(e){finish(reject,e);}
  });
 }
 function waitForController(worker){
  return new Promise((resolve,reject)=>{
   const done=()=>{clearTimeout(timer);sw.removeEventListener('controllerchange',test);worker.removeEventListener('statechange',test);};
   const test=()=>{if(sw.controller===worker&&worker.state==='activated'){done();resolve();}};
   const timer=setTimeout(()=>{done();reject(new Error('Activation timed out'));},15000);
   sw.addEventListener('controllerchange',test);worker.addEventListener('statechange',test);test();
  });
 }
 async function autoApply(){
  const worker=registration?.waiting;
  if(!checked||registration.installing||!sw.controller||!worker||attempted===worker||applying||!atTitle()||check?.disabled||launch?.inert)return;
  attempted=worker;applying=true;
  let locked=false,oldCheck,oldPull;
  try{
   const ready=await request(worker,{type:'realm-release-query'});
   if(ready?.type!=='realm-release-ready'||!Number.isInteger(ready.release?.version)||registration.waiting!==worker||
    !atTitle()||check?.disabled||launch?.inert)return;
   // Exclude all launch controls while the waiting worker checks for other tabs.
   if(launch){launch.inert=true;locked=true;}
   oldCheck=check?.disabled;oldPull=pull?.disabled;
   if(check)check.disabled=true;if(pull)pull.disabled=true;
   say('Update verified. Opening the latest game…');
   const result=await request(worker,{type:'realm-release-activate',version:ready.release.version,build:ready.build});
   if(result?.result==='other-tabs'){say('Update ready. Close other open game tabs to apply it.');return;}
   if(result?.result!=='activating')throw Error('Update not ready');
   await waitForController(worker);
   window.location.reload();
  }catch{say('Update ready. Use Update to latest version, or close all game tabs and reopen the website.');}
  finally{
   if(locked){launch.inert=false;if(check)check.disabled=oldCheck;if(pull)pull.disabled=oldPull;}
   applying=false;
  }
 }
 sw.addEventListener('message',e=>{
  const data=e.data;
  if(!e.source||(!seen.has(e.source)&&e.source!==registration?.installing)||applying)return;
  if(data?.type==='realm-release-failed'){
   lastFailure=data.reason==='QuotaExceededError'?'Browser storage is full. Free some device space before updating.':'Game files were not ready. Your current game remains available; try again shortly.';
   if(atTitle())say(lastFailure);return;
  }
  if(data?.type!=='realm-release-progress'||!atTitle())return;
  if(Number.isInteger(data.done)&&Number.isInteger(data.total)&&data.done>=0&&data.done<=data.total)
   say('Preparing game files… '+data.done+' / '+data.total+' verified.');
 });
 sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;
  function reflect(){
   if(applying)return;
   if(reg.waiting&&sw.controller){
    say(interacted?'Update ready. Use Check for updates, or reopen the website.':'Update ready. Applying automatically at the main menu.');
    reg.waiting.postMessage({type:'realm-release-query'});
    void autoApply();
   }else if(reg.installing&&sw.controller){offline.textContent='Checking for updated game files…';}
   else if(sw.controller){
    offline.textContent='Ready for offline play in this browser.';
    if(status?.textContent.startsWith('Preparing game files…'))status.textContent='Game files verified. Ready for offline play.';
   }
  }
  function watch(){
   const worker=reg.installing;
   if(worker&&!seen.has(worker)){
    seen.add(worker);lastFailure='';
    worker.addEventListener('statechange',()=>{
     reflect();
     if(worker.state==='redundant')say(lastFailure||'Update not ready yet. Your current game remains available; try again shortly.');
    });
   }
   reflect();
  }
  async function refresh(){
   checked=false;
   try{await reg.update();}catch{}
   finally{checked=true;watch();}
  }
  reg.addEventListener('updatefound',watch);
  sw.addEventListener('controllerchange',reflect);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void autoApply();});
  window.addEventListener('online',()=>void refresh());
  watch();void refresh();
 }).catch(()=>{offline.textContent='Offline cache unavailable in this browser. You can still play online.';});
}else offline.textContent='Offline caching requires HTTPS and a compatible browser.';
