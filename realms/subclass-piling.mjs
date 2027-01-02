// A genuine paid wooden stake with directional half cover, physical contact
// spikes and a sampled, voluntary vault. No ordinary movement may clip it.
import {canSummonSubclassMinion,summonSubclassMinion,elementalGolemOwner} from './elemental-golems.mjs';
import {sameRealmLand,hash,groundHeight,realmGroundSupport} from './world.mjs';
import {fineWaterCell} from './fine-water.mjs';
import {terrainHex} from './hex-grid.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const rows=s=>Object.values(s.elementalGolems??{}).filter(n=>n.pierPile&&live(n));
const casts=new WeakSet();
export function pierContact(s,x,y,except=null){
 if(!s.subclassPierCount)return null;
 return rows(s).find(g=>g.id!==except&&!g.inside&&Math.hypot(g.x-x,g.y-y)<g.radius+.10)??null;
}
export function pierHalfCover(s,n,source){
 if(!s.subclassPierCount||!source||source.inside||n.inside)return 0;
 const dx=source.x-n.x,dy=source.y-n.y,len=dx*dx+dy*dy;if(len<.16)return 0;
 for(const g of rows(s)){
  if(!g.pierCover||g.id===source.id||g.id===n.id||gap(g,n)>1.25)continue;
  const t=((g.x-n.x)*dx+(g.y-n.y)*dy)/len;
  if(t>0&&t<1&&Math.hypot(g.x-n.x-t*dx,g.y-n.y-t*dy)<=g.radius+.09)return 2;
 }return 0;
}
function makeRoute(ctx,g){
 const {s,p,api}=ctx;if(!api.pierVaultAllowed(s,p)||!sameRealmLand(s,p,g))return null;
 const d=gap(p,g);if(d<.8||d>2.6)return null;
 const vx=(g.x-p.x)/d,vy=(g.y-p.y)/d,end={x:g.x+vx*1.05,y:g.y+vy*1.05};
 if(!api.pierVaultPath(s,p,end,g.id)||!api.pierVaultLanding(s,p,end,g.id))return null;
 return {end,vx,vy};
}
function planPile(ctx,at){
 const {s,p,api,plan}=ctx;if(p.inside||at.inside||!sameRealmLand(s,p,at))return null;
 const ops=plan.ops.filter(q=>q.action==='pierPile'),has=mode=>ops.some(q=>q.mode===mode),cover=has('cover'),spike=has('spike'),vault=has('vault');
 let g=rows(s).filter(q=>elementalGolemOwner(s,q)===p&&gap(q,at)<=.9&&gap(q,p)<=plan.range+.25).sort((a,b)=>gap(a,at)-gap(b,at))[0];
 const build=!g;
 if(build){
  if(!api.terrainAllowed(s,p,at.x,at.y)||!api.canPayTrap?.(p,{wood:2})||!canSummonSubclassMinion(s,p,'pier-pile',at,api.golemRuntime))return null;
  g={...at,id:null,radius:.22};
 }
 const route=vault?makeRoute(ctx,g):null;if(vault&&!route)return null;
 if(!build&&!vault&&(!cover||g.pierCover)&&(!spike||g.pierSpike))return null;
 return {g,build,cover,spike,route};
}
export function canApplyPier(ctx,at){return casts.has(ctx.plan)||!!planPile(ctx,at);}
export function applyPier(ctx,at){
 if(casts.has(ctx.plan))return true;const q=planPile(ctx,at);if(!q)return false;
 const {s,p,api}=ctx;let g=q.g;
 if(q.build){
  if(!api.payTrap(p,{wood:2}))return false;
  g=summonSubclassMinion(s,p,'pier-pile',at,api.golemRuntime,null,{pierCover:q.cover,pierSpike:q.spike});
  if(!g)return false;
 }else {if(q.cover)g.pierCover=true;if(q.spike)g.pierSpike=true;}
 if(q.route){
  const duration=.64,from={x:p.x,y:p.y},to=q.route.end;
  (s.subclassPierVaults??={})[p.id]={id:p.id,role:p.role,life:api.ownerLife(p),pole:g.id,from,to,elapsed:0,duration,lastSafe:from};
  p.subclassPierVaultUntil=s.time+duration*(api.wallRate??.3);p.elementalRise={from:s.time,to:p.subclassPierVaultUntil,height:1.65};
  api.pierVaultStart(s,p,q.route);
 }
 casts.add(ctx.plan);return true;
}
function finish(s,p,r,api,completed){
 if(p&&api.ownerLife(p)===r.life){
  if(!completed&&!api.pierVaultLanding(s,p,p,null)&&api.pierVaultLanding(s,p,r.lastSafe,null))Object.assign(p,r.lastSafe);
  delete p.elementalRise;delete p.subclassPierVaultUntil;api.pierVaultFinish(s,p,r,completed);if(completed&&r.sweep)api.poleSweep(s,p,r.sweep);
 }
 delete s.subclassPierVaults[r.id];
}
export function stepPierPiles(s,api,dt){
 if(s.subclassPierVaults)for(const r of Object.values(s.subclassPierVaults)){
  const p=s.players?.[r.role],g=s.elementalGolems?.[r.pole];
  if(!live(p)||api.ownerLife(p)!==r.life||r.pole&&!live(g)||r.heldStaff&&!api.poleVaultHeld(p)||!api.pierVaultAllowed(s,p,true)){finish(s,p,r,api,false);continue;}
  r.elapsed=Math.min(r.duration,r.elapsed+dt);
  const t=r.elapsed/r.duration,to={x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t};
  if(!api.pierVaultPath(s,p,to,g?.id??null)){finish(s,p,r,api,false);continue;}
  p.x=to.x;p.y=to.y;
  if(api.pierVaultLanding(s,p,to,null))r.lastSafe={...to};
  if(t>=1)finish(s,p,r,api,api.pierVaultLanding(s,p,to,null));
 }
 if(!s.subclassPierCount)return;
 for(const g of rows(s)){
  if(!g.pierSpike)continue;
  const p=elementalGolemOwner(s,g);if(!p)continue;
  const current={};
  for(const n of api.near(s,g.x,g.y,.85)){
   if(n===g||!live(n)||!api.golemRuntime.hostile(s,p,n)||!api.sameSpace(s,g,n)||gap(g,n)>.48+(n.radius??.18)||n.elementalRise?.to>s.time||api.golemRuntime.cover(s,g,n))continue;
   const life=api.ownerLife(n);current[n.id]=life;
   if(g.pierContacts?.[n.id]===life)continue;
   const q=1+Math.floor(hash(s.seed??0,(s.pierContactSerial=(s.pierContactSerial??0)+1),Math.floor(s.time*100),4812)*6);
   api.golemRuntime.damage(s,p,n,q,{id:'pier-piling-spike',name:'Pier piling spike',damageType:'piercing'},g);
  }
  g.pierContacts=current;
 }
}

const marshCasts=new WeakSet();
function marshPlan(ctx){
 const {s,p,api,plan}=ctx,ops=plan.ops.filter(o=>o.action==='marshPole'),has=mode=>ops.some(o=>o.mode===mode),vault=has('vault'),sweep=has('sweep');
 if(!api.poleVaultHeld(p)||!live(p)||!api.pierVaultAllowed(s,p))return null;
 const dir=ctx.v??{x:1,y:0},to=vault?{x:p.x+dir.x*3,y:p.y+dir.y*3}:p;
 if(vault&&(!api.pierVaultPath(s,p,to,null)||!api.pierVaultLanding(s,p,to,null)))return null;
 const target=sweep?api.poleSweepTarget(s,p,to,dir):null;
 if(sweep&&!target)return null;
 return {vault,to,dir,target};
}
export function canApplyMarshPole(ctx){return marshCasts.has(ctx.plan)||!!marshPlan(ctx);}
export function applyMarshPole(ctx){
 if(marshCasts.has(ctx.plan))return true;const q=marshPlan(ctx);if(!q)return false;
 const {s,p,api}=ctx;
 if(q.vault){
  const duration=.68,from={x:p.x,y:p.y};
  (s.subclassPierVaults??={})[p.id]={id:p.id,role:p.role,life:api.ownerLife(p),pole:null,heldStaff:true,from,to:q.to,elapsed:0,duration,lastSafe:from,sweep:q.target?{id:q.target.id,life:api.ownerLife(q.target)}:null};
  p.subclassPierVaultUntil=s.time+duration*(api.wallRate??.3);p.elementalRise={from:s.time,to:p.subclassPierVaultUntil,height:1.1};
  api.pierVaultStart(s,p,{vx:q.dir.x,vy:q.dir.y});
 }else if(q.target&&!api.poleSweep(s,p,{id:q.target.id,life:api.ownerLife(q.target)}))return false;
 marshCasts.add(ctx.plan);return true;
}
export function shallowWaterLift(s,p){
 if(!(p?.subclassWaterWalkUntil>s.time)||p.inside||p.livestockMount||p.chassisRide||p.bodyCart||p.fortWall||p.bridgeUnder||Number.isFinite(p.excavationZ)||s.fineWaterVersion!==1)return 0;
 const w=fineWaterCell(s,...terrainHex(p.x,p.y));
 if(w.ice||!Number.isFinite(w.head))return 0;
 const depth=w.head-realmGroundSupport(s,p.x,p.y,p.bridgeUnder);
 return depth>=.035&&depth<=.55?depth:0;
}
