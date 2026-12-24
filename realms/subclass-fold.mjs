// Spatial folds are material-conserving real creases in the editable hex
// surface. No teleportation, no invented map coordinates or player consent.
import {terrainHex,hexKey,hexCenter,hexCentersInRadius,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {groundHeight,sameRealmLand,gradeAllows} from './world.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';
import {clearFoldSpanHazards} from './subclass-span.mjs';
import {clearFoldTraps} from './subclass-traps.mjs';
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),key=p=>hexKey(...terrainHex(p.x,p.y));
const around=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],done=new WeakSet();
export const foldLockedAt=(s,x,y)=>s.fineEarth?.[hexKey(...terrainHex(x,y))]?.subclassFoldUntil>s.time;
export const foldLockedCoarse=(s,x,y)=>!!s.fineEarth&&[...hexCentersInRadius(x+.5,y+.5,.98,TERRAIN_HEX_RADIUS)].some(q=>s.fineEarth[hexKey(q.q,q.r)]?.subclassFoldUntil>s.time);
export function foldConsent(s,p,caster,enabled,api){
 if(!enabled){if(!caster||p.subclassFoldConsent?.caster===caster.id)delete p.subclassFoldConsent;return true;}
 if(!live(p)||!live(caster)||!api.foldConsentEligible(s,p,caster))return false;
 p.subclassFoldConsent={caster:caster.id,casterLife:api.ownerLife(caster),life:api.ownerLife(p),until:s.time+30*(api.wallRate??.3)};return true;
}
export function foldConsentValid(s,p,c,api){const r=p?.subclassFoldConsent;return !!r&&r.until>s.time&&r.caster===c.id&&r.casterLife===api.ownerLife(c)&&r.life===api.ownerLife(p);}
function foldGeometry(ctx,at){
 const {s,p,v,api}=ctx,bank=s.fineEarth??{};
 if(p.inside||at.inside||!sameRealmLand(s,p,at)||api.golemRuntime.cover(s,p,at))return null;
 const [q,r]=terrainHex(at.x,at.y),center={...hexCenter(q,r,TERRAIN_HEX_RADIUS),q,r},neighbors=around.map(([a,b])=>({...hexCenter(q+a,r+b,TERRAIN_HEX_RADIUS),q:q+a,r:r+b}));
 // Orient the central crease longitudinally along the cast direction.
 const rank=neighbors.map((n,i)=>({i,d:(n.x-center.x)*v.x+(n.y-center.y)*v.y})).sort((a,b)=>b.d-a.d),central=new Set([rank[0].i,rank[5].i]);
 const rows=[{...center,crease:true,delta:-.22},...neighbors.map((n,i)=>({...n,crease:central.has(i),delta:central.has(i)?-.22:.165}))].map(h=>({...h,key:hexKey(h.q,h.r)}));
 if(rows.some(h=>{const e=bank[h.key];return !api.terrainAllowed(s,p,h.x,h.y)||!sameRealmLand(s,p,h)||api.golemRuntime.cover(s,at,h)||!api.foldTerrainClear(s,p,h)||e?.opened||e?.cuts||e?.pools||e?.fill||e?.wardLift||e?.graveDepth||e?.magicFault||e?.subclassChasm||e?.magicLift||Math.abs((e?.magicGrade??0)+h.delta)>4;}))return null;
 if(Object.keys(bank).length+rows.filter(h=>!bank[h.key]).length>VOXEL_EDIT_MAX)return null;
 return {center,rows,keys:new Set(rows.map(h=>h.key)),trough:new Set(rows.filter(h=>h.crease).map(h=>h.key))};
}
function pairPlan(ctx,at,shape,clearing){
 const {s,p,api}=ctx;
 const fineEarth={...s.fineEarth};for(const h of shape.rows){const e={...fineEarth[h.key]};e.magicGrade=(e.magicGrade??0)+h.delta-(clearing?(e.subclassRubble??0):0);fineEarth[h.key]=e;}
 const trial={...s,fineEarth,mapRevision:(s.mapRevision??0)+1};
 const allies=Object.values(s.players??{}).filter(q=>q!==p&&live(q)&&gap(q,p)<=6&&api.foldConsentEligible(s,q,p)&&foldConsentValid(s,q,p,api)&&api.foldMoveAllowed(s,q));
 const choices=[];
 for(let i=0;i<allies.length;i++)for(let j=i+1;j<allies.length;j++){
  const a=allies[i],b=allies[j],d=gap(a,b);if(d<1.05||d>6)continue;
  const middle={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};if(gap(middle,at)>.95)continue;
  const ux=(b.x-a.x)/d,uy=(b.y-a.y)/d,ta={x:middle.x-ux*.40,y:middle.y-uy*.40},tb={x:middle.x+ux*.40,y:middle.y+uy*.40};
  if(!api.foldPullPath(trial,a,ta)||!api.foldPullPath(trial,b,tb))continue;
  choices.push({a,b,ta,tb,score:gap(middle,at)});
 }
 return choices.sort((a,b)=>a.score-b.score)[0]??null;
}
function plan(ctx,at){
 const {s,p,api,plan}=ctx,has=mode=>plan.ops.some(o=>o.action==='foldSpace'&&o.mode===mode);
 const shape=foldGeometry(ctx,at);if(!shape)return null;
 const pair=has('pull')?pairPlan(ctx,at,shape,has('clear')):null;if(has('pull')&&!pair)return null;
 return {shape,pair,lock:has('lock'),crush:has('crush'),clear:has('clear')};
}
export function canApplyFold(ctx,at){return done.has(ctx.plan)||!!plan(ctx,at);}
export function applyFold(ctx,at){
 if(done.has(ctx.plan))return true;const r=plan(ctx,at);if(!r)return false;
 const {s,p,api}=ctx,bank=s.fineEarth??={},until=s.time+6*(api.wallRate??.3);
 for(const h of r.shape.rows){const e=bank[h.key]??={};
  if(r.clear&&e.subclassRubble>0){e.magicGrade=(e.magicGrade??0)-e.subclassRubble;if(e.magicMaterial==='stone'&&Object.hasOwn(e,'subclassRubbleMaterialPrior')){if(e.subclassRubbleMaterialPrior==null)delete e.magicMaterial;else e.magicMaterial=e.subclassRubbleMaterialPrior;}delete e.subclassRubble;delete e.subclassRubbleMaterialPrior;}
  e.magicGrade=(e.magicGrade??0)+h.delta;
  if(r.lock)e.subclassFoldUntil=until;
 }
 if(r.clear){clearFoldTraps(s,r.shape.keys,api);clearFoldSpanHazards(s,r.shape.keys);for(const [id,f] of Object.entries(s.elementalWorld?.fires??{}))if(!f.inside&&r.shape.keys.has(key(f)))delete s.elementalWorld.fires[id];}
 api.terrainChanged(s,r.shape.rows);
 if(r.crush)for(const n of api.near(s,r.shape.center.x,r.shape.center.y,1.3))if(n!==p&&live(n)&&r.shape.trough.has(key(n))&&api.foldGroundFoe(s,p,n))api.foldCrush(s,p,n);
 if(r.pair){const id='fold-'+(s.subclassFoldSerial=(s.subclassFoldSerial??0)+1),pair=r.pair,actors=[{n:pair.a,to:pair.ta},{n:pair.b,to:pair.tb}].map(({n,to})=>({id:n.id,role:n.role,life:api.ownerLife(n),from:{x:n.x,y:n.y},to}));
  // Fold support alters the real grade. Recheck against the newly edited
  // terrain and use a timed voluntary path, never snap through an obstacle.
  if(actors.every(a=>api.foldPullPath(s,s.players[a.role],a.to))){
   const duration=.85;(s.subclassFoldMoves??={})[id]={id,caster:p.id,life:api.ownerLife(p),actors,duration,elapsed:0};
   for(const a of actors){const n=s.players[a.role],d=gap(a.from,a.to)||1;n.subclassPierVaultUntil=s.time+duration*(api.wallRate??.3);api.pierVaultStart(s,n,{vx:(a.to.x-a.from.x)/d,vy:(a.to.y-a.from.y)/d});}
  }
 }
 api.cue(s,{x:r.shape.center.x,y:r.shape.center.y,mode:'impact',radius:.85,color:'#b0ac94',lifetime:.45,name:'Folded terrain'});
 done.add(ctx.plan);return true;
}
export function stepFoldMoves(s,api,dt){
 for(const r of Object.values(s.subclassFoldMoves??{})){
  const caster=api.actor(s,r.caster),b=Math.min(1,(r.elapsed+dt)/r.duration),rows=r.actors.map(a=>({row:a,n:s.players?.[a.role],to:{x:a.from.x+(a.to.x-a.from.x)*b,y:a.from.y+(a.to.y-a.from.y)*b}}));
  const valid=live(caster)&&api.ownerLife(caster)===r.life&&rows.every(({row,n,to})=>live(n)&&api.ownerLife(n)===row.life&&foldConsentValid(s,n,caster,api)&&api.foldConsentEligible(s,n,caster,true)&&api.foldMoveAllowed(s,n,true)&&api.foldPullPath(s,n,to));
  if(valid){for(const {n,to} of rows){const old={x:n.x,y:n.y};Object.assign(n,to);api.slopeMotion(s,n,old);}r.elapsed=b*r.duration;}
  if(!valid||b>=1){delete s.subclassFoldMoves[r.id];for(const {row,n}of rows)if(n&&api.ownerLife(n)===row.life){delete n.subclassPierVaultUntil;api.pierVaultFinish(s,n,row,valid);}}
 }
 if(s.subclassFoldMoves&&!Object.keys(s.subclassFoldMoves).length)delete s.subclassFoldMoves;
}
