import {constructionLotHexes,rectangleLotHexes} from './construction-footprint.mjs';
import {furnitureCorners} from './architecture.mjs';
import {hexCorners,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';

const cache=new WeakMap();
export function wayfarerLotHexes(site,fixture=false){
 if(!site||!Number.isFinite(site.x+site.y))return [];
 if(fixture&&(!(site.w>0)||!(site.d>0)||Math.max(site.w,site.d)>12))return [];
 if(!fixture&&(!(site.radius>0)||site.radius>12))return [];
 const stamp=[site.x,site.y,fixture,site.radius,site.w,site.d,site.angle].join('/');
 const prior=cache.get(site);
 if(prior?.stamp===stamp)return prior.tiles;
 const tiles=fixture?rectangleLotHexes(furnitureCorners(site,.07)):constructionLotHexes(site);
 cache.set(site,{stamp,tiles});
 return tiles;
}
export function addWayfarerClaimLot(mesh,site,ground,seen,color='#e4bd78'){
 const visible=wayfarerLotHexes(site).filter(seen);
 for(const t of visible){
  const h=(x,y)=>[x,y,ground(x,y)+.031];
  const center=h(t.x,t.y),ring=hexCorners(t.q,t.r,TERRAIN_HEX_RADIUS).map(p=>h(p.x,p.y));
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   const inner=v=>[v[0]*.875+center[0]*.125,v[1]*.875+center[1]*.125,v[2]*.875+center[2]*.125+.002];
   const c=inner(b),d=inner(a);
   mesh.tri(center,a,b,color,.10);
   mesh.tri(a,b,c,color,.43);mesh.tri(a,c,d,color,.43);
  }
 }
 return visible.length;
}
