
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const level=o=>o.inside?Math.max(0,Math.round(o.houseHeight??0)):0;
export const impactSpace=(a,b)=>(a.inside??null)===(b.inside??null)&&level(a)===level(b);
export const impactKind=f=>{
 if(f.sound===false||!f.impactId)return null;
 if(f.k==='treeFall')return 'treeFall';
 if(f.k==='townBell')return 'townBell';
 if(f.k==='hullKnock')return 'wood';
 if(f.k==='townAlarm'||f.k==='watchMuster')return 'watchAlarm';
 if(f.k==='rally')return f.contact==='orc'?'orcRally':'goblinRally';
 if(f.contact==='guard'||f.contact==='shield')return f.k==='break'?'break':'block';
 if(f.contact==='door'||f.contact==='cover')return 'wood';
 if(f.contact==='gather')return f.material??'wood';
 if(f.k==='burst'||f.k==='magic')return 'magic';
 if(f.k==='heal'||f.k==='ward')return 'ward';
 return f.contact==='actor'||f.contact==='backstab'||f.contact==='critical'?'hit':null;
};
// Only confirmed events, with the existing same-room and visibility rules.
export function createImpactReader(){
 let floor=0;
 const consumed=new Set();
 return {
  reset(id=0){floor=id;consumed.clear();},
  read(rows,latest,clock,eye,visible=()=>true){
   const results=[];
   floor=Math.max(floor,(latest??0)-96);
   for(const id of consumed)if(id<=floor)consumed.delete(id);
   for(const f of rows){
    if(!f.impactId||f.impactId<=floor||consumed.has(f.impactId)||f.t>clock+.02)continue;
    consumed.add(f.impactId);
    const kind=impactKind(f),x=f.tx-eye.x,y=f.ty-eye.y;
    const distance=Math.hypot(x,y);
    const signal=f.k==='hullKnock'&&Number.isFinite(f.signalRadius),radius=signal?Math.min(20,f.signalRadius):14;
    if(kind&&clock-f.t<=.52&&distance<radius&&(signal||impactSpace(f,eye)&&visible(f.tx,f.ty)))
     results.push({kind,f,distance,x,y,radius});
   }
   return results;
  }
 };
}
export function impactSettings(raw){
 return {muted:raw?.muted===true,volume:Number.isFinite(raw?.volume)?clamp(raw.volume,0,100):45};
}
const banks=Object.freeze({
 core:()=>import('./realm-sound-core.mjs'),
 paper:()=>import('./realm-sound-paper.mjs'),
 life:()=>import('./realm-sound-life.mjs'),
 land:()=>import('./realm-sound-land.mjs'),
});
const groups=Object.freeze({
 paper:'paperTurn scrollFoldAway paperConfirm paperPlans scrollUnroll paperShuffle paper drink eat equip',
 core:'hit block break magic ward orcRally goblinRally watchAlarm townBell treeFall meleeSwing bowRelease drawBlade collapse manaCharge airCast earthCast fireCast waterCast npcEffort chainRestraint',
 life:'animalChicken animalSheep animalCattle animalGoat animalPig animalHorse animalAlarm rooster animalBite animalFeed hoofHitch wolfPredator tallBeast snore',
 land:'wood stone foliage water footstepBoot footstepForest footstepWood footstepStone footstepMud equipmentRustle cartCreak buildHammer gateOpen gateClose lock placeLog placeStone trade waterPour smithMetal fireBed forestBed oceanBed rainBed riverBed windBed thunder'
});
const family=Object.freeze(Object.fromEntries(Object.entries(groups).flatMap(([k,v])=>v.split(' ').map(x=>[x,k]))));
const bedKeys=new Set(['fireBed','forestBed','oceanBed','rainBed','riverBed','windBed']);
// Texture fades use equal-power crossfades; one-shots retain their own natural tails.
const fadeIn=Float32Array.from({length:24},(_,i)=>Math.sin(i/23*Math.PI*.5));
const fadeOut=Float32Array.from({length:24},(_,i)=>Math.cos(i/23*Math.PI*.5));
const aliases=Object.freeze({log:'wood',timber:'wood',dirt:'stone',earth:'stone',soil:'stone',rock:'stone',gravel:'stone',ore:'stone',oreRock:'stone',
 grass:'foliage',fiber:'foliage',forage:'foliage',bush:'foliage',snow:'water',ice:'stone'});
const stamp=()=>typeof performance==='object'?performance.now():Date.now();
const loadBanks=new Map();
function moduleBank(key){
 if(loadBanks.has(key))return loadBanks.get(key);
 const pending=banks[key]().then(m=>m.bank,e=>{loadBanks.delete(key);throw e});
 loadBanks.set(key,pending);
 return pending;
}
const normalizeKind=kind=>Object.hasOwn(family,kind)?kind:Object.hasOwn(aliases,kind)?aliases[kind]:typeof kind==='string'&&/Ore$/.test(kind)?'stone':null;
export function createImpactAudio(Audio=globalThis.AudioContext??globalThis.webkitAudioContext, options={}){
 const getBank=options.getBank??moduleBank,random=options.random??Math.random;
 const handheld=options.handheld??((globalThis.navigator?.maxTouchPoints??0)>0&&(globalThis.navigator?.deviceMemory??4)<=4);
 const maxVoices=handheld?14:22,maxPixels=handheld?6*1024*1024:12*1024*1024;
 let ctx=null,master=null,limiter=null,settings=impactSettings(),budgetAt=-Infinity,budget=0,voices=0,bytes=0,decoding=0,
  clockTimer=null,ward={},generation=0,warmed=false;
 const cache=new Map(),pending=new Map(),defer=[],shuffles=new Map(),lanes=new Map(),activeShots=new Set(),retiring=new Set();
 const unlocked=()=>!!ctx&&ctx.state==='running'&&!settings.muted&&settings.volume>0;
 function clipId(kind,i){return kind+':'+i;}
 function cacheGet(id){
  const v=cache.get(id);
  if(!v)return null;
  cache.delete(id);cache.set(id,v);
  return v.buffer;
 }
 function setCache(id,buffer){
  const n=(buffer.length??0)*(buffer.numberOfChannels??1)*4;
  while(cache.size>=88||bytes+n>maxPixels&&cache.size){
   const k=cache.keys().next().value;bytes-=cache.get(k)?.n??0;cache.delete(k);
  }
  if(n<=maxPixels){cache.set(id,{buffer,n});bytes+=n;}
 }
 async function decodeClip(raw){
  if(typeof raw!=='string'||!raw.length)return null;
  const b=globalThis.atob(raw),a=new Uint8Array(b.length);
  for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
  return ctx.decodeAudioData(a.buffer);
 }
 function pump(){
  while(decoding<3&&defer.length){
   const q=defer.shift();decoding++;
   void decodeClip(q.raw).then(buf=>{if(buf)setCache(q.id,buf);return buf;},()=>null).then(q.resolve).finally(()=>{
    decoding--;pending.delete(q.id);pump();
   });
  }
 }
 function clip(kind,i,raw,priority){
  if(!raw)return Promise.resolve(null);
  const id=clipId(kind,i),existing=cacheGet(id);
  if(existing)return Promise.resolve(existing);
  if(pending.has(id))return pending.get(id);
  if(defer.length>=24)return Promise.resolve(null);
  let resolve;
  const p=new Promise(done=>{resolve=done});
  pending.set(id,p);
  (priority?defer.unshift({id,raw,resolve}):defer.push({id,raw,resolve}));pump();
  return p;
 }
 function next(kind,n){
  let b=shuffles.get(kind);
  if(!b||b.n!==n){b={n,a:[],last:-1};shuffles.set(kind,b);}
  if(!b.a.length){
   b.a=Array.from({length:n},(_,i)=>i);
   for(let i=n-1;i>=1;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[b.a[i],b.a[j]]=[b.a[j],b.a[i]];}
   if(n>1&&b.a[n-1]===b.last)[b.a[n-1],b.a[0]]=[b.a[0],b.a[n-1]];
  }
  const i=b.a.pop();b.last=i;return i;
 }
 async function existing(kind,i,priority=false){
  const record=await getBank(family[kind]),pool=record?.[kind];
  if(!pool?.length||i>=pool.length)return null;
  return clip(kind,i,pool[i],priority);
 }
 async function select(kind,priority=false){
  const record=await getBank(family[kind]),pool=record?.[kind];
  if(!pool?.length)return null;
  const i=next(kind,pool.length);
  return clip(kind,i,pool[i],priority);
 }
 function clearLanes(){
  for(const key of Array.from(lanes.keys()))retire(key);
  if(clockTimer!==null){clearTimeout(clockTimer);clockTimer=null;}
 }
 function masterValue(){return settings.muted?0:settings.volume*.0036;}
 function stopShots(){
  for(const shot of activeShots){
   try{shot.output.gain.setTargetAtTime(0,ctx.currentTime,.008);shot.src.stop(ctx.currentTime+.043);}catch{}
  }
 }
 function shot(buf,strength,pan){
  if(!unlocked()||!buf||voices>=maxVoices)return false;
  try{
   const at=ctx.currentTime,src=ctx.createBufferSource(),output=ctx.createGain(),stereo=ctx.createStereoPanner?.();
   src.buffer=buf;
   output.gain.value=strength*.74;
   src.connect(output);
   if(stereo){stereo.pan.value=clamp(pan,-.78,.78);output.connect(stereo);stereo.connect(master);}
   else output.connect(master);
   const live={src,output};
   voices++;activeShots.add(live);
   src.onended=()=>{voices=Math.max(0,voices-1);activeShots.delete(live);src.disconnect();output.disconnect();stereo?.disconnect();};
   src.start(at+.009);
   return true;
  }catch{return false;}
 }
 function retire(kind){
  const lane=lanes.get(kind);
  if(!lane)return;
  lanes.delete(kind);retiring.add(lane);
  try{lane.bus.gain.setTargetAtTime(0,ctx.currentTime,.18);}catch{}
  for(const row of lane.active){try{row.src.stop(ctx.currentTime+.88);}catch{}}
  setTimeout(()=>{retiring.delete(lane);try{lane.bus.disconnect();}catch{}},920);
 }
 function refreshAmbience(){
  if(clockTimer!==null){clearTimeout(clockTimer);clockTimer=null;}
  if(!unlocked()||!lanes.size)return;
  const tick=()=>{
   clockTimer=null;
   if(!unlocked()||!lanes.size)return;
   for(const lane of lanes.values())requestBed(lane);
   clockTimer=setTimeout(tick,140);
  };
  tick();
 }
 function requestBed(lane){
  if(lane.fetching||lane.active.size>=2||lane.next-ctx.currentTime>.75)return;
  lane.fetching=true;
  const token=generation;
  void select(lane.kind).then(buf=>{
   if(!unlocked()||!buf||token!==generation||lanes.get(lane.kind)!==lane)return;
   const edge=Math.min(.44,buf.duration*.26);
   const start=Math.max(ctx.currentTime+.018,lane.next);
   const src=ctx.createBufferSource(),env=ctx.createGain(),row={src,env};
   src.buffer=buf;src.connect(env);env.connect(lane.bus);
   env.gain.setValueCurveAtTime(fadeIn,start,edge);
   env.gain.setValueCurveAtTime(fadeOut,start+buf.duration-edge,edge);
   lane.active.add(row);
   src.onended=()=>{lane.active.delete(row);try{src.disconnect();env.disconnect();}catch{}};
   src.start(start);
   lane.next=start+buf.duration-edge;
  }).catch(()=>{}).finally(()=>{lane.fetching=false;});
 }
 function ambientState(weights=ward){
  if(!unlocked())return;
  const choices=Object.entries(weights).sort((a,b)=>b[1]-a[1]).slice(0,handheld?3:4);
  const allowed=new Set(choices.map(v=>v[0]));
  for(const kind of Array.from(lanes.keys()))if(!allowed.has(kind))retire(kind);
  for(const [kind,w] of choices){
   let lane=lanes.get(kind);
   if(!lane){const bus=ctx.createGain();bus.gain.value=0;bus.connect(master);
    lane={kind,bus,fetching:false,active:new Set(),next:0};lanes.set(kind,lane);}
   lane.bus.gain.setTargetAtTime(w*.76,ctx.currentTime,.18);
  }
  refreshAmbience();
 }
 function warm(){
  if(warmed||!unlocked())return;
  warmed=true;
  for(const kind of ['paperTurn','paperConfirm','scrollUnroll','hit','wood','footstepBoot']){
   void existing(kind,0).catch(()=>{});
  }
 }
 return {
  settings(v){
   settings=impactSettings(v);
   if(!ctx||!master)return;
   master.gain.setTargetAtTime(masterValue(),ctx.currentTime,.028);
   if(!settings.volume||settings.muted){generation++;clearLanes();stopShots();}
   else {warm();ambientState();}
  },
  unlock(){
   if(!Audio||settings.muted||settings.volume===0)return;
   try{
    if(!ctx){
     ctx=new Audio();master=ctx.createGain();master.gain.value=masterValue();
     limiter=ctx.createDynamicsCompressor?.();
     if(limiter){limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=7;limiter.attack.value=.006;limiter.release.value=.12;
      master.connect(limiter);limiter.connect(ctx.destination);}
     else master.connect(ctx.destination);
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')void ctx.resume().then(()=>{warm();ambientState();},()=>{});
    else{warm();if(lanes.size===0&&Object.keys(ward).length)ambientState();}
   }catch{}
  },
  ambience(weights={}){
   ward=Object.fromEntries(Object.entries(weights??{}).filter(([k,v])=>bedKeys.has(k)&&Number.isFinite(v)&&v>.016).map(([k,v])=>[k,clamp(v,0,1)]));
   ambientState();
  },
  play(rawKind,strength=1,pan=0){
   const kind=normalizeKind(rawKind);
   if(!kind||bedKeys.has(kind)||!unlocked()||voices>=maxVoices)return false;
   strength=clamp(Number.isFinite(strength)?strength:1,0,1);
   pan=Number.isFinite(pan)?pan:0;
   if(strength<=0)return false;
   const at=ctx.currentTime;
   if(at-budgetAt>.12){budgetAt=at;budget=0;}
   if(budget++>=6)return false;
   const when=stamp(),token=generation;
   void select(kind,true).then(buf=>{
    if(token===generation&&stamp()-when<(kind==='treeFall'?920:470))shot(buf,strength,pan);
   }).catch(()=>{});
   return true;
  }
 };
}
