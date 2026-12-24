// Actual collapsed structure custody. Each source becomes one rubble record,
// never a new structure, resource item, or arbitrary terrain mutation.
import {sameRealmLand} from './world.mjs';
import {hexCentersInRadius,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),done=new WeakSet();
const rubble=s=>Object.values(s.subclassCollapseRubble??{}),plans=s=>Object.values(s.subclassCollapsePlans??{});
const owner=(s,r,api)=>{const p=api.actor(s,r.owner);return live(p)&&api.ownerLife(p)===r.life?p:null;};
const safe=(r,n)=>r.pockets?.some(q=>gap(q,n)<=q.r);
const contains=(s,r,n,api)=>gap(r,n)<=r.radius&&api.sameSpace(s,r,n)&&sameRealmLand(s,r,n)&&r.cells.some(q=>gap(q,n)<=.37)&&!safe(r,n);
const modes=(ctx,action)=>{const has=m=>ctx.plan.ops.some(o=>o.action===action&&o.mode===m);return {bury:has('bury'),damage:has('damage'),safe:has('safe'),shield:has('shield'),signal:has('signal'),remote:has('remote')};};
function sourcePlan(ctx,at,action){
 const {s,p,api}=ctx,m=modes(ctx,action),chimney=action==='chimneyCollapse';
 if(rubble(s).length>=48||plans(s).length>=16)return null;
 const r=chimney?api.collapseChimneySource(s,p,at,m.remote,ctx.plan.range):api.collapseWallSource(s,p,at,ctx.plan.range);
 if(!r||rubble(s).some(q=>q.source===r.source)||plans(s).some(q=>q.source===r.source))return null;
 const full={...r,...m,chimney,radius:chimney?1.25:3};return geometry(s,p,full,api)?full:null;
}
function geometry(s,p,r,api){
 const cells=[...hexCentersInRadius(r.x,r.y,r.radius,TERRAIN_HEX_RADIUS)].filter(h=>api.collapseCellAllowed(s,p,r,h));
 if(!cells.length)return null;
 const n=[...api.near(s,r.x,r.y,r.radius+.2),p].filter((a,i,all)=>all.indexOf(a)===i&&live(a)&&api.sameSpace(s,r,a)&&gap(r,a)<=r.radius);
 const pockets=r.safe?n.filter(q=>q===p||api.allied(s,p,q)).filter(q=>cells.some(h=>gap(h,q)<=.4)).map(q=>({x:q.x,y:q.y,r:.48})):[];
 return {cells,pockets,actors:n};
}
function detonate(s,p,r,api){
 if(!api.collapseSourceValid(s,p,r))return false;
 const g=geometry(s,p,r,api);if(!g)return false;
 if(!api.collapseConsume(s,p,r))return false;
 const id='collapse-rubble-'+(s.subclassCollapseSerial=(s.subclassCollapseSerial??0)+1),row={id,source:r.source,x:r.x,y:r.y,inside:r.inside??null,houseHeight:r.houseHeight??0,radius:r.radius,material:r.material,owner:p.id,life:api.ownerLife(p),cells:g.cells,pockets:g.pockets,created:s.time,captives:[]};
 (s.subclassCollapseRubble??={})[id]=row;
 for(const n of g.actors){
  const ally=n===p||api.allied(s,p,n),hostile=api.golemRuntime.hostile(s,p,n);
  if(r.shield&&ally&&!r.chimney&&api.collapseCanReach(s,r,n))api.collapseShield(s,p,n);
  if(!contains(s,row,n,api)||!api.collapseCanReach(s,r,n)||!api.collapseGroundActor(s,n)||!hostile)continue;
  if(r.damage)api.collapseHit(s,p,n);
  if(r.bury&&live(n)){n.subclassDebrisUntil=s.time+6*(api.wallRate??.3);n.subclassDebrisId=id;row.captives.push({id:n.id,life:api.ownerLife(n)});api.collapseHold(s,n);}
 }
 api.cue(s,{x:r.x,y:r.y,inside:r.inside,houseHeight:r.houseHeight,mode:'impact',radius:r.radius,color:r.material==='wood'?'#a38b69':'#c5b9a8',lifetime:.75,name:r.chimney?'Chimney collapsed':'Structure fell'});api.changed(s);return true;
}
export function canApplyCollapse(ctx,at,action){return done.has(ctx.plan)||!!sourcePlan(ctx,at,action);}
export function applyCollapse(ctx,at,action){
 if(done.has(ctx.plan))return true;const r=sourcePlan(ctx,at,action);if(!r)return false;const {s,p,api}=ctx;
 if(r.signal){const id='collapse-plan-'+(s.subclassCollapseSerial=(s.subclassCollapseSerial??0)+1);
  (s.subclassCollapsePlans??={})[id]={...r,id,owner:p.id,life:api.ownerLife(p),until:s.time+30*(api.wallRate??.3)};api.cue(s,{x:r.x,y:r.y,mode:'mark',radius:.38,color:'#d4b874',lifetime:.9,name:'Collapse plan marked'});
 }else if(!detonate(s,p,r,api))return false;
 done.add(ctx.plan);return true;
}
function maySignal(s,q,r,api){const p=owner(s,r,api);return !!p&&q!==p&&live(q)&&q.role>=2&&api.allied(s,p,q)&&r.until>s.time&&api.sameSpace(s,q,r)&&sameRealmLand(s,q,r)&&gap(q,r)<=1.5&&!api.golemRuntime.cover(s,q,r)&&api.collapseSourceValid(s,p,r)&&(api.canCollapseSignal?.(s,q)??true);}
export function signalCollapse(s,q,id,api){
 const r=s.subclassCollapsePlans?.[id];if(!r||!maySignal(s,q,r,api))return false;const p=owner(s,r,api);
 if(!detonate(s,p,r,api))return false;delete s.subclassCollapsePlans[id];api.collapseSignal(s,q,r);return true;
}
export function clearCollapseRubble(s,p,id,api){
 const r=s.subclassCollapseRubble?.[id];if(!r||!api.collapseClearAllowed(s,p,r))return false;
 for(const a of r.captives){const n=api.actor(s,a.id);if(n&&api.ownerLife(n)===a.life&&n.subclassDebrisId===r.id){delete n.subclassDebrisId;delete n.subclassDebrisUntil;}}
 delete s.subclassCollapseRubble[id];if(!Object.keys(s.subclassCollapseRubble).length)delete s.subclassCollapseRubble;api.collapseClearCost(s,p);api.changed(s);return true;
}
export function collapseHeld(s,n,api){if(!(n.subclassDebrisUntil>s.time))return false;if(!s.subclassCollapseRubble)return !!s.sneakServerView;const r=s.subclassCollapseRubble[n.subclassDebrisId];return !!r&&contains(s,r,n,api);}
export function collapsePace(s,n,api){
 if(n.subclassWingLift>.35||n.subclassRopeLift>.35||n.elementalRise?.to>s.time)return 1;
 if(!s.subclassCollapseRubble){return n.role&&s.subclassTrapRows?.some(r=>r.kind==='collapseRubble'&&contains(s,r,n,api))?.55:1;}
 return rubble(s).some(r=>contains(s,r,n,api))?.55:1;
}
export function collapseView(s,p,api){
 const rows=rubble(s).filter(r=>api.sameSpace(s,p,r)&&sameRealmLand(s,p,r)&&gap(p,r)<=26).map(r=>({id:r.id,kind:'collapseRubble',x:r.x,y:r.y,inside:r.inside,houseHeight:r.houseHeight,radius:r.radius,material:r.material,cells:r.cells.map(q=>({x:q.x,y:q.y})),pockets:r.pockets,canClear:api.collapseClearAllowed(s,p,r)}));
 for(const r of plans(s)){const q=owner(s,r,api);if(q&&(q===p||api.allied(s,q,p))&&api.sameSpace(s,p,r)&&gap(p,r)<=26)rows.push({id:r.id,kind:'collapsePlan',x:r.x,y:r.y,inside:r.inside,houseHeight:r.houseHeight,radius:.35,until:r.until,canSignal:maySignal(s,p,r,api)});}
 return rows;
}
export function stepCollapses(s,api){
 if(s.subclassCollapsePlans)for(const r of plans(s))if(r.until<=s.time||!owner(s,r,api)||!api.collapseSourceValid(s,owner(s,r,api),r))delete s.subclassCollapsePlans[r.id];
 if(s.subclassCollapseRubble)for(const r of rubble(s)){
  if(r.inside&&!s.buildings?.[r.inside]){for(const a of r.captives){const n=api.actor(s,a.id);if(n&&n.subclassDebrisId===r.id&&api.ownerLife(n)===a.life){delete n.subclassDebrisId;delete n.subclassDebrisUntil;}}delete s.subclassCollapseRubble[r.id];continue;}
  for(const a of r.captives){const n=api.actor(s,a.id);if(n&&api.ownerLife(n)===a.life&&n.subclassDebrisId===r.id&&(!(n.subclassDebrisUntil>s.time)||!contains(s,r,n,api))){delete n.subclassDebrisId;delete n.subclassDebrisUntil;}}
  r.captives=r.captives.filter(a=>{const n=api.actor(s,a.id);return live(n)&&n.subclassDebrisId===r.id&&api.ownerLife(n)===a.life;});
 }
 if(s.subclassCollapseRubble&&!Object.keys(s.subclassCollapseRubble).length)delete s.subclassCollapseRubble;
 if(s.subclassCollapsePlans&&!Object.keys(s.subclassCollapsePlans).length)delete s.subclassCollapsePlans;
}
