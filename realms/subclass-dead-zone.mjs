import {sameRealmLand,groundHeight} from './world.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const same=(s,a,b)=>(a.inside??null)===(b.inside??null)&&(!a.inside||Math.round(a.houseHeight??0)===Math.round(b.houseHeight??0))&&(!Number.isFinite(a.excavationZ)&&!Number.isFinite(b.excavationZ)||Math.abs((a.excavationZ??groundHeight(s,a.x,a.y))-(b.excavationZ??groundHeight(s,b.x,b.y)))<.5);
const acoustic=new Set(['thunder','sonic','psychic']);
function cleanseRows(s,n){
 return Object.entries(n.elementalStatuses??{}).filter(([id,r])=>r.until>s.time&&(id==='deaf'||(r.sourceTypes?.length&&r.sourceTypes.every(t=>acoustic.has(t))))&&!(r.voluntaryUntil>s.time)&&!['shield','haste','ignite','extinguish'].includes(id));
}
const activeOwner=(s,r,api)=>{const p=api.actor(s,r.owner);return p?.hp>0&&!p.offline&&!p.dead&&!p.ghost&&api.ownerLife(p)===r.life?p:null;};
export function deadZoneAt(s,n,api){
 if(!n||!(s.subclassDeadZoneUntil>s.time)&&!s.subclassTrapRows?.some(t=>t.kind==='deadZone'))return false;
 if(!s.subclassDeadZones)return !!s.subclassTrapRows?.some(t=>t.kind==='deadZone'&&t.until>s.time&&same(s,t,n)&&dist(t,n)<=t.radius);
 for(const r of Object.values(s.subclassDeadZones)){
  const p=r.until>s.time&&activeOwner(s,r,api);if(p&&same(s,p,n)&&sameRealmLand(s,p,n)&&dist(p,n)<=4)return true;
 }return false;
}
function allies(s,p,api){return [p,...api.near(s,p.x,p.y,4)].filter((n,i,a)=>a.indexOf(n)===i&&n.hp>0&&!n.dead&&!n.ghost&&same(s,p,n)&&dist(p,n)<=4&&api.allied(s,p,n)&&api.deadZoneClear(s,p,n));}
function enemies(s,p,r,api){return api.near(s,p.x,p.y,r).filter(n=>n!==p&&n.hp>0&&!n.dead&&!n.ghost&&same(s,p,n)&&dist(p,n)<=r&&api.golemRuntime.hostile(s,p,n)&&!api.allied(s,p,n)&&api.deadZoneClear(s,p,n));}
function mute(s,p,r,api,duration=.45){for(const n of enemies(s,p,r,api))if(api.deadZoneCaster(s,n))api.deadZoneMute(s,p,n,duration);}
function implode(s,p,r,api){for(const n of enemies(s,p,r,api))api.deadZoneImplode(s,p,n);api.cue(s,{x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,mode:'impact',name:'Sonic implosion',color:'#b8c4d2',radius:r,lifetime:.45});}
const done=new WeakSet();
export function canApplyDeadZone(ctx){const {s,p,plan,api}=ctx,opts=plan.ops.filter(o=>o.action==='deadZone'),has=k=>opts.some(o=>o.mode===k);
 if(done.has(plan))return true;
 if(has('cleanse')&&!allies(s,p,api).some(n=>cleanseRows(s,n).length))return false;
 if(has('bubble')&&s.subclassDeadZones?.[p.id]?.until>s.time)return false;
 if(has('mute')&&!has('bubble')&&!enemies(s,p,2.5,api).some(n=>api.deadZoneCaster(s,n)))return false;
 return true;
}
export function applyDeadZone(ctx){if(done.has(ctx.plan))return true;if(!canApplyDeadZone(ctx))return false;
 const {s,p,plan,api}=ctx,ops=plan.ops.filter(o=>o.action==='deadZone'),has=k=>ops.some(o=>o.mode===k);
 if(has('cleanse'))for(const n of allies(s,p,api))for(const [k]of cleanseRows(s,n))delete n.elementalStatuses[k];
 if(has('bubble')){
  const until=s.time+6*api.wallRate,row={id:'dead-zone-'+p.id+'-'+(++s.serial),owner:p.id,life:api.ownerLife(p),until,next:s.time,mute:has('mute'),implode:has('implode')};
  (s.subclassDeadZones??={})[p.id]=row;s.subclassDeadZoneUntil=Math.max(until,s.subclassDeadZoneUntil??0);
  if(row.mute)mute(s,p,4,api);
 }else{
  if(has('mute'))mute(s,p,2.5,api,6);
  if(has('implode'))implode(s,p,2.5,api);
 }
 done.add(plan);return true;
}
export function stepDeadZones(s,api){
 for(const [key,row] of Object.entries(s.subclassDeadZones??{})){
  const p=activeOwner(s,row,api);
  if(!p||row.until<=s.time){delete s.subclassDeadZones[key];if(p&&row.implode)implode(s,p,4,api);continue;}
  if(row.next<=s.time){row.next=s.time+.25*api.wallRate;if(row.mute)mute(s,p,4,api);}
 }
}
export function deadZoneView(s,eye,api){
 return Object.values(s.subclassDeadZones??{}).flatMap(r=>{const p=r.until>s.time&&activeOwner(s,r,api);return p&&same(s,p,eye)&&dist(p,eye)<=28&&api.deadZoneVisible(s,eye,p)?[{id:r.id,kind:'deadZone',x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,radius:4,until:r.until,...(Number.isFinite(p.excavationZ)?{excavationZ:p.excavationZ}:{})}]:[];});
}
