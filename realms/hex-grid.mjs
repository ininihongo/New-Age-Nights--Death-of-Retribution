// Pointy axial coordinates. Public world x/y remain continuous, with fractional
// axial coordinates used only to select the owning cell.
const ROOT3=Math.sqrt(3);
export const hexKey=(q,r)=>q+','+r;
export const neighbors=Object.freeze([[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(Object.freeze));
export function hexCenter(q,r,radius){
 return {x:radius*ROOT3*(q+r/2),y:radius*1.5*r};
}
export function worldHex(x,y,radius){
 const ax=(x/ROOT3-y/3)/radius,az=y*2/(3*radius),ay=-ax-az;
 let q=Math.round(ax),r=Math.round(az),j=Math.round(ay);
 const dx=Math.abs(q-ax),dy=Math.abs(j-ay),dz=Math.abs(r-az);
 if(dx>=dy&&dx>=dz)q=-r-j;
 else if(dz>=dy)r=-q-j;
 return [q||0,r||0];
}
export function hexCorners(q,r,radius){
 const {x,y}=hexCenter(q,r,radius);
 return Array.from({length:6},(_,i)=>{
  const a=(i*60-30)*Math.PI/180;
  return {x:x+Math.cos(a)*radius,y:y+Math.sin(a)*radius};
 });
}
// Grid-independent covered-center queries, including centers on the boundary.
// Exact and deterministic even when the claim crosses the origin or a chunk seam.
export function* hexCentersInRadius(x,y,reach,radius){
 if(![x,y,reach,radius].every(Number.isFinite)||radius<=0||reach<0)return;
 const rowsLo=Math.ceil((y-reach)/(1.5*radius)-1e-9),rowsHi=Math.floor((y+reach)/(1.5*radius)+1e-9);
 for(let r=rowsLo;r<=rowsHi;r++){
  const v=r*1.5*radius,near=Math.sqrt(Math.max(0,reach**2-(v-y)**2));
  const lo=Math.ceil((x-near)/(ROOT3*radius)-r/2-1e-9),hi=Math.floor((x+near)/(ROOT3*radius)-r/2+1e-9);
  for(let q=lo;q<=hi;q++)yield {q,r,x:radius*ROOT3*(q+r/2),y:v};
 }
}

// Width is measured across the parallel sides of a pointy hex.
export const TERRAIN_HEX_RADIUS=.5/ROOT3, CHUNK_HEX_RADIUS=4/ROOT3;
export const terrainHex=(x,y)=>worldHex(x,y,TERRAIN_HEX_RADIUS);
export const streamingHex=(x,y)=>worldHex(x,y,CHUNK_HEX_RADIUS);
export function* hexesOverRect(left,top,right,bottom,radius){
 const width=radius*ROOT3,step=radius*1.5;
 const loR=Math.ceil((top-radius)/step-1e-9),hiR=Math.floor((bottom+radius)/step+1e-9);
 for(let r=loR;r<=hiR;r++){
  const loQ=Math.ceil(left/width-.5-r/2-1e-9),hiQ=Math.floor(right/width+.5-r/2+1e-9);
  for(let q=loQ;q<=hiQ;q++)yield {q,r,...hexCenter(q,r,radius)};
 }
}
const sideOf=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
const interpolate=(a,b,t)=>({
 x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,
 z:a.z+(b.z-a.z)*t,ink:a.ink.map((v,i)=>v+(b.ink[i]-v)*t)
});
// Keep the exact height and color of the established relief field along
// both sides of cross-chunk seams. The cut does not alter any world sample.
export function cutReliefPolygon(subject,outline){
 for(let j=0;j<outline.length&&subject.length>=3;j++){
  const a=outline[j],b=outline[(j+1)%outline.length],next=[];
  for(let i=0;i<subject.length;i++){
   const p=subject[i],q=subject[(i+1)%subject.length];
   const d=sideOf(a,b,p),e=sideOf(a,b,q),inside=d>=-1e-9,other=e>=-1e-9;
   if(inside)next.push(p);
   if(inside!==other)next.push(interpolate(p,q,Math.max(0,Math.min(1,d/(d-e)))));
  }
  subject=next;
 }
 return subject.length>=3?subject:[];
}
const nonempty=(a,b,c)=>Math.abs(sideOf(a,b,c))>1e-10;
// The 1-unit square is a backward-compatible height source, not the render
// tile. Stream the hex pieces to their own chunks, using a fine cut only in
// the nearby detail band. The distant LOD carries the same surface.
export function splitReliefHexes(x,y,facets,detail,emit){
 const chunks=[...hexesOverRect(x,y,x+1,y+1,CHUNK_HEX_RADIUS)].map(({q,r})=>({
  key:hexKey(q,r),edges:hexCorners(q,r,CHUNK_HEX_RADIUS)
 }));
 const tiles=detail?[...hexesOverRect(x,y,x+1,y+1,TERRAIN_HEX_RADIUS)].map(({q,r})=>hexCorners(q,r,TERRAIN_HEX_RADIUS)):null;
 for(const facet of facets)for(const chunk of chunks){
  const patch=cutReliefPolygon(facet,chunk.edges);
  if(!patch.length)continue;
  const send=part=>{
   for(let j=1;j<part.length-1;j++)if(nonempty(part[0],part[j],part[j+1]))emit(chunk.key,part[0],part[j],part[j+1]);
  };
  if(tiles)for(const tile of tiles)send(cutReliefPolygon(patch,tile));
  else send(patch);
 }
}
