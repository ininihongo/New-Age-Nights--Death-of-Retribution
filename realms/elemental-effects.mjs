import {hexCentersInRadius,hexKey,terrainHex,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {groundHeight,sameRealmLand,hash,resourceNodesAt} from './world.mjs';
import {pourFineWater} from './fine-water.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';

// Runtime quantities are world tiles, damage/HP, and real seconds. The sim
// supplies its clock scale for statuses referenced by other game systems.
export const ELEMENTAL_EFFECT_LIMITS=Object.freeze({
 casts:36, jobs:156, terrainJobs:8, terrainCells:344, volatileCells:720,
 perCast:46, targets:28, damage:360, cataclysmDamage:3000, power:2.8, range:44, radius:7, duration:24,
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

const HARMFUL=Object.freeze(['burn','acid','bleed','poison','disease','prone','silence','deaf','brittle','wireRestraint','fear','charm','sleep','paralysis','slow','root','stagger','aim','healBlock','wet']);
const KNOWN=new Set([...HARMFUL,'haste','shield','ignite','extinguish']);
export function raiseElementalWard(s,p,cast,o,api={}){
 if(!alive(p))return {ok:false,message:'You cannot raise a ward in this state.'};
 const facing=unit(cast.dir.x,cast.dir.y),tier=num(o.tier,1,1,5),all=!!o.allDirections;
 const seconds=2+tier+(!cast.interrupted&&cast.fundedSeconds>=99?8:0);
 p.elementalWard={x:facing.x,y:facing.y,all,tier,color:colorOf({...cast,profile:o.profile}),
  at:s.time,until:s.time+seconds*scale(api),mana:cast.manaSpent,channelSeconds:cast.fundedSeconds,letters:cast.elements};
 return {ok:true,message:all?'Greater ward raised in all directions.':'Directional ward raised.'};
}
export function elementalWardBlocks(p,time,dx,dy){
 const w=p?.elementalWard;if(!w||!alive(p)||p.rescue||w.until<=time)return false;
 if(w.all)return true;
 const d=Math.hypot(dx,dy);
 return d>1e-5&&(dx*w.x+dy*w.y)/d>=-1e-8;
}
export function elementalStatus(actor,id,time){
 const row=actor?.elementalStatuses?.[id];
 return row?.until>time?row:null;
}
export function elementalPace(actor,time){
 if(elementalStatus(actor,'root',time)||elementalStatus(actor,'stagger',time)||elementalStatus(actor,'prone',time)||elementalStatus(actor,'sleep',time)||elementalStatus(actor,'paralysis',time)||elementalStatus(actor,'wireRestraint',time))return 0;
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
// Short-lived, bounded moving pressure pockets. They affect projectile
// trajectories, not terrain, object ownership, or the source of damage.
function influence(s,c,at,v,api,head=false,windWidth=0){
 const state=family(s),key=head?'deflectHead':'deflectRelease';
 let row=c[key],list=state.deflections??=[];
 if(row&&!list.includes(row)){
  row=list.find(q=>q.id===row.id)??null; // JSON checkpoints do not retain object identity.
  if(row)c[key]=row;
 }
 if(!row){
  list=state.deflections=list.filter(q=>q.until>s.time);
  if(list.length>=36)return;
  row=c[key]={id:c.id+(head?':flight':':release'),owner:c.sourceId};list.push(row);
 }
 const space=head?null:api.cover?.(s,at,forward(at,v,.84));
 const length=head?0:Number.isFinite(space)&&space>=0&&space<=1?Math.max(0,.84*space-.10):.84;
 Object.assign(row,{...forward(at,v,length),vx:v.x,vy:v.y,until:s.time+(head?.19:.95)*scale(api),
  r:head?.43+.07*(c.tier??1):.80+.05*(c.tier??1),windWidth,power:.73+.13*(c.tier??1),
  ink:c.color??'#bee9ff'});
}
export function elementalProjectileDeflection(s,from,to,force,owner,clear=null){
 const list=peek(s)?.deflections;
 if(!list?.length||!validPoint(from)||!validPoint(to)||(from.deflectedUntil??0)>s.time||!(force>0))return null;
 const dx=to.x-from.x,dy=to.y-from.y,a=dx*dx+dy*dy;if(a<1e-10)return null;
 const path=unit(dx,dy);let contact=null;
 for(const p of list){
  if(p.until<=s.time||p.owner===owner||(p.inside??null)!==(from.inside??null)||
     Math.abs((p.houseHeight??0)-(from.houseHeight??0))>.48)continue;
  if(Number.isFinite(from.z)&&from.z-groundHeight(s,p.x,p.y)>1.75)continue;
  const ox=from.x-p.x,oy=from.y-p.y,wide=Math.max(p.r,p.windWidth??0);
  if(Math.abs(ox)>wide+Math.abs(dx)||Math.abs(oy)>wide+Math.abs(dy))continue;
  let u=ox,v=oy,du=dx,dv=dy;
  if(p.windWidth>0){
   // A front is wide across its crest, not a huge ball in front of it.
   const aspect=p.r/p.windWidth;
   u=ox*p.vx+oy*p.vy;v=(oy*p.vx-ox*p.vy)*aspect;
   du=dx*p.vx+dy*p.vy;dv=(dy*p.vx-dx*p.vy)*aspect;
  }
  const ray=du*du+dv*dv,dot=u*du+v*dv,n=u*u+v*v-p.r*p.r,disc=dot*dot-ray*n;
  if(dot>=0||disc<0||ray<1e-12)continue;
  const hit=n<=0?0:(-dot-Math.sqrt(disc))/ray;
  if(hit<0||hit>1||contact&&hit>=contact.t)continue;
  const hitPoint=point(from,from.x+dx*hit,from.y+dy*hit);
  if(clear&&clear(p,hitPoint)===false)continue;
  const cross=path.x*p.vy-path.y*p.vx;
  const side=Math.abs(cross)>.035?Math.sign(cross):(from.x*p.vy-from.y*p.vx>=p.x*p.vy-p.y*p.vx?1:-1);
  const a0=Math.atan2(path.y,path.x),a1=a0+side*clamp(.29+p.power*.41/(1+force*.030),.32,.82);
  contact={x:from.x+dx*hit+Math.cos(a1)*.035,y:from.y+dy*hit+Math.sin(a1)*.035,t:hit,type:'P',turn:a1,
   inside:from.inside??null,houseHeight:from.houseHeight??0,ink:p.ink};
 }
 return contact;
}
function sourceOf(s,c,api){return api.actor?.(s,c.sourceId)??c.actor??{...c.origin,id:c.sourceId};}
function cue(s,c,p,from,to,mode,api,more={}){
 const row={id:p.id??c.id,mode,color:c.color,name:c.name,x:from.x,y:from.y,
  tx:to.x,ty:to.y,inside:from.inside??null,houseHeight:from.houseHeight??0,
  radius:p.radius??.3,width:p.width??.25,tier:c.tier,mana:c.mana,seconds:c.seconds,letters:c.elements,profile:c.profile?.name,castId:c.id,time:s.time,...more};
 // Longer-lived visual impact envelopes for paid high-tier casts only.
 // Cue duration is presentation-only; no phase schedules or hitboxes change.
 if(['impact','area','ground','end','cone','line'].includes(mode)&&c.seconds>=20&&!c.interrupted)
  row.lifetime=Math.min(2.75,Math.max(row.lifetime??.28,.95+1.8*clamp((c.seconds-20)/79,0,1)));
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
 case 'root':case 'stagger':case 'prone':case 'silence':case 'fear':case 'charm':case 'sleep':case 'paralysis':return 1;
 case 'burn':case 'acid':case 'bleed':case 'poison':case 'disease':return num(n,2,.05,18);
 case 'aim':return num(n,.22,.03,.68);
 case 'slow':return num(n,.28,.04,.78);
 case 'haste':return num(n,.18,.04,.65);
 case 'healBlock':return num(n,.65,.05,1);
 case 'shield':return num(n,8,1,90);
 case 'wet':return num(n,.25,.05,1);
 case 'brittle':return num(n,2,.05,10);
 default:return num(n,1,.05,1);
 }
}
export function applyElementalStatus(s,target,status,source,api={}){
 const id=status?.id??status?.type;
 if(!KNOWN.has(id)||!alive(target)||api.choirUndeadImmune?.(s,target,id)||id==='prone'&&status.voluntary!==true&&(target.subclassMarrowImmuneUntil>s.time||api.marrowImmune?.(s,target))||!(id==='prone'&&status.voluntary===true)&&target.subclassBuffs?.['immune:'+id]?.until>s.time||id==='slow'&&(status.terrainSlow&&target.subclassBuffs?.ignoreDifficult?.until>s.time||status.trapSlow&&target.subclassBuffs?.ignoreTrapSlow?.until>s.time))return false;
 if(id==='ignite'||id==='extinguish'){
  api.light?.(s,source,target,id,0,num(status.duration,2,.05,7));return true;
 }
 const state=family(s),found=state.actors.includes(target.id);
 if(!found&&state.actors.length>=L.burnRecipients)return false;
 if(!found)state.actors.push(target.id);
 const saved=target.elementalStatuses??={},old=elementalStatus(target,id,s.time);
 const period=id==='burn'&&!status.classStatus&&!status.physicalFire&&api.materials?.(s)?Math.min(L.duration,num(status.duration,1,.04,L.duration)*1.8):num(status.duration,1,.04,status.classStatus?180:L.duration);
 const until=s.time+period*scale(api),mag=id==='shield'&&status.classStatus?num(status.magnitude,8,1,1000):statusMagnitude(id,status.magnitude);
 if(id==='wet'&&saved.burn&&status.quench!==false)delete saved.burn;
 if(id==='burn'&&status.physicalFire&&(api.burnWet?.(s,target)||elementalStatus(target,'wet',s.time)))return false;
 if(id==='burn'&&!status.ignoreWet&&elementalStatus(target,'wet',s.time)){
  if(mag<=3)return false;
  delete saved.wet;
 }
 if(['burn','acid','bleed','poison','disease'].includes(id)){
  const tick=Array.isArray(status.dice)?Math.max(.5,Math.min(12,status.interval??6)):.5,due=state.clock+tick;
  saved[id]={until:Math.max(old?.until??0,until),magnitude:Math.max(old?.magnitude??0,mag),
   next:Math.min(old?.next??due,due),...(Array.isArray(status.dice)?{dice:status.dice,interval:tick}:{}),sourceId:source?.id??null,source:actorSnapshot(source,source),...(id==='burn'&&(status.physicalFire||old?.physicalFire)?{physicalFire:true,fireOwner:status.fireOwner??old?.fireOwner??source?.id??null}:null)};
 }else if(id==='prone'){
  // Keep a voluntary stance and hostile knockdown independent. The
  // former is ended by the explicit stand action, not by arbitrary
  // timed status expiry or another actor applying a knockdown.
  const previousVoluntary=old?.voluntaryUntil??0,previousForced=old?.forcedUntil??(previousVoluntary?0:old?.until??0);
  const voluntaryUntil=status.voluntary===true?Number.MAX_SAFE_INTEGER:previousVoluntary;
  const forcedUntil=status.voluntary===true?previousForced:Math.max(previousForced,until);
  saved[id]={until:Math.max(voluntaryUntil,forcedUntil),magnitude:1,...(voluntaryUntil>s.time?{voluntaryUntil}:{}),...(forcedUntil>s.time?{forcedUntil}:{})};
  if(status.voluntary!==true&&forcedUntil>s.time)api.forcedProne?.(s,target,forcedUntil);
 }else saved[id]={until:Math.max(old?.until??0,until),magnitude:Math.max(old?.magnitude??0,mag),...(id==='slow'&&status.terrainSlow&&(!old||old.terrainSlow)?{terrainSlow:true}:null),...(id==='slow'&&status.trapSlow&&(!old||old.trapSlow)?{trapSlow:true}:null),...(['fear','charm'].includes(id)?{sourceId:source?.id,source:source?positionSnapshot(source):null}:null)};
 if(saved[id]&&(status.sourceType||old?.sourceTypes)){
  const types=(Array.isArray(status.sourceType)?status.sourceType:[status.sourceType??'unknown']).filter(t=>typeof t==='string');
  saved[id].sourceTypes=[...new Set([...(old?(old.sourceTypes??['unknown']):[]),...types])].slice(0,8);
 }
 return true;
}
function stepStatuses(s,state,api){
 const spreading=[];
 state.actors=state.actors.filter(id=>{
  const t=api.statusActor?.(s,id)??api.actor?.(s,id),rows=t?.elementalStatuses;
  if(!rows)return false;
  for(const [key,val] of Object.entries(rows)){
   if(!alive(t)||!(val.until>s.time-EPS)||key==='burn'&&api.burnWet?.(s,t)){
    if(key==='burn'&&alive(t))t.fireCooledUntil=Math.max(t.fireCooledUntil??0,s.time+1.7*scale(api));
    delete rows[key];continue;
   }
   if(['burn','acid','bleed','poison','disease'].includes(key)&&val.next<=state.clock+EPS){
    val.next=state.clock+(val.interval??.5);
    const from=api.actor?.(s,val.sourceId)??val.source;
    const damage=Array.isArray(val.dice)?Array.from({length:Math.min(12,val.dice[0])},(_,i)=>1+Math.floor(hash(s.seed??0,++s.serial,Math.floor(state.clock*10),i)*Math.min(100,val.dice[1]))).reduce((a,b)=>a+b,0):val.magnitude*.5;
    if(key==='burn'&&val.physicalFire)api.physicalBurn?.(s,t,damage,val);
    else if(from&&from.id!==t.id&&!api.allied?.(s,from,t)){
     const receipt=api.damage?.(s,from,t,damage,key==='burn'?{name:'Fire',weights:{F:1},damageType:'fire'}:{name:key,id:key,damageType:key==='bleed'?'slashing':key},t,{periodic:true,castingId:null});
     if(key==='bleed'&&receipt>0)api.leechReceipt?.(s,t,from,receipt);
    }
    if(key==='burn'&&alive(t))spreading.push([t,val]);
   }
  }
  if(!Object.keys(rows).length){delete t.elementalStatuses;return false;}
  return true;
 });
 // A contact can add a new recipient. Run spread only after reducing the
 // status list, so the new ID cannot be overwritten by Array.filter.
 for(const [t,val] of spreading)api.burnSpread?.(s,t,val);
}
const MODES=new Set(['projectile','cone','area','line','wave','field','chain','scatter']);
const TRIGGERS=new Set(['release','impact','along','end']);
// Only real funded destructive channels enter this curve. Keep normal
// hit rules, target caps, contact/falloff and physical-source accounting.
export function cataclysmDamage(seconds,damage,{lingering=false}={}){
 if(!(damage>0)||!Number.isFinite(damage)||!Number.isFinite(seconds)||seconds<20)return damage;
 // At 20s a full direct strike is dangerous even at base stats. The
 // increase accelerates to 99s and continues for longer bare-hand casts.
 const t=(Math.min(200,seconds)-20)/79,growth=1+3*t+4*t*t;
 return Math.min(L.cataclysmDamage,Math.max(lingering?0:128,damage*4.5)*growth);
}
function phaseRuntime(p,index,damageLimit=L.damage){
 if(!MODES.has(p?.mode))return null;
 const mode=p.mode,radius=num(p.radius,mode==='area'||mode==='field'?1.4:mode==='chain'?Math.max(.8,Math.min(3.6,(p.range??3.4)*.62)):.48,.05,L.radius);
 return {...p,index,trigger:TRIGGERS.has(p.trigger)?p.trigger:'release',
  range:num(p.range,mode==='projectile'||mode==='wave'?9:mode==='cone'||mode==='line'?4:9,.08,L.range),
  radius,width:num(p.width,mode==='wave'?1.4:.25,.04,L.radius),
  count:Math.trunc(num(p.count,1,1,9)),pierce:Math.trunc(num(p.pierce,0,0,12)),
  bounces:Math.trunc(num(p.bounces,0,0,5)),speed:num(p.speed,mode==='wave'?5:mode==='projectile'?11:0,0,32),
  damage:num(p.damage,0,0,damageLimit),initialDamage:num(p.initialDamage,0,0,damageLimit),pulses:Math.trunc(num(p.pulses,1,1,14)),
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
 // Fully funded apex spells amplify their actual existing delivery, not a
 // separate free explosion. Keep hard simulation caps and source accounting.
 const apex=!cast.interrupted&&cast.fundedSeconds>=99&&cast.elements?.length>0;
 const amplify=p=>!apex?p:{...p,
  ...(p.range>0?{range:p.range*1.65}:{}),
  ...(p.radius>0?{radius:p.radius*1.65}:{}),
  ...(p.width>0?{width:p.width*1.65}:{}),
  ...(p.push?{push:p.push*1.8}:{}),
  ...(p.heal>0?{heal:p.heal*2}:{}),
  ...(p.duration>0?{duration:p.duration*1.5}:{}),
  ...(p.status?{status:p.status.map(q=>({...q,duration:Math.min(24,(q.duration??1)*1.5)}))}:{}),
  ...(p.allyStatus?{allyStatus:p.allyStatus.map(q=>({...q,duration:Math.min(24,(q.duration??1)*1.5),magnitude:q.id==='shield'?(q.magnitude??1)*2:q.magnitude}))}:{})};
 const cataclysm=!cast.interrupted&&Number.isFinite(cast.fundedSeconds)&&cast.fundedSeconds>=20&&cast.elements?.length>0;
 const damageLimit=cataclysm?L.cataclysmDamage:L.damage;
 const destructive=(p,trail=false)=>{
  const q=amplify(p);
  if(!cataclysm||!(p.damage>0)||p.telegraph)return q;
  const trace=trail||p.trigger==='along'||p.trigger==='trace';
  const pulse=!['projectile','wave','scatter'].includes(p.mode)&&(p.mode==='field'||p.duration>0||p.pulses>1);
  const damage=cataclysmDamage(cast.fundedSeconds,p.damage,{lingering:trace||pulse});
  // Residual damage and travel trails scale without a lethal floor on
  // every tick. A genuine primary/terminal pulse has a strong first hit.
  return {...q,damage,...(!trace&&pulse?{initialDamage:cataclysmDamage(cast.fundedSeconds,p.damage)}:{})};
 };
 const phases=outcome.effect.phases.slice(0,20).map((p,i)=>phaseRuntime(destructive(p),i,damageLimit)).filter(Boolean);
 for(const p of [...phases])if(p.trail&&phases.length<24){
  const q=phaseRuntime({...destructive(p.trail,true),trigger:'trace'},20+phases.length,damageLimit);
  if(q){q.trigger='trace';p.trailPhase=q.index;phases.push(q);}
 }
 if(!phases.some(q=>q.trigger==='release'))return false;
 const state=family(s);
 if(Object.keys(state.casts).length>=L.casts||state.jobs.length>=L.jobs)return false;
 const origin=positionSnapshot(cast.origin),v=unit(cast.dir?.x,cast.dir?.y),source=cast.actor??api.actor?.(s,cast.sourceId);
 const id='elemental-'+(++state.serial);
 const power=num(cast.power,1,.12,L.power);
 const healBudget=num((outcome.effect.healBudget??Math.max(0,...phases.map(q=>q.healBudget??q.heal??0)))*(apex?2:1),0,0,L.restoration);
 const c={id,name:outcome.name,recipe:outcome.recipe,profile:outcome.profile,elements:outcome.elements,origin,v,
  aim:validPoint(cast.aim)?{x:cast.aim.x,y:cast.aim.y}:null,sourceId:cast.sourceId??source?.id,
  actor:actorSnapshot(source,origin),...(cast.sneakStamp&&!cast.interrupted?{sneakStamp:cast.sneakStamp}:{}),...(cast.keyStamp&&!cast.interrupted?{keyStamp:cast.keyStamp}:{}),...(cast.volatileShift&&!cast.interrupted?{volatileShift:true,ownerLife:cast.ownerLife}:{}),power,...(cataclysm?{cataclysm:true}:{}),tier:apex?Math.max(5,outcome.tier):outcome.tier,seconds:cast.fundedSeconds,mana:cast.manaSpent,interrupted:cast.interrupted===true,healBudget:Math.min(healBudget*power,L.restoration),
  jobCount:0,phases,color:null,scaleProjectile:api.scaleProjectileLaunch?.(s,api.actor?.(s,cast.sourceId)??source,origin)===true,materials:api.prepareMaterials?.(s,cast,outcome)??null};
 c.color=colorOf(c);state.casts[id]=c;
 if(c.cataclysm&&c.elements.includes('E'))api.earthLaunch?.(s,c,origin,v);
 influence(s,c,origin,v,api);
 if(api.materials?.(s)&&!c.interrupted&&c.elements?.includes('E')&&!origin.inside&&!origin.fortWall&&!Number.isFinite(origin.excavationZ)){
  if(c.seconds>=100){
   openRavine(s,c,api);
   if(c.seconds>=200){
    const epicenter=forward(origin,v,6.2),surplus=clamp((c.seconds-200)/100,0,1),radius=6.4+surplus;
    if(startTerrain(s,state,c,{kind:'quake',radius,height:1.27+.23*surplus,duration:5.2+2*surplus},epicenter,v,api)){
     cue(s,c,phases[0],epicenter,forward(epicenter,v,.4),'earthQuake',api,{lifetime:2.25,radius:radius-.3});
     for(const n of nearby(s,c,epicenter,5.4,api,'enemy').slice(0,14))
      if(!n.inside&&!n.fortWall&&api.terrainAllowed?.(s,sourceOf(s,c,api),n.x,n.y))
       applyElementalStatus(s,n,{id:'stagger',duration:.85,magnitude:1},sourceOf(s,c,api),api);
    }
   }
  }
  else if(c.tier>=4&&c.seconds>=20&&(c.elements.length===1||!phases.some(q=>['cover','ridge','ripple','crater'].includes(q.terrain?.kind))))
   startTerrain(s,state,c,{kind:'ripple',train:true,radius:c.tier>=5?4.2:3.8,height:c.tier>=5?1.12:.81,duration:c.tier>=5?3.35:2.8},forward(origin,v,.82),v,api);
 }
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
const coverFor=(s,a,b,api,p)=>p?.earthCrest&&api.crestCover?api.crestCover(s,a,b):p?.wind&&api.airCover?api.airCover(s,a,b):api.cover?.(s,a,b);
const obstructed=(s,a,b,api,p=null)=>{const v=coverFor(s,a,b,api,p);return v!=null&&v>=0&&v<.98;};
const windWidthAt=(p,travel)=>p.width*(.42+.58*clamp(travel/3.7,0,1));
function impulse(s,c,t,at,dir,p,api){
 if(!p.push)return;
 let v=dir;
 if(p.pushDirection!=='travel'&&((p.mode==='area'||p.mode==='field'||p.mode==='scatter'||p.mode==='chain')||p.mode==='wave'&&p.push<0)&&dist(t,at)>.13)v=unit(t.x-at.x,t.y-at.y);
 const flowElement=p.wind?'A':c.elements?.includes('W')&&!c.elements.includes('E')?'W':c.elements?.includes('A')&&!c.elements.includes('E')?'A':null;
 api.displace?.(s,t,v.x*p.push,v.y*p.push,{kind:p.push<0?'pull':'push',sourceType:p.damageType??null,flowElement});
}
function impactActor(s,state,c,p,t,at,dir,api,mul=1,damageSource=at){
 if(!alive(t))return 0;
 const source=sourceOf(s,c,api);
 if((p.damage>0||p.push||p.status?.some(q=>!['haste','shield','ignite','extinguish'].includes(q.id)))&&api.classWardMagic?.(s,source,t))return 0;
 const immuneInhalation=p.veilKind==='gas'&&api.inhaledPoisonImmune?.(s,t);
 const cap=c.cataclysm?L.cataclysmDamage:L.damage;
 const base=immuneInhalation&&(p.damageType??c.profile?.damageType)==='poison'?0:Math.min(cap,p.damage*c.power*mul);
 const request=base>0&&p.mode==='projectile'&&c.scaleProjectile?Math.min(cap,base+(api.scaleProjectileDamage?.(s,source)??0)):base;
 const actual=request>0?(api.damage?.(s,source,t,request,c.profile,damageSource,{castingId:c.id,name:c.name})??0):0;
 if(request<=0||actual>EPS){
  for(const q of p.status)if(q.id!=='ignite'&&q.id!=='extinguish'&&q.id!=='haste'&&q.id!=='shield'){
   if(immuneInhalation&&q.id==='poison')continue;
   const ceiling=q.maxTargetWeight??(['root','stagger'].includes(q.id)?p.maxTargetWeight:null);
   const weight=t.elementalWeight??t.weightClass??(t.golemId?1.45:Math.max(.65,(t.radius??.36)/.36));
   if(Number.isFinite(ceiling)&&weight>ceiling)continue;
   const thermal=(c.profile?.weights?.F??0)>0&&(c.profile?.weights?.W??0)>0;
   applyElementalStatus(s,t,{...q,sourceType:p.damageType??null,...(thermal?{quench:false,ignoreWet:true}:{})},source,api);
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
 if(Array.isArray(p.allyCleanseIds))for(const key of p.allyCleanseIds)if(HARMFUL.includes(key)&&t.elementalStatuses?.[key]?.until>s.time)delete t.elementalStatuses[key];
 for(const q of [...p.status.filter(q=>q.id==='haste'||q.id==='shield'||p.applyAllies&&q.id==='wet'),...(p.allyStatus??[])])applyElementalStatus(s,t,q,source,api);
 const need=Math.min(c.healBudget,p.heal*c.power),mayHeal=elementalHealing(t,s.time)>0;
 if(!(need>EPS&&mayHeal))return;
 if(p.healMode==='regen'){
  if(!alive(t)||t.rescue)return;
  // Spend restoration on actual missing health, not healthy allies
  // or health already covered by another dose of this cast.
  const max=api.maxHp?.(s,t)??t.maxHp,ledger=c.regenReserved??={},key=':'+t.id;
  const missing=Number.isFinite(max)?Math.max(0,max-t.hp-(ledger[key]??0)):Infinity;
  const dose=Math.min(need,missing);
  if(!(dose>EPS))return;
  const installment=Math.min(5,Math.max(2,Math.round(p.duration*.8)));
  if(setJob(state,c,{type:'regen',target:t.id,left:installment,amount:dose/installment,due:state.clock+.35,phase:p.index})){
   c.healBudget-=dose;ledger[key]=(ledger[key]??0)+dose;
  }
 }else{
  const amount=num(api.heal?.(s,source,t,need,{cap:Math.min(need,c.healBudget)}),0,0,need);
  c.healBudget-=amount;
  if(amount>0)cue(s,c,p,t,t,'restore',api,{lifetime:.36});
 }
}
function terrainPhase(s,state,c,p,at,v,api){
 const t=p.terrain,seconds=c.seconds??0;
 if(!t||c.interrupted)return;
 const construct=Boolean(c.actor?.golemId),constructCover=construct&&(t.kind==='cover'||t.kind==='frost');
 if(api.materials?.(s)){
  // Water and fire still use their physical source budgets; permanent
  // fissures still come from the funded 100-second Earth fracture path.
  if(['water','scorch','fissures'].includes(t.kind)||Number.isFinite(at.excavationZ))return;
  if(construct&&!constructCover)return;
  if(c.elements?.length===1&&c.elements[0]==='E'&&t.kind==='ripple')return;
 }
 if(seconds<20&&!constructCover&&!['scorch','frost','water'].includes(t.kind))return;
 if(t.kind==='fissures'&&seconds<100)return;
 const fixed=!['wave','projectile','scatter'].includes(p.mode)&&p.speed===0&&!p.pattern;
 const grounded=c.signatureTerrain??=[];
 if(fixed&&grounded.includes(p.index))return;
 if(startTerrain(s,state,c,t,at,v,api)&&fixed)grounded.push(p.index);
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
 const allow=t=>fits(t)&&(!already||!already.includes(t.id))&&!obstructed(s,at,t,api,p);
 let first=null;
 const redirected=new Set();
 for(const t of nearby(s,c,at,reach,api,'enemy')){
  if(redirected.has(t.id)||!fits(t)||already?.includes(t.id))continue;
  const wall=api.phalanxIntercept?.(s,c,p,at,t);
  if(wall){if(!redirected.has(wall.id)&&!already?.includes(wall.id)){
    redirected.add(wall.id);if(already)already.push(wall.id);impactActor(s,state,c,p,wall,at,v,api,mul);
   }continue;}
  if(!allow(t))continue;
  if(p.veilKind==='gas'&&api.gasImmune?.(s,t))continue;
  if(api.coffinAreaGuard?.(s,c,p,at,t)){if(already)already.push(t.id);redirected.add(t.id);continue;}
  first??=t;
  if(already)already.push(t.id);
  redirected.add(t.id);
  const evasion=api.wingEvasion?.(s,c,p,t)??1;
  if(evasion>0)impactActor(s,state,c,p,t,at,v,api,mul*evasion);
  if(p.miasma&&alive(t))api.miasmaPulse?.(s,c,p,t,at,false);
 }
 if(first&&event)runTriggers(s,state,c,{...event,ownerTrigger:p.trigger,v},'impact',positionSnapshot(first),api,'enemy',first.id);
 if(p.miasma?.immune||p.heal||p.cleanse||p.allyCleanseIds?.length||p.allyStatus?.length||p.applyAllies||p.status.some(q=>q.id==='haste'||q.id==='shield'||q.id==='wet'))
  for(const t of nearby(s,c,at,reach,api,'ally')){
   if(!fits(t)||obstructed(s,at,t,api,p))continue;
   if(p.status.some(q=>q.id==='wet')&&t.elementalStatuses?.burn?.until>s.time)applyElementalStatus(s,t,{id:'wet',duration:3,magnitude:1},sourceOf(s,c,api),api);
   restoreActor(s,state,c,p,t,api);
   if(p.miasma?.immune)api.miasmaPulse?.(s,c,p,t,at,true);
  }
 const tip=p.mode==='cone'||p.mode==='line'?forward(at,v,p.range):at;
 if(!p.veilKind&&api.materials?.(s))api.materialImpact?.(s,c,p,at,v,fits);
 else if(p.loose)nudgeLoose(s,c,at,v,p,fits,api);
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
 api.materialImpact?.(s,c,p,here,v);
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
 api.materialImpact?.(s,c,{...p,materialFinal:true},end,j.v);
 if(!j.seen.length||reason!=='enemy')cue(s,c,p,end,end,reason==='terrain'?'ground':'end',api,{lifetime:.25});
 if(p.terrain&&(!p.terrain.travel&&p.mode!=='wave'||j.terrainAt<=state.clock))terrainPhase(s,state,c,p,end,j.v,api);
 const trail=c.phases.find(q=>q.index===p.trailPhase);
 if(trail)schedule(s,state,c,trail,end,j.v,api,j.id,reason);
 localLight(s,c,p,end,j.v,api);
 return false;
}
function stepMoving(s,state,c,p,j,dt,api){
 if(j.echoHeld)return j.echoHeld>s.time;
 const was=j.at;j.age+=dt;
 if(j.age>j.life+EPS)return stopMoving(s,state,c,p,j,was,api,'fuse');
 let v=j.v;
 if(p.homing>0&&!p.trajectory&&!j.turned){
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
 const contact=api.projectileContact?.(s,{...was,deflectedUntil:j.deflectedUntil,z:j.z,classElementalMoving:true,classElementalProjectile:p.mode!=='wave'},next,Math.max(1,c.cataclysm?Math.min(L.cataclysmDamage,p.damage*c.power):p.damage*c.power),c.sourceId);
 if(contact?.type==='echo'){j.at=point(was,contact.x,contact.y);j.echoHeld=contact.until;return true;}
 if(contact?.type==='P'){
  j.v=unit(Math.cos(contact.turn),Math.sin(contact.turn));j.at=point(was,contact.x,contact.y);
  j.distance+=Math.max(.065,d*contact.t);j.hold=0;j.turned=true;j.deflectedUntil=s.time+.19;
  if(j.land)j.land=forward(j.at,j.v,Math.max(0,j.range-j.distance));
  return true;
 }
 if(contact){
  if(contact.type==='W')return false;
  // Deflect out of the gale instead of homing immediately back into it.
  j.v=unit(Math.cos(contact.turn+.67),Math.sin(contact.turn+.67));j.at=point(was,contact.x,contact.y);
  j.distance+=Math.max(.15,d*contact.t);j.hold=0;j.turned=true;return true;
 }
 const front=p.wind&&p.mode==='wave',crest=p.earthCrest&&p.mode==='wave';
 let face=coverFor(s,was,next,api,p),high=false;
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
  const ahead=front||crest?dot(was,q,v):0,half=crest?.68:.46;
  const t=front||crest?ahead< -half||Math.abs(side(was,q,v))>(crest?p.width:windWidthAt(p,j.distance+Math.max(0,ahead)))+.24?Infinity:Math.max(0,ahead-half):
   fractionOnRay(was,v,d,q,p.mode==='wave'?p.width+.24:p.radius+.17);
  if(t<=Math.min(d,stop)&&!obstructed(s,was,q,api,p))hits.push({t,q});
 }
 hits.sort((a,b)=>a.t-b.t||idCompare(a.q,b.q));
 for(const {t,q} of hits){
  if(j.seen.length>=L.targets)break;
  const at=forward(was,v,t);j.seen.push(q.id);
  if(p.mode==='projectile'&&!p.trajectory&&!j.choirRedirected){
   const relay=api.ventriloquistRedirect?.(s,c,q,at,Math.max(0,j.range-j.distance-t));
   if(relay){j.choirRedirected=true;j.v=unit(relay.x-at.x,relay.y-at.y);j.at=at;j.distance+=Math.max(.04,t);j.turned=true;j.hold=0;cue(s,c,p,at,relay,'ricochet',api,{lifetime:.3});return true;}
  }
  if(p.mode==='wave'&&api.coffinAreaGuard?.(s,c,p,at,q))continue;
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
 influence(s,c,next,v,api,true,front?windWidthAt(p,j.distance):0);
 runTriggers(s,state,c,j,'along',next,api);
 if(p.mode==='wave'&&api.materials?.(s)&&(j.materialAt??0)<=state.clock){
  j.materialAt=state.clock+.30;api.materialImpact?.(s,c,{...p,radius:front?windWidthAt(p,j.distance):p.width},next,v);
 }else if(p.loose&&!api.materials?.(s))nudgeLoose(s,c,next,v,{...p,radius:p.width},q=>dist(next,q)<=p.width&&dot(was,q,v)>=-.25,api,j.looseSeen);
 if(p.terrain&&(p.terrain.travel||p.mode==='wave')&&j.terrainAt<=state.clock){
  j.terrainAt=state.clock+Math.max(.46,p.interval);
  const lag=api.materials?.(s)&&['cover','ridge','ripple','crater'].includes(p.terrain.kind)?(p.terrain.radius??2)*1.42+.26:0;
  // Keep raised terrain behind the advancing spell instead of blocking its own leading edge.
  if(j.distance>=lag)terrainPhase(s,state,c,p,lag?forward(next,v,-lag):next,v,api);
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
  if(j.ordinal===0&&p.initialDamage>0)q={...q,damage:Math.max(p.damage,p.initialDamage)};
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

const styles=new Set(['ripple','crater','fissures','ridge','cover','scorch','frost','water','quake']);
function elevationBump(s){
 s.mapRevision=(s.mapRevision??0)+1;
}
function cleanupRow(s,k,row){
 if(!row.magicSeams&&!row.magicGrade&&!row.magicLift&&!row.wardLift&&!row.magicMaterial&&!row.magicTransient&&!row.magicCut&&!row.surfaceWear&&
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
// A deep Earth cast opens a bounded, connected gully in the aim direction.
 // Sample narrow strips along the spine/branches rather than painting a large disc.
function openRavine(s,c,api){
 const a=c.origin,v=c.v,right={x:-v.y,y:v.x},from=sourceOf(s,c,api);
 const reach=clamp(11+(c.seconds-100)*.08,11,19),depth=clamp(1.19+(c.seconds-100)*.016,1.19,2.30);
 const sign=(Math.floor(a.x*13+a.y*29)&1)?-1:1;
 const allow=p=>sameRealmLand(s,a,p)&&api.terrainAllowed?.(s,from,p.x,p.y)===true;
 const centers=new Map(),diggable=new Map();
 const cellAllowed=(cell,k)=>{if(!diggable.has(k))diggable.set(k,allow(cell));return diggable.get(k);};
 const soften=(value)=>{const n=clamp(value,0,1);return n*n*(3-2*n);};
 function carve(origin,dir,side,len,weight,bend){
  let misses=0;
  for(let t=0;t<len;t+=.36){
   const taper=soften((t+.18)/1.22)*soften((len-t)/2.15);
   const x=origin.x+dir.x*t+side.x*bend(t),y=origin.y+dir.y*t+side.y*bend(t),p={x,y};
   if(!allow(p)){if(++misses>=2)break;continue;}
   misses=0;
   const width=(.48+taper*.62)*Math.sqrt(weight);
   for(const h of hexCentersInRadius(x,y,width+.13,TERRAIN_HEX_RADIUS)){
    const k=hexKey(h.q,h.r);
    if(dot(a,h,v)<.85||!cellAllowed(h,k))continue; // Never cut below the caster; hold protected tiles and foundations.
    const n=soften(1-Math.hypot(x-h.x,y-h.y)/(width+.13))*taper*weight;
    const old=centers.get(k);
    if(n>.08&&(!old||old.n<n)&&centers.size<196)centers.set(k,{...h,n});
   }
  }
 }
 const base=forward(a,v,.97);
 const bends=t=>sign*(.30*Math.sin(t*.68)+.16*Math.sin(t*1.21));
 carve(base,v,right,reach,1,bends);
 for(const [root,angle] of [[3.45,.48],[6.1,-.55]]){
  const start={x:base.x+v.x*root+right.x*bends(root),y:base.y+v.y*root+right.y*bends(root)};
  const nearest=centers.get(hexKey(...terrainHex(start.x,start.y)));
  if(!nearest)continue;
  const dir=turn(v,angle*sign);
  carve(start,dir,{x:-dir.y,y:dir.x},Math.min(3.6,reach*.32),.70,t=>.14*Math.sin(t*1.9));
 }
 const bank=s.fineEarth??={},changed=[];
 let slots=VOXEL_EDIT_MAX-Object.keys(bank).length;
 for(const [k,h] of centers){
  const old=bank[k],cut=Math.round(h.n*depth*80)/80;
  if((!old&&slots<=0)||cut<=.075)continue;
  if(!old)slots--;
  bank[k]={...old,magicFault:true,magicMaterial:'stone',
   magicGrade:clamp((old?.magicGrade??0)-cut,-L.terrainDelta,L.terrainDelta),
   magicCut:clamp((old?.magicCut??0)+cut,0,L.terrainDelta)};
  changed.push(h);
 }
 if(changed.length){elevationBump(s);api.terrainChanged?.(s,changed,true);}
}
function startTerrain(s,state,c,t,at,v,api){
 if(!styles.has(t?.kind)||at.inside||at.fortWall||!validPoint(at))return false;
 const kind=t.kind;
 const opts={train:t.train===true,radius:num(t.radius,2,.40,kind==='quake'?7.4:kind==='ripple'?4.7:4.85),height:num(t.height,kind==='crater'?.40:kind==='ripple'?.35:.55,0,1.50),
  depth:num(t.depth,kind==='crater'?.87:.13,0,1.65),asymmetric:t.asymmetric!==false,duration:num(t.duration,kind==='ripple'?1.35:5,.35,18),
  volume:Math.trunc(num(t.volume,5,1,20)),ring:t.ring===true,pillars:t.pillars===true,sourceId:c.sourceId,origin:at,direction:v};
 const cells=terrainCells(s,c,kind,at,v,opts,api);
 if(!cells.length)return false;
 if(kind==='quake'||kind==='ripple'||kind==='ridge'||kind==='cover'||kind==='frost'||(kind==='crater'&&t.temporary)||(kind==='fissures'&&t.permanent!==true)){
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
 if(t.kind==='quake'){
  const range=o.radius*(.18+.82*f),pass=Math.abs(h.d-range),front=Math.max(0,1-pass/1.85);
  const taper=Math.min(1,f*10,(1-f)*7);
  lift=o.height*front*taper*Math.sin(h.d*2.5-f*20)*Math.max(.28,proximity);
  if(lift>.25)material='stone';
 }else if(t.kind==='ripple'){
  const front=-.24+o.radius*1.98*f,lead=front-h.along,flank=clamp(1-Math.abs(h.lateral)/(o.radius*.87),0,1);
  // A rising crest and a following trough both move in the incoming
  // direction. At the tail the surface returns to its exact saved elevation.
  const crest=Math.max(0,1-Math.abs(lead-.08)/.57),trough=Math.max(0,1-Math.abs(lead-.67)/.46);
  if(o.train){
   const envelope=Math.min(1,f*8,(1-f)*8);
   const bank=offset=>Math.max(0,1-Math.abs(lead-offset)/.84)**1.4;
   lift=o.height*flank*envelope*(bank(.06)+.71*bank(1.46)+.43*bank(2.68)-.15*bank(.78));
   if(lift>.18)material='stone';
  }else lift=o.height*flank*(crest-trough*.50);
 }else if(t.kind==='crater'){
  const u=h.along/(o.radius*.78),l=h.lateral/(o.radius*.59),bowl=Math.hypot(u,l);
  const hole=-o.depth*Math.max(0,1-bowl**1.9),rim=o.height*Math.max(0,1-Math.abs(h.d/o.radius-.76)/.22);
  lift=(hole+rim)*Math.min(1,(1-f)*4);if(proximity>.13)material='scorch';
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
export function elementalCoverAt(s,x,y,groundWave=false){
 const state=peek(s);
 if(!state?.lifts.length&&!s.elementalWorld?.solidWard)return 0;
 const k=hexKey(...terrainHex(x,y)),row=s.fineEarth?.[k];
 const lift=row?.magicTransient==='stone'?row.magicLift??0:0;
 if(groundWave&&lift>0&&!state?.terrain.some(t=>(t.kind==='cover'||t.kind==='ridge')&&t.cells.some(h=>h.k===k)))return row?.wardLift??0;
 return Math.max(row?.wardLift??0,lift);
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
// Remove only matching, currently active magical cloud jobs; not other
// projectiles, terrain effects, statuses or unrelated casts.
export function subclassDarkAt(s,at){
 const state=peek(s);if(!state||!validPoint(at))return false;
 return state.jobs.some(j=>j.type==='pulse'&&(j.at.inside??null)===(at.inside??null)&&(j.at.houseHeight??0)===(at.houseHeight??0)&&
  state.casts[j.cast]?.phases?.some(p=>p.index===j.phase&&p.veilKind==='darkness'&&p.veil>0&&dist(j.at,at)<=p.radius));
}
export function elementalVeilJobs(s,at,radius,kinds=null){
 const state=peek(s);if(!state||!validPoint(at)||!(radius>0))return [];
 return state.jobs.filter(j=>{
  if(!['pulse','start'].includes(j.type)||(j.at.inside??null)!==(at.inside??null)||(j.at.houseHeight??0)!==(at.houseHeight??0))return false;
  const c=state.casts[j.cast],p=c?.phases?.find(q=>q.index===j.phase);
  if(!p?.veilKind&&!p?.veil)return false;
  const inferred=p.veilKind??(/steam|scald/i.test(c.name)?'steam':/silt|sand|ash|smoke/i.test(c.name)?'smoke':null);
  return (!kinds||kinds.includes(inferred))&&dist(j.at,at)<=radius+(p.radius??0);
 });
}
export function dispelElementalVeils(s,at,radius,kinds=null){
 const state=peek(s),rows=new Set(elementalVeilJobs(s,at,radius,kinds));
 if(state&&rows.size)state.jobs=state.jobs.filter(j=>!rows.has(j));
 return rows.size;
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
     const t=api.actor?.(s,j.target),key=':'+j.target,ledger=c.regenReserved;
     if(ledger?.[key]!=null){ledger[key]-=j.amount;if(ledger[key]<=EPS)delete ledger[key];}
     if(alive(t)&&!t.rescue){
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
 for(const id of Object.keys(state.casts))if(!pending.has(id)){api.materialFinish?.(s,state.casts[id]);delete state.casts[id];}
}
export function elementalEffectView(s,viewer=null,api={}){
 const state=peek(s),result=[];
 for(const p of Object.values(s.players??{})){
  const w=p.elementalWard;
  if(!w||w.until<=s.time||!alive(p)||p.rescue||viewer&&(dist(viewer,p)>30||api.sameSpace?.(s,viewer,p)===false||api.visible?.(s,viewer,p)===false))continue;
  result.push({id:'ward:'+p.id,mode:'elementalWard',x:p.x,y:p.y,color:w.color,all:w.all,angle:Math.atan2(w.y,w.x),
   radius:w.all?1.15:.96,tier:w.tier,mana:w.mana,seconds:w.channelSeconds,letters:w.letters,castId:'ward:'+p.id+':'+w.at,opacity:Math.min(1,(w.until-s.time)/.17),inside:p.inside??null,houseHeight:p.houseHeight??0,fortWall:p.fortWall??null});
 }
 for(const j of state?.jobs??[]){
  if(!['projectile','wave','pulse'].includes(j.type))continue;
  const c=state.casts[j.cast],p=c?.phases?.find(q=>q.index===j.phase);if(!p)continue;
  if(viewer&&(dist(viewer,j.at)>44||api.sameSpace?.(s,viewer,j.at)===false||
   (p.veilKind?(dist(viewer,j.at)>p.radius+1&&obstructed(s,viewer,j.at,api)):api.visible?.(s,viewer,j.at)===false)))continue;
  const previous=forward(j.at,j.v,-Math.min(j.distance??0,j.type==='wave'?1.1:Math.max(.25,j.speed??0)*.073));
  const extent=(p.mode==='cone'||p.mode==='line')&&j.type==='pulse'?forward(j.at,j.v,p.range):previous;
  const stone=j.type==='wave'&&(c.name==='Boulder Rush'?'boulder':c.name==='Stonewave'?'crest':null);
  const chipped=stone==='boulder'?c.materials?.sources?.E?.[0]:null;
  const stoneSource=validPoint(chipped)&&(!viewer||validPoint(viewer)&&dist(viewer,chipped)<44&&
   api.sameSpace?.(s,viewer,chipped)!==false&&api.visible?.(s,viewer,chipped)!==false)?chipped:null;
  const pressure=j.type==='wave'&&p.wind?windWidthAt(p,j.distance??0):0;
  result.push({id:j.id,mode:j.type==='pulse'?p.mode:j.type,color:c.color,name:c.name,x:j.at.x,y:j.at.y,tx:extent.x,ty:extent.y,
   ...(pressure?{pressure,travel:j.distance??0}:{}),
   ...(p.cardCarrier&&j.type==='projectile'?{cardCarrier:true}:{}),
   ...(stone?{stone,stoneSource,travel:j.distance??0}:{}),
   radius:j.type==='wave'?p.width:p.radius,width:p.width,angle:Math.atan2(j.v.y,j.v.x),arc:p.angle,
   inside:j.at.inside??null,houseHeight:j.at.houseHeight??0,fortWall:j.at.fortWall??null,
   z:j.z??null,age:j.age??0,tier:c.tier,mana:c.mana,seconds:c.seconds,letters:c.elements,profile:c.profile?.name,castId:c.id,visualLife:j.life??Math.max(.1,j.until-j.born),veil:p.veil,veilKind:p.veilKind??null});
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
 const field=s.elementalWorld;
 if(field&&(field.wards.some(j=>j.until>s.time&&(!viewer||dist(j,viewer)<30))||field.flights.some(j=>!viewer||dist(j,viewer)<30)||Object.values(field.fires).some(j=>!viewer||dist(j,viewer)<16)))return true;
 const state=peek(s);if(!state)return false;
 if(state.actors.some(id=>{const n=Object.values(s.players??{}).find(p=>p.id===id)??s.people?.[id]??s.foes?.[id]??s.husbandry?.animals?.[id];return n?.elementalStatuses?.burn?.until>s.time&&(!viewer||dist(n,viewer)<16);}))return true;
 return state.jobs.some(j=>j.type!=='regen'&&(!viewer||dist(j.at??viewer,viewer)<32))||
  state.terrain.some(j=>!viewer||dist(j.opts.origin,viewer)<32);
}

// Deterministic presentation-only emitters. Alpha masked atlas layers and
// motes follow 3D world anchors in both camera styles; no simulation state.
const TAU=Math.PI*2;
const primary={A:'#d8f3ff',E:'#b79672',F:'#ff7147',W:'#53bedb'};
const bright={A:'#edfaff',E:'#e4c5a0',F:'#ffdb89',W:'#a9e8ff',M:'#fff9e7'};
const cycle=t=>t-Math.floor(t);
const lerp=(a,b,t)=>a+(b-a)*t;
const salt=id=>{const a=String(id??'');let h=2166136261;for(let j=0;j<a.length;j++)h=Math.imul(h^a.charCodeAt(j),16777619);return h;};
const rand=(seed,index,lane)=>{let v=(seed+Math.imul(index+1,0x9e3779b1)+Math.imul(lane+1,0x85ebca6b))|0;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return ((v^(v>>>16))>>>0)/4294967296;};
const styleOf=row=>{
 if(row.element&&primary[row.element])return row.element;
 const ink=typeof row.color==='string'?row.color.toLowerCase():'';
 if(['airWall','airLift','ambientAir'].includes(row.mode)||/^(#bee9ff|#c7eaff|#c4e2ff|#d8f3ff)$/.test(ink)||row.name==='Air')return 'A';
 if(row.mode==='worldFlame'||/^(#f47741|#ff8051|#fa633b)$/.test(ink)||row.name==='Fire')return 'F';
 if(row.mode==='waterWall'||/^(#4bbfd1|#50bad9)$/.test(ink)||row.name==='Water')return 'W';
 if(row.mode==='earthSeam'||row.mode==='worldTopple'||/^(#c49867|#ae8c65|#c6a985)$/.test(ink)||row.name==='Earth')return 'E';
 return 'M';
};
// Original procedural RGBA masks. Build a tiny shared atlas lazily once per
// sprite family, never generate gradients/noise or allocate images per mote.
const spellAtlas=new Map(),BILLBOARD_SIZE=64;
const billboardColors={
 fire:[[146,27,15],[255,87,22],[255,247,156]], magma:[[109,24,13],[238,58,18],[255,218,100]],
 air:[[71,123,144],[145,218,237],[235,255,255]], water:[[24,84,146],[37,181,226],[205,255,255]],
 ice:[[32,81,154],[122,203,250],[239,255,255]], dust:[[72,51,37],[159,113,67],[242,210,157]],
 smoke:[[28,23,30],[88,79,88],[153,143,133]], steam:[[85,106,115],[168,194,199],[245,255,252]],
 storm:[[70,32,137],[147,107,255],[248,239,255]], vital:[[11,88,68],[62,222,134],[239,255,182]],
 arcane:[[77,43,129],[177,108,226],[252,227,255]], light:[[165,104,35],[255,214,112],[255,255,235]],
 cloudshade:[[10,17,26],[28,36,52],[65,75,91]], leaf:[[41,57,29],[113,142,58],[179,182,83]]
};
function fxCanvas(w,h){
 if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 return null;
}
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
function fxNoise(seed,x,y){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
 const h=(a,b)=>rand(seed,Math.imul(a,92381)^Math.imul(b,78307),29);
 return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v);
}
export function cinematicBillboard(kind,palette='light',variant=0){
 variant=(variant>>>0)%3;const key=kind+':'+palette+':'+variant;
 if(spellAtlas.has(key))return spellAtlas.get(key);
 const N=BILLBOARD_SIZE,c=fxCanvas(N,N);if(!c)return null;
 const cx=c.getContext('2d');if(!cx)return null;
 const img=cx.createImageData(N,N),data=img.data,seed=salt(key),[dark,mid,hot]=billboardColors[palette]??billboardColors.light;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=(i+.5)/N*2-1,v=(j+.5)/N*2-1,h=1-(v+1)*.5,r=Math.hypot(u,v),a=Math.atan2(v,u);
  const n=.62*fxNoise(seed,(u+1)*3.8,(v+1)*3.8)+.26*fxNoise(seed+1,(u+1)*8,(v+1)*8)+.12*fxNoise(seed+2,i*.36,j*.36);
  let alpha=0,light=.6;
  if(kind==='flame'){
   // Rounded base and irregular branching tongues. A sharp, hot central
   // strand runs up the broader turbulent orange/red plume.
   const twist=Math.sin(h*9+variant*2)*h*.17+(n-.5)*.28*h;
   const w=(.72*(1-h)**.73+.065)*(.86+.28*n);
   const basal=.038+.16*Math.abs(u)**1.55+.05*(n-.5);
   const d=Math.abs(u-twist)/Math.max(.05,w);
   const base=smooth(basal,basal+.14,h),tip=1-smooth(.71+.08*n,1,h);
   const tongue=(1-smooth(.48,1.10,d))*base*tip*(.55+.57*n);
   const side=variant%2?-1:1,forkCenter=twist+side*(.09+.30*h)+.065*Math.sin(h*13+variant);
   const forkD=Math.abs(u-forkCenter)/Math.max(.04,w*.46);
   const fork=(1-smooth(.46,1.05,forkD))*smooth(.27,.44,h)*(1-smooth(.81,.97,h))*.82;
   const hotD=Math.abs(u-twist+.028*Math.sin(h*14))/Math.max(.035,w*.46);
   const core=(1-smooth(.33,.91,hotD))*smooth(.08,.19,h)*(1-smooth(.46+.1*n,.75,h));
   alpha=clamp(Math.max(tongue,fork)*(.77+.23*n)+.26*core,0,1);
   light=clamp(.20+.39*(1-h)+.54*core+.20*(1-d)+.16*(n-.5),0,1);
  }else if(kind==='cloud'){
   alpha=(1-smooth(.38,.96,r+(n-.5)*.45))*(.27+.73*n);
   light=.25+.62*n;
  }else if(kind==='ring'||kind==='ribbon'){
   const arc=kind==='ring'?1:smooth(-.62,.60,Math.cos(a+.8));
   const circle=.63+.045*Math.sin(3*a+variant)+.045*(n-.5);
   const d=Math.abs(r-circle);
   alpha=(.92*Math.exp(-d*d/.007)+.30*Math.exp(-d*d/.045))*arc*(.62+.38*n);
   light=clamp(1-d*4+.16*(n-.5),0,1);
  }else if(kind==='bolt'){
   const zig=t=>{const f=(t+1)*6,k=Math.floor(f);return lerp(rand(seed,k,5),rand(seed,k+1,5),f-k);};
   const trunk=t=>(zig(t)-.5)*.57+.065*Math.sin(t*11+variant);
   const center=trunk(v);
   const d=Math.abs(u-center);
   alpha=(.94*Math.exp(-d*d/.003)+.34*Math.exp(-d*d/.019))*(1-smooth(.81,1,Math.abs(v)));
   light=clamp(1-d*5,0,1);
   for(let branch=0;branch<2;branch++){
    const start=branch===0?-.48+.065*variant:.02-.05*variant,extent=branch===0?.53:.38;
    const f=(v-start)/extent;if(f<=0||f>=1)continue;
    const side=(branch+variant)%2?-1:1,b=trunk(start)+side*.52*f+.12*(zig(v+.11)-zig(start+.11));
    const q=Math.abs(u-b),taper=Math.max(.12,1-f);
    const fork=(.83*Math.exp(-q*q/(.0016*taper+.00025))+.26*Math.exp(-q*q/.012))*smooth(0,.08,f)*(1-smooth(.64,1,f));
    alpha=Math.max(alpha,fork);light=Math.max(light,(1-q*8)*.91);
   }
  }else if(kind==='shard'){
   const d=Math.abs(u+(v+.35)*.23)/(Math.max(.06,.37*(1-Math.abs(v)*.9)));
   alpha=(1-smooth(.67,1.04,d))*smooth(-1,-.85,v)*(1-smooth(.86,1,v));
   light=.32+.56*smooth(-.15,.18,u)+n*.12;
  }else if(kind==='streak'){
   const d=Math.hypot(u*.64,v*3.2);
   alpha=(1-smooth(.05,1,d))*(.64+.36*n);light=clamp(1-d*.85,0,1);
  }else if(kind==='star'){
   const s=Math.min(Math.abs(u)*10+Math.abs(v)*.7,Math.abs(v)*10+Math.abs(u)*.7);
   alpha=.66*(1-smooth(.03,.92,r))+.75*(1-smooth(.02,1,s))*(1-smooth(.45,1,r));
   light=1-.56*r;
  }else if(kind==='nova'){
   // A hot central eruption with irregularly spaced rays; each ray is
   // part of one cached transparent mask rather than a simulated particle.
   const spin=a+variant*.7,nRay=11+variant*3;
   const blade=Math.pow(Math.max(0,.5+.5*Math.cos(spin*nRay+.9*Math.sin(5*spin))),9);
   const extent=.55+.32*fxNoise(seed,Math.cos(spin)*4+5,Math.sin(spin)*4+5);
   const plume=blade*(1-smooth(extent*.45,extent,r));
   const corona=Math.exp(-Math.pow((r-.47+.06*Math.sin(spin*3))/ .087,2));
   alpha=clamp(.78*(1-smooth(.08,.56,r))+.83*plume*r+.32*corona*n,0,1);
   light=clamp(1.02-r*.55+.17*blade,0,1);
  }else if(kind==='spiral'){
   const arms=3+variant,angle=arms*a-r*11+variant*1.3;
   const ridge=Math.pow(.5+.5*Math.cos(angle+.7*(n-.5)),7);
   const edge=Math.pow(.5+.5*Math.cos(angle-.62),3);
   const env=smooth(.07,.22,r)*(1-smooth(.68,.98,r));
   alpha=(.90*ridge+.22*edge)*(env)*(.67+.33*n);
   light=.60+.40*ridge;
  }else if(kind==='shock'||kind==='sigil'){
   const gear=kind==='sigil',tooth=gear?8+variant*2:11+variant;
   const shell=.63+.055*Math.sin(a*(gear?3:5)+variant)+.025*(n-.5);
   const d=Math.abs(r-shell),rays=Math.pow(.5+.5*Math.cos(a*tooth+variant),10);
   const outer=Math.exp(-d*d/.00085),halo=Math.exp(-d*d/.008);
   const inner=Math.exp(-Math.pow((r-shell*.78)/.018,2));
   const fragments=rays*smooth(.28,.44,r)*(1-smooth(.70,.94,r));
   alpha=clamp(.86*outer+.25*halo+.68*inner*(gear?.9:.55)+.62*fragments,0,1);
   light=clamp(.77+.40*outer+.22*fragments,0,1);
  }else if(kind==='eruption'){
   // Multi-tongue incandescent column with curling red fringes and
   // bright filament channels. Rounded hot base; never a rectangle.
   const drift=.20*h*Math.sin(h*7+variant),span=.77*(1-h)**.58+.035;
   const d=Math.abs(u-drift)/span,base=smooth(.035+.15*Math.abs(u),.21+.15*Math.abs(u),h);
   const tongues=.5+.5*Math.sin(u*26+Math.sin(h*12+variant)*2.2+variant);
   const taper=1-smooth(.69+.19*tongues,1,h),skin=(1-smooth(.70,1.18,d))*base*taper;
   const core=Math.pow(tongues,8)*(1-smooth(.19,.72,d))*(1-smooth(.44,.86,h))*base;
   alpha=skin*(.49+.51*n)+.62*core;
   light=clamp(.21+.53*(1-h)+.56*core+.24*(1-d),0,1);
  }else if(kind==='splash'){
   const angle=a+variant*.31,jet=Math.pow(.5+.5*Math.cos(angle*(9+variant*2)+Math.sin(3*angle)),10);
   const wave=.56+.08*Math.cos(3*angle)+.06*n,d=Math.abs(r-wave);
   const splash=Math.max(0,Math.sin(angle+.7))*.30+.70;
   const droplet=jet*smooth(.39,.58,r)*(1-smooth(.80,.98,r));
   alpha=clamp((.78*Math.exp(-d*d/.0025)+.30*Math.exp(-d*d/.025)+.72*droplet)*splash,0,1);
   light=clamp(.69+.40*Math.exp(-d*d/.002)+.26*jet,0,1);
  }else if(kind==='fracture'){
   const ridge=Math.pow(.5+.5*Math.cos(a*(8+variant)+.55*Math.sin(r*18+variant)),18);
   const length=.62+.26*Math.sin(a*3+variant)**2;
   const crack=ridge*smooth(.09,.24,r)*(1-smooth(length-.17,length,r));
   const particles=Math.pow(Math.max(0,n-.35)*1.54,4)*smooth(.27,.58,r)*(1-smooth(.77,.98,r));
   alpha=clamp(crack*.85+particles*.69,0,1);
   light=.54+.46*crack;
  }else if(kind==='beam'){
   // Swept spear of light, two tapering side streams and granular trail.
   const taper=.11+.25*(1-u)*.5,w=Math.abs(v)/Math.max(.07,taper);
   const tip=smooth(-.97,-.69,u)*(1-smooth(.61,1,u));
   const core=Math.exp(-w*w/.13),halo=Math.exp(-w*w/1.3);
   const side=Math.exp(-Math.pow((Math.abs(v)-taper*(.68+.20*Math.sin(u*9+variant)))/.046,2));
   alpha=clamp((.93*core+.51*halo*(.51+.49*n)+.51*side)*tip,0,1);
   light=clamp(.74+.35*core+.18*side,0,1);
  }else{
   // Luminous spherical core plus ragged halo. Layered falloff reads
   // volumetric when projected alongside the moving flame/water masks.
   alpha=(1-smooth(.22,.98,r+(n-.5)*.2))*(.58+.42*n);
   light=clamp(1-r*.93+(n-.5)*.25,0,1);
  }
  const q=(i+j*N)*4,m=smooth(.12,.65,light),k=smooth(.58,1,light);
  for(let ch=0;ch<3;ch++)data[q+ch]=Math.round(lerp(lerp(dark[ch],mid[ch],m),hot[ch],k));
  data[q+3]=Math.round(clamp(alpha,0,1)*255*smooth(0,.07,1-Math.max(Math.abs(u),Math.abs(v))));
 }
 cx.putImageData(img,0,0);spellAtlas.set(key,c);return c;
}
const paletteFor=(row,letter)=>{
 const tag=(row.profile??'')+' '+(row.name??'');
 if(row.signature==='light'||row.color==='#fff3c8'||/Radiant Focus|Light Orb|Glimmer|Lantern|Beacon/.test(tag))return 'light';
 if(/lightning|thunder|static|storm|entropy|arcing|volt/i.test(tag)&&! /blizzard|sand|gravity|monsoon/i.test(tag))return 'storm';
 if(/ice|frost|hail|blizzard|freez|chronal monsoon/i.test(tag))return 'ice';
 if(/steam|thermal|scald|boiling|crucible cloud/i.test(tag))return 'steam';
 if(/magmatic|meteor|asteroid|bolide|magma|lava|volcan/i.test(tag))return letter==='E'?'dust':'magma';
 if(/vital|verdant|healing|life link|renew|restor|wellspring/i.test(tag))return 'vital';
 if(/smoke|shadow|darkness|death|ash veil/i.test(tag))return 'smoke';
 return ({A:'air',E:'dust',F:'fire',W:'water',M:'arcane'})[letter]??'light';
};
const kindFor=(letter,palette)=>palette==='storm'?'bolt':palette==='smoke'||palette==='steam'?'cloud':palette==='ice'?'shard':letter==='F'?'flame':letter==='A'?'ribbon':letter==='E'?'cloud':letter==='W'?'streak':'orb';
// Exposed only for presentation and tests; never reflects or alters damage.
export function cinematicSpellStyle(row){
 const style=styleOf(row),letters=(row.letters??[]).filter(e=>primary[e]);
 const mix=letters.length?Array.from(new Set(letters)):[style];
 const seconds=Math.max(0,row.seconds??0),apex=clamp((seconds-20)/79,0,1);
 const tier=clamp(row.tier??1,1,5);
 return {style,mix,palette:paletteFor(row,style),power:.68+.15*tier+1.45*apex,apex};
}
// A cast gets a stable choreography. The synchronized cast identifier
// changes on every release; no random state, texture generation or
// frame-dependent reseeding is needed.
export function cinematicCastPattern(row){
 const key=String(row.castId??row.id??(row.mode+':'+row.x+':'+row.y))+':'+String(row.name??'');
 const seed=salt(key);
 return {seed,turn:rand(seed,1,20)>.5?1:-1,phase:TAU*rand(seed,2,20),
  lobes:5+Math.floor(rand(seed,3,20)*5),stretch:.78+.47*rand(seed,4,20),
  scatter:.72+.28*rand(seed,5,20),pulse:.40+.48*rand(seed,6,20)};
}
// Rendering-only channel atmosphere derived from the actual paid channel
// seconds; the row disappears as soon as the authoritative channel ends.
// It can never start a damage, soil, water or weather simulation job.
export function elementalChannelAtmosphere(eff,actor){
 if(!eff||eff.light||!validPoint(eff.origin)||!validPoint(eff.dir)||!actor||actor.hp<=0||actor.dead||actor.offline||actor.ghost||actor.soulForm||actor.rescue)return null;
 const seconds=num(eff.seconds,0,0,99),letters=[...new Set((eff.elements??[]).filter(e=>primary[e]))].slice(0,4);
 if(seconds<=5||!letters.length)return null;
 const strength=.46*smooth(5,20,seconds)+.54*smooth(20,99,seconds);
 if(strength<=.001)return null;
 const inside=eff.origin.inside??actor.inside??null,radius=Math.min(inside?1.7:8.25,.85+7.4*strength);
 const sources=Object.fromEntries(letters.map(e=>{
  const s=eff.sources?.[e]??(Array.isArray(eff.sources)?eff.sources.filter(q=>q?.element===e):null);
  return [e,(Array.isArray(s)?s:Array.isArray(s?.points)?s.points:[s]).filter(validPoint).slice(0,3)];
 }));
 const castId='channel-weather:'+actor.id+':'+(eff.id??0);
 return {...eff.origin,id:castId,castId,ownerId:actor.id,mode:'channelAtmosphere',x:eff.origin.x,y:eff.origin.y,
  inside,houseHeight:eff.origin.houseHeight??actor.houseHeight??0,name:eff.name,letters,seconds,radius,strength,
  wind:letters.includes('A')||letters.includes('F')?strength*(letters.includes('A')?1:.34):0,
  shade:inside?0:Math.min(.52,strength*(letters.includes('A')?.52:letters.includes('F')?.36:letters.includes('W')?.31:.13)),
  angle:Math.atan2(eff.dir.y,eff.dir.x),sources};
}
// Sample only actual nearby visible plants. Bound and rotate the coarse
// sample, rather than scanning the world or adding ambient NPC tasks.
const channelPlantCache=new WeakMap();
export function channelAtmospherePlants(s,row,accept,now,low=false){
 if(!row||row.inside||row.wind<.15)return [];
 let bank=channelPlantCache.get(s);if(!bank){bank=new Map();channelPlantCache.set(s,bank);}
 const stamp=Math.floor(now*2.0)+':'+Math.floor(row.x)+':'+Math.floor(row.y)+':'+Math.round(row.radius)+':'+(s.mapRevision??0);
 let entry=bank.get(row.id);
 if(entry?.stamp!==stamp){
  const points=[],visited=new Set(),seed=salt(row.id),count=low?14:26;
  for(let i=0;i<count;i++){
   const t=(i+.45)/count,d=row.radius*Math.sqrt(t),a=i*2.399963+rand(seed,1,3)*TAU;
   const x=Math.floor(row.x+Math.cos(a)*d),y=Math.floor(row.y+Math.sin(a)*d),key=x+','+y;
   if(visited.has(key)||!accept(x+.5,y+.5,row))continue;visited.add(key);
   for(const n of resourceNodesAt(s,x,y,false)){
    if(!['tree','bush','grass','sapling'].includes(n.kind))continue;
    const px=n.x??x+.5,py=n.y??y+.5;if(Math.hypot(px-row.x,py-row.y)>row.radius)continue;
    points.push({x:px,y:py,kind:n.kind});if(points.length>=(low?9:18))break;
   }
   if(points.length>=(low?9:18))break;
  }
  if(bank.size>=8&&!bank.has(row.id))bank.delete(bank.keys().next().value);
  entry={stamp,points};bank.set(row.id,entry);
 }
 return entry.points.filter(q=>accept(q.x,q.y,row));
}
export function strongestChannelAtmosphere(rows,eye){
 let best=null,rank=0;
 for(const row of rows){const d=Math.hypot(row.x-eye.x,row.y-eye.y),r=(row.wind+row.shade)*Math.max(0,1-d/(row.radius+8));
  if(r>rank){best=row;rank=r;}}
 return best;
}
export function visibleChannelAtmospheres(s,eye,units,visual,accept,pointAccept,now,low=false){
 const list=[];
 for(const raw of Object.values(s.players??{})){
  if(!raw.elementalVisual&&!raw.elementalChannel||raw.hp<=0||raw.dead||raw.offline||raw.ghost||raw.soulForm||raw.rescue)continue;
  const pose=units?.get(raw.id),actor=pose?{...raw,...pose}:raw,remote=raw.elementalVisual;
  if((actor.inside??null)!==(eye.inside??null)||actor.inside&&Math.round(actor.houseHeight??0)!==Math.round(eye.houseHeight??0)||!accept(actor))continue;
  if(dist(actor,eye)>24)continue;
  const eff=remote&&pose?{...remote,origin:{...remote.origin,x:pose.x,y:pose.y}}:remote??visual(s,actor);
  const row=elementalChannelAtmosphere(eff,actor);if(row)list.push(row);
 }
 const rows=list.sort((a,b)=>dist(a,eye)-dist(b,eye)||b.strength-a.strength).slice(0,low?2:3);
 for(const row of rows)row.plants=channelAtmospherePlants(s,row,pointAccept,now,low);
 return rows;
}
export function elementalChannelRows(eff,actor){
 if(!eff||eff.light||!validPoint(eff.origin)||!validPoint(eff.dir))return [];
 const elements=[...new Set((eff.elements??[]).filter(e=>Object.hasOwn(primary,e)))].slice(0,3);
 const focus=eff.focus==='staff'?{distance:.73,height:1.00}:eff.focus==='wand'?{distance:.76,height:.92}:
  eff.focus==='grimoire'?{distance:.54,height:.88}:{distance:.55,height:.91};
 const x=eff.origin.x+focus.distance*eff.dir.x,y=eff.origin.y+focus.distance*eff.dir.y;
 return elements.map((element,i)=>{
  const source=eff.sources?.[element]??(Array.isArray(eff.sources)?eff.sources.filter(o=>o?.element===element):null);
  const sources=(Array.isArray(source)?source:Array.isArray(source?.points)?source.points:[source]).filter(validPoint).slice(0,3);
  return {...eff.origin,id:'channel:'+actor.id+':'+element,ownerId:actor.id,element,mode:'elementGather',x,y,ox:eff.origin.x,oy:eff.origin.y,
   color:primary[element],radius:Math.min(element==='E'?1.46:.66,.25+Math.max(0,eff.seconds??0)*.012),height:focus.height,
   source:sources[0]??null,sources,tier:eff.tier,mana:eff.mana,seconds:eff.seconds,castId:actor.id+':'+eff.id,letterIndex:i,opacity:eff.defensive?.93:.82};
 });
}
export function elementalAmbientAirRow(actor){
 return actor&&validPoint(actor)&&!actor.inside&&!actor.ghost&&!actor.soulForm&&!actor.dead&&!actor.rescue&&actor.hp>0?
  {id:'ambient-air',mode:'ambientAir',x:actor.x,y:actor.y,color:primary.A,element:'A',radius:4.4}:null;
}
function ambientRows(row,clock,count,visit){
 const x=row.ox??row.x,y=row.oy??row.y,bx=Math.floor(x/3),by=Math.floor(y/3);
 for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
  const q=bx+u,r=by+v,seed=Math.imul(q,139801)^Math.imul(r,918377);
  for(let i=0;i<count;i++){
   const drift=clock*.84+rand(seed,i,0)*TAU;
   const px=q*3+rand(seed,i,1)*3+Math.sin(drift)*.43;
   const py=r*3+rand(seed,i,2)*3+Math.cos(drift*.83)*.39;
   const h=.28+rand(seed,i,3)*1.65+Math.sin(drift*.52)*.19,d=Math.hypot(px-x,py-y);
   if(d<=4.4)visit(px,py,h,seed,i,Math.min(1,(4.4-d)*.85),drift);
  }
 }
}
// Large stone particles use faceted bodies and grounding shadows, not a flat
// colored stamp. They follow the authoritative wave and never drive collision.
function detachedRock(ctx,project,meta,x,y,lift,size,heading,tilt,ink,inkSeed,opacity){
 const floor=project(x,y,.02,{...meta,z:null}),center=project(x,y,lift,meta);
 if(!floor||!center||floor.behind||center.behind||!Number.isFinite(floor.x+floor.y+center.x+center.y))return;
 const px=num(center.pixelScale??floor.pixelScale,12,2,130);
 if(px<6)return;
 ctx.globalAlpha=.23*opacity;ctx.fillStyle='#33271e';
 ctx.beginPath();ctx.ellipse(floor.x,floor.y,size*px*.75,Math.max(1,size*px*.31),0,0,TAU);ctx.fill();
 const cos=Math.cos(heading),sin=Math.sin(heading),roll=Math.cos(tilt),tumble=Math.sin(tilt);
 const coords=(u,v,h)=>{
  const dz=h*roll-u*tumble;
  return project(x+cos*(u*roll+h*tumble)-sin*v,y+sin*(u*roll+h*tumble)+cos*v,Math.max(.035,lift+dz),Number.isFinite(meta.z)?{...meta,z:meta.z+dz}:meta);
 };
 const base=[],crown=[];
 for(let i=0;i<8;i++){
  const a=(i+.08)*TAU/8,r=size*(.72+.41*rand(inkSeed,i,3)),u=Math.cos(a)*r,v=Math.sin(a)*r;
  base.push(coords(u,v,-size*.37));
  crown.push(coords(u*(.62+.2*rand(inkSeed,i,7))-size*.13,v*.75,size*(.40+.31*rand(inkSeed,i,0))));
 }
 if([...base,...crown].some(q=>!q||q.behind||!Number.isFinite(q.x+q.y)))return;
 const sides=base.map((q,i)=>[q,base[(i+1)%8],crown[(i+1)%8],crown[i],i])
  .sort((a,b)=>(a[0].y+a[1].y)-(b[0].y+b[1].y));
 const polygon=(p,fill)=>{
  ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);
  for(let i=1;i<p.length;i++)ctx.lineTo(p[i].x,p[i].y);
  ctx.closePath();ctx.fill();
 };
 ctx.globalAlpha=.96*opacity;
 const shades=ink==='boulder'?['#51483e','#756452','#655448']:['#53483b','#8c7660','#6b594b'];
 for(const [a,b,c,d,i] of sides)polygon([a,b,c,d],shades[i%shades.length]);
 polygon(crown,ink==='boulder'?'#a4947a':'#b5a081');
 const top=coords(-size*.12,size*.06,size*.62);
 if(top&&!top.behind){
  polygon([crown[0],crown[1],crown[2],top],ink==='boulder'?'#c4b08f':'#cfb89a');
  polygon([crown[3],crown[4],crown[5],top],'#968267');
  polygon([crown[6],crown[7],crown[0],top],'#ab997d');
  if(px*size>8){
   ctx.globalAlpha=.42*opacity;ctx.strokeStyle='#45372b';ctx.lineWidth=Math.min(1.8,Math.max(.65,px*size*.035));
   ctx.beginPath();ctx.moveTo(crown[2].x,crown[2].y);ctx.lineTo(top.x,top.y);ctx.lineTo(crown[5].x,crown[5].y);ctx.lineTo(base[5].x,base[5].y);ctx.stroke();
  }
 }
}
// Paid-time progression: the orbiting dust accretes into a persistent
// angular core, with increasingly large satellite slabs and a pillar.
export function earthCastForm(seconds,tier=1){
 const t=clamp(seconds??0,0,200),stage=t<2?0:t<5?1:t<10?2:t<20?3:4;
 const start=[0,2,5,10,20][stage],end=[2,5,10,20,99][stage],f=clamp((t-start)/(end-start),0,1);
 return {stage,size:stage===0?0:[0,.085,.19,.38,.64][stage]+[0,.08,.15,.24,.84][stage]*f,
  lift:[.86,.96,1.10,1.35,1.62][stage]+(stage===4?1.9*f:0),pieces:stage<3?1:stage===3?3:5+Math.floor(3*f),pillar:stage===4?1.2+2.7*f:0};
}
export function elementalCastForm(element,seconds,tier=1){
 const earth=earthCastForm(seconds,tier),t=clamp(seconds??0,0,99),apex=clamp((t-20)/79,0,1);
 const stage=earth.stage,base=[.18,.28,.49,.76,1.07][stage],r=base+.008*t+.48*apex;
 return {...earth,radius:r,height:element==='F'?.65+r*1.65:element==='A'?.4+r*1.30:.48+r*.82,
  palette:element==='A'?'air':element==='F'?'fire':'water',apex};
}
export function drawElementalEffects(ctx,rows,project,time,{filter=null,pointVisible=null,sourceVisible=null,clockScale=.3,motionTime=null,low=false,pixelCap=null}={}){
 if(!Array.isArray(rows)||!rows.length)return;
 const clock=Number.isFinite(motionTime)?motionTime:time/clockScale;
 let budget=low?130:350,attempts=low?315:860,billboardBudget=low?48:144,billboardPixels=low?95000:280000;
 const width=pixelCap?.w??Infinity,height=pixelCap?.h??Infinity;
 ctx.save();ctx.lineCap='round';
 try{
 const solid=row=>row?.mode==='worldDebris'&&['earthChunk','boulder'].includes(row.debrisKind)||row?.mode==='elementGather'&&row.element==='E';
 const ordered=rows.slice(0,140);
 for(const row of [...ordered.filter(solid),...ordered.filter(q=>!solid(q))]){
  if(!row||!validPoint(row)||budget<=0||attempts<=0||filter&&!filter(row))continue;
  const mode=row.mode,burst=Number.isFinite(row.at),age=burst?Math.max(0,(time-row.at)/clockScale):Math.max(0,row.age??0);
  const life=num(row.lifetime,burst?.33:1.8,.04,32);
  if(burst&&age>life)continue;
  const progress=clamp(age/life,0,1);
  // Visual emphasis spends the existing budget, not additional simulation work.
  const intensity=row.tier!=null||Number.isFinite(row.mana)?
   .78+.36*clamp((row.tier??1)/5,0,1)+.43*(1-Math.exp(-Math.max(0,row.mana??0)/32)):1;
  const fade=(burst?Math.pow(1-progress,.72):.88)*clamp(row.opacity??1,0,1)*Math.sqrt(intensity);
  const style=styleOf(row),ink=row.color??primary[style]??'#e2d7ff';
  const major=(row.seconds??0)>=20,pattern=major?cinematicCastPattern(row):null;
  const seed=major?pattern.seed:salt(row.id??mode+':'+row.x+':'+row.y),radius=num(row.radius,.36,.03,8);
  const canSee=(x,y)=>!pointVisible||pointVisible(x,y,row);
  const art=cinematicSpellStyle(row);
  const meta={...row,z:null};
  let rowBillboards=major?(low?7:15):(low?5:12);
  // A major effect has a larger local footprint, but it cannot exhaust
  // the whole frame's coverage and leave other casts invisible.
  let rowPixels=major?(low?42000:122000):Infinity;
  const layer=(kind,palette,x,y,h,sizeX,sizeY,opacity,index,spin=0,add=false)=>{
   if(billboardBudget<=0||rowBillboards<=0||attempts--<=0||opacity<.035||!canSee(x,y))return;
   if(Number.isFinite(row.z)&&['projectile','airLift'].includes(mode))meta.z=row.z+h;
   else meta.z=null;
   const q=project(x,y,h,meta);
   if(!q||q.behind||!Number.isFinite(q.x+q.y)||q.x<-55||q.y<-55||q.x>width+55||q.y>height+55)return;
   const scale=num(q.pixelScale,12,2,130),cap=major?(low?156:306):(low?86:160);
   let w=Math.min(cap,sizeX*scale),hpx=Math.min(cap,sizeY*scale);
   const available=Math.min(rowPixels,billboardPixels);
   const layerLimit=mode==='channelAtmosphere'?Math.min(available,index===29?(low?7000:14000):kind==='cloud'?(low?2800:5500):(low?3200:5100)):
    major?Math.min(available,low?13500:31500):available;
   if(major&&w*hpx>layerLimit&&layerLimit>0){const fit=Math.sqrt(layerLimit/(w*hpx));if(fit<.45)return;w*=fit;hpx*=fit;}
   if(w<2.4||hpx<2.4||w*hpx>billboardPixels+1e-5||w*hpx>rowPixels+1e-5)return;
   const variant=(seed+index+(major?0:kind==='flame'?Math.floor(clock*6+index*.63):kind==='cloud'?Math.floor(clock*.8):0))>>>0;
   const sprite=cinematicBillboard(kind,palette,variant);if(!sprite)return;
   --billboardBudget;--rowBillboards;billboardPixels-=w*hpx;rowPixels-=w*hpx;
   ctx.globalAlpha=clamp(opacity*fade,0,.94);
   const rotate=(major||kind==='streak'||kind==='ribbon'||kind==='shard')&&Math.abs(spin)>.12;
   if(rotate||add){ctx.save();if(add)ctx.globalCompositeOperation='lighter';ctx.translate(q.x,q.y);if(rotate)ctx.rotate(spin);ctx.drawImage(sprite,-w*.5,-hpx*.5,w,hpx);ctx.restore();}
   else ctx.drawImage(sprite,q.x-w*.5,q.y-hpx*.5,w,hpx);
  };
  const majorLayers=(x,y,tx,ty,heading)=>{
   if(!major||['ambientAir','earthSeam','worldDebris','worldTopple','worldFlame','telegraph'].includes(mode)||row.signature==='mediaBurn'||row.signature==='fizzle'||row.veilKind==='ichor')return false;
   const a=art.apex,stretch=pattern.stretch,turn=pattern.turn,spin=pattern.phase+turn*clock*pattern.pulse;
   const pulse=.86+.14*Math.sin(clock*TAU*.65+pattern.phase),swell=burst?(.4+.6*(1-(1-progress)**2)):1;
   const rr=Math.min(8,radius),power=1.8+a*2.3;
   const base=Math.max(.48,Math.min(3.2,rr*.58))*power*stretch;
   const vx=Math.cos(heading),vy=Math.sin(heading),span=Math.hypot(tx-x,ty-y);
   const mix=art.mix,pal=i=>paletteFor(row,mix[i%mix.length]);
   const hotIndex=mix.findIndex((letter,i)=>pal(i)==='magma'||pal(i)==='fire');
   const main=hotIndex>=0?pal(hotIndex):pal(0),kind=i=>{const p=pal(i);
    return p==='storm'?'bolt':p==='ice'?'shard':p==='magma'||p==='fire'?'eruption':
     p==='air'?'spiral':p==='water'?'splash':p==='dust'?'fracture':p==='steam'||p==='smoke'?'cloud':'sigil';};
   const add=(k,p,ox,oy,h,w,z,alpha,i,angle=0)=>layer(k,p,ox,oy,h,w,z,alpha,i,angle,true);
   if(mode==='elementGather'||mode==='orb'){
    const z=num(row.height,.88,.1,2.4),b=Math.min(1.32,base*.78),orbit=Math.min(.73,radius)*pattern.scatter;
    add('nova',main,x,y,z,b*1.52*pulse,b*1.52*pulse,.70,1,spin);
    add('spiral',main,x,y,z,b*1.88,b*1.88,.76,2,-spin);
    add('orb',main,x,y,z,b*.72,b*.72,.85,3);
    for(let i=0,n=low?3:5;i<n;i++){
     const t=spin*2+i*TAU/n,ox=x+Math.cos(t)*orbit,oy=y+Math.sin(t)*orbit;
     add(kind(i),pal(i),ox,oy,z+.30*Math.sin(t),b*.85,b*1.05,.69,i+6,t);
    }
    return true;
   }
   if(mode==='projectile'||mode==='chain'||mode==='orbit'){
    const z=Number.isFinite(row.z)&&mode==='projectile'?0:.46;
    const p=canSee(x,y)?project(x,y,z,meta):null,q=canSee(tx,ty)?project(tx,ty,z,meta):null;
    const angle=p&&q&&Math.hypot(p.x-q.x,p.y-q.y)>1?Math.atan2(p.y-q.y,p.x-q.x):0,b=Math.max(.68,base*.72);
    add('nova',main,x,y,z,b*2.1,b*2.1,.80,0,spin);
    add(kind(0),main,x,y,z,b*1.45,b*1.75,.94,1,angle);
    // A single luminous high-density mask covers the actual projected
    // trail; subsidiary streamers remain within the sampled travel.
    const n=low?4:8;
    for(let i=0;i<n;i++){
     const u=(i+.35)/n,dx=lerp(x,tx,u),dy=lerp(y,ty,u);
     const bend=Math.sin(u*Math.PI)*.23*pattern.turn;
     add(i%3===0?kind(i):'beam',pal(i),dx-vy*bend,dy+vx*bend,z+.13*Math.sin(spin+u*4),
      b*(2.55+u*.85),b*(i%3===0?1.25:.76),.86*(1-u*.58),i+3,angle);
    }
    return true;
   }
   if(['elementalWard','waterWall','airWall'].includes(mode)){
    const extent=row.all?TAU:Math.PI,start=heading-extent/2,n=low?4:9;
    // Projected local shield, no whole-screen overlay. Points are on
    // the same real ward arc, with rotating etched sigils.
    if(row.all){
     add('sigil',main,x,y,.07,rr*2.8,rr*1.44,.77,0);
     add('shock',main,x,y,.63,rr*2.25,rr*1.55,.78,1);
    }
    for(let i=0;i<n;i++){
     const t=start+extent*(i+.5)/n,dx=x+Math.cos(t)*rr,dy=y+Math.sin(t)*rr;
     add(kind(i),pal(i),dx,dy,.66+.20*Math.sin(spin+t*3),Math.min(2.1,base*.65),1.7+a*.9,.77,i+4,Math.sin(t)*.36);
    }
    return true;
   }
   if(['cone','line','wave','waveRelease','projectileRelease','materialRelease'].includes(mode)){
    const wave=mode==='wave'&&!burst,wide=Math.min(5.0,num(row.width??row.radius,.4,.05,7)),n=low?5:10;
    const reach=Math.min(9,span),back=wave?Math.min(row.travel??0,1.1):0;
    // Curved leading wall whose lobes follow the delivery heading.
    // Asymmetry, motion, size and profile are chosen once per cast.
    const crest=Math.min(3.65,Math.max(.68,base*.80));
    const front=wave?0:reach*(burst?Math.max(.12,progress*.9):.68);
    // Opaque-ish colored material underneath the luminous fringes keeps
    // earth, water and fire recognizable instead of bleaching to white.
    if(['dust','water','ice','fire','magma'].includes(main))
     layer(main==='fire'||main==='magma'?'eruption':'cloud',main,x+vx*front,y+vy*front,
      .34,crest*2.15,crest*1.65,.84,0);
    else add('nova',main,x+vx*front,y+vy*front,.40,crest*1.55,crest*1.35,.59,0,spin);
    for(let i=0;i<n;i++){
     const u=(i+.5)/n,z=(u*2-1),angle=mode==='cone'?heading+z*(row.arc??1)*.5:heading;
     const bow=z*z*(.28+.62*pattern.scatter),travel=wave?-Math.min(back,bow):reach*(burst?progress:u);
     const lateral=mode==='cone'?0:z*wide*.89;
     const ox=x+Math.cos(angle)*travel-vy*lateral,oy=y+Math.sin(angle)*travel+vx*lateral;
     const p=pal(i),k=kind(i),h=.27+(1.12+a*.70)*(1-Math.abs(z))+.32*Math.sin(spin+i)**2;
     layer(k,p,ox,oy,h,crest*(1.32+.19*Math.sin(spin+i)),crest*(k==='eruption'?1.86:k==='bolt'?2.1:1.26),
      .90,i+2,k==='spiral'?spin:Math.sin(z)*.60,k!=='eruption'&&k!=='shard'&&(i%3===0||p==='air'));
    }
    return true;
   }
   if(row.veilKind){
    const p=row.veilKind==='steam'?'steam':row.veilKind==='vacuum'?'air':row.veilKind==='spiritFog'?'arcane':'smoke';
    const n=low?5:11;
    for(let i=0;i<n;i++){
     const t=pattern.phase+i*2.39996+spin*.13,d=rr*Math.sqrt((i+.5)/n)*.86;
     layer('cloud',p,x+Math.cos(t)*d,y+Math.sin(t)*d,.70+.75*Math.sin(spin+i)**2,
      Math.min(6,base*1.12),Math.min(4,base*.82),.74,i);
    }
    if(p!=='smoke')add('spiral',p,x,y,.48,Math.min(8,rr*2.5),Math.min(5,rr*1.45),.53,0,spin);
    return true;
   }
   // Released sigils, eruptions, impacts and storm fields: an expanding
   // double shockfront, a local radiant core and seeded tall accents.
   // Brightness breathes smoothly; there are no full-screen flashes.
   const field=mode==='field'&&!burst,rad=rr*(.40+.57*swell),scale=Math.max(.78,Math.min(5.4,base*.90));
   const orientation=mode==='castSignature'&&!row.radial?heading:pattern.phase;
   const centerX=mode==='castSignature'&&!row.radial?x+Math.cos(orientation)*.65:x;
   const centerY=mode==='castSignature'&&!row.radial?y+Math.sin(orientation)*.65:y;
   const primaryKind=hotIndex>=0?'eruption':kind(0);
   if(main==='storm'){
    // Tall uneven forks grounded across the actual storm field. Only
    // subtle low-frequency opacity breathing, never repeated flashes.
    const n=low?4:8;
    for(let i=0;i<n;i++){
     const t=orientation+TAU*i/n+spin*.11,d=rad*(.24+.66*rand(seed,i,23));
     const ox=centerX+Math.cos(t)*d,oy=centerY+Math.sin(t)*d,h=(i%3===0?1.5:.9)+a*.65;
     add('bolt',main,ox,oy,h,Math.min(1.45,scale*.70),Math.min(4.7,scale*(i%3===0?1.9:1.23)),.92,i+9);
     if(i%3===0)add('nova',main,ox,oy,.18,scale*.57,scale*.57,.67,i+16,t);
    }
    add('shock',main,centerX,centerY,.08,Math.max(1.,rad*2.35),Math.max(.5,rad*1.05),.52,0);
    return true;
   }
   const rise=burst?progress*(.38+a*.82):.27*Math.sin(spin);
   layer(primaryKind,main,centerX,centerY,.76+a*.72+rise,scale*(.92+.25*swell),
    scale*(primaryKind==='eruption'?1.92:primaryKind==='bolt'?1.62:1.14),.94,3,primaryKind==='spiral'?spin:0);
   // A broad, translucent expanding atmospheric fringe at the actual
   // impact footprint. Its faint outer edge is visual only.
   const outer=rr*(.77+.50*swell)*(1+a*.36);
   add('shock',main,centerX,centerY,.07,Math.max(1.0,outer*2.20),Math.max(.5,outer*1.10),.76,0);
   const n=low?3:pattern.lobes;
   for(let i=0;i<n;i++){
    const t=orientation+TAU*i/n+spin*.24,rate=.53+.42*rand(seed,i,19),d=rad*rate;
    const k=kind(i),p=pal(i),raise=.35+(.55+a*.78)*Math.sin(spin+t*3)**2;
    const ox=centerX+Math.cos(t)*d,oy=centerY+Math.sin(t)*d;
    layer(k,p,ox,oy,raise,scale*(.61+.30*rand(seed,i,17)),scale*(k==='eruption'||k==='bolt'?1.45:.80),.88,i+5,
     k==='spiral'||k==='fracture'?t+spin:Math.sin(t)*.25,k!=='eruption'&&k!=='shard'&&i%3===0);
   }
   // Small additive highlights over the colored pillars, not a bright
   // generic disc that hides the elemental material underneath.
   add('nova',main,centerX,centerY,.50+(.7*a),scale*.94,scale*.94,.67*pulse,2,spin);
   if(a>.38||field)add('sigil',pal(1),centerX,centerY,.18,Math.max(.9,rad*2.15),Math.max(.5,rad*1.10),.49,1);
   return true;
  };
  // Each delivery has a distinct silhouette. Hybrid spells use alternating
  // constituents rather than just averaging their colors. Never introduce
  // particles past the real visibility checks or expand damage radius.
  const layers=(x,y,tx,ty,heading)=>{
   if(['ambientAir','earthSeam','worldDebris','worldTopple','telegraph'].includes(mode)||row.signature==='mediaBurn'||row.signature==='fizzle')return;
   if(majorLayers(x,y,tx,ty,heading))return;
   const power=art.power,base=Math.min(1.8,Math.max(.28,radius*.60))*Math.sqrt(power);
   const mix=art.mix,pal=i=>paletteFor(row,mix[i%mix.length]),kind=i=>kindFor(mix[i%mix.length],pal(i));
   const vx=Math.cos(heading),vy=Math.sin(heading),span=Math.hypot(tx-x,ty-y),r=Math.min(radius,4);
   const phase=clock*1.8+(seed>>>0)*.001;
   if(mode==='worldFlame'){
    const heat=num(row.heat,1,.2,6),height=.62+heat*.20,wide=.56+radius*.85;
    const n=low?3:6;
    for(let i=0;i<n;i++){
     const a=i*TAU/n+phase*.42,f=cycle(clock*(.46+heat*.10)+i/n),off=radius*(.18+.52*rand(seed,i,12));
     layer('flame','fire',x+Math.cos(a)*off,y+Math.sin(a)*off,height*.47+f*.29,
      wide*(.66+.34*f),height*(1.1+.36*f),.80-.27*f,i,Math.sin(a)*.115);
    }
    // Soft black smoke and bright core anchor show depth without a flat decal.
    layer('orb','fire',x,y,.17,wide*.80,height*.56,.85,0);
    if(!low)layer('cloud','smoke',x+.10,y,.9+height*.55,wide*1.7,wide*1.28,.42,2);
    return;
   }
   if(row.veilKind){
    const p=row.veilKind==='steam'?'steam':row.veilKind==='vacuum'?'air':row.veilKind==='spiritFog'?'arcane':row.veilKind==='ichor'?'vital':'smoke';
    if(row.veilKind==='ichor')return;
    const n=low?4:10;
    for(let i=0;i<n;i++){
     const a=i*2.39996+phase*.18,d=r*Math.sqrt((i+.5)/n)*.85,h=cycle(clock*.37+i/n);
     layer('cloud',p,x+Math.cos(a)*d,y+Math.sin(a)*d,.36+h*1.25,
      Math.min(2.55,.70+r*.58),Math.min(2.1,.70+r*.43),.47*(.60+.40*Math.sin(h*Math.PI)),i);
    }
    return;
   }
   if(mode==='elementGather'||mode==='orb'){
    const h=num(row.height,.85,.1,2.4),d=Math.min(radius,.76)*.63;
    layer('orb',pal(0),x,y,h,base*1.35,base*1.35,.77,0);
    for(let i=0,n=low?3:5;i<n;i++){
     const a=phase*2+i*TAU/n,dz=Math.sin(a)*d;
     layer(kind(i),pal(i),x+Math.cos(a)*d,y+Math.sin(a)*d,h+dz,base*.9,base*1.35,.7,i,a*.38);
    }
    return;
   }
   if(mode==='projectile'||mode==='chain'||mode==='orbit'){
    const n=low?4:8,main=pal(0),h=Number.isFinite(row.z)&&mode==='projectile'?0:.46;
    // Sample the actual projected flight direction for a tapered streak.
    const a=canSee(x,y)?project(x,y,h,meta):null,b=canSee(tx,ty)?project(tx,ty,h,meta):null;
    const angle=a&&b&&Math.hypot(a.x-b.x,a.y-b.y)>1?Math.atan2(b.y-a.y,b.x-a.x):0;
    const core=Math.max(.38,base*.93);
    layer(main==='storm'?'star':main==='ice'?'shard':'orb',main,x,y,h,core*1.8,core*1.8,.97,0);
    for(let i=0;i<n-1;i++){
     const u=(i+.3)/(n-1),fadeTail=1-.70*u;
     const px=lerp(x,tx,u),py=lerp(y,ty,u),side=.10*Math.sin(i*2.39996+phase*2)*u;
     const form=main==='storm'?(mode==='chain'?'bolt':'streak'):kind(i);
     layer(form,pal(i),px-vy*side,py+vx*side,h+side,core*(1.45+u*.6),core*(main==='fire'||main==='magma'?1.4:.67),fadeTail*.80,i,form==='streak'?angle:0);
    }
    return;
   }
   if(['elementalWard','waterWall','airWall'].includes(mode)){
    const extent=row.all?TAU:Math.PI,start=heading-extent/2,n=low?5:10;
    for(let i=0;i<n;i++){
     const a=start+extent*(i+.5)/n,rr=radius,h=.48+.18*Math.sin(phase+i*.7);
     layer(mode==='waterWall'?'streak':mode==='airWall'?'ribbon':'ring',pal(i),x+Math.cos(a)*rr,y+Math.sin(a)*rr,h,
      Math.min(1.05,.33+radius*.47),mode==='waterWall'?1.65:1.10,.65,i,mode==='waterWall'?Math.PI*.5:Math.sin(a)*.28);
    }
    return;
   }
   if(['cone','line','wave','waveRelease','projectileRelease','materialRelease'].includes(mode)){
    const wave=mode==='wave'&&!burst,n=low?4:10;
    const wide=num(row.width??row.radius,.4,.05,7);
    const reach=Math.min(7,span);
    for(let i=0;i<n;i++){
     const u=(i+.5)/n,side=(i%2?1:-1)*(i%5)/5;
     const a=mode==='cone'?heading+side*(row.arc??1)/2:heading;
     const travel=wave?-Math.min(row.travel??0,.55)*u:reach*(burst?progress:u);
     const offset=mode==='cone'?0:side*(wave?Math.min(wide,3.4):Math.min(wide,1.9))*.85;
     const ox=x+Math.cos(a)*travel-vy*offset,oy=y+Math.sin(a)*travel+vx*offset;
     const h=.14+.42*Math.sin(Math.PI*u)+.25*Math.sin(phase+i)**2;
     const p=pal(i),k=p==='storm'?'bolt':kind(i);
     layer(wave&&p==='water'?'ribbon':k,p,ox,oy,h,base*(.95+(wave?.5:.12)),base*(k==='flame'?2.0:k==='cloud'?1.2:wave?1.3:.95),.84,i,wave&&p==='water'?Math.PI*.5:Math.sin(phase*.5+i)*.28);
    }
    return;
   }
   // Bursts, novas, impact, ground fields, timed storms, and release halos.
   const field=mode==='field'&&!burst,disperse=field?cycle(clock*.24):Math.max(.18,progress);
   const n=low?4:9,tag=row.name??'';
   const electric=art.palette==='storm',vortex=/cyclone|vortex|maelstrom|whirlpool|storm eye|tempest/i.test(tag);
   if(!field||vortex){
    const p=art.apex>.12&&/magmatic|meteor|asteroid|bolide|magma|lava/i.test(tag+' '+row.profile)?'magma':pal(0);
    layer('ring',p,x,y,.08,Math.max(.5,r*2.0*disperse),Math.max(.22,r*.95*disperse),.88*(1-disperse*.37),1,field?phase*.18:0);
    if(art.apex>.24&&!field)layer('ring',p,x,y,.13,Math.max(.50,r*1.4*disperse),Math.max(.22,r*.67*disperse),.92*(1-disperse*.55),2);
   }
   if(burst||mode==='castSignature')layer('star',art.palette,x,y,.38,base*(2.1-progress),base*(2.1-progress),.97*(1-progress*.55),2);
   if(burst&&art.apex>.3&&progress<.64)layer('orb',art.palette,x,y,.45,base*(1.9-progress),base*(2.4-progress),.90*(1-progress),0);
   for(let i=0;i<n;i++){
    const a=i*2.39996+phase*(vortex?.76:.13),d=r*(.18+.72*disperse)*(i%3===0?.52:1),f=cycle(clock*.95+i/n);
    const k=electric?'bolt':field&&art.palette==='water'?'ribbon':kind(i);
    const tall=electric?(i%3===0?2.7:i%3===1?1.65:1.05):k==='flame'?1.9:k==='cloud'?1.13:1.2;
    const h=electric?(i%3===0?1.2:.72)+f*.75:.19+Math.sin(Math.PI*(field?f:progress))*.85;
    layer(k,pal(i),x+Math.cos(a)*d,y+Math.sin(a)*d,h,base*(electric?.75:1.25),base*tall,.78,i,vortex?a*.5:Math.sin(a)*.25);
   }
  };
  const emitter=(x,y,h,size,alpha,index,alternate=false,letter=style,paint=null)=>{
   if(budget<=0||attempts--<=0||alpha<.025||!canSee(x,y))return;
   if(Number.isFinite(row.z)&&['projectile','airLift'].includes(mode))meta.z=row.z+h;
   else meta.z=null;
   const q=project(x,y,h,meta);
   if(!q||q.behind||!Number.isFinite(q.x+q.y)||q.x<-30||q.y<-30||q.x>width+30||q.y>height+30)return;
   --budget;
   const px=num(q.pixelScale,12,2,130),sig=mode==='castSignature',r=clamp(size*px*Math.sqrt(intensity),letter==='A'?.56:.68,sig?7.5:letter==='A'?4.5:5.6);
   ctx.globalAlpha=clamp(alpha*fade,0,.98);
   ctx.fillStyle=paint??(alternate?(bright[letter]??bright.M):letter!==style?primary[letter]:ink);
   if(mode!=='ambientAir'&&mode!=='earthSeam'&&billboardBudget>0&&index%4===0&&r>=1.6){
    const p=paletteFor(row,letter),sprite=cinematicBillboard(letter==='F'?'star':letter==='A'?'streak':letter==='E'?'shard':'orb',p,index%3);
    if(sprite){const side=Math.min(low?11:18,r*3.6);if(side*side<=billboardPixels){--billboardBudget;billboardPixels-=side*side;ctx.drawImage(sprite,q.x-side/2,q.y-side/2,side,side);return;}}
   }
   if(letter==='A'){
    const angle=rand(seed,index,7)*TAU+clock*.7,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r*.60;
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=Math.max(.7,r*.58);
    ctx.beginPath();ctx.moveTo(q.x-dx,q.y-dy);ctx.quadraticCurveTo(q.x+dy*.38,q.y-dx*.38,q.x+dx,q.y+dy);ctx.stroke();
   }else if(letter==='E'){
    const a=rand(seed,index,6)*TAU+clock*2.6,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    ctx.beginPath();ctx.moveTo(q.x+dx,q.y+dy);ctx.lineTo(q.x+dy*.67,q.y-dx*.67);
    ctx.lineTo(q.x-dx,q.y-dy);ctx.lineTo(q.x-dy*.67,q.y+dx*.67);ctx.fill();
   }else{
    ctx.beginPath();ctx.arc(q.x,q.y,r,0,TAU);ctx.fill();
   }
  };
  const loop=(n,fn)=>{const max=Math.max(3,Math.ceil(n*intensity*(low?.48:.82)));for(let i=0;i<max&&budget>0&&attempts>0;i++)fn(i,max);};
  if(mode==='channelAtmosphere'){
   // Atmospheric preparation gets a small independent per-row cap inside
   // the existing global particle limits; an incoming cast still renders.
   rowBillboards=Math.min(rowBillboards,low?6:12);rowPixels=Math.min(rowPixels,low?18000:53000);
   const q=num(row.strength,0,0,1),R=radius,theta=(seed>>>0)*.00001,letters=row.letters??[];
   const dx=Math.cos(row.angle??0),dy=Math.sin(row.angle??0),phase=clock*(.55+q*1.1)+theta;
   const has=e=>letters.includes(e),gust=clamp(row.wind??0,0,1);
   const dustPulse=.35+.65*Math.pow(.5+.5*Math.cos(clock*.91+theta),5);
   const orbit=(a,r,h)=>({x:row.x+Math.cos(a)*r,y:row.y+Math.sin(a)*r,h});
   if(row.shadow&&!row.inside&&row.shade>.04)
    layer('cloud','cloudshade',row.x,row.y,.025,R*2.5,R*1.45,.52*row.shade,29);
   // A dense weather cell forms only above a strong outdoor caster. The
   // low alpha fringe and localized shader shading never alter realm weather.
   if(!row.inside&&row.shade>.05){
    const p=has('F')?'smoke':has('E')&&!has('A')&&!has('W')?'dust':'cloudshade',n=low?1:2;
    for(let i=0;i<n;i++){
     const a=theta+i*TAU/n+clock*.12,d=R*(.22+.18*rand(seed,i,21)),v=orbit(a,d,2.1+q*2.35+.35*Math.sin(phase+i));
     layer('cloud',p,v.x,v.y,v.h,R*(.92+.35*q),R*(.51+.21*q),(.34+.20*q)*q,i+30);
    }
   }
   if(has('A')){
    const n=low?2:5;
    for(let i=0;i<n;i++){
     const a=phase*(i%2?-1:1)+TAU*i/n,d=R*(.43+.43*rand(seed,i,3)),v=orbit(a,d,.18+.88*q*(.5+.5*Math.sin(phase*1.7+i)));
     layer(q>.62&&i%2===0?'spiral':'ribbon','air',v.x,v.y,v.h,1.15+q*2.8,.45+q*1.55,.34+.47*q,i+42,a*.46);
    }
    loop(14,(i,n)=>{
     const f=cycle(clock*(.22+.65*q)+rand(seed,i,8)),a=theta+rand(seed,i,0)*TAU+f*TAU*(.5+.9*q);
     const d=R*(.84-.65*f),v=orbit(a,d,.10+.68*q*Math.sin(f*Math.PI));
     emitter(v.x,v.y,v.h,.024+.045*q,.49*q*Math.sin(f*Math.PI),i,true,'A');
    });
   }
   // Movers are leaves and loose dust taken from actual foliage roots.
   // Never move or duplicate a resource node or reveal a hidden tree.
   if(gust>.12)for(const [i,plant] of (row.plants??[]).slice(0,low?6:12).entries()){
    if(!canSee(plant.x,plant.y))continue;
    const f=cycle(clock*(.35+gust*.65)+rand(seed,i,18)),a=phase*.9+i*2.39996;
    const ox=plant.x+(dx*.6+Math.cos(a)*.42)*f*gust,oy=plant.y+(dy*.6+Math.sin(a)*.42)*f*gust;
    const h=(plant.kind==='tree'?.82:.14)+.65*f*gust;
    emitter(ox,oy,h,.021+.024*gust,.76*gust*Math.sin(Math.PI*f),i+21,false,'E',i%2?'#a0b16b':'#739b49');
    if(i%3===1)layer('shard','leaf',ox,oy,h,.14+.11*gust,.10+.07*gust,.78*Math.sin(Math.PI*f)*gust,i+61,a);
   }
   if(has('F')){
    const sources=(row.sources?.F??[]).filter(v=>(!sourceVisible||sourceVisible(v,row))&&canSee(v.x,v.y));
    for(const [i,v] of sources.entries()){
     const a=phase+i*1.7,d=.14+.60*q,h=.11+.46*q;
     layer('flame','fire',v.x+Math.cos(a)*d*.3,v.y+Math.sin(a)*d*.3,h,.45+q*.90,.65+q*1.6,.48+.38*q,i+75);
    }
    if(sources.length&&q>.27)for(let i=0,n=low?2:4;i<n;i++){
     const src=sources[i%sources.length],f=cycle(clock*(.19+.32*q)+i/n),a=phase+i*TAU/n;
     const d=R*(.18+.32*q)*Math.sin(Math.PI*f),x=lerp(src.x,row.x,f)+Math.cos(a)*d,y=lerp(src.y,row.y,f)+Math.sin(a)*d;
     // Suspended flame tongues travel from real sources; no fake burning
     // ground patch or uncharged collateral damage is introduced.
     layer('flame','fire',x,y,.52+.90*q*Math.sin(Math.PI*f),.38+q*.83,.70+q*1.38,.74*q*Math.sin(Math.PI*f),i+79);
    }
    if(sources.length)loop(18,(i,n)=>{
     const v=sources[i%sources.length],f=cycle(clock*(.32+.61*q)+rand(seed,i,2)),a=theta+i*2.39996+f*TAU;
     const d=R*(.14+.47*q)*Math.sin(Math.PI*f),x=lerp(v.x,row.x,f)+Math.cos(a)*d,y=lerp(v.y,row.y,f)+Math.sin(a)*d;
     emitter(x,y,.18+.48*Math.sin(Math.PI*f)+q*.92*f,.022+.038*q,(.50+.38*q)*Math.sin(f*Math.PI),i+110,true,'F');
    });
   }
   if(has('W')){
    const sources=(row.sources?.W??[]).filter(v=>(!sourceVisible||sourceVisible(v,row))&&canSee(v.x,v.y));
    if(sources.length){
     const n=low?2:4;
     for(let i=0;i<n;i++){
      const v=orbit(phase+i*TAU/n,R*(.34+.29*q),.20+.34*q);
      layer(q>.65&&i%2===1?'splash':'ribbon','water',v.x,v.y,v.h,.85+q*2.4,.36+.86*q,.33+.43*q,i+88,phase+i*.6);
     }
     loop(15,(i,n)=>{const v=sources[i%sources.length],f=cycle(clock*(.36+.60*q)+rand(seed,i,4)),a=phase+i*2.39996,d=R*.22*q*Math.sin(f*Math.PI);
      emitter(lerp(v.x,row.x,f)+Math.cos(a)*d,lerp(v.y,row.y,f)+Math.sin(a)*d,.08+q*.99*Math.sin(f*Math.PI),.022+.036*q,.58*q*Math.sin(f*Math.PI),i+133,true,'W');});
    }
   }
   if(has('E')&&!row.inside&&q>.21){
    // Stable jagged stress branches grow outward while the charge grows.
    // A periodic dust tremor traces the actual local terrain, never edits
    // an uncast column, resource, collision body or saved map revision.
    const n=low?3:6,d=R*(.35+.42*q),shake=.12*q*dustPulse;
    for(let i=0;i<n&&budget>0;i++){
     const a=i*TAU/n+theta,part=.5+.5*rand(seed,i,11);
     let from=orbit(a,.39,0);
     for(let j=1;j<=3&&budget>0&&attempts>1;j++){
      const to=orbit(a+(rand(seed,i,j+5)-.5)*.26,d*j/3*part,.035);
      if(canSee(from.x,from.y)&&canSee(to.x,to.y)){
       attempts-=2;const u=project(from.x,from.y,.035,meta),v=project(to.x,to.y,.035,meta);
       if(u&&v&&!u.behind&&!v.behind&&Number.isFinite(u.x+u.y+v.x+v.y)){
        --budget;ctx.globalAlpha=.56*q;ctx.strokeStyle='#4d3c2c';ctx.lineWidth=1.1+q*1.5;
        ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.lineTo(v.x,v.y);ctx.stroke();
        if(q>.67){ctx.globalAlpha=.34*q;ctx.strokeStyle='#a68c61';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(u.x+.8,u.y-.4);ctx.lineTo(v.x+.8,v.y-.4);ctx.stroke();}
       }
      }
      from=to;
     }
     const v=orbit(a,d*part,.10+shake*3);
     layer('cloud','dust',v.x,v.y,v.h,.65+q*1.0,.38+q*.83,.55*q*dustPulse,i+101);
    }
   }
   continue;
  }
  // Keep space for the actual moving elemental body, not only its
  // surrounding translucent layers. This is a redistribution of the same cap.
  const reserveBody=['elementGather','projectile','wave'].includes(mode)&&['E','A','F','W'].includes(style);
  const reserved=reserveBody?Math.ceil(rowBillboards*.65):0;rowBillboards-=reserved;
  if(mode==='castSignature'){layers(row.x,row.y,row.tx??row.x,row.ty??row.y,row.angle??0);}
  else if(mode==='elementGather'){layers(row.x,row.y,row.x,row.y,row.angle??0);}
  else if(mode!=='ambientAir'){
   const tx=row.tx??row.x,ty=row.ty??row.y;
   layers(row.x,row.y,tx,ty,row.angle??Math.atan2(ty-row.y,tx-row.x));
  }
  rowBillboards+=reserved;
  if(mode==='castSignature'&&row.signature==='mediaBurn'){
   const a=row.angle??0,card=row.mediaKind==='spellCard'||row.mediaKind==='spellDeck'||row.mediaKind==='card',throwing=card&&row.offensive&&!row.inkOnly;
   const d=throwing?.24+progress*1.3:.20,ox=row.x+Math.cos(a)*d,oy=row.y+Math.sin(a)*d;
   if(throwing&&progress<.72&&budget>0&&canSee(ox,oy)){
    const q=project(ox,oy,.73+.38*Math.sin(progress*Math.PI),meta);
    if(q&&!q.behind&&Number.isFinite(q.x+q.y)){
     --budget;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(progress*5+a);const w=Math.max(2,Math.min(11,(q.pixelScale??12)*.11));
     ctx.globalAlpha=.95*fade;ctx.fillStyle='#cfb582';ctx.fillRect(-w,-w*1.5,2*w,3*w);ctx.fillStyle='#81584c';ctx.fillRect(-w*.65,-w*.75,1.3*w,.35*w);ctx.restore();
    }
   }
   loop(row.inkOnly?15:24,(i,n)=>{
    const r=rand(seed,i,0),angle=rand(seed,i,1)*TAU,spread=(.045+progress*.25)*r;
    const x=ox+Math.cos(angle)*spread,y=oy+Math.sin(angle)*spread,h=.62+(throwing?Math.sin(progress*Math.PI)*.38:0)+progress*(.35+.20*r);
    emitter(x,y,h,.033+.035*r,.80*(1-progress*.55),i,i%5===0,i%3===0?'E':'M',i%4===0?'#5f5047':i%2?'#ffb75a':'#ffe4a5');
   });
   continue;
  }
  if(mode==='castSignature'){
   const letters=row.signature==='fizzle'?['M']:row.letters?.filter(e=>['E','A','F','W'].includes(e))??[];
   if(!letters.length)letters.push('M');
   const ownHalo=['light','golem','healing','soul'].includes(row.signature),ward=row.signature==='ward',bad=row.signature==='fizzle';
   const direction=row.angle??0,grow=1-Math.pow(1-progress,1.65);
   const colors={E:'#bb8754',A:'#d7f6ff',F:'#ff723a',W:'#3ed9ff',M:bad?'#a5a4a8':row.signatureInk??'#ffeb9f'};
   const light={E:'#ffe0ab',A:'#ffffff',F:'#ffda69',W:'#e6ffff',M:bad?'#d5d3d1':'#fffbe0'};
   loop(bad?13:letters.length>1?42:35,(i,n)=>{
    const letter=letters[i%letters.length],v=rand(seed,i,1),w=rand(seed,i,3),lane=(rand(seed,i,4)-.5)*2;
    const p=clamp((progress-w*.21)/(.79+w*.2),0,1);
    const sweep=row.radial?direction+i/n*TAU:direction+lane*(ward?1.43:bad?.47:.36+.15*(letter==='A'));
    const drip=letter==='F'?.68:letter==='A'?.31:letter==='W'?.39:.16;
    const run=ward?Math.max(.33,radius*(.69+.30*p)+lane*.12):radius*(.14+.86*grow)*(.43+.70*v);
    const x=row.x+Math.cos(sweep)*run,y=row.y+Math.sin(sweep)*run;
    const h=(ownHalo?1.02:ward?.86:.66)+lane*.20+Math.sin(p*Math.PI)*drip-progress*(letter==='E'?.38:letter==='W'?.28:.05);
    emitter(x,y,Math.max(.09,h),bad?.046:.074+.068*v,(bad?.46:.91)*(1-p*.46),i,i%4===0,letter,i%4===0?light[letter]:colors[letter]);
    if(!bad&&i%4===0){
     const vx=Math.cos(sweep),vy=Math.sin(sweep);
     emitter(x-vx*.18,y-vy*.18,Math.max(.09,h-.06),.038,.58*(1-p),i+44,true,letter,light[letter]);
    }
   });
   continue;
  }
  if(mode==='earthQuake'){
   loop(45,(i,n)=>{
    const a=i/n*TAU+rand(seed,i,4)*.24,reach=radius*(.17+progress*.82),h=.09+Math.sin(progress*Math.PI)*(.12+rand(seed,i,3)*.52);
    emitter(row.x+Math.cos(a)*reach,row.y+Math.sin(a)*reach,h,.044+rand(seed,i,0)*.073,.80,i,i%4===0,'E');
   });
   continue;
  }
  if(mode==='ambientAir'){
   ambientRows(row,clock,low?1:2,(x,y,h,s,i,opacity)=>emitter(x,y,h,.048+rand(s,i,4)*.034,opacity*(.15+rand(s,i,5)*.08),s+i));
   continue;
  }
  if(mode==='elementGather'){
   const z=num(row.height,.86,.16,2.2),phase=row.letterIndex??0;
   if(style==='E'){
    const form=earthCastForm(row.seconds,row.tier),head=form.stage===4,heading=Math.atan2(row.y-(row.oy??row.y),row.x-(row.ox??row.x));
    const cx=row.x+Math.cos(heading)*(head?.65:.14),cy=row.y+Math.sin(heading)*(head?.65:.14);
    if(form.stage>0){
     const sources=(row.sources??[]).filter(q=>(!sourceVisible||sourceVisible(q,row))&&canSee(q.x,q.y));
     for(let i=0;i<Math.min(sources.length,low?1:2)&&budget>=6;i++){
      const src=sources[i],f=cycle(clock*(.52+.02*form.stage)+i*.47),lift=Math.max(.07,form.lift*f+Math.sin(Math.PI*f)*(.3+.25*form.stage));
      const x=lerp(src.x,cx,f),y=lerp(src.y,cy,f);
      if(canSee(x,y)){detachedRock(ctx,project,meta,x,y,lift,Math.max(.055,form.size*.30),heading+i,clock*2+i,'crest',seed+i+83,.96);budget-=6;}
     }
    }
    if(form.stage>0&&canSee(cx,cy)&&budget>=6){
     const size=form.size,base=form.lift;
     detachedRock(ctx,project,meta,cx,cy,base,size,clock*.55+heading,Math.sin(clock*.5)*.18,'boulder',seed,1);budget-=6;
     for(let i=1;i<Math.min(form.pieces,low?4:8)&&budget>=6;i++){
      const a=clock*(.66+.08*i)+i*TAU/form.pieces,r=size*(head?1.15:.85);
      const h=base+(head?form.pillar*(i/form.pieces-.3):.11*Math.sin(clock+i));
      const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
      if(canSee(x,y)){detachedRock(ctx,project,meta,x,y,h,size*(head?.52:.40),a,clock*.6+i,'crest',seed+i,1);budget-=6;}
     }
    }
   }
   if(['A','F','W'].includes(style)){
    const form=elementalCastForm(style,row.seconds,row.tier),r=form.radius,n=low?3:6,heading=Math.atan2(row.y-(row.oy??row.y),row.x-(row.ox??row.x));
    const center={x:row.x+Math.cos(heading)*r*.30,y:row.y+Math.sin(heading)*r*.30},base=z+.16;
    // The paid channel advances from mote to orb/spiral to a tall,
    // revolving elemental body. Shared sprite atlas, existing pixel budget.
    for(let i=0;i<n;i++){
     const f=i/Math.max(1,n-1),a=clock*(style==='A'?2.6:style==='W'?1.75:1.2)+f*TAU*1.45,rr=r*(.52+.34*Math.sin(f*Math.PI)),x=center.x+Math.cos(a)*rr,y=center.y+Math.sin(a)*rr;
     const h=base+(f-.42)*form.height+.13*Math.sin(clock*3+i);
     if(style==='F')layer('flame','fire',x,y,h,r*.95,r*(1.35+.85*f),.80,i+211,a*.1,true);
     else if(style==='A')layer('ribbon','air',x,y,h,r*1.47,r*.48,.65,i+211,a+Math.PI*.5);
     else layer(f>.65?'splash':'ribbon','water',x,y,h,r*1.23,r*(.56+.40*f),.82,i+211,a+Math.PI*.5);
    }
    if(form.stage>=1){
     const k=style==='F'?'flame':style==='W'?'orb':'cloud';
     layer(k,form.palette,center.x,center.y,base,r*1.03,style==='F'?form.height:r*1.02,.84,219,clock*.22,style==='F');
    }
   }
   const pull=(sx,sy,sz,u,a,j,opacity)=>{
    const turn=a+u*TAU*1.45+clock*1.15,meet=1-Math.pow(1-u,1.21);
    const flare=Math.sin(Math.PI*u)*(.18+(style==='A'?.24:.075)),curl=flare*(1-u*.40);
    const x=lerp(sx,row.x,meet)+Math.cos(turn)*curl,y=lerp(sy,row.y,meet)+Math.sin(turn)*curl;
    const h=lerp(sz,z,meet)+Math.sin(2*turn)*curl*.30+Math.sin(Math.PI*u)*.24;
    emitter(x,y,h,.036+rand(seed,j,4)*.044,opacity*(.28+.67*Math.sin(Math.PI*u)),j,j%3===0);
   };
   if(style==='A'){
    ambientRows(row,clock,low?1:2,(x,y,h,s,i,opacity,drift)=>{
     const u=cycle(clock*.68+rand(s,i,6));pull(x,y,h,u,drift,s+i,opacity*.59);
    });
   }else if(row.sources?.length||row.source){
    const visibleSources=(row.sources??[row.source]).filter(q=>!sourceVisible||sourceVisible(q,row));
    if(visibleSources.length)loop(17,(i,n)=>{
     const q=visibleSources[i%visibleSources.length],heightFrom=num(q.h??q.height,style==='F'?.58:style==='W'?.055:.035,0,3);
     const u=cycle(clock*(style==='E'?.82:1.23)+i/n),a=rand(seed,i,2)*TAU,dr=.10+rand(seed,i,3)*.17;
     pull(q.x+Math.cos(a)*dr,q.y+Math.sin(a)*dr,heightFrom,u,a,i,.93);
    });
   }
   loop(13,(i,n)=>{
    const a=clock*(style==='A'?6.1:4.6)+i*TAU/n+phase*1.47,v=rand(seed,i,1),r=radius*(.25+.65*v),b=clock*3.9+i;
    emitter(row.x+Math.cos(a)*r,row.y+Math.sin(a)*r,z+Math.sin(b)*r*.79,.034+v*.045,style==='A'?.53:.92,i,i%3===0);
   });
   continue;
  }
  const ax=row.x,ay=row.y,bx=row.tx??ax,by=row.ty??ay;
  const length=Math.hypot(bx-ax,by-ay),forward=unit(bx-ax,by-ay),heading=row.angle??Math.atan2(forward.y,forward.x);
  if(mode==='projectile'||mode==='chain'||mode==='orbit'){
   const projectile=mode==='projectile';
   if(projectile&&style==='E'&&!row.cardCarrier&&budget>=6&&canSee(ax,ay)){
    const form=earthCastForm(row.seconds,row.tier),size=Math.max(.065,form.size*.64);
    const lift=.85;
    detachedRock(ctx,project,{...meta,z:Number.isFinite(row.z)?row.z:null},ax,ay,lift,size,heading,age*6.2,'boulder',seed,1);budget-=6;
   }
   if(projectile&&row.cardCarrier&&canSee(ax,ay)&&budget>0){
    meta.z=Number.isFinite(row.z)?row.z:null;
    const q=project(ax,ay,meta.z==null?.45:0,meta);
    if(q&&!q.behind&&Number.isFinite(q.x+q.y)){
     --budget;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(heading+clock*8);const r=clamp((q.pixelScale??12)*.095,1.7,9);
     ctx.globalAlpha=.98;ctx.fillStyle='#e4c99a';ctx.fillRect(-r,-1.5*r,2*r,3*r);ctx.fillStyle='#8f4c36';ctx.fillRect(-r*.64,-r*.8,r*1.28,r*.32);ctx.restore();
    }
    meta.z=null;
   }
   if(projectile&&['A','F','W'].includes(style)){
    const form=elementalCastForm(style,row.seconds,row.tier),r=Math.min(2.5,form.radius);
    for(let i=0;i<(low?2:4);i++){
     const f=i*.25,x=lerp(ax,bx,f),y=lerp(ay,by,f),h=Number.isFinite(row.z)?0:.72+Math.sin(age*3)*.13;
     layer(style==='F'?'flame':style==='A'?'ribbon':'orb',form.palette,x,y,h,r*(1.2-.45*f),r*(style==='F'?1.65:style==='A'?.60:1.05),.85*(1-f*.56),i+230,heading+Math.PI*.5,style==='F');
    }
   }
   loop(projectile?18:25,(i,n)=>{
    const u=projectile?Math.pow(i/n,.72):i/(n-1),a=rand(seed,i,0)*TAU+clock*8,spread=Math.min(.61,radius)*(.24+u*.88);
    const lateral=Math.sin(a)*spread;
    const x=lerp(ax,bx,u)+forward.y*lateral,y=lerp(ay,by,u)-forward.x*lateral;
    emitter(x,y,(projectile&&Number.isFinite(row.z)?0:.43)+Math.cos(a)*spread,.032+rand(seed,i,2)*.064,(1-u*.78)*(style==='A'?.61:.99),i,i%4===0);
   });
   continue;
  }
  if(mode==='wave'&&!burst&&row.pressure>0){
   const ux=Math.cos(heading),uy=Math.sin(heading),across=row.pressure,trail=Math.min(row.travel??0,2.45);
   if(major){
    const form=elementalCastForm('A',row.seconds,row.tier),n=low?3:6;
    for(let i=0;i<n;i++){
     const u=i/(n-1)*2-1,back=Math.min(trail,.28+.50*u*u);
     layer('ribbon','air',ax-ux*back-uy*u*across,ay-uy*back+ux*u*across,
      .64+form.height*(.45+.16*Math.sin(clock*3+i)),Math.min(3.6,form.radius*1.6),form.height*.44,.83,i+255,heading+u*.36);
    }
   }

   // A bowed, bright crest leads the cast; loose streamers roll behind it.
   // The standard particle/visibility budget still applies in both views.
   loop(31,(i,n)=>{
    const side=(i/(n-1)*2-1)+(rand(seed,i,0)-.5)*.06,tick=cycle(clock*1.25+rand(seed,i,1));
    const lateral=side*across,back=Math.min(row.travel??0,side*side*.36+tick*.25);
    emitter(ax-ux*back-uy*lateral,ay-uy*back+ux*lateral,.16+Math.sin(tick*Math.PI)*(.70-.21*Math.abs(side)),.052+tick*.06,
     (.90-.19*Math.abs(side))*(.66+.34*Math.sin(tick*Math.PI)),i,i%3===0,'A');
   });
   if(trail>.12)loop(22,(i,n)=>{
    const tick=cycle(clock*1.6+i/n),back=tick*trail,lateral=(rand(seed,i,2)*2-1)*across*(.65+tick*.35);
    emitter(ax-ux*back-uy*lateral,ay-uy*back+ux*lateral,.10+Math.sin(tick*Math.PI)*.52,
     .033+(1-tick)*.065,.70*(1-tick),31+i,i%4===0,'A');
   });
   continue;
  }
  if(['cone','line','wave','waveRelease','projectileRelease','materialRelease'].includes(mode)){
   const release=burst&&['projectileRelease','waveRelease','materialRelease'].includes(mode);
   const activeWave=!burst&&mode==='wave';
   const w=num(row.width??row.radius,.46,.04,7);
   if(activeWave&&major&&['A','F','W'].includes(style)){
    const f=elementalCastForm(style,row.seconds,row.tier),n=low?3:6;
    for(let i=0;i<n;i++){
     const side=i/(n-1)*2-1,phase=clock*2.2+i*.9,trail=Math.min(row.travel??length,.45+f.apex*.55);
     const x=ax-Math.cos(heading)*trail*(.2+.8*side*side)-Math.sin(heading)*w*side*.85;
     const y=ay-Math.sin(heading)*trail*(.2+.8*side*side)+Math.cos(heading)*w*side*.85;
     const h=.48+f.height*(.42+.19*Math.sin(phase))*(1-.34*Math.abs(side));
     layer(style==='F'?'flame':style==='W'?'splash':'ribbon',f.palette,x,y,h,
      Math.min(3.7,f.radius*1.5),Math.min(4.5,f.height*.93),.75,i+244,heading+side*.27,style==='F');
    }
   }
   if(activeWave&&row.stone&&budget>=6){
    const source=row.stoneSource&&(!sourceVisible||sourceVisible(row.stoneSource))?row.stoneSource:null;
    if(row.stone==='boulder'){
     const rise=clamp(age/.34,0,1),lift=.38+.22*Math.sin(Math.PI*rise)+.10*Math.abs(Math.sin(age*11));
     const x=source?lerp(source.x,ax,rise):ax,y=source?lerp(source.y,ay,rise):ay;
     if(canSee(x,y)){detachedRock(ctx,project,meta,x,y,Math.max(.15,lift*(.36+.64*rise)),.46,heading,age*8.5,'boulder',seed,1);budget-=6;}
    }else{
     const travel=Math.max(0,row.travel??0),forwardX=Math.cos(heading),forwardY=Math.sin(heading);
     for(let i=2;i>=0;i--){
      const back=i*.57;
      if(travel<back-.05||budget<6)continue;
      const spread=Math.min(w*.36,.58),turn=i===1?-1:1,offset=i===0?.075:turn*(spread+.07*(rand(seed,i,3)-.5));
      const x=ax-forwardX*back-forwardY*offset,y=ay-forwardY*back+forwardX*offset;
      const surge=clamp(((row.seconds??20)-20)/79,0,1),raise=(i===0?.95:i===1?1.3:.58)*(1+2.1*surge);
      if(!canSee(x,y))continue;
      detachedRock(ctx,project,meta,x,y,raise+.16*Math.sin(clock*12+i*.92),(i===2?.34:.52)*(1+1.25*surge),
       heading+(i-1)*.29,.22*Math.sin(clock*8+i),'crest',seed+i,1);budget-=6;
     }
    }
   }
   loop(activeWave?(row.stone?19:24):35,(i,n)=>{
    const velocity=.5+rand(seed,i,0)*.5;
    const spread=(rand(seed,i,1)*2-1),s=release?Math.max(.04,progress*velocity):burst?clamp(.12+progress*.86+spread*.10,0,1):cycle(clock*.78+i/n);
    const tone=burst?progress:cycle(clock*1.22+rand(seed,i,3));
    const travel=activeWave?length*tone:release?Math.max(.035,progress*Math.min(length,7))*velocity:length*s;
    const a=mode==='cone'?heading+spread*(row.arc??1)*.5:heading;
    const lateral=mode==='cone'?0:spread*(activeWave?radius:w)*(.21+.79*Math.max(s,.27));
    emitter(ax+Math.cos(a)*travel-Math.sin(a)*lateral,ay+Math.sin(a)*travel+Math.cos(a)*lateral,
     (activeWave?.20:.12)+Math.sin(tone*Math.PI)*(.26+(style==='W'?.38:.48)),.035+velocity*.062,
     (style==='A'?.57:.95)*(.52+.48*Math.sin(Math.PI*tone)),i,i%5===0);
   });
   continue;
  }
  if(mode==='elementalWard'||mode==='waterWall'||mode==='airWall'){
   const extent=row.all?TAU:mode==='elementalWard'?Math.PI:Math.PI*.91;
   const start=(row.angle??0)-extent*.5;
   loop(mode==='elementalWard'?31:37,(i,n)=>{
    const u=cycle(clock*(style==='A'?.63:.48)+i/n),a=start+extent*u;
    const f=cycle(clock*(style==='W'?1.49:.82)+rand(seed,i,2)),r=radius+(rand(seed,i,1)-.5)*.29;
    emitter(ax+Math.cos(a)*r,ay+Math.sin(a)*r,.08+f*(mode==='waterWall'?1.19:row.all?1:.79),
     .033+rand(seed,i,4)*.053,(style==='A'?.55:.81)*(.42+.58*Math.sin(Math.PI*f)),i,i%4===0);
   });
   continue;
  }
  if(mode==='earthSeam'){
   // Persistent physical seam in the terrain; not a lingering spell decal.
   if(!canSee(ax,ay)||!canSee(bx,by))continue;
   const a=project(ax,ay,.015,meta),b=project(bx,by,.015,meta),px=a?.pixelScale??0;
   if(!a||!b||a.behind||b.behind||px<7||!Number.isFinite(a.x+a.y+b.x+b.y))continue;
   ctx.globalAlpha=.64;ctx.lineWidth=Math.max(.75,px*.034);ctx.strokeStyle='#35271d';
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();continue;
  }

  if(mode==='worldDebris'){
   if(!canSee(ax,ay))continue;
   if(['earthChunk','boulder'].includes(row.debrisKind)&&budget>=6){
    detachedRock(ctx,project,meta,ax,ay,Math.max(.06,row.lift??0),Math.max(.10,(row.size??.44)*.64),row.spin??0,(row.spin??0)*.72,'boulder',seed,1);
    budget-=6;continue;
   }
   const pt=project(ax,ay,row.lift??0,meta);
   if(!pt||pt.behind||!Number.isFinite(pt.x+pt.y))continue;
   const px=num(pt.pixelScale,12,2,130),r=clamp((row.size??.44)*px*.43,2.1,70);
   ctx.save();ctx.translate(pt.x,pt.y);ctx.rotate(row.spin??0);ctx.globalAlpha=.97;
   if(row.debrisKind==='timber'){
    const len=r*2.1;
    ctx.lineWidth=Math.max(2,r*.36);ctx.strokeStyle='#4c3523';
    ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(len*.8,0);
    for(let k=0;k<4;k++){const x=(k*.32-.4)*len;ctx.moveTo(x,0);ctx.lineTo(x+len*.34,(k%2?-1:1)*r*.62);}
    ctx.stroke();
    ctx.lineWidth=Math.max(1,r*.13);ctx.strokeStyle='#a27d4f';
    ctx.beginPath();ctx.moveTo(-len,-r*.045);ctx.lineTo(len*.75,-r*.045);ctx.stroke();
    ctx.fillStyle='#445743';
    for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(len*(.41+k*.18),(k-1)*r*.25,r*.39,r*.53,0,0,TAU);ctx.fill();}
   }else if(row.debrisKind==='brush'){
    ctx.strokeStyle='#7a634a';ctx.lineWidth=Math.max(1,r*.20);
    ctx.beginPath();ctx.moveTo(-r*.65,r*.45);ctx.lineTo(r*.75,-r*.56);ctx.moveTo(-r*.35,r*.04);ctx.lineTo(-r*.31,-r*.76);ctx.stroke();
    for(let k=0;k<4;k++){ctx.fillStyle=k%2?'#66804a':'#455e42';ctx.beginPath();ctx.ellipse((k-1.5)*r*.37,(k%2?-.24:.19)*r,r*.43,r*.31,0,0,TAU);ctx.fill();}
   }else{
    ctx.fillStyle='#888277';ctx.strokeStyle='#4c473e';ctx.lineWidth=Math.max(1,r*.12);
    ctx.beginPath();
    for(let k=0;k<7;k++){const a=k*TAU/7,f=.73+.27*rand(seed,k,33),x=Math.cos(a)*r*f,y=Math.sin(a)*r*f*.82;if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#bdb3a0';ctx.beginPath();ctx.moveTo(-r*.62,-r*.2);ctx.lineTo(-r*.26,-r*.62);ctx.lineTo(r*.48,-r*.43);ctx.lineTo(r*.16,-r*.05);ctx.closePath();ctx.fill();
   }
   ctx.restore();budget--;
   loop(4,(i,n)=>{const a=rand(seed,i,8)*TAU,f=cycle(clock*1.8+i/n);
    emitter(ax+Math.cos(a)*f*.25,ay+Math.sin(a)*f*.25,Math.max(0,(row.lift??0)-f*.32),
     .025+f*.038,.62*(1-f),i,false,'E',row.debrisKind==='brush'?'#89985c':'#a59173');
   });
   continue;
  }
  if(mode==='worldTopple'){
   // Model state draws the timber. Kicked-up particles only.
   loop(14,(i,n)=>{
    const u=(i+.4)/n,a=rand(seed,i,2)*TAU+clock,f=cycle(clock*.68+rand(seed,i,4));
    const r=.32*f;
    emitter(lerp(ax,bx,u)+Math.cos(a)*r,lerp(ay,by,u)+Math.sin(a)*r,.025+f*.30,.022+.042*f,
     .74*Math.sin(Math.PI*f),i,i%3===0);
   });
   continue;
  }
  if(mode==='worldFlame'){
   const heat=num(row.heat,1,.25,6);
   loop(15,(i,n)=>{
    const f=cycle(clock*(1.26+heat*.12)+i/n),a=rand(seed,i,2)*TAU+clock*2.6;
    const r=radius*(.26+.59*f)*rand(seed,i,1);
    emitter(ax+Math.cos(a)*r+f*.20,ay+Math.sin(a)*r,.13+f*(.52+heat*.23),.054-.027*f,
     .90*(1-f*.78),i,i%3===0,'F',i%3===0?'#fff0a2':'#ff9545');
   });
   continue;
  }
  if(row.veilKind==='ichor'){
   // Low glistening liquid motes stay on the actual slick's footprint.
   loop(45,(i,n)=>{const a=rand(seed,i,1)*TAU,r=radius*Math.sqrt(rand(seed,i,2))*.94,f=cycle(clock*.5+rand(seed,i,3));
    emitter(ax+Math.cos(a)*r,ay+Math.sin(a)*r,.025+.09*Math.sin(Math.PI*f),.05+rand(seed,i,4)*.09,.55+.25*Math.sin(Math.PI*f),i,false,'M',['#671d31','#a23248','#d85a54'][i%3]);});
   continue;
  }
  if(row.veilKind){
   const dark=row.veilKind==='darkness',steam=row.veilKind==='steam',fog=row.veilKind==='spiritFog',vacuum=row.veilKind==='vacuum';
   const colors=dark?['#141320','#292237','#373040']:steam?['#c6dcdf','#e1eeee','#9cbbc2']:fog?['#748697','#9197bc','#afb8d2']:row.veilKind==='gas'?['#657b46','#819958','#a4b875']:vacuum?['#c8e1e7','#b8d0d6','#e6f4f5']:['#504f4e','#76716d','#9c9890'];
   // Dense rising smoke puffs spread through the exact cloud footprint.
   loop(vacuum?24:dark?62:54,(i,n)=>{
    const a=rand(seed,i,1)*TAU+clock*.23,r=radius*(vacuum?.85+.13*rand(seed,i,2):Math.sqrt(rand(seed,i,2))*.91),f=cycle(clock*.42+rand(seed,i,3));
    emitter(ax+Math.cos(a)*r,ay+Math.sin(a)*r,.15+f*(dark?1.9:1.65),radius*(vacuum?.018+rand(seed,i,4)*.02:.10+rand(seed,i,4)*.17),(vacuum?.22:(.28+.42*(row.veil??0)))*(.65+.35*Math.sin(Math.PI*f)),i,false,'M',colors[i%3]);
   });
   continue;
  }
  const field=mode==='field'||mode==='area'||mode==='telegraph';
  loop(mode==='orb'?23:field?27:16,(i,n)=>{
   const u=rand(seed,i,0),v=rand(seed,i,1),f=cycle(clock*(mode==='orb'?.82:1.12)+i/n);
   const a=u*TAU+(mode==='orb'?clock*5.1:clock*.88);
   const distance=radius*(field?(mode==='telegraph'?.80+.17*v:Math.sqrt(v)):mode==='orb'?.28+.58*v:.26+progress*.74)*(.72+.25*f);
   const h=mode==='orb'?num(row.height,.86,.1,2.4)+Math.sin(clock*5+i)*radius*.58:
    mode==='airLift'?Math.max(.12,row.lift??.3)+Math.sin(a)*.23:.08+Math.sin(f*Math.PI)*(field?.24:.56);
   emitter(ax+Math.cos(a)*distance,ay+Math.sin(a)*distance,h,.035+v*.062,
    (style==='A'?.49:.93)*(.44+.56*Math.sin(Math.PI*f)),i,i%4===0);
  });
 }
 }finally{ctx.restore();}
}
export const drawClassicElementalEffects=drawElementalEffects;

// Identify one genuinely persistent area job; removing it stops that single
// effect rather than erasing every overlapping spell or the caster.
export function elementalAreaDispelCandidate(s,at,radius){
 const state=peek(s);if(!state||!validPoint(at))return null;
 const rows=state.jobs.flatMap(j=>{
  if(j.type!=='pulse'||(j.at.inside??null)!==(at.inside??null)||(j.at.houseHeight??0)!==(at.houseHeight??0))return [];
  const c=state.casts[j.cast],p=c?.phases?.find(q=>q.index===j.phase);
  if(!p||p.mode!=='field'&&!(p.duration>0||p.pulses>1)||!(p.damage>0||p.status?.length||p.veilKind||p.veil))return [];
  const d=dist(j.at,at);return d<=radius&&d<=p.radius+.3?[{id:j.id,d,x:j.at.x,y:j.at.y}]:[];
 });
 return rows.sort((a,b)=>a.d-b.d||a.id-b.id)[0]??null;
}
export function dispelOneElementalArea(s,id){const state=peek(s);if(!state)return false;const j=state.jobs.find(q=>q.id===id&&q.type==='pulse');if(!j)return false;state.jobs=state.jobs.filter(q=>q!==j);return true;}
