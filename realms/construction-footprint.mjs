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
