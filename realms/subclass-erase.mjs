import {hexCentersInRadius,hexKey,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {sameRealmLand} from './world.mjs';
import {eraseTrapCandidate,eraseOneTrap} from './subclass-traps.mjs';
import {elementalAreaDispelCandidate,dispelOneElementalArea} from './elemental-effects.mjs';
import {eraseSpanRoughAt,clearEraseSpanRough} from './subclass-span.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function wall(ctx,at){
 const {s,p,api}=ctx;return Object.values(s.walls??{}).flatMap(w=>{
  if(!api.eraseWallAllowed(s,p,w))return [];const pt=api.wallPoint(s,w,p);
  return pt&&gap(at,pt)<.85&&gap(p,pt)<=Math.max(2.5,ctx.plan.range??2.5)+.2?[{w,pt,d:gap(at,pt)}]:[];
 }).sort((a,b)=>a.d-b.d)[0]??null;
}
function path(ctx,at){
 const {s,p,api,v}=ctx;if(p.inside||at.inside)return [];
 const d=Math.min(3,gap(p,at)+.4),rows=[];
 for(const h of hexCentersInRadius(p.x,p.y,d+.5,TERRAIN_HEX_RADIUS)){
  const dx=h.x-p.x,dy=h.y-p.y,u=dx*v.x+dy*v.y,w=Math.abs(-dx*v.y+dy*v.x);if(u<.15||u>d||w>.48)continue;
  if(!sameRealmLand(s,p,h)||!api.terrainAllowed(s,p,h.x,h.y)||api.golemRuntime.cover(s,p,h))continue;
  const k=hexKey(h.q,h.r),e=s.fineEarth?.[k];if(e?.opened||e?.cuts||e?.pools||e?.wardLift||e?.graveDepth||e?.subclassChasm||!api.eraseGroundAllowed(s,h))continue;
  if(e?.subclassRubble>0||eraseSpanRoughAt(s,h.x,h.y))rows.push({...h,k});
 }return rows;
}
function field(ctx,at){
 const {s,p,api}=ctx,rows=[];
 const f=elementalAreaDispelCandidate(s,at,.8);if(f&&!api.golemRuntime.cover(s,p,f))rows.push({kind:'field',id:f.id,d:f.d});
 const t=eraseTrapCandidate(s,p,at,api);if(t)rows.push({kind:'trap',obj:t,d:gap(t,at)});
 for(const [id,f] of Object.entries(s.elementalWorld?.fires??{}))if(!f.inside&&!at.inside&&f.until>s.time&&gap(f,at)<.8&&sameRealmLand(s,p,f)&&!api.golemRuntime.cover(s,p,f))rows.push({kind:'fire',id,d:gap(f,at)});
 return rows.sort((a,b)=>a.d-b.d)[0]??null;
}
export function canApplyErase(ctx,o,at){return o.mode==='static'?ctx.api.eraseBuffsEligible(ctx.s,ctx.p,ctx.n):o.mode==='wall'?!!wall(ctx,at):o.mode==='path'?path(ctx,at).length>0:!!field(ctx,at);}
export function applyErase(ctx,o,at){
 const {s,p,api}=ctx;
 if(o.mode==='static')return api.eraseBuffs(s,p,ctx.n);
 if(o.mode==='wall'){const r=wall(ctx,at);return !!r&&api.eraseWall(s,p,r.w);}
 if(o.mode==='path'){const rows=path(ctx,at);if(!rows.length)return false;
  for(const h of rows){const e=s.fineEarth?.[h.k];if(!(e?.subclassRubble>0))continue;
   e.magicGrade=(e.magicGrade??0)-e.subclassRubble;if(e.magicMaterial==='stone'&&Object.hasOwn(e,'subclassRubbleMaterialPrior')){if(e.subclassRubbleMaterialPrior==null)delete e.magicMaterial;else e.magicMaterial=e.subclassRubbleMaterialPrior;}
   delete e.subclassRubble;delete e.subclassRubbleMaterialPrior;
  }
  clearEraseSpanRough(s,new Set(rows.map(h=>h.k)));api.terrainChanged(s,rows);return true;
 }
 const r=field(ctx,at);if(!r)return false;
 if(r.kind==='field')return dispelOneElementalArea(s,r.id);
 if(r.kind==='trap')return eraseOneTrap(s,r.obj,api);
 delete s.elementalWorld.fires[r.id];return true;
}
