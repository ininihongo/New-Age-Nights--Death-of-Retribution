import {hexCentersInRadius,hexCenter,hexCorners,hexKey,terrainHex,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {subclassChasmAt,sameRealmLand} from './world.mjs';
const contactMemo=new WeakMap();
const segmentDistance=(p,a,b)=>{const x=b.x-a.x,y=b.y-a.y,d=x*x+y*y,t=d?Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/d)):0;return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);};
export function markSharpChasm(s,p,cells,api,kind="chasm"){
 const bank=s.subclassSharpEdges??={};
 for(const h of cells){const k=hexKey(h.q,h.r);bank[k]={owner:p.id,life:api.ownerLife(p),kind};s.fineEarth[k].subclassSharpEdge=true;if(kind==="fault")s.fineEarth[k].subclassFaultJagged=true;}
}
export function jaggedGroundAt(s,x,y){const row=s.fineEarth?.[hexKey(...terrainHex(x,y))];return !!row?.subclassSharpEdge&&(subclassChasmAt(s,x,y)||row.subclassFaultJagged&&row.magicFault&&row.magicCut>=.19&&row.magicGrade<=-.19);}
// Only an exposed boundary of an actual impassable tear has sharp contact.
// The full center and the edges between two chasm cells are not hazards.
function nearSharp(s,p){
 if(!s.subclassSharpEdges)return null;
 let best=null;
 for(const h of hexCentersInRadius(p.x,p.y,.65,TERRAIN_HEX_RADIUS)){
  const key=hexKey(h.q,h.r),r=s.subclassSharpEdges[key];if(!r||!jaggedGroundAt(s,h.x,h.y))continue;
  const corners=hexCorners(h.q,h.r,TERRAIN_HEX_RADIUS);
  for(let i=0;i<6;i++){const a=corners[i],b=corners[(i+1)%6],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},gap=Math.hypot(mid.x-h.x,mid.y-h.y)||1;
   const outer={x:mid.x+(mid.x-h.x)/gap*.10,y:mid.y+(mid.y-h.y)/gap*.10};if(jaggedGroundAt(s,outer.x,outer.y))continue;
   const d=segmentDistance(p,a,b);if(d>.17)continue;if(!best||d<best.d)best={...r,key,d,a,b};
  }
 }return best;
}
export function sharpEdgeMotion(s,n,x,y,api){
 if(!s.subclassSharpEdges||!api.sharpEdgeGround(s,n)||Math.hypot(n.x-x,n.y-y)>.95){contactMemo.delete(n);return;}
 const hit=nearSharp(s,n);if(!hit){contactMemo.delete(n);return;}
 const p=api.actor(s,hit.owner),prior=contactMemo.get(n);if(!p||api.ownerLife(p)!==hit.life||!sameRealmLand(s,p,n)||!api.golemRuntime.hostile(s,p,n))return;
 if(prior?.life===api.ownerLife(n)&&prior?.until>s.time)return;
 // Require actual approach/contact from the ground; no repeated ticks for
 // merely remaining near the edge, and no receipt while flying.
 const old=segmentDistance({x,y},hit.a,hit.b);if(old<hit.d-.01)return;
 contactMemo.set(n,{life:api.ownerLife(n),until:s.time+6*(api.wallRate??.3)});
 api.sharpEdgeHit(s,p,n,hit.kind==="fault"?6:8);
}
