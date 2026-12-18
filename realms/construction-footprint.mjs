import {hexCorners,hexesOverRect,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';

// The lot occupied by an existing building or staked construction site.
// The extra gap used when placing another lot is not part of this footprint.
export const CONSTRUCTION_LOT_SCALE=1.09;
export const constructionLotRadius=site=>site?.radius*CONSTRUCTION_LOT_SCALE;
export function constructionLotContains(site,x,y){
 const r=constructionLotRadius(site);
 return r>0&&Number.isFinite(x+y+site.x+site.y+r)&&
  (x-site.x)**2+(y-site.y)**2<=r*r+1e-9;
}
function overlapsLot(site,q,r,rr){
 const pts=hexCorners(q,r,TERRAIN_HEX_RADIUS);
 let contains=true;
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],dx=b.x-a.x,dy=b.y-a.y,ux=site.x-a.x,uy=site.y-a.y;
  const z=Math.max(0,Math.min(1,(ux*dx+uy*dy)/(dx*dx+dy*dy)));
  // This covers a partial intersection even when neither center lies
  // in the other's shape. A tangent-only contact isn't occupied.
  if((ux-z*dx)**2+(uy-z*dy)**2<rr-1e-10)return true;
  if(dx*uy-dy*ux<0)contains=false;
 }
 return contains;
}
export function constructionLotHexes(site){
 const reach=constructionLotRadius(site);
 if(!(reach>0)||!Number.isFinite(site.x+site.y+reach))return [];
 const {x,y}=site,rr=reach*reach,tiles=[];
 for(const tile of hexesOverRect(x-reach,y-reach,x+reach,y+reach,TERRAIN_HEX_RADIUS))
  if(overlapsLot(site,tile.q,tile.r,rr))tiles.push(tile);
 return tiles;
}

// Compare the actual occupied terrain hexes, using their centers against the
// same outline shown to the player. A center on the boundary counts as in.
export function constructionLotHalfWithin(tiles,zone){
 if(!tiles.length||!zone||!(zone.radius>0)||!Number.isFinite(zone.x+zone.y+zone.radius))return false;
 const threshold=Math.ceil(tiles.length/2),r2=zone.radius**2+1e-9;
 let inside=0;
 for(const {x,y} of tiles)
  if((x-zone.x)**2+(y-zone.y)**2<=r2&&++inside>=threshold)return true;
 return false;
}

// Use real surface extents, not corner-only sampling. Touching at one
// point or edge does not reserve either property's neighbouring cell.
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function separates(a,b,aPoints,bPoints){
 const dx=b.x-a.x,dy=b.y-a.y;
 const span=points=>{const values=points.map(p=>dx*p.y-dy*p.x);return [Math.min(...values),Math.max(...values)];};
 const [l,r]=span(aPoints),[u,v]=span(bPoints);
 return Math.min(r,v)-Math.max(l,u)<=1e-9;
}
export function rectangleLotHexes(coordinates){
 const p=coordinates.map(([x,y])=>({x,y})),x=p.map(q=>q.x),y=p.map(q=>q.y);
 if(p.length!==4||!p.every(q=>Number.isFinite(q.x+q.y)))return [];
 const out=[];
 for(const c of hexesOverRect(Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y),TERRAIN_HEX_RADIUS)){
  const h=hexCorners(c.q,c.r,TERRAIN_HEX_RADIUS);
  if(!p.some((a,i)=>separates(a,p[(i+1)%4],p,h))&&!h.some((a,i)=>separates(a,h[(i+1)%6],p,h)))out.push(c);
 }
 return out;
}
function pointEdge2(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
 const t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;
 return (p.x-a.x-dx*t)**2+(p.y-a.y-dy*t)**2;
}
function segmentTouches(a,b,c,d,r2){
 const crossing=cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0&&
  Math.min(a.x,b.x)<=Math.max(c.x,d.x)&&Math.min(c.x,d.x)<=Math.max(a.x,b.x)&&
  Math.min(a.y,b.y)<=Math.max(c.y,d.y)&&Math.min(c.y,d.y)<=Math.max(a.y,b.y);
 return crossing||Math.min(pointEdge2(a,c,d),pointEdge2(b,c,d),pointEdge2(c,a,b),pointEdge2(d,a,b))<r2-1e-9;
}
export function pathLotHexes(a,b,radius){
 if(!Number.isFinite(a.x+a.y+b.x+b.y+radius)||!(radius>0))return [];
 const out=[];
 for(const c of hexesOverRect(Math.min(a.x,b.x)-radius,Math.min(a.y,b.y)-radius,
   Math.max(a.x,b.x)+radius,Math.max(a.y,b.y)+radius,TERRAIN_HEX_RADIUS)){
  const h=hexCorners(c.q,c.r,TERRAIN_HEX_RADIUS);
  if(h.every((p,i)=>cross(p,h[(i+1)%6],a)>=-1e-9)||h.every((p,i)=>cross(p,h[(i+1)%6],b)>=-1e-9)||
     h.some((p,i)=>segmentTouches(a,b,p,h[(i+1)%6],radius*radius)))out.push(c);
 }
 return out;
}
