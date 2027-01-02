import {marchingCubes} from './marching-cubes.mjs';
import {volumeOnlyMapSince,volumetricTerrainActive,volumetricField,volumetricBounds,volumetricTileSamples,volumetricMaterial} from './world.mjs';
import {jaggedGroundAt} from './subclass-chasm-edge.mjs';
import {fineSnowStandingHeight,fineSnowSurface,fineSnowUnits,snowSurfaceRing} from './world.mjs';
import {strataRiverProfile} from './world.mjs';
import {fineWaterCell,fineWaterSurfacesMeet} from './fine-water.mjs';
import {hexKey as waterTerrainKey,neighbors as waterTerrainNeighbors} from './hex-grid.mjs';
import {fineTerrainActive,fineGroundHeight,fineHexSurface,fineTerrainMaterial,fineCornerColumns,FINE_LAYER,VOXEL_TENTHS,excavationRim,excavationSolid,excavationLayer,excavationWaterLevel,excavationVoidFloor,excavationLevel,excavationNear} from './world.mjs';
import {terrainHex,hexCenter,hexCorners,hexesOverRect,cutReliefPolygon,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {subclassChasmAt,groundHeight,cellKey,SIDE,terrain,hash,waterSurfaceLevel,mappedWaterway,marineWaterAt,roadBridgeAt,roadSurfaceHeight,bridgeJointWidth,BRIDGE_LOOKUP_PAD,roadBridgeCandidates} from './world.mjs';

export const CUBE_HEIGHT=1,ROOM_HEIGHT=2,QUAD_TILT=.72,RELIEF_VERTICAL=2;
export const reliefVertical=s=>s.geology?.version===1?3.55:RELIEF_VERTICAL;
const COS=Math.SQRT1_2,SIN=Math.SQRT1_2,RISE=Math.sqrt(1-QUAD_TILT**2);
export const projectedAxes=[COS,-SIN,SIN*QUAD_TILT,COS*QUAD_TILT,-RISE];
const centers=new WeakMap(),edges=new WeakMap();
function sampleCache(bank,s){
 const signature=[s.seed,s.mapRevision??0,s.atlas?.length??0,s.tileEarth,s.terrainGrade,s.riverBeds,s.footpaths,s.earth,s.sedimentBed,s.geology,s.geology?.revision,s.atlas];
 let value=bank.get(s);
 if(!value||signature.some((v,i)=>v!==value.signature[i])){
  value={signature,map:new Map()};bank.set(s,value);
 }
 if(value.map.size>40000){let n=4096;for(const k of value.map.keys()){value.map.delete(k);if(--n===0)break;}}
 return value.map;
}
// Map drawing only needs the land and fog in its buffered view. A tree
// falling in another district must not re-upload the visible terrain or water.
const stampCellFields=['nodes','woodlandNodes','roads','roadTypes','roadLinks','roadBridges','roadLines','roadWidths','footpaths','grassFlood','tileEarth','terrainGrade','riverBeds','voxelStrata','sedimentBed'];
const stampChunkFields=['earth','claims'];
// Each painted area asks for the same map epoch. Index its sparse records
// once into world buckets rather than scanning distant settlements and
// reparsing their coordinate strings for every visible drawing job.
const stampIndices=new WeakMap(),stampBlock=SIDE;
function mapStampIndex(s){
 let value=stampIndices.get(s);
 if(!value||value.rev!==s.mapRevision){
  value={rev:s.mapRevision,fields:new Map()};stampIndices.set(s,value);
 }
 return value.fields;
}
function mapStampField(fields,name,source,cells){
 const prior=fields.get(name);
 if(prior&&prior.source===source)return prior.blocks;
 const blocks=new Map();
 for(const id in source){
  const {x,y}=cells(id,source[id])??{};
  if(!Number.isFinite(x+y))continue;
  const key=cellKey(Math.floor(x/stampBlock),Math.floor(y/stampBlock));
  let block=blocks.get(key);
  if(!block)blocks.set(key,block=[]);
  block.push({id,x,y});
 }
 fields.set(name,{source,blocks});return blocks;
}
function forStampBounds(blocks,ox,oy,ex,ey,visit){
 for(let by=Math.floor(oy/stampBlock);by<=Math.floor(ey/stampBlock);by++)
  for(let bx=Math.floor(ox/stampBlock);bx<=Math.floor(ex/stampBlock);bx++)
   for(const row of blocks.get(cellKey(bx,by))??[])if(row.x>=ox&&row.x<=ex&&row.y>=oy&&row.y<=ey)visit(row);
}
function stampXY(id,scale=1){
 const at=id.indexOf(',');
 if(at<1)return null;
 return {x:Number(id.slice(0,at))*scale,y:Number(id.slice(at+1))*scale};
}
export function regionMapStamp(cache,s,p,l,t,r,b){
 const ox=Math.floor(l)-4,oy=Math.floor(t)-4,ex=Math.ceil(r)+4,ey=Math.ceil(b)+4;
 const bounds=ox+':'+oy+':'+ex+':'+ey;
 if(cache.world===s&&cache.hero===p&&cache.rev===s.mapRevision&&cache.fog===p.fogRevision&&cache.bounds===bounds)return cache.stamp;
 let land=cache.land;
 if(cache.world!==s||cache.rev!==s.mapRevision||cache.bounds!==bounds||land===undefined){
 const details=[s.seed,s.settlementGen,bounds],index=mapStampIndex(s);
 const section=(name,scale)=>{
  const bank=s[name],blocks=mapStampField(index,name,bank,k=>stampXY(k,scale));
  forStampBounds(blocks,ox-scale+1,oy-scale+1,ex,ey,({id})=>{
   const v=bank[id];details.push(id,typeof v==='object'?JSON.stringify(v):v);
  });
  details.push(';');
 };
 for(const field of stampCellFields)section(field,1);
 for(const field of stampChunkFields)section(field,SIDE);
 const fine=mapStampField(index,'fineEarth',s.fineEarth,k=>{
  const q=stampXY(k);
  return q?hexCenter(q.x,q.y,TERRAIN_HEX_RADIUS):null;
 });
 forStampBounds(fine,ox-1,oy-1,ex+1,ey+1,({id})=>details.push(id,JSON.stringify(s.fineEarth[id])));
 const volume=mapStampField(index,'volumeVoxels',s.volumetricTerrain?.cells,k=>{const [i,j]=k.split(',').map(Number);return {x:i*.25,y:j*.25};});
 forStampBounds(volume,ox-1,oy-1,ex+1,ey+1,({id})=>details.push(id,JSON.stringify(s.volumetricTerrain.cells[id])));
 const geo=g=>{
  details.push(g?.version??0,g?.drift??0);
  for(const f of g?.faults??[])if(f.x+f.radius+2>=ox&&f.x-f.radius-2<=ex&&f.y+f.radius+2>=oy&&f.y-f.radius-2<=ey)
   details.push(f.x,f.y,f.pose,f.radius,f.nx,f.ny,f.polarity,f.shear);
 };
 for(const a of s.atlas??[])if(a.l<=ex&&a.r>=ox&&a.t<=ey&&a.b>=oy){details.push(a.seed,a.dx,a.dy,a.l,a.t,a.r,a.b);geo(a.geology);}
 geo(s.geology);
 // A revealed natural node may be hidden by a new building's buffer.
 const buildings=mapStampField(index,'buildings',s.buildings,(_,row)=>row);
 forStampBounds(buildings,ox,oy,ex,ey,({id})=>{
  const x=s.buildings[id];
  if(x?.hp>0)details.push(x.id,x.x,x.y,x.radius,Number.isFinite(x.angle));
 });
 land=details.join('|');
 }
 const details=[land,';'];
 for(let cy=Math.floor(oy/SIDE);cy<=Math.floor(ey/SIDE);cy++)
  for(let cx=Math.floor(ox/SIDE);cx<=Math.floor(ex/SIDE);cx++){
   const id=cellKey(cx,cy),rows=p.vision[id];
   if(rows)details.push(id,...rows);
  }
 const key=details.join('|');
 const changed=cache.key!==key||cache.world!==s||cache.hero!==p;
 Object.assign(cache,{world:s,hero:p,rev:s.mapRevision,fog:p.fogRevision,bounds,key,land,stamp:(cache.stamp??0)+(changed?1:0)});
 return cache.stamp;
}
export function tileElevation(s,x,y){
 const map=sampleCache(centers,s),key=cellKey(x,y);
 let h=map.get(key);
 if(h===undefined){h=groundHeight(s,x+.5,y+.5);map.set(key,h);}
 return h;
}
export function joinedCorner(s,x,y){
 const map=sampleCache(edges,s),key=cellKey(x,y);
 let h=map.get(key);
 if(h===undefined){
  const a=tileElevation(s,x-1,y-1),b=tileElevation(s,x,y-1),c=tileElevation(s,x,y),d=tileElevation(s,x-1,y);
  h=(a+b+c+d)*.25;map.set(key,h);
 }
 return h;
}
const mix=(a,b,t)=>a+(b-a)*t;
// Presentation time is independent of simulation time. A new packet
// starts at the currently displayed surface, even if the last one is in flight.
export const waterBlend=(t,start,duration)=>duration>0?Math.max(0,Math.min(1,(t-start)/duration)):1;
export const waterBlendDuration=(t,previous)=>previous===null||t<=previous?0:Math.max(.12,Math.min(.54,(t-previous)*.86));
// Use a crest clock independent of the staggered volume packets. A slight
// overlap leaves no deliberate hold at the end of each normal wave frame.
export function waterTravelDuration(time,previous,estimate,fallback=.43){
 const observed=previous!==null&&Number.isFinite(previous)&&time>previous?time-previous:fallback;
 const clock=Math.max(.095,Math.min(.74,observed));
 const cadence=estimate?mix(estimate,clock,.38):clock;
 return {cadence,duration:Math.max(.13,Math.min(.80,cadence*1.10))};
}
// Fit a concave crest through the real cell sample and its neighbors. The
// vertex can travel within its tile, so the peak doesn't just swap heights
// between stationary tile centers. Never move ground or change stored depth.
export function waterCrestOffset(crest,left,right,above,below){
 if(!(crest>.018))return [0,0];
 const axis=(a,b)=>{
  if(!Number.isFinite(a)||!Number.isFinite(b))return 0;
  const cup=a+b-2*crest;
  if(cup>=-.006)return 0;
  const limit=Math.min(1,-cup/.035);
  return Math.max(-.24,Math.min(.24,.5*(a-b)/cup))*limit;
 };
 return [axis(left,right),axis(above,below)];
}
// Preserve the last drawn fog mask, not a mutable hero reference. Water
// entering the view with land is already wet; only a known dry bed animates.
export function waterSightSnapshot(p,l,t,r,b){
 const rows=new Map();
 for(let cy=Math.floor(t/SIDE);cy<=Math.floor(b/SIDE);cy++)
  for(let cx=Math.floor(l/SIDE);cx<=Math.floor(r/SIDE);cx++){
   const id=cellKey(cx,cy),row=p.vision[id];
   if(row)rows.set(id,row.slice());
  }
 return (x,y)=>{
  if(x<l||x>r||y<t||y>b)return false;
  const a=Math.floor(x/SIDE),c=Math.floor(y/SIDE);
  return !!(rows.get(cellKey(a,c))?.[y-c*SIDE]&(1<<(x-a*SIDE)));
 };
}
export const waterMix=mix;
export function reliefHeight(s,x,y){
 if(volumetricTerrainActive(s))return groundHeight(s,x,y)*reliefVertical(s);
 if(fineTerrainActive(s,x,y))return fineGroundHeight(s,x,y)*reliefVertical(s);
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 const h=tileElevation(s,a,b),dx=u-.5,dy=v-.5;
 const vertical=reliefVertical(s);
 if(Math.abs(dx)+Math.abs(dy)<1e-12)return h*vertical;
 if(Math.abs(dx)>=Math.abs(dy)){
  const q=a+(dx>0?1:0),t=.5+dy/(2*Math.abs(dx));
  return vertical*mix(h,mix(joinedCorner(s,q,b),joinedCorner(s,q,b+1),t),2*Math.abs(dx));
 }
 const q=b+(dy>0?1:0),t=.5+dx/(2*Math.abs(dy));
 return vertical*mix(h,mix(joinedCorner(s,a,q),joinedCorner(s,a+1,q),t),2*Math.abs(dy));
}
// Store premultiplied mineral tint, not a separate painted-on surface.
// Shared corner samples use the same three incident columns on both sides.
const tintClear=Object.freeze([0,0,0,0]),fineTintStores=new WeakMap();
const tintWedges=hexCorners(0,0,TERRAIN_HEX_RADIUS);
function fineTintStore(s){
 let bank=fineTintStores.get(s);
 if(!bank||bank.rev!==s.mapRevision||bank.volume!==s.volumetricTerrain?.revision||bank.features!==s.volumetricFeatureRevision||bank.geo!==s.geology?.revision||bank.earth!==s.fineEarth){
  bank={rev:s.mapRevision,volume:s.volumetricTerrain?.revision,features:s.volumetricFeatureRevision,geo:s.geology?.revision,earth:s.fineEarth,cells:new Map(),vertices:new Map()};
  fineTintStores.set(s,bank);
 }
 if(bank.cells.size>36000){bank.cells.clear();bank.vertices.clear();}
 return bank;
}
function cellDye(s,q,r,bank){
 const id=waterTerrainKey(q,r);let c=bank.cells.get(id);if(c)return c;
 const m=fineTerrainMaterial(s,q,r);
 const sharp=s.fineEarth?.[id]?.subclassSharpEdge===true;
 const a=sharp?.58:m.type==='scorch'?.90:m.type==='ice'?.58:m.type==='road'?.72:m.type==='mineral'?.25:m.surfaceWear==='charred'?.70:m.surfaceWear==='silt'?.51:m.surfaceWear==='scuffed'?.49:m.type==='stone'?.13:0;
 const dye=sharp?'#51463c':m.surfaceWearDye??m.ink;
 c=a&&dye?.startsWith('#')?[1,3,5].map(i=>parseInt(dye.slice(i,i+2),16)*a/255).concat(a):tintClear;
 bank.cells.set(id,c);return c;
}
export function fineTerrainDyes(s,q,r,bank=fineTintStore(s)){
 const id=waterTerrainKey(q,r);let result=bank.vertices.get(id);if(result)return result;
 const dye=cellDye(s,q,r,bank),corners=tintWedges.map((_,i)=>{
  const rows=fineCornerColumns(q,r,i).map(([u,v])=>cellDye(s,u,v,bank));
  if(rows.every(c=>c===tintClear))return tintClear;
  return [0,1,2,3].map(c=>(rows[0][c]+rows[1][c]+rows[2][c])/3);
 });
 result={dye,corners,visible:dye!==tintClear||corners.some(c=>c!==tintClear)};bank.vertices.set(id,result);return result;
}
export function applyFineTerrainTint(row,q,r,x,y,channels,offset){
 if(!row.visible)return;
 const center=hexCenter(q,r,TERRAIN_HEX_RADIUS),dx=x-center.x,dy=y-center.y;
 const i=Math.floor((Math.atan2(dy,dx)*3/Math.PI+.5+6)%6),j=(i+1)%6,a=tintWedges[i],b=tintWedges[j];
 const det=a.x*b.y-a.y*b.x,u=(dx*b.y-dy*b.x)/det,v=(dy*a.x-dx*a.y)/det,w=1-u-v;
 const c=row.corners[i],d=row.corners[j],m=row.dye,opacity=m[3]*w+c[3]*u+d[3]*v;
 for(let k=0;k<3;k++)channels[offset+k]=channels[offset+k]*(1-opacity)+255*(m[k]*w+c[k]*u+d[k]*v);
}
// Mesh only the finite local interval that can intersect terrain/voids or
// physical debris. No dense global volume. Neighboring cells share all
// Cartesian lattice coordinates and gradient halo samples.
export function volumetricTerrainFacets(s,x,y,shade){
 const field=volumetricField(s),sample=volumetricTileSamples(s,x,y),[lo,hi]=sample.bounds,vertical=reliefVertical(s),out=[];
 const cache=new Map(),materialCache=new Map(),vertexCache=new Map(),rockInk={stone:[.48,.45,.40],mineral:[.51,.46,.40],bedrock:[.39,.38,.35],dirt:[.43,.34,.25],clay:[.48,.34,.28],sand:[.62,.51,.35],snow:[.78,.80,.79],ice:[.56,.68,.75]};
 const color=(x,y,z,nx,ny,nz)=>{const id=x+','+y;let base=cache.get(id);if(!base){base=shade(x,y);cache.set(id,base);}
  // Steep/underside faces reveal their actual material rather than being
  // painted like snow or lake water from a surface biome.
  const matMix=Math.max(0,Math.min(.88,(.65-nz)*1.7));
  if(matMix){const u=x-nx*.13,v=y-ny*.13,w=z-nz*.13,key=Math.round(u*4)+','+Math.round(v*4)+','+Math.round(w*4);let type=materialCache.get(key);
   if(type===undefined){type=volumetricMaterial(s,u,v,w);materialCache.set(key,type);}
   const rock=rockInk[type]??rockInk.dirt;
   base=base.map((v,i)=>v+(rock[i]-v)*matMix);}
  const l=nz<.15?.69+.16*Math.max(0,nz):.86+.14*nz;
  return base.map(v=>v*l);
 };
 if(sample.simple){
  // Exact optimized 0x0f case: no other vertical edges or internal
  // surfaces can cross. This is the same linear edge interpolation on
  // the same lattice, avoiding a general 256-case scan for flat ground.
  const vertices=sample.grid.map((z,k)=>{const u=x+(k%5)*.25,v=y+Math.floor(k/5)*.25;
   const dx=field.height(u-.25,v)-field.height(u+.25,v),dy=field.height(u,v-.25)-field.height(u,v+.25),len=Math.hypot(dx,dy,.5);
   return {x:u,y:v,z:z*vertical,ink:color(u,v,z,dx/len,dy/len,.5/len)};});
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const a=vertices[j*5+i],b=vertices[j*5+i+1],c=vertices[(j+1)*5+i+1],d=vertices[(j+1)*5+i];out.push([a,b,c],[a,c,d]);}
  return out;
 }
 const mesh=marchingCubes({sample:field.density,origin:[x,y,lo],cells:[4,4,Math.max(1,Math.round((hi-lo)*4))],spacing:.25,maxCells:4096,indexedVertices:true});
 for(let i=0;i<mesh.positions.length;i+=9){
  const face=[];
  for(let j=i;j<i+9;j+=3){const u=mesh.positions[j],v=mesh.positions[j+1],z=mesh.positions[j+2],nx=mesh.normals[j],ny=mesh.normals[j+1],nz=mesh.normals[j+2];
   // Adjacent triangles share edge vertices and gradients; reuse the
   // complete colored vertex instead of repeatedly querying geology.
   const key=mesh.vertexIds[j/3];let vertex=key>=0?vertexCache.get(key):null;
   if(!vertex){vertex={x:u,y:v,z:z*vertical,ink:color(u,v,z,nx,ny,nz)};if(key>=0)vertexCache.set(key,vertex);}face.push(vertex);}
  out.push(face);
 }
 return out;
}
export function fineTerrainFacets(s,x,y,shade){
 if(volumetricTerrainActive(s))return volumetricTerrainFacets(s,x,y,shade);
 const square=[{x,y},{x:x+1,y},{x:x+1,y:y+1},{x,y:y+1}],vertical=reliefVertical(s),out=[],bank=fineTintStore(s);
 for(const {q,r} of hexesOverRect(x,y,x+1,y+1,TERRAIN_HEX_RADIUS)){
  const center=fineHexSurface(s,q,r),palette=shade.hex?.(q,r);
  const {dye,corners:dyes}=palette?{}:fineTerrainDyes(s,q,r,bank);
  const lift=(p,ink,d)=>{
   const color=ink??shade(p.x,p.y);
   return {x:p.x,y:p.y,z:p.z*vertical,ink:d?.[3]?color.map((v,i)=>v*(1-d[3])+d[i]):color};
  };
  const m=lift(center,palette?.center,dye),corners=center.corners.map((p,i)=>lift(p,palette?.corners[i],dyes?.[i]));
  for(let i=0;i<6;i++){
   const facet=cutReliefPolygon([corners[i],corners[(i+1)%6],m],square);
   for(let j=1;j+1<facet.length;j++)out.push([facet[0],facet[j],facet[j+1]]);
   if(jaggedGroundAt(s,center.x,center.y)){
    const a=center.corners[i],b=center.corners[(i+1)%6],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,d=Math.hypot(mx-center.x,my-center.y)||1,vx=(mx-center.x)/d,vy=(my-center.y)/d;
    if(!jaggedGroundAt(s,mx+vx*.10,my+vy*.10)){
     const point=(t,offset,height,ink)=>{const x=a.x+(b.x-a.x)*t+vx*offset,y=a.y+(b.y-a.y)*t+vy*offset;return {x,y,z:(fineGroundHeight(s,x,y)+height)*vertical,ink};};
     const dark=[.24,.23,.21],light=[.50,.46,.39];
     for(const t of [.24,.72]){const l=point(t-.14,.015,.005,dark),r=point(t+.14,.015,.005,dark),back=point(t,-.055,.005,dark),tip=point(t,.01,.12+(i%2)*.04,light);
      for(const tri of [[l,r,tip],[r,back,tip],[back,l,tip]]){const f=cutReliefPolygon(tri,square);for(let j=1;j+1<f.length;j++)out.push([f[0],f[j],f[j+1]]);}
     }
    }
   }

  }
 }
 return out;
}
// A sparse cut adds only the interior faces exposed by its removed layers.
 // Faces retain the hex/diamond perimeter; intact roof slices still render.

function karstVoidSpan(s,q,r,row){
 if(row?.karstPart!=='gallery'||row.n!==0||row.fill||row.subclassShore||!row.cuts)return null;
 const keys=Object.keys(row.cuts).map(Number);if(!keys.length)return null;
 let lo=Infinity,hi=-Infinity;
 for(const n of keys){if(row.cuts[n]!==VOXEL_TENTHS)return null;lo=Math.min(lo,n);hi=Math.max(hi,n);}
 if(keys.length!==hi-lo+1)return null;
 return [excavationVoidFloor(s,q,r,lo),excavationLayer(s,q,r,hi).z];
}
export function excavationFaces(s,x,y,shade){
 if(volumetricTerrainActive(s)||!excavationNear(s,x,y))return [];
 const out=[],vertical=reliefVertical(s),spanMemo=new Map();
 const span=(q,r,row)=>{const key=waterTerrainKey(q,r);if(spanMemo.has(key))return spanMemo.get(key);
  const v=karstVoidSpan(s,q,r,row);spanMemo.set(key,v);return v;};
 for(const {q,r,x:u,y:v} of hexesOverRect(x,y,x+1,y+1,TERRAIN_HEX_RADIUS)){
  if(Math.floor(u)!==x||Math.floor(v)!==y||!excavationRim(s,q,r))continue;
  const c=fineHexSurface(s,q,r),corners=c.corners,row=s.fineEarth[waterTerrainKey(q,r)],top=row?.n??0,cuts=row?.cuts??{};
  const nativeSpan=span(q,r,row);
  const open=nativeSpan&&!row?.pools?[]:Object.keys(cuts).map(Number).map(n=>[n,excavationVoidFloor(s,q,r,n)]).filter(([,floor])=>floor!=null);
  const z=excavationLayer(s,q,r,top).z;
  const pigment=(h,f)=>shade(u,v).map(k=>k*f);
  const point=(p,h)=>[p.x,p.y,h*vertical];
  const slab=(h,ceil)=>{
   const ink=pigment(h,ceil?.40:.60),m=point(c,h);
   for(let i=0;i<6;i++){
    const a=point(corners[i],h),b=point(corners[(i+1)%6],h);
    out.push([ceil?b:a,ceil?a:b,m,ink]);
   }
  };
  if(row?.subclassShore){
   const sh=row.subclassShore,wood=[.37,.25,.13],light=[.51,.35,.19];
   const beam=(lx,ly,rx,ry,bottom,upper)=>{
    const p=[[lx,ly],[rx,ly],[rx,ry],[lx,ry]],at=(k,h)=>point({x:p[k][0],y:p[k][1]},h);
    for(let i=0;i<4;i++){const j=(i+1)%4,a=at(i,bottom),b=at(j,bottom),c=at(j,upper),d=at(i,upper);out.push([a,b,c,wood],[a,c,d,wood]);}
    out.push([at(0,upper),at(1,upper),at(2,upper),light],[at(0,upper),at(2,upper),at(3,upper),light]);
   };
   for(const dx of [-.16,.16])beam(u+dx-.055,v-.07,u+dx+.055,v+.07,sh.floor,sh.ceiling);
   beam(u-.215,v-.07,u+.215,v+.07,sh.ceiling-.035,sh.ceiling);
  }
  if(nativeSpan&&!row?.pools){slab(nativeSpan[0],false);slab(nativeSpan[1],true);}
  for(const [n,floor] of open){
   const h=z+(n-top)*FINE_LAYER;
   if(cuts[n]!==VOXEL_TENTHS||cuts[n-1]!==VOXEL_TENTHS)slab(floor,false);
   if(n<top&&cuts[n+1]!==VOXEL_TENTHS)slab(h,true);
   const water=excavationWaterLevel(s,q,r,n);
   if(water!=null&&!(row.pools[n+1]>0)){
    const m=point(c,water);
    for(let i=0;i<6;i++)out.push([point(corners[i],water),point(corners[(i+1)%6],water),m,[.10,.32,.40]]);
   }
  }
  for(let i=0;i<6;i++){
   const [dq,dr]=waterTerrainNeighbors[i],a=corners[i],b=corners[(i+1)%6];
   const n=fineHexSurface(s,q+dq,r+dr),neighbor=s.fineEarth[waterTerrainKey(q+dq,r+dr)];
   if(!row?.cuts&&!neighbor?.cuts)continue;
   const floors=(record,c)=>{
    const native=span(c.q,c.r,record);if(native)return native;
    return Object.keys(record?.cuts??{}).map(Number).flatMap(k=>{const floor=excavationVoidFloor(s,c.q,c.r,k);return floor==null?[]:[floor,excavationLayer(s,c.q,c.r,k).z];});
   };
   const na=n.corners[(i+4)%6],nb=n.corners[(i+3)%6],other=(na.z+nb.z)*.5,own=(a.z+b.z)*.5;
   const breaks=[own,other,...floors(row,{q,r}),...floors(neighbor,{q:q+dq,r:r+dr})].sort((a,b)=>a-b);
   // The edge's endpoint heights are canonical. Only the owner of the
   // solid face emits it, so a cross-chunk seam never duplicates a wall.
   const sideInk=pigment(own,.55);
   for(let j=1;j<breaks.length;j++){
    const lo=breaks[j-1],hi=breaks[j],mid=(lo+hi)*.5;
    if(hi-lo<1e-7||mid>own||mid<=other&&excavationSolid(s,n.x,n.y,mid)||
       (nativeSpan?mid>nativeSpan[0]&&mid<nativeSpan[1]:open.some(([k,floor])=>{const h=z+(k-top)*FINE_LAYER;return mid>floor&&mid<h;})))continue;
    const p=point(a,Math.min(a.z,lo)),w=point(b,Math.min(b.z,lo)),t=point(b,Math.min(b.z,hi)),v=point(a,Math.min(a.z,hi));
    out.push([p,w,t,sideInk],[p,t,v,sideInk]);
   }
  }
 }
 return out;
}

export function reliefDiamond(s,x,y,joined=true){
 const h=tileElevation(s,x,y),vertical=reliefVertical(s),corner=(a,b)=>[a,b,(joined?joinedCorner(s,a,b):h)*vertical];
 return [corner(x,y),corner(x+1,y),corner(x+1,y+1),corner(x,y+1),[x+.5,y+.5,h*vertical]];
}
export const VIEW_NEAR=.07,VIEW_FAR=78;
const keypad=['Numpad1','Numpad2','Numpad4','Numpad5','Numpad7','Numpad8'];
export function hiddenPerspectiveKeys(reveal,allowed=()=>true){
 let right=false,left=false,step=0,held=null;
 const resetSequence=()=>{step=0;held=null;};
 return {
  reset(){right=left=false;resetSequence();},
  key(e,down){
   if(!allowed()){right=left=false;resetSequence();return false;}
   if(e.code==='ControlLeft'){left=down;resetSequence();return false;}
   if(e.code==='ControlRight'){
    if(!down||!right)resetSequence();
    right=down;return false;
   }
   if(!right||left||!e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing){resetSequence();return false;}
   // Use the physical keypad positions. Their key names vary with Num Lock.
   if(!e.code?.startsWith('Numpad')){if(down)resetSequence();return false;}
   if(e.repeat)return true;
   if(down){
    if(held||e.code!==keypad[step]){resetSequence();return true;}
    held=e.code;return true;
   }
   if(held!==e.code){resetSequence();return true;}
   held=null;
   if(++step===keypad.length){resetSequence();reveal();}
   return true;
  }
 };
}
export function perspectiveAxes(right,down,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw),n=Math.max(1,Math.hypot(right,down));
 const snap=v=>Math.round(v*8192)/8192;
 return [snap((-down*c-right*s)/n),snap((-down*s+right*c)/n)];
}
export function perspectiveBasis(cam){
 const {yaw,pitch,fov}=cam.fp;
 return {c:Math.cos(yaw),s:Math.sin(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch),lens:1/Math.tan(fov/2)};
}
export function perspectiveSpace(cam,x,y,z,b=perspectiveBasis(cam)){
 const a=x-cam.x,c=y-cam.y,h=z-(cam.h3??0),forward=a*b.c+c*b.s;
 return {x:-a*b.s+c*b.c,y:h*b.cp-forward*b.sp,z:forward*b.cp+h*b.sp};
}
export function perspectiveRay(cam,px,py){
 const {c,s,cp,sp,lens}=perspectiveBasis(cam);
 const h=(1-2*py/cam.h)/lens,u=(2*px/cam.w-1)*cam.w/cam.h/lens;
 const forward=cp-sp*h,v=sp+cp*h;
 return [c*forward-s*u,s*forward+c*u,v];
}
export function perspectiveGround(s,cam,px,py,plane=null){
 const [dx,dy,dz]=perspectiveRay(cam,px,py);
 const reach=21,cut=(t)=>{
  const x=cam.x+dx*t,y=cam.y+dy*t;
  const h=plane??reliefTravelHeight(s,x,y);
  return cam.h3+dz*t-h;
 };
 let last=.075;
 for(let d=.22;d<=reach;d+=.18){
  if(cut(d)>0){last=d;continue;}
  let lo=last,hi=d;
  for(let i=0;i<8;i++){const m=(lo+hi)/2;if(cut(m)>0)lo=m;else hi=m;}
  return {x:cam.x+dx*hi,y:cam.y+dy*hi,hit:true,forward:hi};
 }
 return {x:cam.x+dx*reach,y:cam.y+dy*reach,hit:false,forward:reach};
}
export function reliefProject(cam,x,y,height){
 if(cam.fp){
  const b=perspectiveBasis(cam),q=perspectiveSpace(cam,x,y,height,b);
  if(q.z<VIEW_NEAR||q.z>VIEW_FAR)return {x:1e6,y:1e6,depth:-q.z,forward:q.z,behind:true};
  const f=cam.h*.5*b.lens/q.z;
  return {x:cam.w*.5+q.x*f,y:cam.h*.5-q.y*f,forward:q.z,depth:-q.z,pixelScale:f};
 }
 const a=x-cam.x,b=y-cam.y,h=height-(cam.h3??0),z=cam.scale;
 if(cam.commandTopDown)return {x:cam.w*.5+a*z,y:cam.h*.5+b*z,depth:h};
 return {x:cam.w*.5+(a*COS-b*SIN)*z,y:cam.h*.5+((a*SIN+b*COS)*QUAD_TILT-h*RISE)*z,depth:(a*SIN+b*COS)*RISE+h*QUAD_TILT};
}
// Inverse of the fixed 45-degree yaw, reduced to the integer vectors
// already accepted by the local prediction and multiplayer motion protocol.
export function keyboardWorldAxes(x,y,relief){
 if(!relief)return [x,y];
 return [Math.sign(x+y),Math.sign(y-x)];
}
export function screenShift3d(cam,x,y){
 if(cam.commandTopDown)return {x:x/cam.scale,y:y/cam.scale};
 const u=x/cam.scale,v=y/(cam.scale*QUAD_TILT);
 return {x:u*COS+v*SIN,y:-u*SIN+v*COS};
}
// Use the hero's plane, not a ray into distant hills. The orthographic
// projection of the heading then points to the cursor at any zoom.
export function pointerWorldAim(cam,hero,height,px,py,relief){
 const origin=relief?reliefProject(cam,hero.x,hero.y,height):{
  x:cam.w*.5+(hero.x-cam.x)*cam.scale,y:cam.h*.5+(hero.y-cam.y)*cam.scale
 };
 const dx=px-origin.x,dy=py-origin.y;
 if(Math.hypot(dx,dy)<Math.min(8,Math.max(2,cam.scale*.16)))return null;
 const delta=relief?screenShift3d(cam,dx,dy):{x:dx,y:dy};
 const l=Math.hypot(delta.x,delta.y);
 return [delta.x/l,delta.y/l];
}
// Match the ordinary road paint depth bias; the physical deck has zero lift.
 export const BRIDGE_TOP_BIAS=.025;
// A common render adapter for flat road surfaces, Classic overhead and
// orthographic picking; both half-spans use the same widths and elevations.
export function bridgeRenderCell(s,x,y,see=null){
 const b=roadBridgeAt(s,x,y);
 return b&&bridgeRenderRow(s,b,see?(e=>see(x+e.dx,y+e.dy)):null);
}
function bridgeRenderRow(s,b,filter=null){
 const vertical=reliefVertical(s);
 const edges=(filter?b.edges.filter(filter):b.edges).map(e=>({
  x:e.x,y:e.y,height:e.height*vertical,width:e.width
 }));
 return {x:b.x,y:b.y,height:b.height*vertical,kind:b.kind,deck:b.deck,width:b.width,edges,flat:b.flat};
}
// Only a top surface, shared with pointer picking. The level crossing and
// bank transitions still come from the same travel geometry as before.
export function bridgeSurfaceFaces({x,y,height,width,edges,flat}){
 const center=[x,y,height+BRIDGE_TOP_BIAS],faces=[];
 const r=bridgeJointWidth({x,y,width,edges,flat})*.5;
 if(r){
  const rim=Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),center[2]]);
  for(let i=0;i<rim.length;i++)faces.push([center,rim[i],rim[(i+1)%rim.length]]);
 }
 for(const edge of edges){
  const dx=edge.x-x,dy=edge.y-y,r=edge.width*.5/Math.hypot(dx,dy);
  if(!Number.isFinite(r))continue;
  const a=[x-dy*r,y+dx*r,center[2]],b=[x+dy*r,y-dx*r,center[2]],
   c=[edge.x+dy*r,edge.y-dx*r,edge.height+BRIDGE_TOP_BIAS],d=[edge.x-dy*r,edge.y+dx*r,c[2]];
  faces.push([a,b,c],[a,c,d]);
 }
 return faces;
}
const snowWhite=Object.freeze([1,1,1]);
const snowSides=Object.freeze([[.83,.88,.91],[.86,.90,.93],[.88,.91,.94],[.80,.85,.89],[.77,.83,.87],[.80,.86,.90]].map(Object.freeze));
const WINTER_LIP=.021;
// Three rhombi exactly tessellate a full hex. A partial cover starts
// as three tiny diamonds and fills outward as more material settles.
const snowDiamondInks=Object.freeze([
 [1,1,1],[.972,.983,.994],[.987,.993,1],
].map(Object.freeze));
const snowDiamondOffsets=hexCorners(0,0,TERRAIN_HEX_RADIUS);
export function snowDiamondPlan(x,y,units){
 const width=.35+.65*Math.sqrt(Math.min(1,units/20));
 return [0,2,4].map((i,index)=>{
  const a=snowDiamondOffsets[i],b=snowDiamondOffsets[(i+1)%6],c=snowDiamondOffsets[(i+2)%6];
  const u=b.x*.5*(1-width),v=b.y*.5*(1-width);
  const rim=[{x:0,y:0},a,b,c].map(p=>({x:x+u+p.x*width,y:y+v+p.y*width}));
  return {rim,ink:snowDiamondInks[index],index,edge:i,width};
 });
}
function diamondSnowRelief(s,q,r,row,sample,see){
 const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS);
 const scale=reliefVertical(s),base=row.base*scale,rise=row.depth*scale+WINTER_LIP;
 const top=[],sides=[],diamonds=snowDiamondPlan(x,y,row.units);
 if(row.deck!=null){
  // Work in deck space first: diamonds may meet a railing or a ramp but
  // must never hang off the lane or cap the river underneath it.
  for(let b=Math.floor(y-BRIDGE_LOOKUP_PAD);b<=Math.floor(y+BRIDGE_LOOKUP_PAD);b++)for(let a=Math.floor(x-BRIDGE_LOOKUP_PAD);a<=Math.floor(x+BRIDGE_LOOKUP_PAD);a++){
   if(!see(a,b))continue;
   const bridge=bridgeRenderCell(s,a,b,see);
   if(!bridge)continue;
   for(const face of bridgeSurfaceFaces(bridge))for(const {rim,ink} of diamonds){
    const poly=cutReliefPolygon(face.map(([x,y,z])=>({x,y,z:z+rise,ink})),rim);
    if(poly.length)top.push(poly);
   }
  }
  return top.length?{x,y,row,top,sides}:null;
 }
 const bare=(p)=>row.ice?Math.max(reliefHeight(s,p.x,p.y),base)+.012:reliefHeight(s,p.x,p.y);
 const foot=new Map(),ground=p=>{
  const k=p.x+','+p.y;
  if(!foot.has(k))foot.set(k,bare(p));
  return foot.get(k);
 };
 for(const {rim,ink,edge,width} of diamonds){
  const crease=Math.min(rise*.32,.024*scale);
  const cap=rim.map((p,i)=>({...p,z:ground(p)+rise-(i>0?crease:0),ink}));
  top.push([cap[0],cap[1],cap[2]],[cap[0],cap[2],cap[3]]);
  for(let i=0;i<4;i++){
   // At full width the two internal faces are hidden by the other prisms.
   const outer=i===1||i===2;
   if(!outer&&width===1)continue;
   const side=(edge+Math.max(0,i-1))%6,a=cap[i],b=cap[(i+1)%4];
   const [u,v]=waterTerrainNeighbors[side];
   const peer=outer?sample(q+u,r+v):null;
   if(width===1&&peer?.units>=20&&peer.deck==null&&peer.ice===row.ice&&peer.depth>=row.depth)continue;
   const other=width===1&&peer?.units>=20&&peer.deck==null&&peer.ice===row.ice?peer.depth*scale+WINTER_LIP:0;
   const loA=Math.min(a.z,ground(a)+other),loB=Math.min(b.z,ground(b)+other);
   if(a.z-loA<.004&&b.z-loB<.004)continue;
   const color=snowSides[side],packed=(row.packedDepth??0)*scale;
   // Only exposed layers get faces. A tall bank is one bulk quad plus
   // the upper two layer bands, always bounded even in long winters.
   const step=FINE_LAYER*scale,full=Math.floor((rise-WINTER_LIP+1e-8)/step),edges=[];
   if(packed>0&&packed<rise-.003&&packed>other+.003)edges.push(packed);
   for(const layer of [full-1,full])if(layer>0&&layer*step>other+.003&&layer*step<rise-.003&&
      !edges.some(h=>Math.abs(h-layer*step)<.003))edges.push(layer*step);
   edges.sort((a,b)=>a-b);
   let za=loA,zb=loB;
   for(const h of [...edges,Infinity]){
    const ta=Math.min(a.z,ground(a)+h),tb=Math.min(b.z,ground(b)+h);
    if(ta-za>.003||tb-zb>.003){
     const c=h<=packed?color.map(k=>k*.92):color;
     sides.push([{...a,z:za,ink:c},{...b,z:zb,ink:c},{...b,z:tb,ink:color},{...a,z:ta,ink:color}]);
    }
    za=ta;zb=tb;
   }
  }
 }
 return {x,y,row,top,sides};
}
// Additional white terrain is a scalar-height skin sampled on the same
// axial terrain lattice. Two adjacent cells share an edge height; three
// adjoining cells share a corner. Dry neighbors taper the boundary back
// to the underlying terrain rather than leaving a stacked plate wall.
const SNOW_SKIN_MIN=.0025;
function clipSnowFace(poly){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],inA=a.depth>=SNOW_SKIN_MIN,inB=b.depth>=SNOW_SKIN_MIN;
  if(inA)out.push(a);
  if(inA!==inB){
   const t=(SNOW_SKIN_MIN-a.depth)/(b.depth-a.depth);
   out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,depth:SNOW_SKIN_MIN});
  }
 }
 return out;
}
export function connectedSnowPlan(q,r,depth,read){
 const c={...hexCenter(q,r,TERRAIN_HEX_RADIUS),depth};
 if(depth<SNOW_SKIN_MIN)return [];
 const ring=snowSurfaceRing(q,r,depth,read),result=[];
 const stride=ring.every(p=>Math.abs(depth-p.depth)<1e-9)?2:1;
 for(let i=0;i<ring.length;i+=stride){
  const part=clipSnowFace([c,ring[i],ring[(i+stride)%ring.length]]);
  if(part.length>=3)result.push(part);
 }
 return result;
}
function connectedSnowRelief(s,q,r,row,sample,see){
 const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS),scale=reliefVertical(s),top=[],sides=[];
 const compatible=(a,b)=>{
  const other=sample(a,b);
  return other&&row.ice===other.ice&&(row.deck!=null)===(other.deck!=null)?other.depth:0;
 };
 const plan=connectedSnowPlan(q,r,row.depth,compatible);
 const dz=depth=>depth*scale+.004*Math.min(1,depth/.025);
 if(row.deck!=null){
  const deckFaces=[];
  for(let b=Math.floor(y-1);b<=Math.floor(y+1);b++)for(let a=Math.floor(x-1);a<=Math.floor(x+1);a++){
   if(!see(a,b))continue;
   const bridge=bridgeRenderCell(s,a,b,see);if(bridge)deckFaces.push(...bridgeSurfaceFaces(bridge));
  }
  // Lift the actual lane surface, not the land or water next to it.
  const sampleTriangle=(u,v,a,b,c)=>{
   const px=b.x-a.x,py=b.y-a.y,qx=c.x-a.x,qy=c.y-a.y,det=px*qy-py*qx;
   if(Math.abs(det)<1e-12)return a.depth;
   const dx=u-a.x,dy=v-a.y,f=(dx*qy-dy*qx)/det,g=(px*dy-py*dx)/det;
   return a.depth+f*(b.depth-a.depth)+g*(c.depth-a.depth);
  };
  for(const outline of plan)for(const face of deckFaces){
   const poly=cutReliefPolygon(face.map(([x,y,z])=>({x,y,z,ink:snowWhite})),outline);
   if(!poly.length)continue;
   top.push(poly.map(p=>({...p,z:p.z+dz(sampleTriangle(p.x,p.y,...outline.slice(0,3)))})));
  }
 }else{
  const heights=new Map(),bare=(a,b)=>{
   const id=a+','+b;
   if(!heights.has(id)){
    const own=reliefHeight(s,a,b),deck=row.base*scale;
    // Ice already has a separate rendered top. Ground can rise past its rim.
    heights.set(id,row.ice?Math.max(own,deck)+.012:own);
   }
   return heights.get(id);
  };
  for(const face of plan)top.push(face.map(p=>({x:p.x,y:p.y,z:bare(p.x,p.y)+dz(p.depth),ink:snowWhite})));
 }
 return top.length?{x,y,row,top,sides}:null;
}
// A snow volume remains separate from the bare terrain and ice meshes.
// Sample shared bare corners so a white cap follows a steep bank without
// painting over its cliff or moving a structure's foundation.
export function fineSnowRelief(s,q,r,sample=(q,r)=>fineSnowSurface(s,q,r),see=()=>true){
 const row=sample(q,r);
 if(!row?.units||!Number.isFinite(row.base+row.depth)||row.depth<=0)return null;
 if(s.snowTerrainVersion===1)return connectedSnowRelief(s,q,r,row,sample,see);
 if(s.snowDriftsVersion===1)return diamondSnowRelief(s,q,r,row,sample,see);
 const scale=reliefVertical(s),corners=hexCorners(q,r,TERRAIN_HEX_RADIUS);
 const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS);
 const rise=row.depth*scale+WINTER_LIP;
 const base=row.base*scale;
 if(row.deck!=null){
  // A center on a bridge owns snow on the deck, not on the river below.
  // Intersect with the actual rendered lane, including turns and ramps.
  const top=[];
  const loX=Math.floor(x-BRIDGE_LOOKUP_PAD),hiX=Math.floor(x+BRIDGE_LOOKUP_PAD),loY=Math.floor(y-BRIDGE_LOOKUP_PAD),hiY=Math.floor(y+BRIDGE_LOOKUP_PAD);
  for(let v=loY;v<=hiY;v++)for(let u=loX;u<=hiX;u++){
   if(!see(u,v))continue;
   const bridge=bridgeRenderCell(s,u,v,see);
   if(!bridge)continue;
   for(const triangle of bridgeSurfaceFaces(bridge)){
    const poly=cutReliefPolygon(triangle.map(([x,y,z])=>({x,y,z:z+rise,ink:snowWhite})),corners);
    if(poly.length)top.push(poly);
   }
  }
  return top.length?{x,y,row,top,sides:[]}:null;
 }
 const material=p=>{
  const ground=reliefHeight(s,p.x,p.y);
  return row.ice?Math.max(ground,base)+.012:ground;
 };
 const foot=corners.map(material),rim=corners.map((v,i)=>({...v,z:foot[i]+rise,ink:snowWhite}));
 const center={x,y,z:base+(row.ice?.012:0)+rise,ink:snowWhite};
 const top=[],sides=[];
 for(let i=0;i<6;i++){
  const j=(i+1)%6,a=rim[i],b=rim[j];
  top.push([a,b,center]);
  const [u,v]=waterTerrainNeighbors[i];
  const peer=sample(q+u,r+v);
  const other=peer?.units&&peer.deck==null&&(!!row.ice===!!peer.ice);
  const peerRise=other?peer.depth*scale+WINTER_LIP:0;
  const lower=(p,own)=>{
   const g=reliefHeight(s,p.x,p.y);
   return Math.min(own,(row.ice&&other?Math.max(g,peer.base*scale)+.012:
    row.ice?Math.max(g,base)+.012:g)+peerRise);
  };
  const lowA=lower(a,a.z),lowB=lower(b,b.z);
  if(a.z-lowA>.004||b.z-lowB>.004){
   const ink=snowSides[i];
   sides.push([{...a,z:lowA,ink},{...b,z:lowB,ink},{...b,ink},{...a,ink}]);
  }
 }
 return {x,y,row,top,sides};
}
// Anchored geometry (buildings, roads, rock and water beds) still uses
// reliefHeight. Only travel/camera samples stand above the new snow layer.
export function reliefTravelHeight(s,x,y,bridgeUnder=false){
 const h=bridgeUnder?null:roadSurfaceHeight(s,x,y);
 const deck=h!=null,vertical=reliefVertical(s);
 if(s.fineSnowVersion===1)return fineSnowStandingHeight(s,x,y,bridgeUnder)*vertical+(deck?BRIDGE_TOP_BIAS:0);
 return deck?Math.max(h*vertical+BRIDGE_TOP_BIAS,reliefHeight(s,x,y)):reliefHeight(s,x,y);
}
export function reliefCenter(s,cam,eye){
 if(s.fineSnowVersion===1&&eye?.inside)return reliefHeight(s,cam.x,cam.y)+(eye.houseHeight??0)*ROOM_HEIGHT;
 return (Number.isFinite(eye?.excavationZ)&&!eye.inside?eye.excavationZ*reliefVertical(s):reliefTravelHeight(s,cam.x,cam.y,!!eye?.bridgeUnder))+(eye?.inside?(eye.houseHeight??0)*ROOM_HEIGHT:0);
}
export function excavationRay(s,cam,px,py,feet,{pool=false}={}){
 const scale=reliefVertical(s);
 let position,start,end;
 if(cam.fp){
  const [dx,dy,dz]=perspectiveRay(cam,px,py);
  position=t=>({x:cam.x+dx*t,y:cam.y+dy*t,z:(cam.h3+dz*t)/scale});
  start=.06;end=2.28;
 }else{
  const u=(px-cam.w*.5)/cam.scale,v=(py-cam.h*.5)/cam.scale;
  position=z=>{
   const a=(v+(z*scale-(cam.h3??0))*RISE)/QUAD_TILT;
   return {x:cam.x+u*COS+a*SIN,y:cam.y-u*SIN+a*COS,z};
  };
  start=cam.cavityCut?Math.min(feet+.96,cam.cavityCut.z/scale):feet+.96;end=feet-.95;
 }
 // The selection ray stops at the same solid snow cap that we draw.
 // Pooled-water inspection intentionally keeps using only its own frame.
 const blocked=(p)=>{
  if(excavationSolid(s,p.x,p.y,p.z))return true;
  if(pool||s.fineSnowVersion!==1||s.snowTerrainVersion===1)return false;
  const [q,r]=terrainHex(p.x,p.y);
  if(!fineSnowUnits(s,q,r))return false;
  const row=fineSnowSurface(s,q,r),deck=roadSurfaceHeight(s,p.x,p.y);
  if((row.deck!=null)!==(deck!=null))return false;
  const ground=deck??(row.ice?Math.max(row.base,groundHeight(s,p.x,p.y)):groundHeight(s,p.x,p.y));
  return p.z>=ground-.002&&p.z<=ground+row.depth;
 };
 const sign=Math.sign(end-start);
 let last=start;
 for(let t=start;sign*(end-t)>=0;t+=.022*sign){
  const p=position(t);
  const solid=blocked(p);
  if(pool){
   if(solid)return null;
   const [q,r]=terrainHex(p.x,p.y),level=excavationLevel(s,q,r,p.z),surface=excavationWaterLevel(s,q,r,level);
   if(surface!=null&&p.z<=surface)return {...p,z:surface};
  }
  if(!solid){last=t;continue;}
  let lo=last,hi=t;
  for(let i=0;i<6;i++){
   const mid=(lo+hi)*.5,c=position(mid);
   if(blocked(c))hi=mid;else lo=mid;
  }
  return position(hi);
 }
 return null;
}
// Same camera ray for rendered-object triangles and terrain comparisons.
export function reliefContactRay(s,cam,pt){
 if(!Number.isFinite(pt.px+pt.py))return null;
 if(cam.fp)return {origin:[cam.x,cam.y,cam.h3],direction:perspectiveRay(cam,pt.px,pt.py)};
 const h=(cam.h3??0)+70,a=reliefUnproject(s,cam,pt.px,pt.py,h),b=reliefUnproject(s,cam,pt.px,pt.py,h-1);
 return {origin:[a.x,a.y,h],direction:[b.x-a.x,b.y-a.y,-1]};
}
// A loose layer is not solid terrain, so shovel/hand targeting tests
// the same displayed triangles. Test only cells inside interaction range.
export function fineSnowRayContact(s,cam,pt,eye,see=()=>true){
 if(s.snowDriftsVersion!==1||!s.fineSnow||!eye)return null;
 const ray=reliefContactRay(s,cam,pt);
 if(!ray)return null;
 const [ox,oy,oz]=ray.origin,[dx,dy,dz]=ray.direction;
 const sample=(q,r)=>fineSnowUnits(s,q,r)&&see(q,r)?fineSnowSurface(s,q,r):null;
 const radius=2.65,scale=reliefVertical(s),run=Math.hypot(dx,dy);let best=Infinity,result=null;
 const test=(q,r,a,b,c)=>{
  const ex=b.x-a.x,ey=b.y-a.y,ez=b.z-a.z,fx=c.x-a.x,fy=c.y-a.y,fz=c.z-a.z;
  const px=dy*fz-dz*fy,py=dz*fx-dx*fz,pz=dx*fy-dy*fx,det=ex*px+ey*py+ez*pz;
  if(Math.abs(det)<1e-8)return;
  const x=ox-a.x,y=oy-a.y,z=oz-a.z,u=(x*px+y*py+z*pz)/det;
  if(u< -1e-7||u>1+1e-7)return;
  const ax=y*ez-z*ey,ay=z*ex-x*ez,az=x*ey-y*ex,v=(dx*ax+dy*ay+dz*az)/det;
  if(v< -1e-7||u+v>1+1e-7)return;
  const t=(fx*ax+fy*ay+fz*az)/det;
  if(t>0&&t<best){best=t;result={q,r,x:ox+t*dx,y:oy+t*dy,z:(oz+t*dz)/scale,t};}
 };
 for(const {q,r,x,y} of hexesOverRect(eye.x-radius,eye.y-radius,eye.x+radius,eye.y+radius,TERRAIN_HEX_RADIUS)){
  // Reject off-ray columns before building their visible mesh. Even in a
  // dense snowscape, only a narrow strip of nearby columns needs triangles.
  if((x-eye.x)**2+(y-eye.y)**2>(radius+TERRAIN_HEX_RADIUS)**2||
      (run<1e-8?(x-ox)**2+(y-oy)**2>TERRAIN_HEX_RADIUS**2:
       Math.abs(dx*(y-oy)-dy*(x-ox))>(TERRAIN_HEX_RADIUS+1e-7)*run))continue;
  const entry=fineSnowRelief(s,q,r,sample,(x,y)=>see(...terrainHex(x,y)));
  if(!entry)continue;
  for(const poly of entry.top)for(let n=1;n+1<poly.length;n++)test(q,r,poly[0],poly[n],poly[n+1]);
  for(const poly of entry.sides)for(let n=1;n+1<poly.length;n++)test(q,r,poly[0],poly[n],poly[n+1]);
 }
 return result;
}
export function reliefUnproject(s,cam,screenX,screenY,height=null){
 if(cam.fp)return perspectiveGround(s,cam,screenX,screenY,height);
 const u=(screenX-cam.w*.5)/cam.scale, v=(screenY-cam.h*.5)/cam.scale;
 if(cam.commandTopDown){
  const x=cam.x+u,y=cam.y+v;
  return {x,y,surfaceHeight:height??reliefTravelHeight(s,x,y),hit:true};
 }
 const at=q=>{
  const rise=q-(cam.h3??0),a=(v+rise*RISE)/QUAD_TILT;
  return {x:cam.x+u*COS+a*SIN,y:cam.y-u*SIN+a*COS};
 };
 if(height!==null)return {...at(height),surfaceHeight:height,hit:true};
 // Intersect the projected triangles front-to-back along the orthographic
 // ray. Fixed-height sampling could jump over thin exposed banks.
 const tall=reliefVertical(s)>RELIEF_VERTICAL;
 const top=(cam.h3??0)+(tall?58:26),bottom=(cam.h3??0)-(tall?45:26);
 const start=at(top),end=at(bottom),dx=start.x-end.x,dy=start.y-end.y;
 let x=Math.floor(start.x),y=Math.floor(start.y);
 let tx=(start.x-x)/dx,ty=(start.y-y)/dy;
 const stepX=1/dx,stepY=1/dy,depth=top-bottom;
 for(let t=0;t<=1;){
  const next=Math.min(tx,ty,1),pts=reliefDiamond(s,x,y),flat=pts.map(v=>reliefProject(cam,...v));
  let hit=Infinity;
  const triangle=(p,q,k,a,b,c)=>{
   const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,px=screenX-a.x,py=screenY-a.y;
   const det=ux*vy-uy*vx;
   if(Math.abs(det)<1e-8)return;
   const m=(px*vy-py*vx)/det,n=(ux*py-uy*px)/det;
   if(m< -1e-8||n< -1e-8||m+n>1+1e-8)return;
   const z=p[2]+(q[2]-p[2])*m+(k[2]-p[2])*n,d=(top-z)/depth;
   if(d>=t-1e-8&&d<=next+1e-8)hit=Math.min(hit,d);
  };
  for(let i=0;i<4;i++)triangle(pts[i],pts[(i+1)%4],pts[4],flat[i],flat[(i+1)%4],flat[4]);
  for(const bridge of roadBridgeCandidates(s,x,y)){
   for(const points of bridgeSurfaceFaces(bridgeRenderRow(s,bridge)))triangle(...points,...points.map(v=>reliefProject(cam,...v)));
  }
  if(Number.isFinite(hit)){const surfaceHeight=top-hit*depth;return {...at(surfaceHeight),surfaceHeight,hit:true};}
  if(next===1)break;
  if(tx<=next+1e-10){x--;tx+=stepX;}
  if(ty<=next+1e-10){y--;ty+=stepY;}
  t=next;
 }
 return at(cam.h3??0);
}
export function emitReliefTile(mesh,s,x,y,color,joined=true){
 const p=reliefDiamond(s,x,y,joined);
 for(let i=0;i<4;i++)mesh.tri(p[i],p[(i+1)%4],p[4],color);
 return p;
}
const waterCornerTiles=[[-1,-1],[0,-1],[-1,0],[0,0]];
export function joinedWaterCorner(s,x,y,surface){
 let low=Infinity,total=0,count=0;
 for(const [dx,dy] of waterCornerTiles){
  const head=surface(x+dx,y+dy);if(head===null)continue;
  total+=head;low=Math.min(low,head);count++;
 }
 // Let the terrain clip a truly sloping bank. Avoid pushing every
 // partially wet corner down by a fixed height; that made connected
 // channels look serrated from eye level. Only an exposed lone corner
 // fades into its bank, using a very thin optical contact.
 if(count===0)return joinedCorner(s,x,y)*reliefVertical(s);
 if(count===1)return Math.min(low,joinedCorner(s,x,y)+.016)*reliefVertical(s);
 return Math.min(total/count,low+.20)*reliefVertical(s);
}
// Color describes the whole stack. A partial first block uses the same
// light blue as a full first block; its fill controls transparency alone.
const waterShades=Array.from({length:64},(_,i)=>{
 const f=i/63,stops=[[120,201,236],[67,154,209],[31,93,153],[13,43,88]];
 const blend=Math.min(2.999,f*3),k=Math.floor(blend);
 return ['#',...stops[k].map((v,c)=>Math.round(mix(v,stops[k+1][c],blend-k)).toString(16).padStart(2,'0'))].join('');
});
export function waterColor(depth){
 const stack=Math.max(0,depth-1),index=Math.round(63*Math.log1p(stack*.8)/Math.log(8.2));
 return waterShades[Math.min(63,index)];
}
export function waterOpacity(depth){return Math.max(0,Math.min(1,depth));}
// Optical attenuation is based on the entire filled water column in
// terrain units, not each rendered triangle or the voxel packet count.
export const SMOOTH_WATER_SHALLOW=Object.freeze([100,181,178]);
export const SMOOTH_WATER_DEEP=Object.freeze([9,29,58]);
export const SMOOTH_WATER_ABSORB=1.05,SMOOTH_WATER_OPACITY=1.0,SMOOTH_WATER_EXTINCTION=1.55,SMOOTH_WATER_OPAQUE_AT=5.0;
export function smoothWaterRGB(depth){
 const transmission=Math.exp(-SMOOTH_WATER_ABSORB*Math.max(0,depth-.06))*(1-waterDepthSeal(depth));
 return SMOOTH_WATER_DEEP.map((v,i)=>mix(v,SMOOTH_WATER_SHALLOW[i],transmission));
}
// A short optical fade sits entirely in the wet column; it never spreads
// across dry land or changes the amount of liquid stored in the simulation.
export const SMOOTH_WATER_EDGE_START=.003,SMOOTH_WATER_EDGE_END=.053;
export function smoothWaterFeather(depth){
 const t=Math.min(1,Math.max(0,(depth-SMOOTH_WATER_EDGE_START)/(SMOOTH_WATER_EDGE_END-SMOOTH_WATER_EDGE_START)));
 return t*t*(3-2*t);
}
function waterDepthSeal(depth){
 const t=Math.min(1,Math.max(0,(depth-2.2)/(SMOOTH_WATER_OPAQUE_AT-2.2)));
 return t*t*(3-2*t);
}
export function smoothWaterOpacity(depth){
 return mix(SMOOTH_WATER_OPACITY*(1-Math.exp(-SMOOTH_WATER_EXTINCTION*Math.max(0,depth))),1,waterDepthSeal(depth))*smoothWaterFeather(depth);
}
export function smoothWaterColor(depth){return 'rgb('+smoothWaterRGB(depth).map(Math.round).join(',')+')';}

export const LAND_WATER_COVER=.065;
const landWaterCover=(s,x,y,bed,kind)=>!mappedWaterway(s,x,y,kind)&&!marineWaterAt(s,x,y,kind,bed);
export function waterRenderHead(s,x,y,bed=tileElevation(s,x,y),kind=terrain(s,x,y),marine=marineWaterAt(s,x,y,kind,bed),base=waterSurfaceLevel(s,x,y,bed,kind,marine)){
 // Motion is not a water source: only authoritative wet cells can render it.
 if(base===null)return null;
 const motion=s.waterMotion?.[cellKey(x,y)],crest=motion?.crest??0;
 // Never draw inland runoff as a raised flood surface. Its bottom and
 // corners follow the solid mesh, while the hydraulic head stays finite
 // and independent so nothing is deleted from the world or the save.
 if(!marine&&!mappedWaterway(s,x,y,kind))return bed+Math.min(LAND_WATER_COVER,Math.max(.002,base-bed+(Number.isFinite(crest)?crest*.12:0)));
 if(!Number.isFinite(crest))return base;
 // Represent the transferred volume directly; the dry bed cannot draw
 // a wave, and a smaller volume cannot push the surface below its bed.
 return Math.max(bed+Math.min(base-bed,.002),base+Math.min(crest,.43));
}
// A fine hydraulic column owns its footprint. Shared corner heights
// reference the same neighboring solved heads on both sides of an edge.
// Convert the sparse offshore wave observations into one continuous
// sample. The six-sided render mesh never inherits the square edges.
export function fineOceanCrest(s,x,y){
 const map=s.waterMotion;if(!map)return 0;
 const a=Math.floor(x-.5),b=Math.floor(y-.5),u=x-.5-a,v=y-.5-b;
 const z=(i,j)=>{const n=map[cellKey(i,j)]?.crest;return Number.isFinite(n)?n:0;};
 return Math.max(-.14,Math.min(.14,.48*mix(mix(z(a,b),z(a+1,b),u),mix(z(a,b+1),z(a+1,b+1),u),v)));
}
const fineWaterCorners=[[5,0],[0,1],[1,2],[2,3],[3,4],[4,5]];
export function fineWaterChannel(s,c){
 // New rivers are seeded at sub-tile centers, even where the old
 // square terrain label is grass or forest. Use that same channel
 // footprint so a wet riverbank is not mistaken for a runoff film.
 return c.sea||mappedWaterway(s,c.x0,c.y0)||strataRiverProfile(s,c.x,c.y)?.wet===true;
}
function fineWaterPhysicalSample(s,q,r,cache){
 const id='fine-raw:'+waterTerrainKey(q,r);
 if(!cache.has(id))cache.set(id,fineWaterCell(s,q,r));
 return cache.get(id);
}
function fineRenderSample(s,q,r,cache){
 const id='fine:'+waterTerrainKey(q,r);
 if(cache.has(id))return cache.get(id);
 const a=(u,v)=>fineWaterPhysicalSample(s,u,v,cache),c=a(q,r);
 // Preserve a thin wetting film, but expose the actual pool above it
 // even when a player-dug basin has no waterway label.
 const channel=c.head!==null&&(c.ice||c.depth>LAND_WATER_COVER||fineWaterChannel(s,c));
 const crest=c.sea?fineOceanCrest(s,c.x,c.y):
  !c.ice&&channel?Math.max(-.018,Math.min(.018,fineOceanCrest(s,c.x,c.y)*.38)):0;
 const surface=c.head===null?null:c.sea?
  Math.max(c.bed+.002,c.head+Math.max(-c.depth*.55,Math.min(.43,crest))):
  channel?c.head+Math.max(-c.depth*.28,Math.min(c.depth*.28,crest)):c.bed+Math.min(LAND_WATER_COVER,c.depth);
 const row={...c,surface,channel};
 cache.set(id,row);return row;
}
// Reconstruct a single free surface from the connected face stencil.
// The water ledger remains unchanged. All incident triangles use the
// same smoothed sample and corner, even when different batches draw them.
function fineWaterJoins(s,a,b,cache){
 const key=a.id<b.id?'join:'+a.id+'/'+b.id:'join:'+b.id+'/'+a.id;
 if(!cache.has(key)){
  const first=a.id<b.id?a:b,second=first===a?b:a;
  const side=waterTerrainNeighbors.findIndex(([u,v])=>u===second.q-first.q&&v===second.r-first.r);
  cache.set(key,side>=0&&fineWaterSurfacesMeet(s,first,second,side));
 }
 return cache.get(key);
}
function fineSmoothedSurface(s,c,cache){
 if(c.surface===null||c.ice||c.sea||s.settlementGen<12)return c.surface;
 const key='fine-level:'+c.id;
 if(cache.has(key))return cache.get(key);
 let level=c.surface*2,count=2;
 for(const [u,v] of waterTerrainNeighbors){
  const n=fineRenderSample(s,c.q+u,c.r+v,cache);
  // Surfaces cannot transmit optical curvature across barriers or falls.
  if(n.surface===null||n.ice||Math.abs(n.head-c.head)>.32||!fineWaterJoins(s,c,n,cache))continue;
  level+=n.surface;count++;
 }
 const smoothed=Math.max(c.bed+.001,c.surface+Math.max(-.12,Math.min(.12,(level/count-c.surface)*.82)));
 cache.set(key,smoothed);return smoothed;
}
export function fineWaterRelief(s,q,r,cache=new Map()){
 const c=fineRenderSample(s,q,r,cache),raw=fineHexSurface(s,q,r),vertical=reliefVertical(s);
 const newGround=fineTerrainActive(s,c.x,c.y);
 const ground=[...raw.corners,raw].map(p=>[p.x,p.y,newGround?p.z*vertical:reliefHeight(s,p.x,p.y)]);
 if(c.surface===null)return {ground,shape:null,ice:false};
 const shape=ground.map(([x,y,bed],i)=>{
  if(c.ice||i===6)return [x,y,Math.max(bed+.002,fineSmoothedSurface(s,c,cache)*vertical)];
  const rows=[c,...fineWaterCorners[i].map(j=>fineRenderSample(s,q+waterTerrainNeighbors[j][0],r+waterTerrainNeighbors[j][1],cache))].sort((a,b)=>a.q-b.q||a.r-b.r);
  const wet=rows.filter(v=>v.surface!==null&&!v.ice);
  if(wet.length===1)return [x,y,Math.min(c.surface*vertical,bed)];
  const connected=new Set([c]);
  for(let pass=0;pass<2;pass++)for(const a of connected)for(const b of wet){
   if(connected.has(b))continue;
   if(fineWaterJoins(s,a,b,cache))connected.add(b);
  }
  const shared=wet.filter(v=>connected.has(v));
  const head=shared.reduce((z,v)=>z+fineSmoothedSurface(s,v,cache),0)/shared.length*vertical;
  return [x,y,shared.length===1?Math.min(head,bed):head];
 });
 return {ground,shape,ice:c.ice};
}
// Classic clips the very same reconstructed triangles as 3D; no independent
// flat-column masks. A dry or impassable edge stays dry in both renderers.
export function fineWaterDrawLevel(s,c,cache=new Map()){
 return fineSmoothedSurface(s,fineRenderSample(s,c.q,c.r,cache),cache);
}
export function fineWaterFootprint(s,c,cache=new Map()){
 if(c.head===null)return [];
 const key='fine-rim:'+c.id;
 if(cache.has(key))return cache.get(key);
 const {ground,shape}=fineWaterRelief(s,c.q,c.r,cache);
 if(!shape)return [];
 const points=ground.map(([x,y,z],i)=>({x,y,d:shape[i][2]-z}));
 let out=[];
 if(c.ice||points.slice(0,6).every(p=>p.d>0))out=[points.slice(0,6)];
 else for(let i=0;i<6;i++){
  const face=[points[i],points[(i+1)%6],points[6]],wet=[];
  for(let j=0;j<3;j++){
   const a=face[j],b=face[(j+1)%3],da=a.d,db=b.d;
   if(da>0)wet.push(a);
   if((da>0)!==(db>0)){
    const f=da/(da-db);wet.push({x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)});
   }
  }
  if(wet.length>=3)out.push(wet);
 }
 cache.set(key,out);return out;
}
export function waterDiamond(s,x,y,surface=null,corner=null){
 surface??=(u,v)=>waterRenderHead(s,u,v);
 const head=surface(x,y);if(head===null)return null;
 corner??=(u,v)=>joinedWaterCorner(s,u,v,surface);
 // No per-tile crown: only actual hydrodynamic changes deform the surface.
 const mid=head*reliefVertical(s);
 const bed=tileElevation(s,x,y),vertical=reliefVertical(s),kind=terrain(s,x,y);
 const cover=landWaterCover(s,x,y,bed,kind);
 const edge=cover?(u,v)=>{
  const h=joinedCorner(s,u,v)*vertical;
  // Cap neighboring channels at this tile's own floor and wet edges.
  return Math.max(h,Math.min(h+Math.min(LAND_WATER_COVER,head-bed)*vertical,corner(u,v)));
 }:corner;
 return [[x,y,edge(x,y)],[x+1,y,edge(x+1,y)],[x+1,y+1,edge(x+1,y+1)],[x,y+1,edge(x,y+1)],[x+.5,y+.5,cover?Math.min(mid,(bed+LAND_WATER_COVER)*vertical):mid]];
}
// Three subtle, advecting surface streaks per wet river tile. The signed
// velocity comes from real transferred water, not the camera or wind.
export function waterCurrentBands(s,x,y,time,motion=s.waterMotion?.[cellKey(x,y)]){
 const flow=Math.min(1,motion?.flow??0),dx=motion?.x??0,dy=motion?.y??0,n=Math.hypot(dx,dy);
 if(flow<.06||n<.01)return [];
 const u=dx/n,v=dy/n,lines=[];
 for(let i=0;i<3;i++){
  const h=hash(s.seed,x,y,550+i),shift=h+time*(s.waterFlowPace===2?2:1)*(.27+flow*.95),pos=shift-Math.floor(shift);
  const edge=(pos-.5)*.79,fade=Math.min(1,pos*7,(1-pos)*7);
  const lo=(i-1)*.19+(h-.5)*.063,span=.12+.10*h;
  lines.push({u,v,start:edge-span/2,end:edge+span/2,lo,hi:lo+.023,strength:Math.min(1,fade*(.28+flow*.64)),current:true});
 }
 return lines;
}
export function waterFoamBands(s,x,y,motion=s.waterMotion?.[cellKey(x,y)]){
 const strength=Math.min(1,Math.max(0,motion?.foam??0));
 if(!(strength>=.07))return [];
 let u=Number.isFinite(motion.x)?motion.x:0,v=Number.isFinite(motion.y)?motion.y:0;
 const speed=Math.hypot(u,v),variant=hash(s.seed,x,y,522);
 if(speed>.001){u/=speed;v/=speed;}else{u=Math.cos(variant*6.283);v=Math.sin(variant*6.283);}
 // Thin, broken white ribbons lie across the advancing front. Ocean whitecaps
 // use the same momentum-driven surface state as rapids and shore run-up.
 const shift=.12+.14*variant,band=.032+.045*strength;
 const lines=[];
 for(let i=0;i<7;i++){
  const n=hash(s.seed,x,y,525+i),pos=-.39+i*.113,l=.038+n*.05;
  const edge=shift-.32*pos*pos+(n-.5)*.085;
  if(strength>.07+i*.013)lines.push({u,v,start:edge-band,end:edge,lo:pos,hi:pos+l,strength:strength*(.67+n*.33)});
  if(strength>.34&&i%2===0)lines.push({u,v,start:edge-.25-n*.12,end:edge-.20-n*.12,lo:pos-.04,hi:pos+l*.87,strength:strength*.47});
 }
 return lines;
}
function clipWaterPoly(points,distance){
 const result=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],da=distance(a),db=distance(b);
  if(da>=0)result.push(a);
  if((da>=0)!==(db>=0))result.push(a.map((v,n)=>mix(v,b[n],da/(da-db))));
 }
 return result;
}
// Four water diamonds across a single terrain tile. The fine lattice
// samples the existing water and terrain planes; it has no stored volume.
export const WATER_VOXELS_PER_TILE=4;
export const WATER_VOXEL_LIGHT=Object.freeze([1.035,1.09,.99,.925]);
const waterDetailFaces=Array.from({length:4},()=>[]);
for(let y=0;y<WATER_VOXELS_PER_TILE;y++)for(let x=0;x<WATER_VOXELS_PER_TILE;x++){
 const n=WATER_VOXELS_PER_TILE;
 const points=[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x+.5,y+.5]].map(([u,v])=>[u/n,v/n]);
 for(let i=0;i<4;i++){
  const tri=[points[i],points[(i+1)%4],points[4]];
  const u=(tri[0][0]+tri[1][0]+tri[2][0])/3-.5,v=(tri[0][1]+tri[1][1]+tri[2][1])/3-.5;
  const face=Math.abs(u)>Math.abs(v)?(u>0?1:3):(v>0?2:0);
  const weights=tri.map(([u,v])=>{
   if(face===0)return [1-u-v,u-v,2*v];
   if(face===1)return [u-v,u+v-1,2*(1-u)];
   if(face===2)return [u+v-1,v-u,2*(1-v)];
   return [v-u,1-u-v,2*u];
  });
  waterDetailFaces[face].push({tri,weights,light:WATER_VOXEL_LIGHT[i]});
 }
}
function emitFineWater(mesh,x,y,face,water,ground,i,tint,opacity,vertical,feather,detail){
 const rgb=[1,3,5].map(k=>parseInt(tint.slice(k,k+2),16));
 let count=0;
 for(const {tri,weights,light} of waterDetailFaces[i]){
  const points=tri.map((_,j)=>{
   let z=0,bed=0,u=0,v=0;
   for(let k=0;k<3;k++){
    const weight=weights[j][k],p=water[face[k]];
    u+=p[0]*weight;v+=p[1]*weight;z+=p[2]*weight;
    bed+=ground[face[k]][2]*weight;
   }
   return [u,v,z+.012,(z-bed)/vertical];
  });
  if(points.every(p=>p[3]<=0))continue;
  const wet=points.every(p=>p[3]>0)?points:clipWaterPoly(points,p=>p[3]);
  if(wet.length<3)continue;
  const shade='#'+rgb.map(v=>Math.min(255,Math.round(v*mix(1,light,detail))).toString(16).padStart(2,'0')).join('');
  for(let j=1;j+1<wet.length;j++){
   const a=wet[0],b=wet[j],c=wet[j+1],coverage=feather?Math.min(1,(a[3]+b[3]+c[3])*vertical/.13):1;
   mesh.tri(a.slice(0,3),b.slice(0,3),c.slice(0,3),shade,opacity*coverage);count++;
  }
 }
 return count;
}
export function reliefWater(mesh,s,x,y,kind=undefined,surface=null,corner=null){
 if(!surface&&kind!==undefined)surface=(u,v)=>waterRenderHead(s,u,v,undefined,u===x&&v===y?kind:undefined);
 const water=waterDiamond(s,x,y,surface,corner);if(water===null)return 0;
 const ground=reliefDiamond(s,x,y);
 const bed=tileElevation(s,x,y),storedDepth=(water[4][2]/reliefVertical(s))-bed;
 return waterFacets(mesh,x,y,water,ground,storedDepth,[],reliefVertical(s),true,0,true);
}
export function waterFacets(mesh,x,y,water,ground,storedDepth,_legacyBands=[],vertical=RELIEF_VERTICAL,feather=false,detail=0,smooth=false){
 // Color follows the fluid column, not the height of its crest.
 const tint=smooth?smoothWaterColor(storedDepth):waterColor(storedDepth),opacity=smooth?smoothWaterOpacity(storedDepth):waterOpacity(storedDepth);
 let count=0;
 // Both surfaces are linear on the very same triangles. Clip their
 // difference to zero so banks show through and no flat blue quad is drawn.
 for(let i=0,n=water.length-1;i<n;i++){
  const face=[i,(i+1)%n,n],wet=[];
  const drape=(a,b,t,depth)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)+.012,depth];
  for(let j=0;j<3;j++){
   const a=face[j],b=face[(j+1)%3],da=water[a][2]-ground[a][2],db=water[b][2]-ground[b][2];
   if(da>0)wet.push(drape(water[a],water[a],0,da/vertical));
   if((da>0)!==(db>0))wet.push(drape(water[a],water[b],da/(da-db),0));
  }
  if(smooth&&mesh.waterTri){
   for(let j=1;j+1<wet.length;j++){mesh.waterTri(wet[0],wet[j],wet[j+1]);count++;}
  }else if(detail>0&&wet.length>=3)count+=emitFineWater(mesh,x,y,face,water,ground,i,tint,opacity,vertical,feather,detail);
  else for(let j=1;j+1<wet.length;j++){
   mesh.tri(wet[0].slice(0,3),wet[j].slice(0,3),wet[j+1].slice(0,3),tint,opacity);count++;
  }

 }
 return count;
}

// A connected region is one indexed topology. Shared corner IDs keep shoulders
// welded together, while each tile center remains independently diggable.
export function stitchedRelief(s,cells){
 const ids=new Map(),vertices=[],faces=[];
 const vertex=(key,pos)=>{
  let i=ids.get(key);
  if(i===undefined){i=vertices.length;ids.set(key,i);vertices.push(pos);}
  return i;
 };
 for(const {x,y,color} of cells){
  const q=reliefDiamond(s,x,y);
  const i=q.map((p,j)=>vertex((j===4?'mid:':'corner:')+cellKey(p[0],p[1]),p));
  for(let j=0;j<4;j++)faces.push({a:i[j],b:i[(j+1)%4],c:i[4],color});
 }
 return {vertices,faces};
}
// Presentation only. A charted 16×16 simulation chunk is subdivided into
// 4×4 mesh jobs; neighboring jobs still sample the same canonical heights.
export const RELIEF_BATCH=4;
export const reliefBudget=(low,software)=>low||software?{cells:96,near:4.5,ms:3,nearCells:48,nearMs:2.5}:{cells:224,near:6,ms:5.5,nearCells:96,nearMs:3.5};
const batchKey=(x,y)=>cellKey(Math.floor(x/RELIEF_BATCH),Math.floor(y/RELIEF_BATCH));

// Build an edit index once per map revision, rather than searching every
// world dictionary separately for every queued tile. Halos cover corners,
// normals, links, and resource placement checks across patch boundaries.
const reliefIndexBank=new WeakMap(),EMPTY_RELIEF_STAMP=Object.freeze({ground:0,scenery:0});
const reliefGroundFields=new Set(['roads','roadTypes','roadLinks','roadBridges','roadLines','roadWidths','removedRoads','footpaths','tileEarth','terrainGrade','riverBeds','voxelStrata','sedimentBed']);
const reliefIndexedFields=[...stampCellFields,'removedRoads','fineEarth','volume','earth','buildings','features'];
// Compare exact records once per map revision. Preserve stable numerical
// patch epochs for unchanged ground/scenery: weather and a distant tree
// must not force the terrain mesh and palettes to be reconstructed.
export function reliefEditIndex(s,area){
 const revision=s.mapRevision??0,volume=s.volumetricTerrain?.revision??0,features=s.volumetricFeatureRevision??0;
 let memo=reliefIndexBank.get(s);
 if(memo&&memo.revision===revision&&memo.volume===volume&&memo.features===features&&memo.seed===s.seed&&memo.gen===s.settlementGen&&memo.time<=s.time){
  memo.time=s.time;return memo.patches;
 }
 if(!memo||memo.seed!==s.seed||memo.gen!==s.settlementGen||memo.time>s.time){
  memo={seed:s.seed,gen:s.settlementGen,rows:new Map(),volumeKeys:new Set(),patches:new Map(),epoch:(memo?.epoch??0)+1};
  reliefIndexBank.set(s,memo);
 }
 const {rows,patches}=memo,epoch=++memo.epoch;
 const onlyVolume=memo.features===features&&volumeOnlyMapSince(s,memo.revision)&&!patches.fallback;
 Object.assign(memo,{revision,volume,features,time:s.time});
 const affected=(x,y,x1,y1,pad)=>{
  const keys=[];
  for(let j=Math.floor((y-pad)/RELIEF_BATCH);j<=Math.floor((y1+pad)/RELIEF_BATCH);j++)
   for(let i=Math.floor((x-pad)/RELIEF_BATCH);i<=Math.floor((x1+pad)/RELIEF_BATCH);i++)keys.push(cellKey(i,j));
  return keys;
 };
 const bump=row=>{
  for(const id of row.keys){const prev=patches.get(id)??(patches.fallback?{ground:patches.fallback,scenery:patches.fallback}:EMPTY_RELIEF_STAMP);
   patches.set(id,{ground:row.ground?epoch:prev.ground,scenery:epoch});
  }
 };
 for(const field of onlyVolume?['volume']:reliefIndexedFields){
  const bank=field==='volume'?s.volumetricTerrain?.cells:field==='features'?s.volumetricFeatures:s[field];
  const ground=reliefGroundFields.has(field)||field==='fineEarth'||field==='volume'||field==='earth'||field==='buildings'||field==='features';
  for(const id in bank){
   const value=bank[id],key=field+'|'+id;
   if(field==='buildings'&&(!(value.hp>0)||value.buried))continue;
   const payload=field==='buildings'?[value.id,value.x,value.y,value.type,value.radius,value.angle,value.facing]:value;
   const signature=typeof payload==='object'?JSON.stringify(payload):payload;
   let old=rows.get(key);
   if(old?.signature===signature){old.seen=epoch;continue;}
   let x,y,x1,y1,pad=ground?4:2;
   if(field==='buildings'){x=value.x;y=value.y;x1=x+1;y1=y+1;pad=(value.radius??1)+5;}
   else if(field==='features'){x=value.x-value.reach;y=value.y-value.reach;x1=value.x+value.reach;y1=value.y+value.reach;}
   else{
    const k=id.indexOf(','),l=id.indexOf(',',k+1),u=Number(id.slice(0,k)),v=Number(id.slice(k+1,l<0?undefined:l));
    if(!Number.isFinite(u+v)||k<1)continue;
    if(field==='fineEarth'){const pt=hexCenter(u,v,TERRAIN_HEX_RADIUS);x=pt.x;y=pt.y;}
    else if(field==='volume'){x=u*.25;y=v*.25;}
    else if(field==='earth'){x=u*SIDE;y=v*SIDE;x1=x+SIDE;y1=y+SIDE;}
    else{x=u;y=v;}
    x1??=x+1;y1??=y+1;
   }
   if(!Number.isFinite(x+y+x1+y1))continue;
   if(old)bump(old);
   old={signature,ground,seen:epoch,keys:affected(x,y,x1,y1,pad)};
   rows.set(key,old);if(field==='volume')memo.volumeKeys.add(key);bump(old);
  }
 }
 if(onlyVolume){for(const id of memo.volumeKeys){const row=rows.get(id);if(row?.seen!==epoch){if(row)bump(row);rows.delete(id);memo.volumeKeys.delete(id);}}}else for(const [id,row] of rows)if(row.seen!==epoch){bump(row);rows.delete(id);memo.volumeKeys.delete(id);}
 // A global fallback keeps memory bounded even for very long-lived worlds.
 // The renderer still compares exact revision epochs, never a lossy hash.
 if(patches.size>32000){memo.patches=new Map();memo.patches.fallback=epoch;memo.rows.clear();memo.volumeKeys.clear();}
 return memo.patches;
}
export function reliefLocalGroundStamp(index,x,y){
 return index.get(batchKey(x,y))?.ground??index.fallback??0;
}

// Keep chart truth independent from any cached mesh, including hexes
 // clipped by chart changes in the neighboring squares of the same patch.
function retainedChart(before,after){
 if(before==null||after==null||before===after)return true;
 for(let i=0;i<6;i++){
  const a=before%64,b=after%64;if((a&b)!==a)return false;
  before=Math.floor(before/64);after=Math.floor(after/64);
 }
 return true;
}
const reliefBytes=m=>m?(m.values.byteLength??m.values.length*8)+(m.layers?.length??0)*16+160:0;
function reliefPatchBytes(q){
 const scenery=q.scenery;
 let bytes=384+(q.mesh?.size??0)*64;
 for(const model of q.mesh?.values?.()??[])bytes+=reliefBytes(model);
 if(scenery){
  bytes+=reliefBytes(scenery.model)+(scenery.contacts?.size??0)*384+(scenery.falls?.length??0)*192;
  for(const row of scenery.outer??[])bytes+=reliefBytes(row.rich)+reliefBytes(row.plain)+768;
 }
 return bytes;
}
// Select dormant memory by 16x16 world chunk. Evict oldest whole groups,
// never work needed for the current view.
function trimDormantRelief(cache,wanted,limit){
 const dormant=new Map();let total=0,count=0;
 for(const [id,p] of cache)if(!wanted.has(id)){
  const key=p.group??cellKey(Math.floor(p.x/SIDE),Math.floor(p.y/SIDE));
  let g=dormant.get(key);
  if(!g){g={ids:[],bytes:0};dormant.set(key,g);}
  const bytes=p.residentBytes??reliefPatchBytes(p);g.ids.push(id);g.bytes+=bytes;total+=bytes;count++;
 }
 for(const g of dormant.values()){
  if(total<=limit&&count<=1024)break;
  for(const id of g.ids)cache.delete(id);
  total-=g.bytes;count-=g.ids.length;
 }
}
export function createReliefSchedule(){
 let active=new Map(),pending=[],planned=[],wantedKey=null,world=null,hero=null,queuePlace=null,editIndex,indexArea,rev;
 let lastTime,lastFog,scope=0;
 const cache=new Map();
 return (s,p,region,key,focus,settings,callbacks)=>{
  const start=callbacks.now??(()=>performance.now());
  let changed=false,fresh=[];
  if(world!==s||hero!==p||s.time+1e-6<lastTime||(p.fogRevision??0)<lastFog){
   active=new Map();pending=[];cache.clear();scope++;
   wantedKey=queuePlace=null;rev=undefined;editIndex=indexArea=null;world=s;hero=p;changed=true;
  }
  lastTime=s.time;lastFog=p.fogRevision??0;
  if(wantedKey!==key){
   wantedKey=key;queuePlace=null;
   const {x,y,r}=region;
   if(!editIndex||rev!==s.mapRevision+"/"+(s.volumetricTerrain?.revision??0)+"/"+(s.volumetricFeatureRevision??0)||
      Math.max(Math.abs(x-indexArea.x),Math.abs(y-indexArea.y))+r+SIDE+4>indexArea.r){
    indexArea={x,y,r:r+SIDE*3};
    editIndex=reliefEditIndex(s,indexArea);rev=s.mapRevision+"/"+(s.volumetricTerrain?.revision??0)+"/"+(s.volumetricFeatureRevision??0);
   }
   const list=planned=callbacks.plan(editIndex);
   const wanted=new Set(list.map(q=>q.id));
   for(const id of active.keys())if(!wanted.has(id)){active.delete(id);changed=true;}
   pending=[];
   for(const q of list){
    const old=cache.get(q.id);
    // No former charted face or former fog-culled plant can be displayed
    // after its visibility mask changes. A pure material edit may retain
    // the last render until the replacement is ready.
    const subset=(a,b)=>(a&b)===a;
    const usable=old&&subset(old.ground,q.ground)&&subset(old.land,q.land)&&subset(old.wet,q.wet)&&retainedChart(old.sightHalo,q.sightHalo);
    if(usable&&active.get(q.id)!==old){active.set(q.id,old);cache.delete(q.id);cache.set(q.id,old);changed=true;}
    if(!usable&&active.delete(q.id))changed=true;
    if(old?.stamp!==q.stamp)pending.push(q);
   }
   const margin=2*SIDE,reach=r+margin;
   if(settings.retain)trimDormantRelief(cache,wanted,settings.retain);
   else{
   const discard=[];
   for(const [id,q] of cache)if(!wanted.has(id)){
    if(q.x+RELIEF_BATCH<x-reach||q.x>x+reach||q.y+RELIEF_BATCH<y-reach||q.y>y+reach)cache.delete(id);
    else discard.push(id);
   }
   const maxCached=Math.max(112*SIDE*SIDE/(RELIEF_BATCH*RELIEF_BATCH),wanted.size);
   const arriving=list.filter(q=>!cache.has(q.id)).length;
   for(const id of discard)if(cache.size+arriving>maxCached)cache.delete(id);
   }
  }
  const {x,y,fp}=focus;
  const near=settings.near;
  const interval=(a,b)=>Math.max(0,b-a,a-b-RELIEF_BATCH);
  const distance=q=>interval(x,q.x)**2+interval(y,q.y)**2;
  const orderKey=cellKey(Math.floor(x/2),Math.floor(y/2))+'/'+(fp?Math.round(fp.yaw*4):'ortho')+'/'+near+'/'+(settings.priorityKey??'');
  if(queuePlace!==orderKey&&pending.length){
   queuePlace=orderKey;
   const dx=Math.cos(fp?.yaw??0),dy=Math.sin(fp?.yaw??0);
   const rank=q=>{
    const d=distance(q);
    if(d<=near*near)return d;
    if(settings.visible&&!settings.visible(q))return d+1000000;
    if(!fp)return d;
    const front=(q.x+2-x)*dx+(q.y+2-y)*dy;
    return near*near+(d-near*near)*(front>=0?1:3);
   };
   pending=pending.map(q=>[q,rank(q)]).sort((a,b)=>a[1]-b[1]).map(v=>v[0]);
  }
  let local=0,far=0;
  const build=(q,force=false)=>{
   const result=callbacks.build(q,cache.get(q.id),force);if(!result)return false;
   const built={...q,...result};
   if(settings.retain)built.residentBytes=reliefPatchBytes(built);
   cache.delete(q.id);cache.set(q.id,built);active.set(q.id,built);
   fresh.push(built);changed=true;return true;
  };
  // Keep the viewer's own batch immediate (including edits and lost fog),
  // then let a bounded number of adjacent batches share the render budget.
  // A camera move must not synchronously rebuild every visible near hex.
  if(pending.length){
   const time=start(),nearCap=settings.nearCells??Infinity,nearTime=settings.nearMs??Infinity;
   const own=batchKey(Math.floor(x),Math.floor(y));
   const current=pending.findIndex(q=>q.id===own);
   if(current>=0){
    const q=pending.splice(current,1)[0];if(build(q,true))local+=q.count;else pending.unshift(q);
   }
   callbacks.prefetch?.(pending,cache);
   const deferred=[];
   if(!settings.overviewFirst)pending=pending.filter(q=>{
    if(distance(q)>near*near)return true;
    if(local&&(local+q.count>nearCap||start()-time>=nearTime)){deferred.push(q);return false;}
    if(build(q)){local+=q.count;return false;}deferred.push(q);return false;
   });
   const farTime=start();
   const done=new Set();
   if(!settings.overviewFirst)for(const q of pending){
    if(far+q.count>settings.cells||far>0&&start()-farTime>=settings.ms)break;
    if(build(q)){far+=q.count;done.add(q.id);}
   }
   if(done.size)pending=pending.filter(q=>!done.has(q.id));
   if(deferred.length)pending=deferred.concat(pending);
  }
  return {active,planned,changed,fresh,local,far,scope,pending:pending.length,loaded:(x,y)=>active.get(batchKey(x,y))?.covers(x,y)??false};
 };
}
