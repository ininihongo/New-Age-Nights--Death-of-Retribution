// Seed a politically adjacent frontier, not a disconnected copy of a town.
// The proposed footprint is never written until the emigrants arrive with their
// cargo. Existing owner runs are the authority, including irregular borders.
import {SIDE,cellKey,terrain,waterTile,sameRealmLand,realmLocalCoordinates,hash,chunkAt,sitesFor} from './world.mjs';
import {territoryAt,territoryCells,territoryConflicts} from './territory.mjs';
import {hexCenter,neighbors,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';

const colonyDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const colonyNeutral=(s,p)=>!territoryAt(s,p.x,p.y);
export function colonyFrontierTouches(s,parent,point,claimRadius=16){
 if(!parent?.flag||!Number.isFinite(point?.x+point?.y+claimRadius)||(claimRadius<3||claimRadius>52)||
    !colonyNeutral(s,point)||!sameRealmLand(s,parent,point))return false;
 if(s.hexTerritory===1){
  const {x,y}=point,limit=claimRadius+TERRAIN_HEX_RADIUS*2;
  for(const q of territoryCells(s,x-limit,y-limit,x+limit,y+limit)){
   if(q.owner!==parent.flag||colonyDistance(q,point)>limit)continue;
   // The new radius must include an unowned hex sharing an edge with a
   // parental hex; touching a bounding rectangle or corner isn't enough.
   for(const [dq,dr] of neighbors){
    const c=hexCenter(q.q+dq,q.r+dr,TERRAIN_HEX_RADIUS),adjacent={x:c.x+q.dx,y:c.y+q.dy};
    if(colonyDistance(adjacent,point)<=claimRadius-.04&&colonyNeutral(s,adjacent)&&sameRealmLand(s,parent,adjacent))return true;
   }
  }
  // Legacy square overlays can still exist in modern saves; verify their
  // actual edge at a finer interval rather than erasing that compatibility.
  if(!Object.keys(s.claims??{}).length)return false;
 }
 const a=Math.floor(point.x/SIDE),b=Math.floor(point.y/SIDE);
 for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
  if(s.claims?.[cellKey(i,j)]!==parent.flag)continue;
  const px=Math.max(i*SIDE,Math.min((i+1)*SIDE,point.x)),py=Math.max(j*SIDE,Math.min((j+1)*SIDE,point.y));
  if(s.hexTerritory===1){
   if(Math.hypot(point.x-px,point.y-py)<claimRadius-.6)return true;
  }else if(Math.abs(i-a)+Math.abs(j-b)===1)return true;
 }
 return false;
}
function colonyAvoidForeign(s,parent,q,claimRadius){
 const owner=territoryAt(s,q.x,q.y);if(owner)return true;
 const radius=Math.max(2,claimRadius-1);
 if(s.hexTerritory===1&&territoryConflicts(s,q,q,radius,owner=>owner!==parent.flag))return true;
 // For square maps and mixed saves, guard against handing a new settlement
 // somebody else's neighborhood near the edge of its intended claim.
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6,x=q.x+Math.cos(a)*radius,y=q.y+Math.sin(a)*radius;
  const owner=s.claims?.[cellKey(Math.floor(x/SIDE),Math.floor(y/SIDE))];
  if(owner&&owner!==parent.flag)return true;
 }
 return false;
}
export function pickColonyFrontier(s,parent,{attempt=0,claimRadius=16,buildable=()=>true}={}){
 if(!parent?.flag||!Number.isFinite(parent.x+parent.y+claimRadius)||(claimRadius<3||claimRadius>52))return null;
 const base=s.buildings?.[parent.flag]??parent;
 if(territoryAt(s,base.x,base.y)!==parent.flag)return null;
 const loc=realmLocalCoordinates(s,base.x,base.y),salt=18210+(Number.isSafeInteger(attempt)?attempt%941:0);
 const start=hash(loc.seed,loc.x,loc.y,salt)*Math.PI*2;
 const seen=new Set();
 // Thirty-six directions, scrambled by a prime stride. Follow the actual
 // border even when a large suburb sticks out more than the town's center.
 for(let i=0;i<36;i++){
  const angle=start+((i*13)%36)*Math.PI/18,dx=Math.cos(angle),dy=Math.sin(angle);
  let boundary=null,neutral=0;
  for(let r=0;r<=109;r+=1){
   const x=base.x+dx*r,y=base.y+dy*r,owner=territoryAt(s,x,y);
   if(owner===parent.flag){boundary={x,y};neutral=0;}
   else if(boundary&&++neutral>=9)break;
  }
  if(!boundary)continue;
  const cycle=hash(loc.seed,loc.x+i,loc.y,salt+941),offsets=[.56+cycle*.29,.43,.68,.34,.84];
  for(const ratio of offsets){
   const x=Math.round((boundary.x+dx*claimRadius*ratio)*40)/40;
   const y=Math.round((boundary.y+dy*claimRadius*ratio)*40)/40;
   const q={x,y,borderX:boundary.x,borderY:boundary.y},tile=cellKey(Math.floor(x),Math.floor(y));
   if(seen.has(tile))continue;seen.add(tile);
   const intended=sitesFor(s,...chunkAt(x,y),s.settlementGen);
   if(intended&&intended.id!==parent.id||waterTile(terrain(s,x,y))||terrain(s,x,y)==='peak'||!sameRealmLand(s,parent,q)||
      !colonyNeutral(s,q)||!buildable(q)||
      !colonyFrontierTouches(s,parent,q,claimRadius)||colonyAvoidForeign(s,parent,q,claimRadius))continue;
   return q;
  }
 }
 return null;
}
