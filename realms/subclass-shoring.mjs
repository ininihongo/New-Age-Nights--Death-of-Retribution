import {hexKey,terrainHex,hexCenter,hexCentersInRadius,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {excavationLayer,excavationVoidFloor,groundHeight,VOXEL_TENTHS,FINE_LAYER,EXCAVATION_LIMIT} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const done=new WeakSet();
const cost={wood:2};
// A real mined ceiling: at least five uninterrupted air layers beneath a
// thinned dirt cap. Reject wet, occupied or modified geological layers where
// the native dirt-fill representation could not conserve the actual material.
function roof(s,h){
 const row=s.fineEarth?.[hexKey(h.q,h.r)],top=row?.n??0;
 if(!row?.cuts||row.magicGrade||row.magicCut||row.magicLift||row.wardLift||row.graveDepth||row.roadLayers||row.pools&&Object.values(row.pools).some(v=>v>0))return null;
 const cap=excavationLayer(s,h.q,h.r,top),cut=row.cuts[top]??0;
 if(cap.material?.drop!=='dirt'||cap.remaining<=0||cap.remaining>VOXEL_TENTHS*.55||cut<45)return null;
 let bottom=top-1;while(bottom> -EXCAVATION_LIMIT&&row.cuts[bottom]===VOXEL_TENTHS)bottom--;
 bottom++;
 if(top-bottom<5||row.fill?.[top]||row.cuts[bottom]!==VOXEL_TENTHS)return null;
 const floor=excavationVoidFloor(s,h.q,h.r,bottom),ceiling=cap.z-FINE_LAYER;
 if(floor==null||ceiling-floor<.49)return null;
 return {...h,key:hexKey(h.q,h.r),row,top,bottom,floor,ceiling,cap};
}
function eligible(ctx,at){
 const {s,p,api}=ctx;
 return [...hexCentersInRadius(at.x,at.y,1.3,TERRAIN_HEX_RADIUS)].map(h=>roof(s,h)).filter(r=>r&&!r.row.subclassShore&&api.shoreAllowed(s,p,r)&&gap(p,r)<=Math.min(3,ctx.plan.range??2.5)+.15&&api.shoreVisible(s,p,r)).sort((a,b)=>gap(a,at)-gap(b,at));
}
function prepare(ctx,at){
 const {s,p,api,plan}=ctx,ops=plan.ops.filter(o=>o.action==='faultRoof'),collapse=ops.some(o=>o.mode==='collapse'),shore=ops.some(o=>o.mode==='shore'),rows=eligible(ctx,at);
 const supports=rows.filter(r=>api.shoreWorkBelow(s,p,r));
 // W may share this cast with E, but a prop can never hold the same cap that
 // is being collapsed. Choose the closest valid distinct pair.
 for(const support of shore?supports:[null]){
  const fall=collapse?rows.find(r=>r.key!==support?.key):null;
  if(collapse&&!fall||shore&&!api.canPayTrap(p,cost))continue;
  return {fall,support};
 }
 return null;
}
export function canApplyFaultRoof(ctx,at){return done.has(ctx.plan)||!!prepare(ctx,at);}
export function applyFaultRoof(ctx,at){
 if(done.has(ctx.plan))return true;
 const r=prepare(ctx,at);if(!r)return false;
 const {s,p,api}=ctx;
 if(r.support&&!api.payTrap(p,cost))return false;
 if(r.fall){
  const h=r.fall,row={...h.row,n:h.top-1,cuts:{...h.row.cuts},fill:{...h.row.fill},layers:{...h.row.layers},opened:true};
  // Slide the remaining actual cap directly into the lowest empty voxel.
  // No material is generated, destroyed, or moved through a sealed layer.
  row.cuts[h.top]=VOXEL_TENTHS;row.cuts[h.bottom]-=h.cap.remaining;row.fill[h.bottom]=(row.fill[h.bottom]??0)+h.cap.remaining;
  delete row.layers[h.top];
  while(row.n> -EXCAVATION_LIMIT&&row.cuts[row.n]===VOXEL_TENTHS)row.n--;
  s.fineEarth[h.key]=row;api.shoreChanged(s,h);
 }
 if(r.support){
  const h=r.support,posts={floor:h.floor,ceiling:h.ceiling};
  s.fineEarth[h.key]={...h.row,subclassShore:posts};
  (s.subclassShoring??={})[h.key]={owner:p.id,life:api.ownerLife(p),paid:s.freePlay?0:cost.wood};
  api.shoreChanged(s,h);
 }
 done.add(ctx.plan);return true;
}
export function removeShore(s,p,x,y,api){
 if(!Number.isFinite(x+y)||Math.abs(x)>8e5||Math.abs(y)>8e5)return false;
 const [q,r]=terrainHex(x,y),key=hexKey(q,r),row=s.fineEarth?.[key],h=roof(s,{q,r,...hexCenter(q,r,TERRAIN_HEX_RADIUS)}),record=s.subclassShoring?.[key];
 if(!row?.subclassShore||!record||record.owner!==p.id||record.life!==api.ownerLife(p)||!h||gap(p,h)>1.5||!api.shoreWorkBelow(s,p,h)||!api.shoreAllowed(s,p,h)||!api.shoreRecover(s,p,record.paid))return false;
 delete row.subclassShore;delete s.subclassShoring[key];api.shoreChanged(s,h);return true;
}
