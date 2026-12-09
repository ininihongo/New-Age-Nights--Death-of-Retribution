// Release notices are edge-triggered: service-worker readiness or a relay
// event. There is deliberately no timed fetch loop.
export const NOTICE_MS=5000;
const REPO='https://ininihongo.github.io/New-Age-Nights--Death-of-Retribution/';
const label=n=>String(n).padStart(3,'0');
const positive=n=>Number.isInteger(n)&&n>0&&n<=9999;
function cleanText(v,n){return typeof v==='string'&&v.length<=n?v.trim():'';}
export function validateReleaseNotice(data){
 if(!positive(data?.version)||!Array.isArray(data.patches)||!data.patches.length||data.patches.length>128)return null;
 const patches=[],seen=new Set();
 for(const row of data.patches){
  const title=cleanText(row?.title,120);
  if(!positive(row?.version)||row.version>data.version||seen.has(row.version)||!title||
     !Array.isArray(row.bullets)||!row.bullets.length||row.bullets.length>10)return null;
  const bullets=row.bullets.map(b=>cleanText(b,400));
  if(bullets.some(b=>!b))return null;
  seen.add(row.version);patches.push({version:row.version,title,bullets});
 }
 if(!seen.has(data.version))return null;
 return {version:data.version,patches:patches.sort((a,b)=>b.version-a.version)};
}
export function relayEventsURL(config){
 try{
  const url=new URL(config?.url);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')return null;
  return new URL('events',url).href;
 }catch{return null;}
}
export function releaseRowState(version,installed,latest){
 return version>installed?'available':version===installed?latest>installed?'outdated':'current':'';
}
function makePanelList(doc,rows,installed,latest,openSet=null){
 const list=doc.createElement('div');list.className='lobby-history-list release-history-list';
 list.tabIndex=0;list.setAttribute('role','region');list.setAttribute('aria-label','Scrollable patch notes');
 for(const row of rows){
  const details=doc.createElement('details'),summary=doc.createElement('summary'),version=doc.createElement('span');
  const state=releaseRowState(row.version,installed,latest);
  details.className='lobby-patch';
  details.dataset.version=String(row.version);
  if(state)details.dataset.releaseState=state;
  details.open=openSet?openSet.has(row.version):row.version===latest;
  version.className='lobby-patch-version';version.textContent=label(row.version);version.setAttribute('aria-label','Preview '+label(row.version));
  const title=doc.createElement('span');title.className='release-note-title';title.textContent=row.title;
  if(state){
   const status=doc.createElement('small');status.className='release-note-state';
   status.textContent=state==='available'?'Available':state==='outdated'?'Your version (outdated)':'Your version';
   title.append(status);
  }
  summary.append(version,title);
  const bullets=doc.createElement('ul');
  for(const text of row.bullets){const li=doc.createElement('li');li.textContent=text;bullets.append(li);}
  details.append(summary,bullets);list.append(details);
 }
 return list;
}
function drawHistory(doc,root,rows,installed,latest){
 let current=root.querySelector('.lobby-history-list');
 const previous=current?.dataset.releaseRevision;
 if(previous===String(latest))return;
 const oldVersion=previous?Number(previous):null,scroll=current?.scrollTop??0;
 const isFocused=current?.contains(doc.activeElement)?doc.activeElement:null;
 const focusedVersion=Number(isFocused?.closest('details')?.dataset.version);
 const openSet=oldVersion?new Set([latest,...[...current.querySelectorAll('details[open]')].map(e=>Number(e.dataset.version))]):null;
 const heading=root.querySelector('.lobby-history-heading');
 let subtitle=root.querySelector('.release-history-status');
 if(!subtitle){
  subtitle=doc.createElement('p');subtitle.className='release-history-status';
  if(heading)heading.append(subtitle);
  else if(current)current.before(subtitle);
  else root.prepend(subtitle);
 }
 subtitle.textContent=latest>installed?'Playing Preview '+label(installed)+' · Latest Preview '+label(latest):
  'You’re playing Preview '+label(installed)+'.';
 const list=makePanelList(doc,rows,installed,latest,openSet);list.dataset.releaseRevision=String(latest);
 if(current)current.replaceWith(list);else root.append(list);
 // If the user opened an older patch, do not take their place or focus away.
 if(scroll)list.scrollTop=scroll;
 if(isFocused){const focus=positive(focusedVersion)?list.querySelector('[data-version="'+focusedVersion+'"] summary'):list;focus?.focus({preventScroll:true});}
}

function waitFor(win,subscribe,predicate,milliseconds){
 return new Promise((resolve,reject)=>{
  let unsubscribe=()=>{};
  const timer=win.setTimeout(()=>{unsubscribe();reject(new Error('Timed out'));},milliseconds);
  const check=()=>{if(predicate()){win.clearTimeout(timer);unsubscribe();resolve();}};
  unsubscribe=subscribe(check);
  check();
 });
}
async function withDeadline(win,promise,milliseconds){
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{timer=win.setTimeout(()=>reject(new Error('Timed out')),milliseconds);})]);}
 finally{win.clearTimeout(timer);}
}
function workerRequest(win,worker,message){
 const channel=new win.MessageChannel();
 try{
  return withDeadline(win,new Promise((resolve,reject)=>{
   channel.port1.onmessage=e=>resolve(e.data);
   try{worker.postMessage(message,[channel.port2]);}catch(e){reject(e);}
  }),8000).finally(()=>channel.port1.close());
 }catch(e){channel.port1.close();throw e;}
}
function installManualReleaseControls({doc,win,sw,installed,accept,soloTools}){
 const check=doc.getElementById('releaseCheck'),pull=doc.getElementById('releasePull');
 const status=doc.getElementById('releaseCheckStatus'),lobby=doc.getElementById('lobby');
 const launch=lobby?.querySelector('.lobby-launch');
 if(!check||!pull||!status||!lobby||!launch)return;
 const browser=doc.documentElement.dataset.release==='browser-preview';
 const canCache=browser&&!!sw&&win.isSecureContext;
 const atTitle=()=>!lobby.hidden&&doc.body.dataset.playing!=='true'&&!doc.getElementById('dialog')?.open;
 const say=value=>status.textContent=value;
 let busy=false,checked=null;
 function controls(value){
  const titleTap=soloTools?.awaitingUpdate()===true;
  busy=value;check.disabled=value;
  pull.hidden=!canCache&&!titleTap;
  pull.disabled=value||!titleTap&&(!checked||checked.version<installed);
 }
 async function registration(){
  return await sw.getRegistration(new URL('./',win.location.href))??await sw.register('./sw.js',{updateViaCache:'none'});
 }
 async function refreshWorker(reg){
  try{await withDeadline(win,reg.update(),14000);}
  catch(e){if(!reg.waiting&&!reg.installing)throw e;}
 }
 check.onclick=async()=>{
  if(busy||!atTitle())return;
  checked=null;controls(true);say('Checking GitHub…');
  try{
   const url=new URL('patch-history.json',browser?win.location.href:REPO);
   // A query on this one request bypasses the offline service worker, not the playable build.
   url.searchParams.set('release-check',Date.now().toString(36));
   const cancel=new win.AbortController(),timer=win.setTimeout(()=>cancel.abort(),8000);
   let data;
   try{
    const response=await win.fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:cancel.signal});
    if(!response.ok)throw Error('Release history unavailable');
    data=validateReleaseNotice(await response.json());
   }finally{win.clearTimeout(timer);}
   if(!data)throw Error('Invalid release history');
   checked=data;accept(data);
   if(!browser){
    say(data.version>installed?'Preview '+label(data.version)+' is on GitHub. The host can restart Start Multiplayer Host.exe to check for the signed multiplayer update.':'The hosted game is on Preview '+label(installed)+'. Host updates are installed by Start Multiplayer Host.exe.');
   }else if(!canCache){
    say('GitHub has Preview '+label(data.version)+'. This browser does not support an offline game cache here.');
   }else{
    say(data.version>installed?'Preview '+label(data.version)+' is available. Choose Update to latest version when you’re ready.':
     data.version===installed?'You’re on Preview '+label(installed)+'. Choose Update to latest version to pick up any refreshed files for this preview.':
     'GitHub is showing an older Preview. Your current game was not changed.');
    // Re-run the same update check used on launch. Installation can stage while the player reads the notes.
    void registration().then(refreshWorker).catch(()=>{});
   }
  }catch{say('Could not check for updates. Your current game and saves were not changed.');}
  finally{controls(false);}
 };
 pull.onclick=async()=>{
  if(busy||!atTitle())return;
  if(!canCache||!checked||checked.version<installed){
   if(soloTools?.justTappedUpdate())say(!canCache&&!browser?'Host updates are installed by Start Multiplayer Host.exe.':
    'No verified update is ready. Your current game and saves were kept.');
   controls(false);return;
  }
  controls(true);
  say('Downloading and verifying game files…');
  let activating=false;
  try{
   const reg=await registration();
   await refreshWorker(reg);
   const installing=reg.installing;
   if(installing)await waitFor(win,fn=>{
    installing.addEventListener('statechange',fn);
    return ()=>installing.removeEventListener('statechange',fn);
   },()=>['installed','activated','redundant'].includes(installing.state),60000);
   const worker=reg.waiting;
   if(!worker){
    if(installing?.state==='redundant'||checked.version>installed)throw Error('No verified update');
    say('Your game cache is up to date.');return;
   }
   if(!atTitle()){say('Return to the main menu to apply the update.');return;}
   // Prevent entering a realm between the preflight and the controller change.
   launch.inert=true;
   const applied=await workerRequest(win,worker,{type:'realm-release-activate',version:checked.version});
   if(applied?.result==='other-tabs'){say('Close any other open game tabs, then pull the update here.');return;}
   if(applied?.result==='version-changed'){say('GitHub’s files and patch notes don’t match yet. Choose Check for updates again in a moment.');return;}
   if(applied?.result!=='activating')throw Error('Update could not be activated');
   activating=true;
   say('Verified. Opening the updated game…');
   await waitFor(win,fn=>{
    sw.addEventListener('controllerchange',fn);worker.addEventListener('statechange',fn);
    return ()=>{sw.removeEventListener('controllerchange',fn);worker.removeEventListener('statechange',fn);};
   },()=>sw.controller===worker&&worker.state==='activated',15000);
   soloTools?.carryAcrossUpdate();
   win.location.reload();
  }catch{say(activating?'The update was verified but the new game has not opened yet. Try again in a moment.':
   'The update isn’t ready. Your current game and saves were kept. Try again in a moment.');}
  finally{launch.inert=false;controls(false);}
 };
 controls(false);
}

export function installReleaseNotices({doc=document,win=window,onOpen,panelMemory,soloTools}={}){
 const banner=doc.getElementById('patchNotice'),liveText=doc.getElementById('patchNoticeStatus');
 const history=doc.querySelector('#lobby .lobby-history');
 const lobbyRows=[...history.querySelectorAll('.lobby-patch')].map(d=>({
  version:Number(d.querySelector('.lobby-patch-version').textContent),
  title:d.querySelector('summary span:nth-child(2)').textContent,
  bullets:[...d.querySelectorAll('li')].map(li=>li.textContent)
 }));
 const installed=lobbyRows[0].version,rows=new Map(lobbyRows.map(row=>[row.version,row]));
 let latest=installed,shown=installed,hideTimer=0,handshake=false,stream=null,epoch=0;
 let panel=null;
 const list=()=>[...rows.values()].sort((a,b)=>b.version-a.version);
 function hide(){win.clearTimeout(hideTimer);hideTimer=0;banner.hidden=true;liveText.textContent='';}
 function showIfPlaying(){
  if(doc.body.dataset.playing!=='true'){if(!banner.hidden)hide();return;}
  if(latest<=shown||doc.hidden||doc.getElementById('dialog').open)return;
  hide();
  const text='New update · Preview '+label(latest);
  banner.textContent=text;banner.hidden=false;liveText.textContent=text+'. Open Recent changes for details.';
  shown=latest;hideTimer=win.setTimeout(hide,NOTICE_MS);
 }
 const lobbyMemoryKey='hud:lobbyHistory';
 function draw(root){
  if(root!==history)return drawHistory(doc,root,list(),installed,latest);
  if(history.querySelector('.lobby-history-list')?.dataset.releaseRevision)
   panelMemory?.capture(lobbyMemoryKey,null,history,history,!history.closest('[hidden]'));
  drawHistory(doc,history,list(),installed,latest);
  panelMemory?.restore(lobbyMemoryKey,history,history,{visible:!history.closest('[hidden]')});
 }
 panelMemory?.observe(history,history,()=>lobbyMemoryKey,()=>null,()=>!history.closest('[hidden]'));
 // The lobby may be hidden while loading; restore scroll after it is shown.
 panelMemory&&new win.MutationObserver(()=>{if(!history.closest('[hidden]'))panelMemory.restore(lobbyMemoryKey,history,history);})
  .observe(history.closest('#lobby'),{attributes:true,attributeFilter:['hidden']});
 function accept(value){
  const data=validateReleaseNotice(value);
  if(!data||data.version<=latest)return false;
  for(const row of data.patches)rows.set(row.version,row);
  latest=data.version;
  draw(history);
  if(panel?.isConnected)draw(panel);
  showIfPlaying();return true;
 }
 banner.onclick=()=>{hide();onOpen?.();};
 new win.MutationObserver(showIfPlaying).observe(doc.body,{attributes:true,attributeFilter:['data-playing']});
 doc.addEventListener('visibilitychange',showIfPlaying);
 doc.getElementById('dialog').addEventListener('close',showIfPlaying);
 const sw=win.navigator.serviceWorker;
 installManualReleaseControls({doc,win,sw,installed,accept,soloTools});
 if(sw)sw.addEventListener('message',e=>{
  if(e.data?.type!=='realm-release-ready')return;
  try{const at=new URL(e.source?.scriptURL);
   if(at.origin!==win.location.origin||!at.pathname.endsWith('/sw.js'))return;
   accept(e.data.release);
  }catch{}
 });
 async function connect(){
  // The dedicated host only allows the public history endpoint; it has no relay.
  if(doc.documentElement.dataset.edition==='self-hosted'||handshake||typeof win.EventSource!=='function')return;
  handshake=true;const started=epoch;
  try{
   // One public configuration read on launch, never a GitHub polling loop.
   const source=doc.documentElement.dataset.release==='browser-preview'?new URL('./patch-stream.json',win.location.href):new URL('patch-stream.json',REPO);
   const response=await win.fetch(source,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
   if(!response.ok)return;
   const url=relayEventsURL(await response.json());
   if(!url||epoch!==started)return;
   stream=new win.EventSource(url);
   stream.addEventListener('patch',e=>{
    if(typeof e.data!=='string'||e.data.length>128000)return;
    try{accept(JSON.parse(e.data));}catch{}
   });
  }catch{/* Offline and unconfigured play are still available. */}
 }
 win.addEventListener('online',()=>{if(!stream){handshake=false;epoch++;void connect();}});
 win.addEventListener('pagehide',()=>{if(stream){stream.close();stream=null;}epoch++;handshake=false;});
 win.addEventListener('pageshow',()=>void connect());
 draw(history);void connect();
 return {render(root){panel=root;draw(root);}};
}
