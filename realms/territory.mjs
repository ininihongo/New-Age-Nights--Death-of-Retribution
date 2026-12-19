// Claim cells are pointy hexes in continuous world coordinates. Persist compact
// owner runs per axial row, not one property per tile. The old square claims
// dictionary remains a read-through layer so a save does not lose land.
import {hexCenter,worldHex,hexCorners,hexCentersInRadius,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
const territoryLegacySide=16,territoryScaleX=Math.sqrt(3)*TERRAIN_HEX_RADIUS,territoryScaleY=1.5*TERRAIN_HEX_RADIUS;
const territoryStride=64;
const territoryBase={id:'base',dx:0,dy:0};
const territoryAreas=s=>s.atlas?.length?[territoryBase,...s.atlas]:[territoryBase];
function territoryArea(s,x,y){
 for(const a of s.atlas??[]){
  if(x>=(a.west??a.l)&&x<(a.east??a.r)&&y>=(a.north??a.t)&&y<(a.south??a.b))return a;
 }
 return territoryBase;
}
const territoryBlock=q=>Math.floor(q/territoryStride);
const territoryRowId=(a,r,block)=>a.id+':'+r+':'+block;
const territoryInsideWorld=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=1e8&&Math.abs(y)<=1e8;
const territoryLegacyAt=(s,x,y)=>s.claims?.[Math.floor(x/territoryLegacySide)+','+Math.floor(y/territoryLegacySide)];
export function enableHexTerritory(s){
 if(s.hexTerritory===1)return false;
 s.hexTerritory=1;s.hexClaims??={};
 s.mapRevision=(s.mapRevision??0)+1;
 return true;
}
function territoryRunAt(rows,q){
 for(const row of rows??[]){if(q<row[0])break;if(q<=row[1])return row[2];}
}
function territoryModernAt(s,x,y){
 if(!s.hexClaims)return;
 const a=territoryArea(s,x,y),[q,r]=worldHex(x-a.dx,y-a.dy,TERRAIN_HEX_RADIUS);
 return territoryRunAt(s.hexClaims[territoryRowId(a,r,territoryBlock(q))],q);
}
export function territoryAt(s,x,y){
 if(!territoryInsideWorld(x,y))return;
 return territoryLegacyAt(s,x,y)??territoryModernAt(s,x,y);
}
export function buildingClaimRadius(b){
 const size=Number.isFinite(b?.radius)?Math.min(5,Math.max(.25,b.radius)):1;
 if(b?.type==='flag')return 12+size*4;
 return 4+size*7;
}
function territoryPut(s,a,q,r,owner){
 const key=territoryRowId(a,r,territoryBlock(q)),rows=(s.hexClaims??={})[key]??[],out=[];
 let start=q,end=q,placed=false;
 for(const row of rows){
  if(row[0]<=q&&row[1]>=q)return false;
  if(row[2]===owner&&row[1]+1===start){start=row[0];continue;}
  if(row[2]===owner&&row[0]-1===end){end=row[1];continue;}
  if(!placed&&row[0]>end){out.push([start,end,owner]);placed=true;}
  out.push(row);
 }
 if(!placed)out.push([start,end,owner]);
 s.hexClaims[key]=out;return true;
}
export function claimTerritoryRadius(s,x,y,reach,owner,allowed=()=>true){
 if(!territoryInsideWorld(x,y)||!Number.isFinite(reach)||reach<=0||reach>52||typeof owner!=='string'||!owner)return 0;
 const a=territoryArea(s,x,y);let count=0;
 for(const t of hexCentersInRadius(x-a.dx,y-a.dy,reach,TERRAIN_HEX_RADIUS)){
  const tx=t.x+a.dx,ty=t.y+a.dy;
  if(territoryArea(s,tx,ty)!==a||territoryAt(s,tx,ty)||!allowed(tx,ty))continue;
  if(territoryPut(s,a,t.q,t.r,owner))count++;
 }
 return count;
}
// Claim the civic footprint without replacing any existing owner.
export function claimTerritoryRegion(s,bounds,owner,allowed){
 const {left,right,top,bottom}=bounds;
 if(right-left>130||bottom-top>130||right<=left||bottom<=top||typeof owner!=='string')return 0;
 const a=territoryArea(s,(left+right)*.5,(top+bottom)*.5);
 const low=Math.ceil((top-a.dy)/territoryScaleY),high=Math.floor((bottom-a.dy)/territoryScaleY);
 let added=0;
 for(let r=low;r<=high;r++){
  const start=Math.ceil((left-a.dx)/territoryScaleX-r*.5),end=Math.floor((right-a.dx)/territoryScaleX-r*.5);
  for(let q=start;q<=end;q++){
   const x=(q+r*.5)*territoryScaleX+a.dx,y=r*territoryScaleY+a.dy;
   if(territoryArea(s,x,y)!==a||territoryLegacyAt(s,x,y)||territoryRunAt(s.hexClaims?.[territoryRowId(a,r,territoryBlock(q))],q)||!allowed(x,y))continue;
   if(territoryPut(s,a,q,r,owner))added++;
  }
 }
 return added;
}
// Legacy square ownership is deliberately not redistributed. Iterators cover
// only newly acquired hexes; callers can still draw legacy edges separately.
export function territoryCells(s,x0,y0,x1,y1){return territoryMatchingCells(s,x0,y0,x1,y1);}
function* territoryMatchingCells(s,x0,y0,x1,y1,denied=null){
 if(!s.hexClaims||![x0,y0,x1,y1].every(Number.isFinite)||x1<x0||y1<y0)return;
 for(const a of territoryAreas(s)){
  const left=Math.max(x0,a.west??a.l??-Infinity),right=Math.min(x1,a.east??a.r??Infinity);
  const top=Math.max(y0,a.north??a.t??-Infinity),bottom=Math.min(y1,a.south??a.b??Infinity);
  if(left>right||top>bottom)continue;
  const startR=Math.ceil((top-a.dy)/territoryScaleY-1e-9),endR=Math.floor((bottom-a.dy)/territoryScaleY+1e-9);
  for(let r=startR;r<=endR;r++){
   const startQ=Math.ceil((left-a.dx)/territoryScaleX-r*.5-1e-9),endQ=Math.floor((right-a.dx)/territoryScaleX-r*.5+1e-9);
   for(let block=territoryBlock(startQ);block<=territoryBlock(endQ);block++){
    for(const [lo,hi,owner] of s.hexClaims[territoryRowId(a,r,block)]??[]){
     const first=Math.max(startQ,lo),last=Math.min(endQ,hi);
     // Ownership is identical for the entire run. Permission tests are pure
     // owner predicates; do not expand all the friendly hexes in a town.
     if(first>last||denied&&!denied(owner))continue;
     for(let q=first;q<=last;q++){
      const p=hexCenter(q,r,TERRAIN_HEX_RADIUS);p.x+=a.dx;p.y+=a.dy;
      if(territoryArea(s,p.x,p.y)===a&&!territoryLegacyAt(s,p.x,p.y))yield {...p,q,r,owner,dx:a.dx,dy:a.dy};
     }
    }
   }
  }
 }
}
export function territoryCount(s,owner){
 let n=0;
 for(const rows of Object.values(s.hexClaims??{}))for(const [lo,hi,id] of rows)if(id===owner)n+=hi-lo+1;
 return n;
}
export function releaseHexTerritory(s,match,keep=null){
 let removed=0;
 for(const [key,rows] of Object.entries(s.hexClaims??{})){
  const next=rows.filter(row=>!match(row[2])||keep?.(row,key));
  if(next.length===rows.length)continue;
  removed+=rows.length-next.length;
  if(next.length)s.hexClaims[key]=next;else delete s.hexClaims[key];
 }
 return removed;
}
export function carryHexTerritory(s,flag,x,y,u,v){
 if(!s.hexClaims)return false;
 const area=territoryArea(s,x,y),into=territoryArea(s,u,v);
 if(area!==into)return false;
 const [q0,r0]=worldHex(x-area.dx,y-area.dy,TERRAIN_HEX_RADIUS),[q1,r1]=worldHex(u-area.dx,v-area.dy,TERRAIN_HEX_RADIUS);
 if(q0===q1&&r0===r1)return false;
 const mark=area.id+':',dq=q1-q0,dr=r1-r0,rows=[];
 // Identify first, then move: old cells from this banner do not block the
 // overlap of its source and destination, but any competing claim does.
 releaseHexTerritory(s,id=>id===flag,(span,key)=>{
  if(!key.startsWith(mark))return true;
  const r=Number(key.slice(mark.length).split(':')[0]);rows.push([r,span]);
  return false;
 });
 for(const [r,[lo,hi]] of rows)for(let q=lo;q<=hi;q++){
  const n=q+dq,m=r+dr,c=hexCenter(n,m,TERRAIN_HEX_RADIUS),xx=c.x+area.dx,yy=c.y+area.dy;
  if(territoryArea(s,xx,yy)===area&&!territoryAt(s,xx,yy))territoryPut(s,area,n,m,flag);
 }
 return !!rows.length;
}
const territoryDistToEdge=(x,y,a,b)=>{
 const dx=b.x-a.x,dy=b.y-a.y,m=dx*dx+dy*dy;
 const t=m?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/m)):0;
 return (x-a.x-t*dx)**2+(y-a.y-t*dy)**2;
};
const territoryCross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function territorySegmentNearEdge(a,b,c,d,reach2){
 const cross=(territoryCross(a,b,c)*territoryCross(a,b,d)<=0&&territoryCross(c,d,a)*territoryCross(c,d,b)<=0&&
  Math.min(a.x,b.x)<=Math.max(c.x,d.x)&&Math.min(c.x,d.x)<=Math.max(a.x,b.x)&&
  Math.min(a.y,b.y)<=Math.max(c.y,d.y)&&Math.min(c.y,d.y)<=Math.max(a.y,b.y));
 return cross||Math.min(territoryDistToEdge(a.x,a.y,c,d),territoryDistToEdge(b.x,b.y,c,d),
  territoryDistToEdge(c.x,c.y,a,b),territoryDistToEdge(d.x,d.y,a,b))<reach2-1e-9;
}
// A capsule covers a float road segment; a circle is the degenerate case
// used for foundations. Ignore mere tangency at a territorial edge.
export function territoryConflicts(s,a,b,reach,denied){
 if(!s.hexClaims)return false;
 const padding=reach+TERRAIN_HEX_RADIUS+1e-9;
 for(const c of territoryMatchingCells(s,Math.min(a.x,b.x)-padding,Math.min(a.y,b.y)-padding,
  Math.max(a.x,b.x)+padding,Math.max(a.y,b.y)+padding,denied)){
  const corners=hexCorners(c.q,c.r,TERRAIN_HEX_RADIUS).map(p=>({x:p.x+c.dx,y:p.y+c.dy}));
  if(corners.every((p,i)=>territoryCross(p,corners[(i+1)%6],a)>=-1e-9)||
     corners.every((p,i)=>territoryCross(p,corners[(i+1)%6],b)>=-1e-9)||
     corners.some((p,i)=>territorySegmentNearEdge(a,b,p,corners[(i+1)%6],reach*reach)))return true;
 }
 return false;
}
// Physical soil/water keeps its existing square storage keys so saves do not
// resample. Editing a backing cell must not touch a protected hex anywhere in it.
export function territoryTileConflicts(s,x,y,denied){
 if(!s.hexClaims)return false;
 const radius=TERRAIN_HEX_RADIUS,R=radius+1e-9;
 const box=[{x,y},{x:x+1,y},{x:x+1,y:y+1},{x,y:y+1}];
 const inBox=p=>p.x>x+1e-9&&p.x<x+1-1e-9&&p.y>y+1e-9&&p.y<y+1-1e-9;
 for(const c of territoryMatchingCells(s,x-R,y-R,x+1+R,y+1+R,denied)){
  if(inBox(c))return true;
  const hex=hexCorners(c.q,c.r,radius).map(p=>({x:p.x+c.dx,y:p.y+c.dy}));
  if(hex.some(inBox)||box.some(p=>hex.every((a,i)=>territoryCross(a,hex[(i+1)%6],p)>1e-9)))return true;
  if(hex.some((p,i)=>box.some((b,j)=>territorySegmentNearEdge(p,hex[(i+1)%6],b,box[(j+1)%4],0))))return true;
 }
 return false;
}
// Validation and namespace helpers for transaction-safe atlas stitching.
export function territoryRecordBounds(s,visit){
 const areas=new Map(territoryAreas(s).map(a=>[a.id,a]));
 for(const [key,runs] of Object.entries(s.hexClaims??{})){
  const m=/^([a-z0-9-]+):(-?\d+):(-?\d+)$/.exec(key),a=m&&areas.get(m[1]);
  const r=m?Number(m[2]):NaN,block=m?Number(m[3]):NaN;
  if(!a||!Number.isSafeInteger(r)||!Number.isSafeInteger(block)||!Array.isArray(runs)||!runs.length||runs.length>territoryStride)
   throw Error('A saved territory row is invalid.');
  let prev=-Infinity;
  for(const run of runs){
   if(!Array.isArray(run)||run.length!==3)throw Error('A saved territory sector is invalid.');
   const [lo,hi,owner]=run;
   if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo<=prev||hi<lo||territoryBlock(lo)!==block||
    territoryBlock(hi)!==block||typeof owner!=='string'||!owner)throw Error('A saved territory sector is invalid.');
   prev=hi;
   for(const q of [lo,hi]){
    const p=hexCenter(q,r,TERRAIN_HEX_RADIUS);
    visit(p.x+a.dx,p.y+a.dy,TERRAIN_HEX_RADIUS);
   }
  }
 }
}
export function shiftedTerritoryRows(source,annex,rename){
 const rows={};
 for(const [key,runs] of Object.entries(source.hexClaims??{})){
  if(!key.startsWith('base:'))throw Error('Nested territory cannot be imported.');
  rows[annex.id+key.slice(4)]=runs.map(([lo,hi,owner])=>{
   const id=rename(owner);
   if(!id)throw Error('A territory claim points to a missing settlement flag. Repair the source save before transferring.');
   return [lo,hi,id];
  });
 }
 return rows;
}
