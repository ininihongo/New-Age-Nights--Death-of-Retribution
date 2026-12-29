import {manualFineEarthCount} from './world.mjs';
// Field graves and shallow cover are authoritative earth features. A
// grave retains the original body and all of its inventory exactly once.
import {terrainHex,hexCenter,hexKey,TERRAIN_HEX_RADIUS,hexCentersInRadius} from './hex-grid.mjs';
import {groundHeight,sameRealmLand,realmCalendarTime,DAY} from './world.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';
const digCasts=new WeakSet();
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bank=s=>s.subclassFieldGraves??{};
const trenchAt=(s,p)=>!p?.inside?s.fineEarth?.[hexKey(...terrainHex(p.x,p.y))]:null;
export function trenchCover(s,n,source){
 if(!source||source.inside||n?.inside||!trenchAt(s,n)?.subclassTrench||trenchAt(s,source)?.subclassTrench||gap(n,source)<.6)return 0;
 const d=gap(n,source),x=n.x+(source.x-n.x)/d*.5,y=n.y+(source.y-n.y)/d*.5;
 return groundHeight(s,x,y)-groundHeight(s,n.x,n.y)>.18?2:0;
}
function legalEarth(ctx,at){
 const {s,p,api}=ctx;if(p.inside||at.inside||!sameRealmLand(s,p,at)||!api.terrainAllowed(s,p,at.x,at.y)||api.golemRuntime.cover(s,p,at))return false;
 const key=hexKey(...terrainHex(at.x,at.y)),r=s.fineEarth?.[key];
 return !bank(s)[key]&&!s.cemeteries?.claims?.[key]&&!r?.graveDepth&&!r?.opened&&!r?.cuts&&!r?.wardLift&&!r?.subclassChasm&&!r?.magicCut&&
  (r||manualFineEarthCount(s)<VOXEL_EDIT_MAX);
}
function trenchRows(ctx,at,o){
 const rows=[...hexCentersInRadius(at.x,at.y,o.shape==='trench'?.72:.52,TERRAIN_HEX_RADIUS)].filter(h=>legalEarth(ctx,h)&&!trenchAt(ctx.s,h)?.subclassTrench&&!trenchAt(ctx.s,h)?.subclassEscapeCut);
 const max=VOXEL_EDIT_MAX-Object.keys(ctx.s.fineEarth??{}).length;let count=0;return rows.filter(h=>ctx.s.fineEarth?.[hexKey(h.q,h.r)]||count++<max).slice(0,o.shape==='trench'?5:3);
}
function graveCandidate(ctx,at,o){
 const {s,p,api}=ctx;
 if(Object.keys(bank(s)).length>=128)return null;
 for(const d of Object.values(s.drops??{}).filter(d=>d.corpse&&!d.corpse.estatePending&&!d.corpse.purified&&!d.burial&&!d.reserved&&!d.cemeteryWorker&&!d.carriedByRole&&!d.carriedByPerson&&!d.cartId&&!d.bodyBench&&gap(d,at)<=1.25&&gap(d,p)<=3&&api.canBuryBody?.(s,p,d)).sort((a,b)=>gap(a,at)-gap(b,at))){
  const [q,r]=terrainHex(d.x,d.y),h={...hexCenter(q,r,TERRAIN_HEX_RADIUS),q,r},key=hexKey(q,r);
  if(legalEarth(ctx,h)&&!api.near(s,h.x,h.y,.65).some(n=>n.hp>0&&!n.dead&&gap(n,h)<.42)&&!trenchAt(s,h)?.subclassTrench)return {d,h,key};
 }
 return null;
}
function digPlan(ctx,at,o){
 const ops=ctx.plan.ops.filter(q=>['digCover','digEscape'].includes(q.action)),cover=ops.find(q=>q.action==='digCover'),escape=ops.some(q=>q.action==='digEscape');
 const rows=trenchRows(ctx,at,cover??{shape:'pit'});if(!rows.length)return null;
 const target=escape?rows.slice().sort((a,b)=>gap(a,at)-gap(b,at)).find(h=>ctx.api.canDigEscape?.(ctx.s,ctx.p,h)):null;
 if(escape&&!target)return null;return {rows,target,cover:!!cover};
}
export function canApplyBurial(ctx,o,at){
 if(o.action==='fieldBurial')return !!graveCandidate(ctx,at,o);
 if(['digCover','digEscape'].includes(o.action))return digCasts.has(ctx.plan)||!!digPlan(ctx,at,o);
 return false;
}
export function applyBurial(ctx,o,at){
 const {s,p,api}=ctx;
 if(o.action==='fieldBurial'){
  const row=graveCandidate(ctx,at,o);if(!row)return false;
  const {d,h,key}=row,id='field-grave-'+(s.subclassFieldGraveSerial=(s.subclassFieldGraveSerial??0)+1),clock=realmCalendarTime(s);
  d.corpse.purified=true;d.corpse.graveUntil??=(d.corpse.fadesAt??clock+DAY*4)-DAY;
  d.burial={field:id,key};d.x=h.x;d.y=h.y;
  (s.subclassFieldGraves??={})[key]={id,...h,key,body:d.id,state:'occupied',until:Math.max(clock,d.corpse.graveUntil)};
  // A shallow mound is real geometry and reserves the burial plot.
  ((s.fineEarth??={})[key]??={}).graveDepth=.07;api.terrainChanged(s,[h]);return true;
 }
 if(['digCover','digEscape'].includes(o.action)){
  if(digCasts.has(ctx.plan))return true;const plan=digPlan(ctx,at,o);if(!plan)return false;
  // Physically move along the validated clear route before cutting the
  // ground underfoot. A does not grant the deeper E half-cover field.
  if(plan.target&&!api.moveDigEscape?.(s,p,plan.target))return false;
  for(const h of plan.rows){const key=hexKey(h.q,h.r),r=(s.fineEarth??={})[key]??={};r.magicGrade=(r.magicGrade??0)-(plan.cover?.42:.16);if(plan.cover)r.subclassTrench=true;else r.subclassEscapeCut=true;r.magicMaterial='dirt';}
  api.terrainChanged(s,plan.rows);digCasts.add(ctx.plan);return true;
 }
 return false;
}
export function stepFieldGraves(s,api){
 if(!s.subclassFieldGraves)return;
 const now=realmCalendarTime(s);
 for(const [key,g]of Object.entries(s.subclassFieldGraves)){
  const d=s.drops?.[g.body];
  if(g.state==='occupied'&&(!d?.corpse||g.until<=now)){
   g.state='collapsed';const r=s.fineEarth[key]??={};r.graveDepth=-.12;api.terrainChanged(s,[g]);
  }
 }
}
export function fieldGraveView(s,visible){
 return Object.values(bank(s)).filter(g=>!visible||visible(g)).map(g=>({id:g.id,kind:'grave',x:g.x,y:g.y,state:g.state,angle:0,work:0,labor:0}));
}

// Burial moves one existing physical pile out of the surface drop bank; it
// does not roll loot. The full drop record stays authoritative and private.
export function buryHiddenCache(s,p,d,api){
 const key=hexKey(...terrainHex(d.x,d.y)),rows=s.subclassBuriedCaches??={};
 if(rows[key]||Object.keys(rows).length>=256||s.drops[d.id]!==d)return false;
 rows[key]={key,id:d.id,x:d.x,y:d.y,buriedBy:api.ownerLife(p),drop:d};
 delete s.drops[d.id];api.changed?.(s);return true;
}
function hiddenCache(ctx,at){
 const {s,p,api}=ctx;
 return Object.values(s.subclassBuriedCaches??{}).filter(r=>r.drop&&gap(r,at)<=.85&&gap(r,p)<=ctx.plan.range+.25&&api.canUnburyCache?.(s,p,r.drop,ctx.plan.range)&&!s.drops?.[r.id]).sort((a,b)=>gap(a,at)-gap(b,at))[0];
}
export function canUnearthCache(ctx,at){return !!hiddenCache(ctx,at);}
export function unearthCache(ctx,at){
 const r=hiddenCache(ctx,at);if(!r)return false;
 ctx.s.drops[r.id]=r.drop;delete ctx.s.subclassBuriedCaches[r.key];ctx.api.changed?.(ctx.s);return true;
}

export function clearCollapsedFieldGrave(s,p,id,api){
 const g=Object.values(bank(s)).find(q=>q.id===id);
 if(!g||g.state!=='collapsed'||gap(p,g)>1.7||!api.canClearFieldGrave?.(s,p,g))return false;
 const d=s.drops?.[g.body];
 if(d&&(!d.corpse||d.burial?.field!==g.id||!api.canClearFieldBody?.(s,p,d)))return false;
 if(d){delete d.burial;d.reserved=null;d.x=g.x;d.y=g.y;d.corpse.fadesAt=Math.max(d.corpse.fadesAt??0,realmCalendarTime(s)+DAY);}
 const key=g.key??hexKey(g.q,g.r),row=s.fineEarth?.[key];if(row){delete row.graveDepth;if(!Object.keys(row).length)delete s.fineEarth[key];}
 delete s.subclassFieldGraves[key];api.terrainChanged(s,[g]);return true;
}
