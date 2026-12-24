import {airHeight} from './subclass-vertical.mjs';
// A 20ft-wide zone made of actual legal terrain hexes. All occupancy,
// per-hex contacts and party decisions are authoritative.
import {hexCentersInRadius,terrainHex,hexKey,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {sameRealmLand} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const casts=new WeakSet(),zones=s=>Object.values(s.subclassSpans??{});
const owner=(s,z,api)=>{const p=api.actor(s,z.ownerId);return live(p)&&api.ownerLife(p)===z.ownerLife?p:null;};
const keyAt=(x,y)=>hexKey(...terrainHex(x,y));
function rows(ctx,at){
 const {s,p,api}=ctx;if(p.inside||at.inside||!sameRealmLand(s,p,at)||api.golemRuntime.cover(s,p,at))return [];
 return [...hexCentersInRadius(at.x,at.y,2,TERRAIN_HEX_RADIUS)].filter(h=>api.terrainAllowed(s,p,h.x,h.y)&&sameRealmLand(s,p,h)&&!api.golemRuntime.cover(s,at,h)&&!s.cemeteries?.claims?.[hexKey(h.q,h.r)]&&!s.subclassFieldGraves?.[hexKey(h.q,h.r)]&&!s.fineEarth?.[hexKey(h.q,h.r)]?.subclassChasm);
}
export function canApplySpan(ctx,at){
 return casts.has(ctx.plan)||zones(ctx.s).length<12&&zones(ctx.s).filter(z=>z.ownerId===ctx.p.id).length<2&&rows(ctx,at).length>0;
}
export function applySpan(ctx,at){
 if(casts.has(ctx.plan))return true;if(!canApplySpan(ctx,at))return false;
 const {s,p,api,plan}=ctx,ops=plan.ops.filter(o=>o.action==='sovereignSpan'),has=mode=>ops.some(o=>o.mode===mode),
  id='sovereign-span-'+(s.subclassSpanSerial=(s.subclassSpanSerial??0)+1),cells=Object.fromEntries(rows(ctx,at).map(h=>[hexKey(h.q,h.r),h]));
 (s.subclassSpans??={})[id]={id,x:at.x,y:at.y,ownerId:p.id,ownerLife:api.ownerLife(p),
  rough:has('difficult'),safe:has('allyPace'),hazard:has('hazard'),heal:has('heal'),cells,
  until:s.time+12*(api.wallRate??.3),healAt:s.time,contacts:{}};
 const index=s.subclassSpanIndex??={};
 for(const k of Object.keys(cells))(index[k]??=[]).push(id);
 casts.add(plan);api.changed?.(s);return true;
}
function activeAt(s,x,y){
 const idx=s.subclassSpanIndex?.[keyAt(x,y)];
 return idx?.flatMap(id=>{const z=s.subclassSpans?.[id];return z?.until>s.time?[z]:[];})??[];
}
export function subclassSpanCost(s,n,x,y,cost,api){
 if(!s.subclassSpanIndex&&!s.subclassTrapRows)return cost;
 if(n.inside)return cost;
 if(s.subclassSpanIndex){
  let result=cost,pass=false,rough=false;
  for(const z of activeAt(s,x,y)){
   const p=owner(s,z,api);if(!p)continue;
   const ally=n===p||api.allied(s,p,n);
   if(z.safe&&ally){pass=true;continue;}
   if(z.rough&&!z.cells[keyAt(x,y)]?.cleared&&!z.cells[keyAt(x,y)]?.roughCleared){rough=true;result=Math.max(result,2);}
  }
  return rough?Math.max(2,result):pass?Math.min(1,result):result;
 }
 // Hosted prediction receives only safe viewer-relative rows, not owners.
 const k=keyAt(x,y),rows=s.subclassTrapRows.filter(t=>t.kind==='span'&&t.until>s.time&&keyAt(t.x,t.y)===k);
 return rows.some(t=>t.spanRough&&!t.spanSafe)?Math.max(2,cost):rows.some(t=>t.spanSafe)?Math.min(1,cost):cost;
}
export function spanView(s,p,api){
 if(!s.subclassSpans||p.inside)return [];
 return zones(s).flatMap(z=>{const source=owner(s,z,api);if(!source||z.until<=s.time||gap(z,p)>28||!sameRealmLand(s,p,z))return [];
  const safe=z.safe&&(source===p||api.allied(s,source,p));return Object.values(z.cells).filter(h=>gap(h,p)<=26).map(h=>({id:z.id+':'+hexKey(h.q,h.r),kind:'span',x:h.x,y:h.y,radius:TERRAIN_HEX_RADIUS,until:z.until,spanRough:z.rough&&!h.cleared&&!h.roughCleared,spanSafe:safe,spanHazard:z.hazard&&!h.cleared,spanHeal:z.heal}));
 });
}
function remove(s,z){for(const k of Object.keys(z.cells)){const r=s.subclassSpanIndex?.[k];if(!r)continue;const next=r.filter(i=>i!==z.id);if(next.length)s.subclassSpanIndex[k]=next;else delete s.subclassSpanIndex[k];}delete s.subclassSpans[z.id];}
export function stepSpans(s,api){
 if(!s.subclassSpans)return;
 for(const z of zones(s)){
  const p=owner(s,z,api);
  if(!p||z.until<=s.time){remove(s,z);continue;}
  const heal=z.heal&&z.healAt<=s.time;if(heal)z.healAt=s.time+6*(api.wallRate??.3);
  const extension=heal?(api.scaleSpanHealRadius?.(s,p,z)??0):0,nearby=api.near(s,z.x,z.y,4+extension),seen=new Set();
  for(const n of [p,...nearby]){
   if(!live(n)||seen.has(n.id)||n.inside||!api.sameSpace(s,p,n))continue;seen.add(n.id);
   const k=keyAt(n.x,n.y),old=z.contacts[n.id]?.life===api.ownerLife(n)?z.contacts[n.id]:null,inside=!!z.cells[k],hostile=api.golemRuntime.hostile(s,p,n);
   const extended=extension>0&&gap(n,z)<=2+extension&&sameRealmLand(s,n,z)&&!api.golemRuntime.cover(s,z,n);
   if(!inside&&!old&&!extended)continue;
   if(z.hazard&&hostile&&!(n.subclassAwnHazardUntil>s.time&&airHeight(s,n)>.45)&&!(n.subclassWingLift>.45)){
    const traveled=old?gap(old,n):0,steps=old&&traveled<=3?Math.max(1,Math.ceil(traveled/.18)):1;let prior=old?.key;
    for(let i=1;i<=steps;i++){
     const x=old&&traveled<=3?old.x+(n.x-old.x)*i/steps:n.x,y=old&&traveled<=3?old.y+(n.y-old.y)*i/steps:n.y,q=keyAt(x,y);
     if(q!==prior&&z.cells[q]&&!z.cells[q].cleared&&live(n))api.golemRuntime.damage(s,p,n,2,{id:'sovereign-span',name:'Sovereign span sharp terrain',damageType:'piercing'},{x,y});
     prior=q;
    }
   }
   if((inside||extended)&&heal&&(n===p||api.allied(s,p,n)))api.golemRuntime.heal(s,p,n,3,{cap:3});
   if(inside||old)z.contacts[n.id]={key:k,x:n.x,y:n.y,life:api.ownerLife(n)};
   if(!inside&&!z.cells[old?.key])delete z.contacts[n.id];
  }
  for(const id of Object.keys(z.contacts))if(!seen.has(id))delete z.contacts[id];
 }
 if(!Object.keys(s.subclassSpans).length){delete s.subclassSpans;delete s.subclassSpanIndex;}
}

// A fold cleanses the harmful portion of the actual shared ground cells,
// preserving untouched cells and the same zone's beneficial ally effects.
export function clearFoldSpanHazards(s,keys){for(const z of zones(s)){if(z.until<=s.time||(!z.rough&&!z.hazard))continue;for(const k of keys)if(z.cells[k])z.cells[k].cleared=true;}}
export function clearEraseSpanRough(s,keys){for(const z of zones(s)){if(z.until<=s.time||!z.rough)continue;for(const k of keys)if(z.cells[k])z.cells[k].roughCleared=true;}}
export const eraseSpanRoughAt=(s,x,y)=>activeAt(s,x,y).some(z=>z.rough&&!z.cells[keyAt(x,y)]?.cleared&&!z.cells[keyAt(x,y)]?.roughCleared);
