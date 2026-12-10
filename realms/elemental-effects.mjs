import {hexCentersInRadius,hexKey,terrainHex,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {groundHeight,sameRealmLand} from './world.mjs';
import {pourFineWater} from './fine-water.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';

// Runtime quantities are world tiles, damage/HP, and real seconds. The sim
// supplies its clock scale for statuses referenced by other game systems.
export const ELEMENTAL_EFFECT_LIMITS=Object.freeze({
 casts:36, jobs:156, terrainJobs:8, terrainCells:344, volatileCells:720,
 perCast:46, targets:28, damage:360, power:2.8, range:44, radius:7, duration:24,
 restoration:180, burnRecipients:180, terrainDelta:2.4, terrainRefresh:.13
});
const L=ELEMENTAL_EFFECT_LIMITS, EPS=1e-7;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const num=(v,def,min,max)=>Number.isFinite(v)?clamp(v,min,max):def;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Math.abs(p.x)<800000&&Math.abs(p.y)<800000;
const point=(p,x=p.x,y=p.y)=>({...p,x,y});
const alive=p=>p&&p.hp>0&&!p.dead&&!p.offline&&!p.ghost&&!p.soulForm;
const idCompare=(a,b)=>String(a.id).localeCompare(String(b.id),'en');
const unit=(x,y)=>{const d=Math.hypot(x,y);return d>EPS&&Number.isFinite(d)?{x:x/d,y:y/d}:{x:1,y:0};};
const turn=(dir,angle)=>{const c=Math.cos(angle),s=Math.sin(angle);return {x:dir.x*c-dir.y*s,y:dir.x*s+dir.y*c};};
const forward=(p,dir,d)=>point(p,p.x+dir.x*d,p.y+dir.y*d);
const dot=(a,b,dir)=>(b.x-a.x)*dir.x+(b.y-a.y)*dir.y;
const side=(a,b,dir)=>(b.x-a.x)*dir.y-(b.y-a.y)*dir.x;
const family=(s)=>s.elementalEffects??=( {version:1,clock:0,serial:0,casts:{},jobs:[],terrain:[],actors:[],lifts:[],refreshAt:0});
const peek=s=>s.elementalEffects?.version===1?s.elementalEffects:null;
const scale=api=>num(api.timeScale,.30,.025,4);
const profileColor=Object.freeze({E:'#c49867',A:'#bee9ff',F:'#f47741',W:'#4bbfd1'});
const PALETTE=Object.freeze({
 Earth:'#c49867',Air:'#bee9ff',Fire:'#f47741',Water:'#4bbfd1',Geomorphic:'#c6a985',Magmatic:'#fa633b',
 Storm:'#d0b8fc',Frost:'#b6e7ff',Steam:'#d6d8d5',Vital:'#68d7b0'
});
function colorOf(c){
 const profile=c.profile;
 if(profile?.color)return profile.color;
 if(PALETTE[profile?.name])return PALETTE[profile.name];
 const scores={E:0,A:0,F:0,W:0};for(const i of c.elements??[])if(Object.hasOwn(scores,i))scores[i]++;
 const merged=Object.keys(scores).filter(i=>scores[i]>0);
 if(merged.length<=1)return profileColor[merged[0]]??'#eae1ff';
 const normal=merged.reduce((n,id)=>n+scores[id],0);let rgb=[0,0,0];
 for(const id of merged){const ink=profileColor[id];rgb=rgb.map((a,j)=>a+parseInt(ink.slice(1+j*2,3+j*2),16)*scores[id]/normal);}
 return '#'+rgb.map(a=>Math.round(a).toString(16).padStart(2,'0')).join('');
}

const HARMFUL=Object.freeze(['burn','slow','root','stagger','aim','healBlock','wet']);
const KNOWN=new Set([...HARMFUL,'haste','shield','ignite','extinguish']);
export function elementalStatus(actor,id,time){
 const row=actor?.elementalStatuses?.[id];
 return row?.until>time?row:null;
}
export function elementalPace(actor,time){
 if(elementalStatus(actor,'root',time)||elementalStatus(actor,'stagger',time))return 0;
 return clamp((1-(elementalStatus(actor,'slow',time)?.magnitude??0))*
  (1+(elementalStatus(actor,'haste',time)?.magnitude??0)),.15,1.70);
}
export const elementalAim=(actor,time)=>elementalStatus(actor,'aim',time)?.magnitude??0;
export const elementalHealing=(actor,time)=>1-(elementalStatus(actor,'healBlock',time)?.magnitude??0);
export const elementalShield=(actor,time)=>elementalStatus(actor,'shield',time)?.magnitude??0;
export function absorbElementalShield(actor,amount,time){
 const ward=elementalStatus(actor,'shield',time);
 if(!ward||!(amount>0))return amount;
 const take=Math.min(amount,ward.magnitude);
 ward.magnitude-=take;
 if(ward.magnitude<=EPS)delete actor.elementalStatuses.shield;
 return amount-take;
}
export function cleanseElementalStatus(actor,time,count=1){
 let n=0;
 for(const id of HARMFUL){
  if(n>=count)break;
  if(elementalStatus(actor,id,time)&&actor.elementalStatuses[id].magnitude>0){
   delete actor.elementalStatuses[id];n++;
  }
 }
 return n;
}
function sourceOf(s,c,api){return api.actor?.(s,c.sourceId)??c.actor??{...c.origin,id:c.sourceId};}
function cue(s,c,p,from,to,mode,api,more={}){
 const row={id:p.id??c.id,mode,color:c.color,name:c.name,x:from.x,y:from.y,
  tx:to.x,ty:to.y,inside:from.inside??null,houseHeight:from.houseHeight??0,
  radius:p.radius??.3,width:p.width??.25,time:s.time,...more};
 api.cue?.(s,row);
}
function positionSnapshot(p){
 return {x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,
  fortWall:p.fortWall??null,fortHeight:p.fortHeight??null,excavationZ:p.excavationZ??null};
}
function actorSnapshot(p,from){
 if(!p)return null;
 return {...positionSnapshot(from),id:p.id,role:p.role,name:p.name,creature:p.creature,party:p.party,flag:p.flag,
  camp:p.camp,town:p.town,liability:p.liability,warKind:p.warKind,bandId:p.bandId,buff:p.buff,
  golemId:p.golemId,ownerId:p.ownerId,ownerRole:p.ownerRole,ownerLife:p.ownerLife,familyIdentity:p.familyIdentity,
  buffs:p.buffs?{...p.buffs}:undefined,specialPicks:p.specialPicks?{...p.specialPicks}:undefined,
  stats:p.stats?{...p.stats}:undefined,quality:p.quality?{...p.quality}:undefined};
}
function statusMagnitude(id,n){
 switch(id){
 case 'root':case 'stagger':return 1;
 case 'burn':return num(n,2,.05,18);
 case 'aim':return num(n,.22,.03,.68);
 case 'slow':return num(n,.28,.04,.78);
 case 'haste':return num(n,.18,.04,.65);
 case 'healBlock':return num(n,.65,.05,1);
 case 'shield':return num(n,8,1,90);
 case 'wet':return num(n,.25,.05,1);
 default:return num(n,1,.05,1);
 }
}
export function applyElementalStatus(s,target,status,source,api={}){
 const id=status?.id??status?.type;
 if(!KNOWN.has(id)||!alive(target))return false;
 if(id==='ignite'||id==='extinguish'){
  api.light?.(s,source,target,id,0,num(status.duration,2,.05,7));return true;
 }
 const state=family(s),found=state.actors.includes(target.id);
 if(!found&&state.actors.length>=L.burnRecipients)return false;
 if(!found)state.actors.push(target.id);
 const saved=target.elementalStatuses??={},old=elementalStatus(target,id,s.time);
 const until=s.time+num(status.duration,1,.04,L.duration)*scale(api),mag=statusMagnitude(id,status.magnitude);
 if(id==='wet'&&saved.burn&&status.quench!==false)delete saved.burn;
 if(id==='burn'&&!status.ignoreWet&&elementalStatus(target,'wet',s.time)){
  if(mag<=3)return false;
  delete saved.wet;
 }
 if(id==='burn'){
  const due=state.clock+.5;
  saved[id]={until:Math.max(old?.until??0,until),magnitude:Math.max(old?.magnitude??0,mag),
   next:Math.min(old?.next??due,due),sourceId:source?.id??null,source:actorSnapshot(source,source)};
 }else saved[id]={until:Math.max(old?.until??0,until),magnitude:Math.max(old?.magnitude??0,mag)};
 return true;
}
function stepStatuses(s,state,api){
 state.actors=state.actors.filter(id=>{
  const t=api.actor?.(s,id),rows=t?.elementalStatuses;
  if(!rows)return false;
  for(const [key,val] of Object.entries(rows)){
   if(!alive(t)||!(val.until>s.time-EPS)){delete rows[key];continue;}
   if(key==='burn'&&val.next<=state.clock+EPS){
    val.next=state.clock+.5;
    const from=api.actor?.(s,val.sourceId)??val.source;
    if(from&&from.id!==t.id&&!api.allied?.(s,from,t)){
     api.damage?.(s,from,t,val.magnitude*.5,{name:'Fire',weights:{F:1}},t,{periodic:true,castingId:null});
    }
   }
  }
  if(!Object.keys(rows).length){delete t.elementalStatuses;return false;}
  return true;
 });
}
const MODES=new Set(['projectile','cone','area','line','wave','field','chain','scatter']);
const TRIGGERS=new Set(['release','impact','along','end']);
function phaseRuntime(p,index){
 if(!MODES.has(p?.mode))return null;
 const mode=p.mode,radius=num(p.radius,mode==='area'||mode==='field'?1.4:mode==='chain'?Math.max(.8,Math.min(3.6,(p.range??3.4)*.62)):.48,.05,L.radius);
 return {...p,index,trigger:TRIGGERS.has(p.trigger)?p.trigger:'release',
  range:num(p.range,mode==='projectile'||mode==='wave'?9:mode==='cone'||mode==='line'?4:9,.08,L.range),
  radius,width:num(p.width,mode==='wave'?1.4:.25,.04,L.radius),
  count:Math.trunc(num(p.count,1,1,9)),pierce:Math.trunc(num(p.pierce,0,0,12)),
  bounces:Math.trunc(num(p.bounces,0,0,5)),speed:num(p.speed,mode==='wave'?5:mode==='projectile'?11:0,0,32),
  damage:num(p.damage,0,0,L.damage),pulses:Math.trunc(num(p.pulses,1,1,14)),
  duration:num(p.duration,0,0,L.duration),interval:num(p.interval,.52,.14,L.duration),
  delay:num(p.delay,0,0,L.duration),push:num(p.push,0,-2.5,2.5),
  heal:num(p.heal,0,0,L.restoration),cleanse:Math.trunc(num(p.cleanse,0,0,2)),
  angle:num(p.angle,Math.PI*.42,.05,Math.PI*1.98),spread:num(p.spread,0,0,Math.PI*1.7),
  falloff:num(p.falloff,1,.10,1),drain:num(p.drain,0,0,.36),homing:num(p.homing,0,0,8),veil:num(p.veil,0,0,1),
  status:Array.isArray(p.status)?p.status.filter(q=>KNOWN.has(q?.id??q?.type)).slice(0,8):[]
 };
}
function setJob(state,c,job){
 if(state.jobs.length>=L.jobs||c.jobCount>=L.perCast)return false;
 c.jobCount++;
 job.id=++state.serial;job.cast=c.id;
 state.jobs.push(job);return true;
}
function choosePoint(s,c,p,at,dir,api){
 if(p.anchor==='caster')return positionSnapshot(c.origin);
 if(at)return positionSnapshot(at);
 if(p.anchor==='aim'||p.mode==='area'||p.mode==='field'||p.mode==='scatter'||p.mode==='chain'){
  const d=num(c.aim&&dist(c.origin,c.aim),Math.min(p.range,3),.15,p.range);
  const aim=c.aim&&dist(c.origin,c.aim)>EPS?unit(c.aim.x-c.origin.x,c.aim.y-c.origin.y):dir;
  const to=forward(c.origin,aim,d), cover=api.cover?.(s,c.origin,to);
  return cover!=null&&cover>=0&&cover<1?forward(c.origin,aim,Math.max(.0,d*cover-.08)):to;
 }
 return positionSnapshot(c.origin);
}
function schedule(s,state,c,p,at,dir,api,parent=null,endReason=null,exclude=null){
 const pos=choosePoint(s,c,p,at,dir,api);
 return setJob(state,c,{type:'start',phase:p.index,at:pos,v:dir,due:state.clock+p.delay,parent,endReason,exclude});
}
function runTriggers(s,state,c,job,kind,at,api,reason=null,exclude=null){
 if(job.ownerTrigger!=='release')return;
 for(const p of c.phases){
  if(p.trigger!==kind||p.from!=null&&p.from!==job.phase)continue;
  if(kind==='along'){
   const due=job.along??={};
   if((due[p.index]??0)>state.clock+EPS)continue;
   due[p.index]=state.clock+p.interval;
  }
  schedule(s,state,c,p,at,job.v,api,job.id,reason,exclude);
 }
}
export function releaseElementalEffect(s,cast,outcome,api={}){
 if(outcome?.kind!=='spell'||!validPoint(cast?.origin)||!Array.isArray(outcome.effect?.phases))return false;
 const phases=outcome.effect.phases.slice(0,20).map(phaseRuntime).filter(Boolean);
 for(const p of [...phases])if(p.trail&&phases.length<24){
  const q=phaseRuntime({...p.trail,trigger:'trace'},20+phases.length);
  if(q){q.trigger='trace';p.trailPhase=q.index;phases.push(q);}
 }
 if(!phases.some(q=>q.trigger==='release'))return false;
 const state=family(s);
 if(Object.keys(state.casts).length>=L.casts||state.jobs.length>=L.jobs)return false;
 const origin=positionSnapshot(cast.origin),v=unit(cast.dir?.x,cast.dir?.y),source=cast.actor??api.actor?.(s,cast.sourceId);
 const id='elemental-'+(++state.serial);
 const power=num(cast.power,1,.12,L.power);
 const healBudget=num(outcome.effect.healBudget,Math.max(0,...phases.map(q=>num(q.healBudget,q.heal,0,L.restoration))),0,L.restoration);
 const c={id,name:outcome.name,recipe:outcome.recipe,profile:outcome.profile,elements:outcome.elements,origin,v,
  aim:validPoint(cast.aim)?{x:cast.aim.x,y:cast.aim.y}:null,sourceId:cast.sourceId??source?.id,
  actor:actorSnapshot(source,origin),power,healBudget:Math.min(healBudget*power,L.restoration),
  jobCount:0,phases,color:null};
 c.color=colorOf(c);state.casts[id]=c;
 for(const p of phases)if(p.trigger==='release')schedule(s,state,c,p,null,v,api,null);
 drainStarts(s,state,api);
 return id;
}

function nearby(s,c,at,r,api,which){
 const from=sourceOf(s,c,api),list=api.near?.(s,at.x,at.y,r)??[],found=[];
 for(const t of list){
  if((!alive(t)&&!(which==='ally'&&t.rescue?.state==='downed'))||!validPoint(t)||dist(t,at)>r+.5||api.sameSpace?.(s,at,t)===false)continue;
  const good=which==='ally'?(t.id===from.id||api.allied?.(s,from,t)):
   (t.id!==from.id&&api.hostile?.(s,from,t)&&api.allied?.(s,from,t)!==true);
  if(good)found.push(t);
 }
 if(which==='ally'&&alive(from)&&api.sameSpace?.(s,at,from)!==false&&dist(from,at)<=r&&!found.some(q=>q.id===from.id))found.push(from);
 return found.sort((a,b)=>dist(a,at)-dist(b,at)||idCompare(a,b)).slice(0,L.targets);
}
const obstructed=(s,a,b,api)=>{const v=api.cover?.(s,a,b);return v!=null&&v>=0&&v<.98;};
function impulse(s,c,t,at,dir,p,api){
 if(!p.push)return;
 let v=dir;
 if(p.pushDirection!=='travel'&&((p.mode==='area'||p.mode==='field'||p.mode==='scatter'||p.mode==='chain')||p.mode==='wave'&&p.push<0)&&dist(t,at)>.13)v=unit(t.x-at.x,t.y-at.y);
 api.displace?.(s,t,v.x*p.push,v.y*p.push);
}
function impactActor(s,state,c,p,t,at,dir,api,mul=1,damageSource=at){
 if(!alive(t))return 0;
 const source=sourceOf(s,c,api);
 const request=Math.min(L.damage,p.damage*c.power*mul);
 const actual=request>0?(api.damage?.(s,source,t,request,c.profile,damageSource,{castingId:c.id,name:c.name})??0):0;
 if(request<=0||actual>EPS){
  for(const q of p.status)if(q.id!=='ignite'&&q.id!=='extinguish'&&q.id!=='haste'&&q.id!=='shield'){
   const ceiling=q.maxTargetWeight??(['root','stagger'].includes(q.id)?p.maxTargetWeight:null);
   const weight=t.elementalWeight??t.weightClass??(t.golemId?1.45:Math.max(.65,(t.radius??.36)/.36));
   if(Number.isFinite(ceiling)&&weight>ceiling)continue;
   const thermal=(c.profile?.weights?.F??0)>0&&(c.profile?.weights?.W??0)>0;
   applyElementalStatus(s,t,thermal?{...q,quench:false,ignoreWet:true}:q,source,api);
  }
  if(alive(t))impulse(s,c,t,at,dir,p,api);
 }
 if(actual>0){
  cue(s,c,p,at,t,'impact',api,{lifetime:.24});
  if(p.drain>0&&alive(source)){
   const drain=Math.min(c.healBudget,actual*p.drain);
   c.healBudget-=num(api.heal?.(s,source,source,drain,{cap:drain}),0,0,drain);
  }
 }
 return actual;
}
function restoreActor(s,state,c,p,t,api){
 const source=sourceOf(s,c,api);
 if(p.cleanse)cleanseElementalStatus(t,s.time,p.cleanse);
 for(const q of [...p.status.filter(q=>q.id==='haste'||q.id==='shield'||p.applyAllies&&q.id==='wet'),...(p.allyStatus??[])])applyElementalStatus(s,t,q,source,api);
 const need=Math.min(c.healBudget,p.heal*c.power),mayHeal=elementalHealing(t,s.time)>0;
 if(!(need>EPS&&mayHeal))return;
 if(p.healMode==='regen'&&alive(t)){
  // Reservation is against this cast once, not once per pulse. A removed or
  // fully restored recipient never reroutes an unspent scheduled dose.
  const installment=Math.min(5,Math.max(2,Math.round(p.duration*.8)));
  if(setJob(state,c,{type:'regen',target:t.id,left:installment,amount:need/installment,due:state.clock+.35,phase:p.index}))c.healBudget-=need;
 }else{
  const amount=num(api.heal?.(s,source,t,need,{cap:Math.min(need,c.healBudget)}),0,0,need);
  c.healBudget-=amount;
  if(amount>0)cue(s,c,p,t,t,'restore',api,{lifetime:.36});
 }
}
function terrainPhase(s,state,c,p,at,v,api){
 if(p.terrain)startTerrain(s,state,c,p.terrain,at,v,api);
}
function localLight(s,c,p,at,v,api){
 for(const q of p.status){
  if(q.id!=='ignite'&&q.id!=='extinguish')continue;
  const src=p.mode==='cone'||p.mode==='line'?forward(at,v,Math.min(.52,p.range*.42)):at;
  api.light?.(s,sourceOf(s,c,api),src,q.id,
   Math.min(2.2,p.mode==='cone'?p.range*.58:p.radius),num(q.duration,1.5,.15,7));
 }
}
function coneContains(at,t,v,p){
 const d=dist(at,t);
 return d<=p.range+.16&&(d<.13||dot(at,t,v)/d>=Math.cos(p.angle*.5));
}
function lineContains(at,t,v,p){
 return Math.abs(side(at,t,v))<=p.width+.26&&dot(at,t,v)>=-.16&&dot(at,t,v)<=p.range+.20;
}
function areaPulse(s,state,c,p,at,v,api,mul=1,already=null,event=null){
 const reach=p.mode==='cone'||p.mode==='line'?p.range:p.radius;
 const fits=t=>p.mode==='cone'?coneContains(at,t,v,p):p.mode==='line'?lineContains(at,t,v,p):dist(at,t)<=p.radius+.2&&(!(p.innerRadius>0)||dist(at,t)>=p.innerRadius-.10);
 const allow=t=>fits(t)&&(!already||!already.includes(t.id))&&!obstructed(s,at,t,api);
 let first=null;
 for(const t of nearby(s,c,at,reach,api,'enemy')){
  if(!allow(t))continue;
  first??=t;
  if(already)already.push(t.id);
  impactActor(s,state,c,p,t,at,v,api,mul);
 }
 if(first&&event)runTriggers(s,state,c,{...event,ownerTrigger:p.trigger,v},'impact',positionSnapshot(first),api,'enemy',first.id);
 if(p.heal||p.cleanse||p.allyStatus?.length||p.applyAllies||p.status.some(q=>q.id==='haste'||q.id==='shield'))
  for(const t of nearby(s,c,at,reach,api,'ally')){
   if(!fits(t)||obstructed(s,at,t,api))continue;
   restoreActor(s,state,c,p,t,api);
  }
 const tip=p.mode==='cone'||p.mode==='line'?forward(at,v,p.range):at;
 if(p.loose)nudgeLoose(s,c,at,v,p,fits,api);
 cue(s,c,p,at,tip,p.telegraph?'telegraph':p.mode,api,{lifetime:p.telegraph?1.14:.30});
 localLight(s,c,p,at,v,api);terrainPhase(s,state,c,p,at,v,api);
}
function chainPulse(s,state,c,p,at,v,api,exclude=null){
 const seen=exclude?[exclude]:[];let here=at,touched=false;
 for(let i=0;i<p.count;i++){
  const reach=i===0?p.radius:Math.min(p.range,6);
  const q=nearby(s,c,here,reach,api,'enemy').find(o=>dist(o,here)<=reach&&!seen.includes(o.id)&&!obstructed(s,here,o,api));
  if(!q)break;
  touched=true;impactActor(s,state,c,p,q,here,v,api,p.falloff**i);
  cue(s,c,p,here,q,'chain',api,{lifetime:.22});seen.push(q.id);here=positionSnapshot(q);
 }
 if(!touched)cue(s,c,p,at,forward(at,v,.22),'chain',api,{lifetime:.20});
 terrainPhase(s,state,c,p,at,v,api);
}
function scatterPulse(s,state,c,p,at,v,api,ordinal){
 for(let i=0;i<p.count;i++){
  const angle=(i/Math.max(1,p.count)+ordinal*.143)*Math.PI*2;
  const spread=p.radius*.64*(.45+(i%3)*.21);
  const spot=forward(at,turn(v,angle),spread);
  if(obstructed(s,at,spot,api))continue;
  areaPulse(s,state,c,{...p,mode:'area',radius:num(p.subRadius,Math.max(.38,p.radius*.37),.1,L.radius)},spot,v,api,p.falloff**i);
 }
}
function startPhase(s,state,c,job,api){
 const p=c.phases.find(q=>q.index===job.phase);if(!p)return;
 const at=job.at,v=turn(job.v,(p.reverse?Math.PI:0)+num(p.headingOffset,0,-Math.PI,Math.PI));
 if(p.mode==='projectile'||p.mode==='wave'||p.mode==='scatter'){
  const n=p.mode==='wave'?1:p.count,baseAngle=n===1?0:-p.spread*.5;
  for(let i=0;i<n;i++){
   const around=p.inward&&p.orbit>0,ring=turn(v,around?i*2*Math.PI/n:baseAngle+(n===1?0:p.spread*i/(n-1)));
   const initial=around?forward(at,ring,num(p.orbit,2.5,.2,6)):at;
   if(around&&obstructed(s,at,initial,api))continue;
   const dir=around?{x:-ring.x,y:-ring.y}:ring;
   const target=p.trajectory?(c.aim??forward(c.origin,dir,p.range)):null;
   const run=target?num(dist(at,target),p.range,.15,p.range):around?Math.min(p.range,p.orbit+1):p.range;
   const newDir=target&&run>.15?unit(target.x-at.x,target.y-at.y):dir;
   const speed=p.speed,fuse=p.duration>0?p.duration:Math.max(run/Math.max(speed,.1)+.12,.16);
   setJob(state,c,{type:p.mode==='wave'?'wave':'projectile',phase:p.index,ownerTrigger:p.trigger,at:positionSnapshot(initial),origin:positionSnapshot(initial),v:newDir,
    seen:[],pierce:p.pierce,bounces:p.bounces,distance:0,age:0,range:run,speed,life:fuse,
    z:p.trajectory?groundHeight(s,at.x,at.y)+.55:null,
    land:target?forward(at,newDir,run):null,terrainAt:state.clock,hold:around?.22:0,looseSeen:[]});
   if(around)cue(s,c,p,initial,at,'orbit',api,{lifetime:.30});
  }
  cue(s,c,p,at,forward(at,v,p.range),p.mode+'Release',api,{lifetime:.19});
  return;
 }
 if(p.mode==='field'||p.duration>0||p.pulses>1){
  const repeated=p.pulses>1?p.pulses:p.mode==='field'&&p.duration>p.interval?Math.min(14,Math.floor(p.duration/p.interval)+1):1;
  setJob(state,c,{type:'pulse',phase:p.index,at:positionSnapshot(at),origin:positionSnapshot(at),v,age:0,distance:0,
   until:state.clock+Math.max(p.duration,repeated>1?(repeated-1)*p.interval+.03:.13),born:state.clock,
   next:state.clock,remaining:repeated,ordinal:0});
  return;
 }
 if(p.mode==='chain')chainPulse(s,state,c,p,at,v,api,job.exclude);
 else areaPulse(s,state,c,p,at,v,api,1,null,job);
}
function drainStarts(s,state,api){
 for(let i=0;i<3;i++){
  const ready=state.jobs.filter(j=>j.type==='start'&&j.due<=state.clock+EPS);
  if(!ready.length)break;
  const ids=new Set(ready.map(j=>j.id));state.jobs=state.jobs.filter(j=>!ids.has(j.id));
  for(const j of ready){const c=state.casts[j.cast];if(c)startPhase(s,state,c,j,api);}
 }
}
function fractionOnRay(a,v,d,t,radius){
 const along=dot(a,t,v),sep=side(a,t,v);
 if(Math.abs(sep)>radius||along<-radius||along>d+radius)return Infinity;
 const hit=along-Math.sqrt(Math.max(0,radius*radius-sep*sep));
 return hit<=d?Math.max(0,hit):Infinity;
}
function bounceVector(s,at,v,api){
 const x=point(at,at.x+v.x*.23,at.y),y=point(at,at.x,at.y+v.y*.23);
 const hitX=Math.abs(v.x)>EPS&&obstructed(s,at,x,api),hitY=Math.abs(v.y)>EPS&&obstructed(s,at,y,api);
 if(hitX!==hitY)return {x:hitX?-v.x:v.x,y:hitY?-v.y:v.y};
 return {x:-v.x,y:-v.y};
}
function stopMoving(s,state,c,p,j,end,api,reason){
 if(j.done)return false;
 j.done=true;runTriggers(s,state,c,j,'end',end,api,reason);
 if(!j.seen.length||reason!=='enemy')cue(s,c,p,end,end,reason==='terrain'?'ground':'end',api,{lifetime:.25});
 if(p.terrain&&(!p.terrain.travel&&p.mode!=='wave'||j.terrainAt<=state.clock))terrainPhase(s,state,c,p,end,j.v,api);
 const trail=c.phases.find(q=>q.index===p.trailPhase);
 if(trail)schedule(s,state,c,trail,end,j.v,api,j.id,reason);
 localLight(s,c,p,end,j.v,api);
 return false;
}
function stepMoving(s,state,c,p,j,dt,api){
 const was=j.at;j.age+=dt;
 if(j.age>j.life+EPS)return stopMoving(s,state,c,p,j,was,api,'fuse');
 let v=j.v;
 if(p.homing>0&&!p.trajectory){
  const target=nearby(s,c,was,p.homing,api,'enemy').find(q=>!j.seen.includes(q.id)&&!obstructed(s,was,q,api));
  if(target){
   const aim=unit(target.x-was.x,target.y-was.y),weight=clamp(dt*4,.02,.63);
   v=unit(v.x*(1-weight)+aim.x*weight,v.y*(1-weight)+aim.y*weight);j.v=v;
  }
 }
 if(j.hold>0){
  j.hold-=dt;const angle=dt*2.1;
  // Orbit about the convergence point one short arc, then pick it as the flight aim.
  if(!j.center)j.center=forward(was,j.v,Math.min(j.range,num(p.orbit,2.5,.2,6)));
  const rel=turn(unit(was.x-j.center.x,was.y-j.center.y),angle);
  j.at=forward(j.center,rel,dist(j.center,was));j.v=unit(j.center.x-j.at.x,j.center.y-j.at.y);
  if(j.hold>0)return true;
  v=j.v;
 }
 const d=Math.min(Math.max(0,j.range-j.distance),j.speed*dt),next=forward(was,v,d);
 if(d<EPS)return stopMoving(s,state,c,p,j,was,api,'range');
 let face=api.cover?.(s,was,next),high=false;
 if(p.trajectory){
  const travel=clamp((j.distance+d)/j.range,0,1),landZ=groundHeight(s,j.land.x,j.land.y);
  const originZ=groundHeight(s,j.origin.x,j.origin.y)+.52;
  const z=originZ*(1-travel)+landZ*travel+Math.sin(Math.PI*travel)*num(p.height,p.trajectory==='steep'?7:2.7,1,14);
  high=z-groundHeight(s,next.x,next.y)>.82&&travel<.997;
  // Height matters when the asteroid crosses a cliff or fortification. It
  // can pass over a low wall without treating it like a horizontal shot.
  if(high){
   const priorZ=j.z??originZ,checks=Math.max(1,Math.ceil(d/.22));
   face=null;
   for(let i=1;i<=checks;i++){
    const f=i/checks,at=forward(was,v,d*f);
    if(groundHeight(s,at.x,at.y)>priorZ+(z-priorZ)*f-.07){face=f;break;}
   }
   const cover=api.skyCover?.(s,was,next,priorZ,z);
   if(Number.isFinite(cover)&&cover>=0)face=face==null?cover:Math.min(face,cover);
  }
  j.z=z;
 }
 const stop=face!=null&&face>=0&&face<=1?d*face:Infinity;
 const hits=[];
 if(!high||p.mode==='wave')for(const q of nearby(s,c,was,d+(p.mode==='wave'?p.width:p.radius),api,'enemy')){
  if(j.seen.includes(q.id))continue;
  const t=fractionOnRay(was,v,d,q,p.mode==='wave'?p.width+.24:p.radius+.17);
  if(t<=Math.min(d,stop)&&!obstructed(s,was,q,api))hits.push({t,q});
 }
 hits.sort((a,b)=>a.t-b.t||idCompare(a.q,b.q));
 for(const {t,q} of hits){
  if(j.seen.length>=L.targets)break;
  const at=forward(was,v,t);j.seen.push(q.id);
  impactActor(s,state,c,p,q,at,v,api,p.falloff**(j.seen.length-1),was);
  runTriggers(s,state,c,j,'impact',at,api,'enemy',q.id);
  if(p.mode!=='wave'&&j.pierce--<=0){j.at=at;return stopMoving(s,state,c,p,j,at,api,'enemy');}
 }
 if(p.mode==='wave'&&(p.heal||p.cleanse||p.allyStatus?.length||p.applyAllies||p.status.some(q=>q.id==='haste'||q.id==='shield'))){
  j.aided??=[];
  for(const q of nearby(s,c,was,d+p.width,api,'ally')){
   if(j.aided.length>=L.targets||j.aided.includes(q.id))continue;
   if(fractionOnRay(was,v,d,q,p.width+.24)<=Math.min(d,stop)){
    j.aided.push(q.id);restoreActor(s,state,c,p,q,api);
   }
  }
 }
 if(stop<Infinity){
  const at=forward(was,v,Math.max(0,stop-.04));j.at=at;
  if(j.bounces>0&&j.distance+stop<j.range-.13){
   j.bounces--;j.distance+=Math.max(.14,stop);j.v=bounceVector(s,at,v,api);
   cue(s,c,p,at,at,'ricochet',api,{lifetime:.21});return true;
  }
  return stopMoving(s,state,c,p,j,at,api,'terrain');
 }
 j.at=next;j.distance+=d;
 runTriggers(s,state,c,j,'along',next,api);
 if(p.loose)nudgeLoose(s,c,next,v,{...p,radius:p.width},q=>dist(next,q)<=p.width&&dot(was,q,v)>=-.25,api,j.looseSeen);
 if(p.terrain&&(p.terrain.travel||p.mode==='wave')&&j.terrainAt<=state.clock){
  j.terrainAt=state.clock+Math.max(.46,p.interval);
  terrainPhase(s,state,c,p,next,v,api);
 }
 if(j.distance>=j.range-EPS||j.age>=j.life-EPS)return stopMoving(s,state,c,p,j,next,api,'range');
 return true;
}
function stepPulse(s,state,c,p,j,dt,api){
 j.age+=dt;
 if(p.speed>0&&j.distance<p.range){
  const d=Math.min(p.speed*dt,p.range-j.distance),to=forward(j.at,j.v,d),face=api.cover?.(s,j.at,to);
  if(face!=null&&face>=0&&face<1){j.at=forward(j.at,j.v,Math.max(0,d*face-.03));j.distance=p.range;}
  else {j.at=to;j.distance+=d;}
 }
 if(j.remaining>0&&state.clock+EPS>=j.next){
  let q=p;
  if(p.alternate==='in-out')q={...p,push:(j.ordinal%2===0?-1:1)*Math.abs(p.push)};
  if(p.alternate==='hot-cold'){
   const key=j.ordinal%2===0?'slow':'burn';q={...p,status:p.status.filter(x=>x.id!==key)};
  }
  if(p.alternate==='strike-ash'){
   const key=j.ordinal%2===0?'healBlock':'stagger';q={...p,status:p.status.filter(x=>x.id!==key)};
  }
  let at=j.at;
  if(p.orbit>0){
   const angle=j.ordinal*2.39996,escape=Math.max(.12,p.orbit*(j.remaining-1)/Math.max(1,p.pulses-1));
   const offset=forward(at,turn(j.v,angle),escape);
   if(!obstructed(s,at,offset,api))at=offset;
  }
  if(p.pattern==='spiral'){
   const spot=forward(at,turn(j.v,j.ordinal*2.39996),p.radius*(.20+.51*j.ordinal/Math.max(1,p.pulses-1)));
   if(!obstructed(s,at,spot,api))at=spot;
   q={...q,radius:Math.max(.95,p.radius*.42)};
  }
  if(p.mode==='chain')chainPulse(s,state,c,q,at,j.v,api);
  else if(p.mode==='scatter')scatterPulse(s,state,c,q,at,j.v,api,j.ordinal);
  else areaPulse(s,state,c,q,at,j.v,api,p.falloff**j.ordinal);
  j.ordinal++;j.remaining--;j.next+=p.interval;
 }
 return j.remaining>0||state.clock<j.until;
}

const styles=new Set(['ripple','crater','fissures','ridge','cover','scorch','frost','water']);
function elevationBump(s){
 s.mapRevision=(s.mapRevision??0)+1;
}
function cleanupRow(s,k,row){
 if(!row.magicGrade&&!row.magicLift&&!row.magicMaterial&&!row.magicTransient&&!row.magicCut&&
   !row.n&&!row.grade&&!row.cuts&&!row.opened&&!row.fill&&!row.roadLayers&&!row.pools&&!Object.keys(row.layers??{}).length){
  delete s.fineEarth[k];
 }else s.fineEarth[k]=row;
}
function terrainCells(s,c,style,at,v,opts,api){
 const source=sourceOf(s,c,api),rad=opts.radius,places=[];
 const around=style==='ripple'?forward(at,v,rad*.62):at,search=style==='ripple'?rad*1.25:rad*1.02;
 for(const cell of hexCentersInRadius(around.x,around.y,search,TERRAIN_HEX_RADIUS)){
  if(!sameRealmLand(s,at,cell)||api.terrainAllowed?.(s,source,cell.x,cell.y)!==true)continue;
  const along=dot(at,cell,v),lateral=side(at,cell,v),d=Math.hypot(along,lateral);
  if(style==='ripple'){
   if(along<-.35||along>rad*1.65||Math.abs(lateral)>rad*.9)continue;
  }else if(d>rad)continue;
  places.push({...cell,k:hexKey(cell.q,cell.r),along,lateral,d});
 }
 return places.sort((a,b)=>a.d-b.d||a.q-b.q||a.r-b.r).slice(0,L.terrainCells);
}
function startTerrain(s,state,c,t,at,v,api){
 if(!styles.has(t?.kind)||at.inside||at.fortWall||!validPoint(at))return false;
 const kind=t.kind;
 const opts={radius:num(t.radius,2,.40,kind==='ripple'?4.7:4.85),height:num(t.height,kind==='crater'?.40:kind==='ripple'?.35:.55,0,1.50),
  depth:num(t.depth,kind==='crater'?.87:.13,0,1.65),asymmetric:t.asymmetric!==false,duration:num(t.duration,kind==='ripple'?1.35:5,.35,18),
  volume:Math.trunc(num(t.volume,5,1,20)),ring:t.ring===true,pillars:t.pillars===true,sourceId:c.sourceId,origin:at,direction:v};
 const cells=terrainCells(s,c,kind,at,v,opts,api);
 if(!cells.length)return false;
 if(kind==='ripple'||kind==='ridge'||kind==='cover'||kind==='frost'||(kind==='fissures'&&t.permanent!==true)){
  if(state.terrain.length>=L.terrainJobs)return false;
  state.terrain.push({id:++state.serial,kind,born:state.clock,end:state.clock+opts.duration,opts,cells});
  state.refreshAt=0;
  // Immediate activation avoids cover appearing one authoritative step later.
  refreshTerrain(s,state,api);
  return true;
 }
 const bank=s.fineEarth??={},changed=[],source=sourceOf(s,c,api);
 let limit=Object.keys(bank).length;
 let waterBudget=40;
 for(const h of cells){
  const prior=bank[h.k];if(!prior&&limit>=VOXEL_EDIT_MAX)continue;
  if(kind==='water'){
   if(waterBudget<=0)break;
   const amount=Math.min(waterBudget,opts.volume,Math.max(1,Math.round((1-h.d/opts.radius)*opts.volume)));
   if(api.water?api.water(s,h.x,h.y,amount):pourFineWater(s,h.x,h.y,amount))waterBudget-=amount;
   continue;
  }
  const frac=h.d/opts.radius,heading=h.d>EPS?h.along/h.d:0,row={...prior};
  if(kind==='crater'){
   // The bowl is elongated along the incoming line. Its lip is deliberately
   // higher beyond the contact point than on the uphill/approach side.
   const u=h.along/(opts.radius*.78),l=h.lateral/(opts.radius*.59),bowl=Math.hypot(u,l);
   const hole=-opts.depth*Math.max(0,1-bowl**1.9);
   const rimBase=Math.max(0,1-Math.abs(frac-.76)/.22);
   const rim=opts.height*rimBase*(opts.asymmetric?.63+.34*heading:1);
   const dz=hole+rim;
   if(Math.abs(dz)>.011)row.magicGrade=clamp((prior?.magicGrade??0)+dz,-L.terrainDelta,L.terrainDelta);
   if(hole<-.16)row.magicCut=clamp((prior?.magicCut??0)-hole,0,L.terrainDelta);
   if(frac<.87)row.magicMaterial='scorch';
  }else if(kind==='scorch'){
   row.magicMaterial='scorch';
  }else if(kind==='fissures'){
   const near=Math.abs(h.lateral-Math.sin(h.along*3)*.20);
   if(near>.40)continue;
   row.magicGrade=clamp((prior?.magicGrade??0)-opts.depth*(1-near/.4),-L.terrainDelta,L.terrainDelta);
   row.magicMaterial='scorch';
  }
  if(row.magicMaterial==='scorch')api.scorch?.(s,source,h.x,h.y);
  if(row.magicMaterial||row.magicGrade||row.magicCut){bank[h.k]=row;changed.push(h);if(!prior)limit++;}
 }
 if(changed.length){elevationBump(s);api.terrainChanged?.(s,changed,true);}
 return changed.length>0||waterBudget<40;
}
function temporaryRow(t,h,at){
 const duration=t.end-t.born,f=clamp((at-t.born)/duration,0,1),o=t.opts,proximity=clamp(1-h.d/o.radius,0,1);
 let lift=0,material=null;
 if(t.kind==='ripple'){
  const front=-.24+o.radius*1.98*f,lead=front-h.along,flank=clamp(1-Math.abs(h.lateral)/(o.radius*.87),0,1);
  // A rising crest and a following trough both move in the incoming
  // direction. At the tail the surface returns to its exact saved elevation.
  const crest=Math.max(0,1-Math.abs(lead-.08)/.57),trough=Math.max(0,1-Math.abs(lead-.67)/.46);
  lift=o.height*flank*(crest-trough*.50);
 }else if(t.kind==='cover'||t.kind==='ridge'){
  const ridge=t.kind==='ridge'?Math.max(0,1-Math.abs(h.lateral)/(o.radius*.58)):1;
  const taper=Math.min(1,.30+f*16,(1-f)*8),ring=o.ring?Math.max(0,1-Math.abs(h.d/o.radius-.78)/.19):1;
  const pillars=o.pillars?Math.max(0,(1+Math.cos(h.along*5.1)*Math.cos(h.lateral*4.3))*.5-.28)*1.40:1;
  lift=o.height*(o.ring?1:Math.pow(proximity,.55))*taper*ridge*ring*pillars;
  if(lift>.015)material='stone';
 }else if(t.kind==='fissures'){
  const spread=Math.abs(h.lateral-Math.sin(h.along*2.6)*.24);
  if(spread<.34&&h.along+o.radius*f>-.3&&h.along<o.radius*f+.32){
   lift=(Math.sin(f*Math.PI*2)*o.height-o.depth)*Math.max(0,1-spread/.34)*proximity;
   material='scorch';
  }
 }else if(t.kind==='frost'&&proximity>.05)material='frost';
 return {lift:Math.round(lift*80)/80,material};
}
function refreshTerrain(s,state,api){
 if(!state.terrain.length&&!state.lifts.length)return;
 if(state.refreshAt>state.clock+EPS)return;
 state.refreshAt=state.clock+L.terrainRefresh;
 state.terrain=state.terrain.filter(q=>q.end>state.clock+EPS);
 const cells=new Map();
 for(const t of state.terrain){
  for(const h of t.cells){
   if(cells.size>=L.volatileCells&&!cells.has(h.k))continue;
   const q=temporaryRow(t,h,state.clock);if(!q.lift&&!q.material)continue;
   const prior=cells.get(h.k);
   cells.set(h.k,{...h,lift:clamp((prior?.lift??0)+q.lift,-.75,1.65),material:q.material??prior?.material??null});
  }
 }
 const bank=s.fineEarth??={},next=[],allowed=new Set();let limit=Object.keys(bank).length;
 for(const [k,h] of cells){
  const old=bank[k];
  if(!old&&limit>=VOXEL_EDIT_MAX)continue;
  allowed.add(k);
  if(old?.magicLift===h.lift&&old?.magicTransient===h.material)continue;
  bank[k]={...old,magicLift:h.lift,magicTransient:h.material};
  if(!old)limit++;
  next.push(h);
 }
 for(const old of state.lifts){
  if(allowed.has(old.k)||!bank[old.k])continue;
  if(!bank[old.k].magicLift&&!bank[old.k].magicTransient)continue;
  const row={...bank[old.k]};delete row.magicLift;delete row.magicTransient;cleanupRow(s,old.k,row);
  next.push(old);
 }
 state.lifts=[...cells.values()].filter(h=>allowed.has(h.k));
 if(next.length){elevationBump(s);api.terrainChanged?.(s,next,false);}
}
export function elementalCoverAt(s,x,y){
 if(!peek(s)?.lifts.length)return 0;
 const row=s.fineEarth?.[hexKey(...terrainHex(x,y))];
 return row?.magicTransient==='stone'?Math.max(0,row.magicLift??0):0;
}
export function elementalVeilBetween(s,from,to){
 const state=peek(s);
 if(!state?.jobs.length||!validPoint(from)||!validPoint(to))return 0;
 const span=dist(from,to);if(span<EPS)return 0;
 const v=unit(to.x-from.x,to.y-from.y);
 let veil=0;
 for(const j of state.jobs){
  if(j.type!=='pulse'||(j.at.inside??null)!==(from.inside??null)||(j.at.houseHeight??0)!==(from.houseHeight??0))continue;
  const p=state.casts[j.cast]?.phases?.find(q=>q.index===j.phase);
  if(!(p?.veil>0))continue;
  const closest=forward(from,v,clamp(dot(from,j.at,v),0,span));
  if(dist(closest,j.at)<=p.radius)veil=Math.max(veil,p.veil);
 }
 return veil;
}
export function elementalEffectRemainingBudget(s,id){return peek(s)?.casts?.[id]?.healBudget??0;}
export function stepElementalEffects(s,dt,api={}){
 const state=peek(s);
 if(!state||!(dt>0)||!Number.isFinite(dt)||(!state.jobs.length&&!state.terrain.length&&!state.lifts.length&&!state.actors.length&&!Object.keys(state.casts).length))return;
 // The world already substeps long advances. Substep effect rays also, so
 // fast projectiles still see a first obstacle/actor when a frame is late.
 let left=Math.min(dt,2);
 while(left>EPS){
  const step=Math.min(.06,left);left-=step;state.clock+=step;
  drainStarts(s,state,api);
  const jobs=state.jobs;state.jobs=[];
  for(const j of jobs){
   const c=state.casts[j.cast];if(!c)continue;
   const p=c.phases.find(q=>q.index===j.phase);
   if(j.type==='start'){state.jobs.push(j);continue;}
   if(!p)continue;
   let keep;
   if(j.type==='projectile'||j.type==='wave')keep=stepMoving(s,state,c,p,j,step,api);
   else if(j.type==='pulse')keep=stepPulse(s,state,c,p,j,step,api);
   else if(j.type==='regen'){
    if(state.clock<j.due)keep=true;
    else{
     const t=api.actor?.(s,j.target);
     if(alive(t)){
      const got=api.heal?.(s,sourceOf(s,c,api),t,j.amount,{cap:j.amount});
      if(got>0)cue(s,c,p,t,t,'restore',api,{lifetime:.36});
      keep=--j.left>0;j.due+=.40;
     }
    }
   }
   if(keep&&state.jobs.length<L.jobs)state.jobs.push(j);
  }
  drainStarts(s,state,api);refreshTerrain(s,state,api);stepStatuses(s,state,api);
 }
 const pending=new Set(state.jobs.map(j=>j.cast));
 for(const id of Object.keys(state.casts))if(!pending.has(id))delete state.casts[id];
}
export function elementalEffectView(s,viewer=null,api={}){
 const state=peek(s);if(!state)return [];
 const result=[];
 for(const j of state.jobs){
  if(!['projectile','wave','pulse'].includes(j.type))continue;
  if(viewer&&(dist(viewer,j.at)>44||api.sameSpace?.(s,viewer,j.at)===false||api.visible?.(s,viewer,j.at)===false))continue;
  const c=state.casts[j.cast],p=c?.phases?.find(q=>q.index===j.phase);if(!p)continue;
  const previous=forward(j.at,j.v,-Math.min(j.distance??0,j.type==='wave'?1.1:Math.max(.25,j.speed??0)*.073));
  const extent=(p.mode==='cone'||p.mode==='line')&&j.type==='pulse'?forward(j.at,j.v,p.range):previous;
  result.push({id:j.id,mode:j.type==='pulse'?p.mode:j.type,color:c.color,name:c.name,x:j.at.x,y:j.at.y,tx:extent.x,ty:extent.y,
   radius:j.type==='wave'?p.width:p.radius,width:p.width,angle:Math.atan2(j.v.y,j.v.x),arc:p.angle,
   inside:j.at.inside??null,houseHeight:j.at.houseHeight??0,fortWall:j.at.fortWall??null,
   z:j.z??null,age:j.age??0,visualLife:j.life??Math.max(.1,j.until-j.born),veil:p.veil});
 }
 return result.slice(0,88);
}

function nudgeLoose(s,c,at,v,p,fits,api,seen=[]){
 if(seen.length>=10)return;
 let count=0;
 for(const d of Object.values(s.drops??{})){
  if(++count>160)break;
  if(!validPoint(d)||d.reserved||d.body||d.corpse||d.deadBody||d.carryPack||d.vessel||!d.pack||
     (d.inside??null)!==(at.inside??null)||seen.includes(d.id)||!fits(d)||!sameRealmLand(s,at,d)||obstructed(s,at,d,api))continue;
  const reach=Math.min(.85,p.push||.24),to=forward(d,v,reach);
  if(obstructed(s,d,to,api))continue;
  if(api.moveLoose?.(s,sourceOf(s,c,api),d,to)===false)continue;
  d.x=to.x;d.y=to.y;seen.push(d.id);
  if(seen.length>=10)break;
 }
}

export function elementalEffectsActive(s,viewer=null){
 const state=peek(s);if(!state)return false;
 return state.jobs.some(j=>j.type!=='regen'&&(!viewer||dist(j.at??viewer,viewer)<32))||
  state.terrain.some(j=>!viewer||dist(j.opts.origin,viewer)<32);
}

// The presentation samples authoritative positions. Each renderer supplies
// its own projection (including relief elevation and current camera).
export function drawElementalEffects(ctx,rows,project,time,{filter=null,clockScale=.3}={}){
 const live=Array.isArray(rows)?rows:[];
 if(!live.length)return;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(const row of live.slice(0,138)){
  if(filter&&!filter(row))continue;
  const burst=Number.isFinite(row.at),age=burst?Math.max(0,(time-row.at)/clockScale):(row.age??0);
  const life=num(row.lifetime,burst?.33:1.8,.04,32);
  if(burst&&age>life)continue;
  const fade=burst?clamp(1-age/life,.0,1):.85;
  const size=mode=>mode==='projectile'?.48:mode==='wave'?.18:0;
  const from=project(row.x,row.y,size(row.mode),row);
  if(!from||!Number.isFinite(from.x+from.y))continue;
  const to=project(row.tx??row.x,row.ty??row.y,size(row.mode),row)??from;
  const px=num(from.pixelScale,12,2,130),ink=typeof row.color==='string'?row.color:row.mode==='restore'?'#83ffbe':'#f4e9d1';
  ctx.globalAlpha=fade*.74;ctx.strokeStyle=ink;ctx.fillStyle=ink;
  const r=clamp((row.radius??.32)*px,1.8,144);
  const cx=from.x,cy=from.y,tx=to.x,ty=to.y;
  if(row.mode==='projectile'||row.mode==='projectileRelease'||row.mode==='chain'||row.mode==='orbit'){
   ctx.beginPath();ctx.moveTo(tx,ty);
   if(row.mode==='chain'){
    const bend=Math.sin((row.id??0)*13)*px*.34;
    ctx.lineTo(tx*.67+cx*.33+bend,ty*.67+cy*.33-bend);
    ctx.lineTo(tx*.30+cx*.70-bend,ty*.30+cy*.70+bend);
   }
   ctx.lineTo(cx,cy);ctx.lineWidth=clamp(r*.65,1.5,14);ctx.stroke();
   if(row.mode!=='projectileRelease'){
    ctx.beginPath();ctx.arc(cx,cy,clamp(r,2,17),0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff9ee';ctx.globalAlpha=fade*.8;ctx.beginPath();ctx.arc(cx,cy,clamp(r*.36,1.1,6),0,Math.PI*2);ctx.fill();
   }
   continue;
  }
  if(row.mode==='line'||row.mode==='cone'||row.mode==='wave'||row.mode==='waveRelease'){
   const direction=row.angle??Math.atan2((row.ty??row.y)-row.y,(row.tx??row.x)-row.x),width=row.mode==='wave'?row.radius:row.width;
   const reach=Math.hypot((row.tx??row.x)-row.x,(row.ty??row.y)-row.y);
   const map=(x,y)=>project(x,y,0,{...row,z:null});
   const right=turn(unit(Math.cos(direction),Math.sin(direction)),Math.PI/2);
   const shape=row.mode==='wave'?[
    map(row.x+right.x*width,row.y+right.y*width),from,
    map(row.x-right.x*width,row.y-right.y*width),to
   ]:row.mode==='cone'?[
    from,map(row.x+Math.cos(direction-(row.arc??1)/2)*reach,row.y+Math.sin(direction-(row.arc??1)/2)*reach),to,
    map(row.x+Math.cos(direction+(row.arc??1)/2)*reach,row.y+Math.sin(direction+(row.arc??1)/2)*reach)
   ]:[from,to];
   const points=shape.filter(q=>Number.isFinite(q?.x+q?.y));
   if(points.length<2)continue;
   ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
   for(const q of points.slice(1))ctx.lineTo(q.x,q.y);
   ctx.lineWidth=row.mode==='line'?clamp((width??.5)*px,.9,12):clamp(px*.10,1,7);
   if(points.length>2){ctx.closePath();ctx.globalAlpha=fade*.20;ctx.fill();ctx.globalAlpha=fade*.78;}ctx.stroke();
   continue;
  }
  const ground=row.mode==='field'||row.mode==='area'||row.mode==='telegraph';
  const spread=row.mode==='impact'||row.mode==='end'||row.mode==='restore'?r*(.38+age/life*.8):r;
  if(ground){
   const radius=num(row.radius,1,.05,8),points=[];
   for(let i=0;i<18;i++){
    const a=i*Math.PI/9;points.push(project(row.x+Math.cos(a)*radius,row.y+Math.sin(a)*radius,0,{...row,z:null}));
   }
   if(points.every(q=>Number.isFinite(q?.x+q?.y))){
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const q of points.slice(1))ctx.lineTo(q.x,q.y);ctx.closePath();
    ctx.globalAlpha=fade*(row.veil?.33:.12);ctx.fill();ctx.globalAlpha=fade*(row.mode==='telegraph'?.97:.62);
    ctx.lineWidth=row.mode==='telegraph'?2.1:1.4;ctx.stroke();
   }
   if(row.mode==='telegraph')continue;
  }
  ctx.globalAlpha=fade*.65;ctx.lineWidth=clamp(px*.09,1,4);ctx.beginPath();
  ctx.ellipse(cx,cy,clamp(spread,2,82),clamp(spread*(ground?.48:.72),1,56),0,0,Math.PI*2);ctx.stroke();
  if(!ground)for(let i=0;i<5;i++){
   const a=i*2.39996+(age*(row.mode==='restore'?1:3)),far=clamp(spread*.82,2,39),tail=far*.48;
   ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*tail,cy+Math.sin(a)*tail);
   ctx.lineTo(cx+Math.cos(a)*far,cy+Math.sin(a)*far);ctx.stroke();
  }
 }
 ctx.restore();
}
export const drawClassicElementalEffects=drawElementalEffects;
