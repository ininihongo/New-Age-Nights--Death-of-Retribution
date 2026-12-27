import {depositSoilWater,soilWaterQuanta,SOIL_CAP} from './soil-moisture.mjs';
import {terrainHex,hexKey,hexCenter,hexCorners,hexesOverRect,neighbors,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {fineColumnHeight,fineGroundHeight,fineHexSurface,cellKey,terrain,sameRealmLand,wallBlocks,tideLevel,marineWaterAt,tidalCell,waterUnitHeight,mobileColumnLimit,nativeWaterAt,drawOceanWater,oceanWaterAvailable,returnOceanWater,realmOption,realmClimate,markWaterChanged,syncGrassWater,strataRiverProfile,strataWatershedNear,fineGeologyGen,FINE_SNOW_VOXEL,FINE_SNOW_MAX,FINE_SNOW_PER_PACKET,fineSnowDepth,finePackedSnowUnits,compactableSnow,nearbyBuildings,roadSurfaceHeight,roadPace,mappedWaterway} from './world.mjs';
import {voxelProperties} from './voxel-materials.mjs';

// One inventory bucket is an exact, integral volume of the old square's
// 0.1 resource units. Hydraulics works in smaller volume quanta, not rounded
// display depths. Column depths account for physical horizontal area.
export const FINE_WATER_BUCKET=128;
const fwAREA=3*Math.sqrt(3)*TERRAIN_HEX_RADIUS*TERRAIN_HEX_RADIUS/2, fwLIMIT=80000, fwSTEP=.092, fwSLICE=24, fwEPS=1e-8;
const fwProjectedUnit=s=>waterUnitHeight(s)/(FINE_WATER_BUCKET*fwAREA);
const fwUse=s=>s.fineWaterVersion===1;
const fwRuntime=new WeakMap(), fwParentCells=new Map();
const fwPoint=(q,r)=>hexCenter(q,r,TERRAIN_HEX_RADIUS);
const fwCoords=id=>id.split(',').map(Number);
const fwOwned=(x,y)=>cellKey(Math.floor(x+1e-9),Math.floor(y+1e-9));
export function fineWaterParentId(q,r){const p=fwPoint(q,r);return fwOwned(p.x,p.y);}
const FW_VIEW_SPAN=12,fwViewMaps=new WeakMap();
function fwIndexEntry(index,id,present){
 const old=index.cells.get(id);
 if(old){
  if(present)return;
  index.cells.delete(id);old.ids.delete(id);
  if(!old.ids.size){
   index.parents.delete(old.key);
   const bank=index.tiles.get(old.bucket);bank.delete(old.key);
   if(!bank.size)index.tiles.delete(old.bucket);
  }
  return;
 }
 if(!present)return;
 const {x,y}=fwPoint(...fwCoords(id)),key=fwOwned(x,y);
 let row=index.parents.get(key);
 if(!row){
  const ix=Math.floor(x+1e-9),iy=Math.floor(y+1e-9),bucket=cellKey(Math.floor(ix/FW_VIEW_SPAN),Math.floor(iy/FW_VIEW_SPAN));
  row={key,x:ix,y:iy,bucket,ids:new Set()};index.parents.set(key,row);
  if(!index.tiles.has(bucket))index.tiles.set(bucket,new Map());
  index.tiles.get(bucket).set(key,row);
 }
 row.ids.add(id);index.cells.set(id,row);
}
function fwIndex(bank){
 if(!bank)return null;
 let index=fwViewMaps.get(bank);
 if(index)return index;
 index={cells:new Map(),parents:new Map(),tiles:new Map()};fwViewMaps.set(bank,index);
 for(const id of Object.keys(bank))fwIndexEntry(index,id,!!bank[id]);
 return index;
}
// Client patches mutate their local replica in place. Large replacements
// (loading a save or annexing land) naturally get a fresh index.
export function syncFineWaterPatch(bank,{put,del}){
 const index=fwViewMaps.get(bank);if(!index)return;
 for(const [id,n] of Object.entries(put??{}))fwIndexEntry(index,id,!!n);
 for(const id of del??[])fwIndexEntry(index,id,false);
}
export function fineWaterParentKeys(s){return [...(fwIndex(s.fineWater)?.parents.keys()??[])];}
export function* fineWaterView(s,left,top,right,bottom){
 const index=fwIndex(s.fineWater);if(!index||![left,top,right,bottom].every(Number.isFinite))return;
 for(let y=Math.floor(top/FW_VIEW_SPAN);y<=Math.floor(bottom/FW_VIEW_SPAN);y++)
  for(let x=Math.floor(left/FW_VIEW_SPAN);x<=Math.floor(right/FW_VIEW_SPAN);x++){
   const rows=index.tiles.get(cellKey(x,y));if(!rows)continue;
   for(const row of rows.values())if(row.x>=left&&row.x<=right&&row.y>=top&&row.y<=bottom)yield row;
  }
}
const fwGrassSweep=new WeakMap();
export function reconcileFineWaterGrass(s,limit=48){
 const bank=s.fineWater,index=fwIndex(bank);if(!index?.parents.size)return;
 let it=fwGrassSweep.get(bank);
 for(let i=0,n=Math.min(limit,index.parents.size);i<n;i++){
  let next=it?.next();
  if(!next||next.done){it=index.parents.values();next=it.next();}
  if(next.done)break;
  const {x,y,key}=next.value;
  if(!Number.isFinite(s.grassFlood?.[key]))syncGrassWater(s,x,y);
 }
 fwGrassSweep.set(bank,it);
}
export function fineWaterParentCells(x,y){
 const id=cellKey(x,y);
 let cells=fwParentCells.get(id);
 if(cells)return cells;
 cells=[...hexesOverRect(x,y,x+1,y+1,TERRAIN_HEX_RADIUS)].filter(p=>fwOwned(p.x,p.y)===id).map(p=>({...p,id:hexKey(p.q,p.r),x0:x,y0:y}));
 if(fwParentCells.size>=8192)fwParentCells.delete(fwParentCells.keys().next().value);
 fwParentCells.set(id,cells);return cells;
}
function fwPhase(s,kind){
 if(kind!=='water')return null;
 return voxelProperties('water',{temperature:fwRuntime.get(s)?.temperature??15});
}
function fwMarine(s,c,bed=fineColumnHeight(s,c.q,c.r)){
 const tile=terrain(s,c.x0,c.y0),tide=tideLevel(s);
 if(bed+fwEPS>=tide||tile!=='ocean'&&tile!=='sand')return false;
 if(tile==='ocean')return true;
 // A fine-cell dike matters even if its old one-unit square still looks
 // like shore. No connectivity through a wall or through an inland basin.
 if(!tidalCell(s,c.x0,c.y0,tile))return false;
 const queue=[c],seen=new Set([c.id]);
 for(let i=0;i<queue.length&&i<90;i++){
  const a=queue[i];if(Math.hypot(a.x-c.x,a.y-c.y)>1.62)continue;
  for(const [dq,dr] of neighbors){
   const b=fwMake(a.q+dq,a.r+dr);
   if(seen.has(b.id))continue;seen.add(b.id);
   const kind=terrain(s,b.x0,b.y0);
   if(kind!=='ocean'&&kind!=='sand'||fineColumnHeight(s,b.q,b.r)>=tide||
      wallBlocks(s,(a.x+b.x)/2,(a.y+b.y)/2)||fineGroundHeight(s,(a.x+b.x)/2,(a.y+b.y)/2)>=tide)continue;
   if(kind==='ocean')return true;queue.push(b);
  }
 }
 return false;
}
function fwMake(q,r){
 const p=fwPoint(q,r);return {q,r,x:p.x,y:p.y,id:hexKey(q,r),x0:Math.floor(p.x+1e-9),y0:Math.floor(p.y+1e-9)};
}
export const fineWaterCoarseMass=(s,x,y)=>s.fineWater?fineWaterParentCells(Math.floor(x),Math.floor(y)).reduce((n,c)=>n+Math.abs(s.fineWater[c.id]??0),0):0;
export const fineWaterFrozenCoarseMass=(s,x,y)=>s.fineWater?fineWaterParentCells(Math.floor(x),Math.floor(y)).reduce((n,c)=>n-Math.min(0,s.fineWater[c.id]??0),0):0;
const fwLegacyLoose=(s,x,y)=>s.voxelWater?.[cellKey(x,y)]??0;
function fwSourceStock(s,x,y){
 const id=cellKey(x,y),loose=fwLegacyLoose(s,x,y);
 if(s.waterFeeds&&!s.waterFeeds[id])return {loose,feed:0,sea:false};
 const sea=marineWaterAt(s,x,y);
 // Migrated finite sources keep positive residual or a zero as the
 // historical marker (surveying never refills a harvested dry river).
 return {loose,feed:sea?0:s.waterFeeds?.[id]??nativeWaterAt(s,x,y),sea};
}
const fwPreview=new WeakMap();
// Lazily allocate an old square's water to its actual hex centers, keeping
// the resulting water level as even as possible across the old stock's bed.
function fwAllocation(s,x,y,stock){
 const key=cellKey(x,y),total=(stock.loose+stock.feed)*FINE_WATER_BUCKET;
 if(!total)return null;
 let m=fwPreview.get(s),rev=s.mapRevision??0,geo=s.geology?.revision??0,unit=fwProjectedUnit(s);
 if(!m||m.rev!==rev||m.geo!==geo||m.unit!==unit){m={rev,geo,unit,rows:new Map()};fwPreview.set(s,m);}
 const known=m.rows.get(key);
 if(known?.total===total)return known.mass;
 const cells=fineWaterParentCells(x,y).map(c=>({id:c.id,z:fineColumnHeight(s,c.q,c.r)})).sort((a,b)=>a.z-b.z||a.id.localeCompare(b.id));
 let level=cells[0].z,remaining=total*unit,count=1;
 while(count<cells.length){
  const above=(cells[count].z-level)*count;
  if(above>remaining)break;
  remaining-=above;level=cells[count++].z;
 }
 level+=remaining/count;
 const mass=new Map();let leftover=total;
 for(const c of cells){const n=Math.max(0,Math.min(leftover,Math.floor((level-c.z)/unit+fwEPS)));mass.set(c.id,n);leftover-=n;}
 for(let i=0;leftover>0;i=(i+1)%count){const id=cells[i].id;mass.set(id,mass.get(id)+1);leftover--;}
 if(m.rows.size>8192)m.rows.delete(m.rows.keys().next().value);
 m.rows.set(key,{total,mass});return mass;
}
function fwState(s){
 let m=fwRuntime.get(s);
 if(!m||m.water!==s.fineWater){
  const water=s.fineWater??=(Object.create(null));
  m={water,n:fwIndex(water).cells.size,queue:new Map(),near:new Set(),outer:new Set(),eyes:[],eyeMark:null,next:s.time??0,scanAt:-Infinity,sourceTurns:0,temperature:15,climateAt:-Infinity};
  fwRuntime.set(s,m);
 }
 return m;
}
const FW_NEAR=20,FW_OUTER=64;
function fwIsNear(m,q,r){
 if(!m.eyes.length)return false;
 const {x,y}=fwPoint(q,r);
 return m.eyes.some(o=>(x-o.x)**2+(y-o.y)**2<=FW_NEAR**2);
}
function fwIsOuter(m,q,r){
 if(!m.extended||!m.eyes.length)return false;
 const {x,y}=fwPoint(q,r);
 return m.eyes.some(o=>(x-o.x)**2+(y-o.y)**2<=FW_OUTER**2);
}
function fwFocus(m,s,active){
 m.extended=s.settlementGen>=11;
 const eyes=active.slice(0,4).map(role=>s.players?.[role]).filter(p=>p&&!p.offline&&(p.hp>0||p.soulForm)&&Number.isFinite(p.x+p.y))
  .map(p=>({x:Math.floor(p.x/4)*4+2,y:Math.floor(p.y/4)*4+2}));
 const sight=eyes.map(o=>cellKey(o.x,o.y)).join('/');
 if(m.eyeMark===sight)return;
 m.eyeMark=sight;m.eyes=eyes;m.near.clear();m.outer.clear();m.nearProbe?.clear();
 for(const [id,[q,r]] of m.queue)if(fwIsNear(m,q,r))m.near.add(id);else if(fwIsOuter(m,q,r))m.outer.add(id);
}
function* fwLocalCells(s,eye,radius=FW_NEAR,inner=0){
 for(const row of fineWaterView(s,eye.x-radius,eye.y-radius,eye.x+radius,eye.y+radius)){
  const d=(row.x+.5-eye.x)**2+(row.y+.5-eye.y)**2;
  if(inner&&(d<=inner**2||d>radius**2))continue;
  for(const id of row.ids)yield id;
 }
}
function fwProbeNearby(m,s){
 // A recently loaded save may hold tens of thousands of unrelated
 // columns. Prime a small forward cursor for each active player's area.
 if(!m.eyes.length)return;
 if(!m.nearProbe)m.nearProbe=new Map();
 for(const eye of m.eyes){
  const key=cellKey(eye.x,eye.y);
  let it=m.nearProbe.get(key);
  if(!it){it=fwLocalCells(s,eye);m.nearProbe.set(key,it);}
  for(let i=0;i<12;i++){
   const next=it.next();
   if(next.done){m.nearProbe.delete(key);break;}
   if(m.water[next.value])fwEnqueue(m,...fwCoords(next.value));
  }
  if(m.extended){
   const farKey='outer/'+key;
   let outer=m.nearProbe.get(farKey);
   if(!outer){outer=fwLocalCells(s,eye,FW_OUTER,FW_NEAR);m.nearProbe.set(farKey,outer);}
   for(let i=0;i<16;i++){
    const next=outer.next();
    if(next.done){m.nearProbe.delete(farKey);break;}
    if(m.water[next.value])fwEnqueue(m,...fwCoords(next.value));
   }
  }
 }
}
function fwEnqueue(m,q,r,urgent=false){
 const id=hexKey(q,r);
 if(m.queue.has(id)){if(urgent&&m.priority!==id)m.priority=id;return;}
 if(m.queue.size>=1536){if(!urgent)return;const old=m.queue.keys().next().value;m.queue.delete(old);m.near.delete(old);m.outer.delete(old);}
 m.queue.set(id,[q,r]);if(fwIsNear(m,q,r))m.near.add(id);else if(fwIsOuter(m,q,r))m.outer.add(id);if(urgent)m.priority=id;
}
function fwWakeFine(m,q,r,urgent=false){
 fwEnqueue(m,q,r,urgent);
 for(const [u,v] of neighbors)fwEnqueue(m,q+u,r+v);
}
export function wakeFineWater(s,x,y,urgent=false,coarse=false){
 if(!fwUse(s))return;
 const m=fwState(s);
 if(coarse){
  const i=Math.floor(x),j=Math.floor(y);
  for(const [dx,dy] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){
   if(!(fineWaterCoarseMass(s,i+dx,j+dy)||fwLegacyLoose(s,i+dx,j+dy)||s.waterFeeds?.[cellKey(i+dx,j+dy)]>0))continue;
   for(const c of fineWaterParentCells(i+dx,j+dy))fwWakeFine(m,c.q,c.r,urgent&&dx===0&&dy===0);
  }
 }else{
  const [q,r]=terrainHex(x,y);fwWakeFine(m,q,r,urgent);
 }
}
function fwWrite(m,c,n){
 const before=m.water[c.id]??0;
 if(!before&&n){m.n++;fwIndexEntry(fwIndex(m.water),c.id,true);}
 if(before&&!n){m.n--;fwIndexEntry(fwIndex(m.water),c.id,false);}
 if(n)m.water[c.id]=n;else delete m.water[c.id];
}
function fwCanImport(m,mass){
 if(!mass)return true;
 let count=m.n;
 for(const [id,n] of mass)if(n&&!m.water[id]&&++count>fwLIMIT)return false;
 return true;
}
function fwImportParent(s,m,x,y,stock=fwSourceStock(s,x,y)){
 if(!stock.loose&&!stock.feed)return true;
 const mass=fwAllocation(s,x,y,stock);
 if(!fwCanImport(m,mass))return false;
 const key=cellKey(x,y);
 if(m.revisionAt!==s.time){markWaterChanged(s);m.revisionAt=s.time;}
 if(stock.loose)delete s.voxelWater[key];
 if(stock.feed){
  if(s.waterFeeds)s.waterFeeds[key]=0;
  else ((s.waters??={})[key]??={used:0}).used+=stock.feed;
 }
 for(const c of fineWaterParentCells(x,y)){
  const n=mass.get(c.id);
  if(!n)continue;
  const previous=m.water[c.id]??0;fwWrite(m,c,(Math.abs(previous)+n)*(previous<0?-1:1));
  fwEnqueue(m,c.q,c.r);
 }
 return true;
}
export function fineWaterCell(s,q,r,{legacy=true,sea=true}={}){
 const c=fwMake(q,r),bed=fineColumnHeight(s,q,r),raw=s.fineWater?.[c.id]??0;
 const additional=legacy?(fwAllocation(s,c.x0,c.y0,fwSourceStock(s,c.x0,c.y0))?.get(c.id)??0):0;
 const mass=Math.abs(raw)+additional,marineWater=sea&&fwMarine(s,c,bed),ice=raw<0;
 const depth=mass*fwProjectedUnit(s);
 return {...c,bed,mass,ice,sea:marineWater&&!ice,oceanUnderIce:marineWater&&ice,amount:mass/FINE_WATER_BUCKET,
  depth:marineWater&&!ice?Math.max(0,tideLevel(s)-bed):depth,head:marineWater&&!ice?tideLevel(s):mass?bed+depth:null};
}
export function returnFineOceanWater(s,n){
 if(!s.waterCycle)return false;
 const current=(s.fineOceanCarry??0)+n,whole=Math.floor(current/FINE_WATER_BUCKET);
 if(whole&&!returnOceanWater(s,whole))return false;
 s.fineOceanCarry=current%FINE_WATER_BUCKET;return true;
}
function fwPublish(s,changed){
 if(!changed.size)return;
 markWaterChanged(s);
 for(const k of changed)syncGrassWater(s,...fwCoords(k));
}
function fwWriteBucket(s,m,c,packets){
 if(!Number.isSafeInteger(packets)||packets===0)return false;
 const raw=m.water[c.id]??0,v=Math.abs(raw)+packets*FINE_WATER_BUCKET;
 if(v<0||v>FINE_WATER_BUCKET*mobileColumnLimit(s)||!raw&&m.n>=fwLIMIT)return false;
 fwWrite(m,c,raw<0?-v:v);fwWakeFine(m,c.q,c.r,true);
 return true;
}
export function pourFineWater(s,x,y,packets=1){
 if(!fwUse(s)||!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8||!Number.isSafeInteger(packets)||!packets)return false;
 const c=fwMake(...terrainHex(x,y)),m=fwState(s);
 if(packets>0&&s.waterCycle&&fwMarine(s,c))return returnFineOceanWater(s,packets*FINE_WATER_BUCKET);
 const can=fwImportParent(s,m,c.x0,c.y0);
 if(!can||!fwWriteBucket(s,m,c,packets))return false;
 fwPublish(s,new Set([cellKey(c.x0,c.y0)]));return true;
}
// Deliberate placement and rain enter ground pores before becoming surface water.
export function canSoakSurface(s,c){
 if(mappedWaterway(s,c.x0,c.y0)||s.fineWater?.[c.id]<0||fineSnowDepth(s,c.q,c.r)>0)return false;
 return !wallBlocks(s,c.x,c.y,.09)&&!nearbyBuildings(s,c.x,c.y,.55)
    .some(b=>b.hp>0&&b.type!=='flag'&&(b.x-c.x)**2+(b.y-c.y)**2<(b.radius??.65)**2);
}
function fwAddSurfaceQuanta(s,c,n){
 const m=fwState(s);
 if(s.waterCycle&&fwMarine(s,c))return returnFineOceanWater(s,n);
 if(!fwImportParent(s,m,c.x0,c.y0))return false;
 const prior=m.water[c.id]??0;
 if(prior<0||prior+n>FINE_WATER_BUCKET*mobileColumnLimit(s)||!prior&&m.n>=fwLIMIT)return false;
 fwWrite(m,c,prior+n);fwWakeFine(m,c.q,c.r,true);fwPublish(s,new Set([cellKey(c.x0,c.y0)]));
 return true;
}
export function landFineWater(s,x,y,quanta=FINE_WATER_BUCKET){
 if(!fwUse(s)||!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8||
    !Number.isSafeInteger(quanta)||quanta<1)return false;
 const c=fwMake(...terrainHex(x,y));
 if(s.fineSoilVersion!==1||!canSoakSurface(s,c)||fwMarine(s,c))return fwAddSurfaceQuanta(s,c,quanta);
 return depositSoilWater(s,c.q,c.r,quanta,n=>fwAddSurfaceQuanta(s,c,n));
}
// Once sunshine or neighboring soil takes moisture away, let standing
// water re-enter its own bed instead of leaving a film on dry ground.
export function refillSoilFromPond(s,q,r){
 if(s.fineSoilVersion!==1||!fwUse(s))return;
 const c=fwMake(q,r),m=fwState(s),old=m.water[c.id]??0;
 if(old<=0||!canSoakSurface(s,c)||fwMarine(s,c))return;
 const take=Math.min(old,SOIL_CAP-soilWaterQuanta(s,q,r));
 if(take>0&&depositSoilWater(s,q,r,take)){
  fwWrite(m,c,old-take);fwWakeFine(m,q,r);fwPublish(s,new Set([cellKey(c.x0,c.y0)]));
 }
}
export function soilGroundCanReceive(s,c,q,r){
 return canSoakSurface(s,{...c,q,r,id:hexKey(q,r),x0:Math.floor(c.x+1e-9),y0:Math.floor(c.y+1e-9)})&&!fwMarine(s,fwMake(q,r));
}
// Rain or a coarse legacy wave is mapped to one actual hex. Existing callers
// that debit several buckets can draw enough quarter-column shares from the
// same legacy square, not across a wall or from a second reservoir.
export function changeFineWaterSquare(s,x,y,packets){
 if(!fwUse(s)||!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(packets)||!packets)return false;
 if(packets>0)return pourFineWater(s,x+.5,y+.5,packets);
 const m=fwState(s);if(!fwImportParent(s,m,x,y))return false;
 const cells=fineWaterParentCells(x,y),need=-packets*FINE_WATER_BUCKET;
 let left=need;
 if(cells.reduce((total,c)=>total+Math.max(0,m.water[c.id]??0),0)<need)return false;
 for(const c of [...cells].sort((a,b)=>(m.water[b.id]??0)-(m.water[a.id]??0))){
  const old=m.water[c.id]??0;
  if(old<=0)continue;
  const n=Math.min(old,left);
  fwWrite(m,c,old-n);fwWakeFine(m,c.q,c.r,true);
  left-=n;if(!left)break;
 }
 fwPublish(s,new Set([cellKey(x,y)]));return true;
}
// Draw whole spell packets from the exact, already visibility-checked liquid columns.
export function drainFineWaterCells(s,cols,packets){
 if(!fwUse(s)||!Number.isSafeInteger(packets)||packets<=0)return {packets:0,points:[]};
 const m=fwState(s),starts=[],changed=new Set(),seen=new Set();
 const limit=packets*FINE_WATER_BUCKET;
 let stock=0;
 for(const {q,r} of cols){
  const c=fwMake(q,r);
  if(seen.has(c.id)||fwMarine(s,c)||!fwImportParent(s,m,c.x0,c.y0))continue;
  seen.add(c.id);
  const n=m.water[c.id]??0;
  if(n<=0)continue;
  starts.push({c,n});stock+=n;
  if(stock>=limit)break;
 }
 const drained=Math.floor(Math.min(limit,stock)/FINE_WATER_BUCKET);
 let left=drained*FINE_WATER_BUCKET;const points=[];
 for(const {c,n} of starts){
  if(!left)break;
  const use=Math.min(left,n);
  if(points.length<8)points.push({x:c.x,y:c.y,depth:n*fwProjectedUnit(s)});
  fwWrite(m,c,n-use);fwWakeFine(m,c.q,c.r,true);changed.add(cellKey(c.x0,c.y0));left-=use;
 }
 fwPublish(s,changed);return {packets:drained,points};
}
export function gatherFineWater(s,x,y){
 if(!fwUse(s)||!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8)return false;
 const c=fwMake(...terrainHex(x,y)),m=fwState(s);
 if(fwMarine(s,c)&&!(m.water[c.id]<0))return !!s.waterCycle&&drawOceanWater(s,1);
 // A bucket may reach adjacent hexes but it cannot scoop behind a wall,
 // across an isthmus, over a dike, or from frozen cover.
 const cols=[c,...neighbors.map(([q,r])=>fwMake(c.q+q,c.r+r))];
 const changed=new Set(),support=fineColumnHeight(s,c.q,c.r),eligible=[];
 for(const a of cols){
  if(!fwImportParent(s,m,a.x0,a.y0))continue;
  const n=m.water[a.id]??0;
  if(n<=0)continue;
  if(a!==c&&(!sameRealmLand(s,a,c)||wallBlocks(s,(a.x+c.x)*.5,(a.y+c.y)*.5)||
    fineColumnHeight(s,a.q,a.r)+n*fwProjectedUnit(s)<Math.max(support,fineGroundHeight(s,(a.x+c.x)*.5,(a.y+c.y)*.5))))continue;
  eligible.push({a,n});
 }
 if(!eligible.some(({a})=>a.id===c.id)||eligible.reduce((n,q)=>n+q.n,0)<FINE_WATER_BUCKET)return false;
 let left=FINE_WATER_BUCKET;
 for(const {a,n} of eligible){
  const take=Math.min(n,left);
  fwWrite(m,a,n-take);fwWakeFine(m,a.q,a.r,true);changed.add(cellKey(a.x0,a.y0));
  left-=take;if(!left)break;
 }
 fwPublish(s,changed);return true;
}
export function gatherFineWaterSquare(s,x,y){
 if(!fwUse(s))return false;
 const c=fwMake(...terrainHex(x+.5,y+.5));
 if(gatherFineWater(s,c.x,c.y))return true;
 const samples=fineWaterParentCells(x,y).filter(a=>a.id!==c.id&&(s.fineWater?.[a.id]??0)>0)
  .sort((a,b)=>(a.x-c.x)**2+(a.y-c.y)**2-(b.x-c.x)**2-(b.y-c.y)**2);
 for(const a of samples)if(gatherFineWater(s,a.x,a.y))return true;
 return false;
}
// One full layer on a fine hex, in the same integer quanta as the liquid
// ledger. A shallower frozen tile can be lifted whole; deep ice can be cut
// into blocks without touching underlying liquid or neighboring columns.
export const fineIceBlockLimit=s=>Math.max(1,Math.floor(.1/fwProjectedUnit(s)+fwEPS));
export function liftFineIce(s,x,y){
 if(!fwUse(s)||!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8)return 0;
 const m=fwState(s),c=fwMake(...terrainHex(x,y)),raw=m.water[c.id]??0;
 if(!Number.isSafeInteger(raw)||raw>=0||fineSnowDepth(s,c.q,c.r)>0)return 0;
 const amount=Math.min(-raw,fineIceBlockLimit(s));
 fwWrite(m,c,raw+amount);fwWakeFine(m,c.q,c.r,true);
 fwPublish(s,new Set([cellKey(c.x0,c.y0)]));return amount;
}
export function placeFineIce(s,x,y,amount){
 if(!fwUse(s)||!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8||
     !Number.isSafeInteger(amount)||amount<=0||amount>FINE_WATER_BUCKET*mobileColumnLimit(s))return false;
 const m=fwState(s),c=fwMake(...terrainHex(x,y)),raw=m.water[c.id]??0;
 if(raw>0||(!raw&&m.n>=fwLIMIT)||-raw+amount>FINE_WATER_BUCKET*mobileColumnLimit(s))return false;
 // Don't silently freeze an unconverted liquid stock at this location.
 const pending=fwSourceStock(s,c.x0,c.y0);
 if(fwAllocation(s,c.x0,c.y0,pending)?.get(c.id)>0)return false;
 fwWrite(m,c,raw-amount);fwWakeFine(m,c.q,c.r,true);
 fwPublish(s,new Set([cellKey(c.x0,c.y0)]));return true;
}
// A block floating on liquid thaws as mass, not rounded to whole buckets.
export function meltLooseFineIce(s,x,y,amount){
 if(!fwUse(s)||!Number.isFinite(x+y)||!Number.isSafeInteger(amount)||amount<=0)return false;
 const m=fwState(s),c=fwMake(...terrainHex(x,y));
 if(fwMarine(s,c)&&s.waterCycle)return returnFineOceanWater(s,amount);
 if(!fwImportParent(s,m,c.x0,c.y0))return false;
 const raw=m.water[c.id]??0;
 if(raw<0||(!raw&&m.n>=fwLIMIT)||raw+amount>FINE_WATER_BUCKET*mobileColumnLimit(s))return false;
 fwWrite(m,c,raw+amount);fwWakeFine(m,c.q,c.r,true);
 fwPublish(s,new Set([cellKey(c.x0,c.y0)]));return true;
}
// The snow/sleet phase uses the same finite water account. The two sparse
// banks keep solid coverage apart from slush absorbed by active liquid.
const fwSnowMaps=new WeakMap(),fwSnowCells=24576;
const fwSnowRatio=()=>FINE_WATER_BUCKET/FINE_SNOW_PER_PACKET;
function fwSnowState(s){
 const land=s.fineSnow??={},wet=s.fineSnowWet??={};
 let state=fwSnowMaps.get(s);
 if(!state||state.land!==land||state.wet!==wet){
  state={land,wet,count:Object.keys(land).length+Object.keys(wet).length,queue:[],next:0,cursor:0};
  fwSnowMaps.set(s,state);
 }
 return state;
}
function fwSnowWrite(s,state,key,bank,count){
 const rows=state[bank],old=rows[key]??0;
 if(old===count)return true;
 if(!old&&count){
  if(state.count>=fwSnowCells)return false;
  state.count++;
 }
 if(bank==='land'&&s.snowDriftsVersion===1){
  const packed=s.finePackedSnow??={},prior=Math.min(old,packed[key]??compactableSnow(old));
  // Accumulate from below once three loose voxels are filled. Shoveling
  // and thaw remove the overburden first; an exposed crust stays solid.
  const next=count>old?prior+compactableSnow(count-prior):Math.min(prior,count);
  if(next)packed[key]=next;else delete packed[key];
 }
 if(old&&!count){state.count--;delete rows[key];}
 else rows[key]=count;
 s.fineSnowRevision=(s.fineSnowRevision??0)+1;return true;
}
function fwSnowLand(s,state,c,n){
 const now=state.land[c.id]??0,take=Math.min(n,FINE_SNOW_MAX-now);
 return take>0&&fwSnowWrite(s,state,c.id,'land',now+take)?take:0;
}
export function enableFineSnow(s,drifts=false,connected=false){
 const newTerrain=connected&&s.snowTerrainVersion!==1;
 if(newTerrain)s.snowTerrainVersion=1;
 const newDrifts=drifts&&s.snowDriftsVersion!==1;
 if(newDrifts)s.snowDriftsVersion=1;
 const legacy=s.snowWater??{},keys=Object.keys(legacy);
 if(s.fineSnowVersion===1&&!keys.length)return newDrifts||newTerrain;
 s.fineSnowVersion=1;s.fineWaterVersion=1;
 const pack=fwSnowState(s);
 for(const id of keys.sort()){
  const coords=fwCoords(id);
  if(!/^[-]?\d+,[-]?\d+$/.test(id)||!coords.every(Number.isSafeInteger))continue;
  const cells=fineWaterParentCells(...coords),total=Math.max(0,Math.min(22,Math.trunc(legacy[id])||0))*FINE_SNOW_PER_PACKET;
  if(!cells.length||!total)continue;
  const step=Math.floor(total/cells.length);
  let remaining=total;
  for(let i=0;i<cells.length;i++)remaining-=fwSnowLand(s,pack,cells[i],step+Number(i<total%cells.length));
  // Extremely full imported worlds still conserve any unmigrated fraction.
  if(remaining&&s.waterCycle)returnFineOceanWater(s,remaining*fwSnowRatio());
 }
 s.snowWater={};
 if(s.waterCycle)for(const r of Object.values(s.waterCycle.regions??{})){r.snow=[];r.snowCursor=0;}
 return true;
}
// Freeze a column only once it has absorbed a full twenty snow units.
// Natural cold still freezes other shallow, unimpacted water on its usual
// timer. Marine ice draws a finite skin; it never duplicates the ocean.
export function depositFineSnow(s,q,r,n){
 if(s.fineSnowVersion!==1||!Number.isSafeInteger(q)||!Number.isSafeInteger(r)||
    Math.abs(q)>2e6||Math.abs(r)>2e6||!Number.isSafeInteger(n)||n<1||n>FINE_SNOW_MAX)return 0;
 const c=fwMake(q,r),pack=fwSnowState(s),m=fwState(s),old=pack.wet[c.id]??0;
 const dry=roadSurfaceHeight(s,c.x,c.y)!==null||m.water[c.id]<0;
 const w=dry?null:fineWaterCell(s,q,r);
 if(!w||!w.sea&&!w.mass){
  if(old&&fwSnowLand(s,pack,c,old)===old)fwSnowWrite(s,pack,c.id,'wet',0);
  const count=fwSnowLand(s,pack,c,n);
  if(count&&w)fwWakeFine(m,q,r,true);
  return count;
 }
 if(old+n<FINE_SNOW_VOXEL)return fwSnowWrite(s,pack,c.id,'wet',old+n)?n:0;
 if(!fwImportParent(s,m,c.x0,c.y0))return 0;
 const raw=m.water[c.id]??0,absorbed=FINE_SNOW_VOXEL*fwSnowRatio(),limit=FINE_WATER_BUCKET*mobileColumnLimit(s);
 const ocean=w.sea&&s.waterCycle?Math.max(0,Math.min(1,oceanWaterAvailable(s))):0;
 if(raw<0)return fwSnowLand(s,pack,c,n);
 if(!raw&&!ocean||!raw&&m.n>=fwLIMIT||raw+absorbed+ocean*FINE_WATER_BUCKET>Math.max(limit,raw+absorbed)){
  // Keep the exact threshold poised until a finite surface can accept it.
  const take=Math.max(0,Math.min(n,FINE_SNOW_VOXEL-1-old));
  return take&&fwSnowWrite(s,pack,c.id,'wet',old+take)?take:0;
 }
 if(ocean&&!drawOceanWater(s,ocean))return 0;
 fwWrite(m,c,-(raw+absorbed+ocean*FINE_WATER_BUCKET));
 fwSnowWrite(s,pack,c.id,'wet',0);
 const accepted=FINE_SNOW_VOXEL-old+fwSnowLand(s,pack,c,n-(FINE_SNOW_VOXEL-old));
 fwWakeFine(m,q,r,true);fwPublish(s,new Set([cellKey(c.x0,c.y0)]));
 return accepted;
}
export function clearFineSnow(s,q,r,n,{recover=false,allowPacked=true}={}){
 if(s.fineSnowVersion!==1||!Number.isSafeInteger(n)||n<=0)return 0;
 const m=fwSnowState(s),c=fwMake(q,r),original=m.land[c.id]??0,take=Math.min(original-(allowPacked?0:finePackedSnowUnits(s,q,r)),n);
 if(!take)return 0;
 if(recover){
  fwSnowWrite(s,m,c.id,'land',original-take);
  wakeFineWater(s,c.x,c.y,true);
  return take;
 }
 // Plough from the road into a real neighbouring bank. If there is no
 // usable shoulder, the cleared mass goes back to the finite water account.
 let moved=0;
 for(const [dq,dr] of neighbors){
  const b=fwMake(q+dq,r+dr);
  if(!sameRealmLand(s,c,b)||roadPace(s,b.x,b.y,true)||roadSurfaceHeight(s,b.x,b.y)!==null||
     wallBlocks(s,b.x,b.y,.12)||nearbyBuildings(s,b.x,b.y,1).some(o=>o.hp>0&&(o.x-b.x)**2+(o.y-b.y)**2<(o.radius??.6)**2))continue;
  const water=fineWaterCell(s,b.q,b.r);
  if(water.sea||water.mass&&!water.ice)continue;
  moved+=fwSnowLand(s,m,b,take-moved);
  if(moved===take)break;
 }
 if(moved<take&&s.waterCycle&&returnFineOceanWater(s,(take-moved)*fwSnowRatio()))moved=take;
 if(moved)fwSnowWrite(s,m,c.id,'land',original-moved);
 if(moved)wakeFineWater(s,c.x,c.y,true);
 return moved;
}
export function recycleFineSnow(s,n){return n>0&&returnFineOceanWater(s,n*fwSnowRatio());}
export function thawFineSnow(s,t,budget=96){
 if(s.fineSnowVersion!==1||!Number.isFinite(t)||t<=1)return 0;
 const pack=fwSnowState(s);
 if(!pack.queue.length||pack.next<=(s.time??0)){
  pack.queue=[...Object.keys(pack.wet).map(id=>['wet',id]),...Object.keys(pack.land).map(id=>['land',id])];
  pack.next=(s.time??0)+23;
  pack.cursor%=Math.max(1,pack.queue.length);
 }
 const size=pack.queue.length;if(!size)return 0;
 let melted=0;
 for(let i=0;i<Math.min(budget,size);i++){
  const [bank,id]=pack.queue[(pack.cursor++)%size],n=pack[bank][id]??0;
  if(!n)continue;
  const c=fwMake(...fwCoords(id)),take=Math.min(n,Math.max(1,Math.floor(t*.8)));
  const drinks=s.fineSoilVersion===1&&(bank==='wet'||take===n)&&!s.fineWater?.[c.id]&&!fwMarine(s,c);
  if(!(drinks&&depositSoilWater(s,c.q,c.r,take*fwSnowRatio())||meltLooseFineIce(s,c.x,c.y,take*fwSnowRatio())))continue;
  fwSnowWrite(s,pack,id,bank,n-take);melted+=take;
 }
 pack.cursor%=size;return melted;
}

export function fineWaterCover(s,q,r,z){
 const w=fineWaterCell(s,q,r),snow=s.fineSnowVersion===1?0:s.snowWater?.[cellKey(w.x0,w.y0)]??0;
 if(z<=w.bed)return null;
 if(w.head!==null&&z<=w.head)return w.ice?'ice':'water';
 const atop=w.head??w.bed;
 return snow>0&&z<=atop+Math.min(.10,snow*.011)?'snow':null;
}
// A surveyed new-generation reach owns the geometry already carved by
// the terrain generator. Allocate exactly its area-integrated initial
// water column out of the finite ocean ledger, once per legacy bookkeeping
// chunk. No rectangular river-bed edits and no stock for dry shoulders.
export const fineRiverSurveyLevel=(s,cx,cy,side=16)=>fineGeologyGen(s,cx*side+side*.5,cy*side+side*.5)>=7&&s.waterBodyVolume===2?9:8;
export function seedFineRiverChunk(s,cx,cy,side,level=fineRiverSurveyLevel(s,cx,cy,side)){
 if(!fwUse(s)||!s.waterCycle)return null;
 const generation=fineGeologyGen(s,cx*side+side*.5,cy*side+side*.5);if(generation<7)return null;
 const id=cellKey(cx,cy),prior=s.riverChart?.[id];
 if(prior>=level||side===16&&!prior&&!strataWatershedNear(s,cx,cy))return false;
 const chart=s.riverChart??={};
 if(!prior&&Object.keys(chart).length>=4096)return false;
 const enrich=generation<10&&level>=9,migrate=level>=9&&prior===8;
 const sites=enrich&&migrate?Object.values(s.construction??{}):[];
 // Existing charts keep the exact land and player edits. Only existing,
 // natural liquid columns receive a once-only share from the ocean.
 if(migrate&&(!enrich||s.earth?.[id])){chart[id]=level;return false;}
 const x0=cx*side,y0=cy*side,u=fwProjectedUnit(s),wet=[];
 let total=0;
 const m=fwState(s);
 for(const a of hexesOverRect(x0,y0,x0+side,y0+side,TERRAIN_HEX_RADIUS)){
  const c=fwMake(a.q,a.r);
  const parent=cellKey(c.x0,c.y0),stock=m.water[c.id]??0;
  if(c.x0<x0||c.x0>=x0+side||c.y0<y0||c.y0>=y0+side||(migrate?stock<=0:stock!==0)||
     Object.hasOwn(s.waterFeeds??{},parent)||s.fineEarth?.[c.id])continue;
  if(enrich&&(s.waters?.[parent]?.used||s.sedimentBed?.[parent]||s.voxelStrata?.[parent]||
     Object.hasOwn(s.tileEarth??{},parent)||s.terrainGrade?.[parent]||s.roads?.[parent]||s.roadLines?.[parent]||
     s.roadBridges?.[parent]||wallBlocks(s,c.x,c.y,.48)))continue;
  const p=strataRiverProfile(s,c.x,c.y);if(!p?.wet)continue;
  const z=fineColumnHeight(s,c.q,c.r);
  if(fwMarine(s,c,z))continue;
  let extra=0;
  if(enrich&&(p.kind==='lake'||p.kind==='pond'||p.surface>.14)){
   // Existing Strata banks have a cut that descends again at the mouth.
   // Feather the extra head out at edges and never lift an estuary above
   // the old tidal grade. Natural terrain and player work are unchanged.
   const ratio=Math.max(0,1-p.distance/p.width),fade=Math.min(1,4*ratio);
   extra=Math.min(.135,p.depth*.47)*fade;
   if(extra&&migrate&&(sites.some(b=>Number.isFinite(b.x+b.y)&&(b.x-c.x)**2+(b.y-c.y)**2<((b.radius??1)+.4)**2)||
       nearbyBuildings(s,c.x,c.y,.65).some(b=>b.hp>0&&(b.x-c.x)**2+(b.y-c.y)**2<((b.radius??1)+.4)**2)))continue;
  }
  if(migrate&&!extra)continue;
  const depth=Math.max(0,Math.min(p.depth+extra,p.surface+extra-z));
  if(depth<.003)continue;
  const base=Math.floor(depth/u),delta=Math.max(0,base-stock);
  if(!delta)continue;
  total+=delta;wet.push({c,base,newCell:!stock});
 }
 if(!wet.length){chart[id]=level;return false;}
 if(m.n+wet.filter(a=>a.newCell).length>fwLIMIT)return false;
 const packets=Math.ceil(total/FINE_WATER_BUCKET),reserve=packets*FINE_WATER_BUCKET;
 if(packets&&!drawOceanWater(s,packets))return false;
 chart[id]=level;
 // Round the old reservoir withdrawal to whole buckets. The remainder
 // stays in its existing fractional credit, not in the river.
 if(reserve>total)returnFineOceanWater(s,reserve-total);
 const changed=new Set();
 for(const a of wet){
  if(!a.base)continue;fwWrite(m,a.c,a.base);
  fwWakeFine(m,a.c.q,a.c.r);changed.add(cellKey(a.c.x0,a.c.y0));
 }
 // A naturally generated lake can stock hundreds of columns at once.
 // Do not synchronously survey every wet bank for distant procedural roads
 // and vegetation on first sight. The existing bounded grass reconciliation
 // walks every affected parent through the same sparse water view.
 if(generation>=9){if(changed.size)markWaterChanged(s);}
 else fwPublish(s,changed);
 return !!changed.size;
}
// Scheduling chooses wet places from the world ledger, not the view. After
// loading a save or going offline the same front resumes without a camera.
export function scanFineWater(s,active,temperature=null){
 if(!fwUse(s)||!realmOption(s,'voxelDynamics'))return;
 const m=fwState(s),now=s.time;
 if(now>=m.climateAt){
  m.temperature=Number.isFinite(temperature)?temperature:realmClimate(s).temperature;
  m.climateAt=now+.9;
 }
 if(now<m.scanAt)return;
 m.scanAt=now+.65;
 fwFocus(m,s,active);
 fwProbeNearby(m,s);
 // Revisit a bounded set of moving marine cells. The fine solver still
 // tests the actual side sill, ice, walls and available ocean credit.
 if(s.waterCycle&&s.waterWaves?.volumeModel===1){
  const waves=Object.values(s.waterWaves.cells),n=waves.length;
  for(let i=0,budget=3;i<Math.min(n,32)&&budget;i++){
   const v=waves[((m.surfCursor??0)+i)%n];
   if(v.h<.009)continue;
   const kind=terrain(s,v.x,v.y);
   if(kind!=='ocean'&&kind!=='sand')continue;
   for(const c of fineWaterParentCells(v.x,v.y))fwEnqueue(m,c.q,c.r);
   budget--;
  }
  m.surfCursor=n?((m.surfCursor??0)+7)%n:0;
 }
 if(!m.rows||m.sourceTurns%8===0){
  m.rows=[Object.keys(s.voxelWater??{}),Object.keys(s.waterFeeds??{})];
 }
 m.sourceTurns++;
 for(let b=0;b<m.rows.length;b++){
  const ids=m.rows[b],n=ids.length;if(!n)continue;
  const cursors=m.cursors??=[0,0],qty=Math.min(n,12);
  for(let i=0;i<qty;i++){
   const [x,y]=fwCoords(ids[(cursors[b]+i)%n]);
   if((b===0?fwLegacyLoose(s,x,y):s.waterFeeds?.[cellKey(x,y)])>0){
    if(fwImportParent(s,m,x,y))for(const c of fineWaterParentCells(x,y))if(m.water[c.id])fwEnqueue(m,c.q,c.r);
   }
  }
  cursors[b]=(cursors[b]+qty)%n;
 }
 // Walk persistent wet cells incrementally, including those far from every
 // player. The iterator survives both camera motion and water revisions.
 const index=fwIndex(m.water);
 for(let i=0,n=Math.min(index.cells.size,20);i<n;i++){
  let next=m.waterCursor?.next();
  if(!next||next.done){m.waterCursor=index.cells.keys();next=m.waterCursor.next();}
  if(next.done)break;
  fwEnqueue(m,...fwCoords(next.value));
 }
 // A bounded local probe keeps an uncharted legacy spring usable without
 // materializing a map of infinite implicit dry or ocean cells.
 if(!s.waterFeeds)for(const role of active.slice(0,4)){
  const p=s.players?.[role];if(!p||p.offline||p.hp<=0)continue;
  for(let i=0;i<7;i++){
   const n=(m.sourceTurns*7+i)%49,x=Math.floor(p.x)+n%7-3,y=Math.floor(p.y)+Math.floor(n/7)-3;
   const stock=fwSourceStock(s,x,y);if(stock.feed||stock.loose)fwImportParent(s,m,x,y,stock);
  }
 }
}
// A dissipative six-face shallow-water approximation. Common level
// pressure is limited separately from the downhill depth over the sill.
export function fineWaterNextTime(s){
 const m=fwUse(s)?fwState(s):null;
 return m?.queue.size?m.next:Infinity;
}
// A side is a continuous sill between two vertices, not a gate at the
// midpoint. The lower portion may carry water while the rest is above the
// surface. Compare both faces: an excavated cliff can split the edge.
function fwOpening(s,a,b,side,surface,receivingBed){
 const base=Math.max(a.bed,receivingBed);
 if(surface-base<fwEPS)return null;
 const ac=(a.rim??=fineHexSurface(s,a.q,a.r).corners),bc=(b.rim??=fineHexSurface(s,b.q,b.r).corners);
 const p=Math.max(ac[side].z,bc[(side+4)%6].z),q=Math.max(ac[(side+1)%6].z,bc[(side+3)%6].z);
 const low=Math.max(base,Math.min(p,q)),high=Math.max(base,Math.max(p,q));
 if(surface-low<fwEPS)return null;
 if(surface>=high)return {sill:Math.max(base,(p+q)*.5),fraction:1};
 return {sill:(low+surface)*.5,fraction:(surface-low)/(high-low)};
}
// Half a centre spacing covers a wall that passes through a hex centre.
// Use the same clearance for hydraulic flux and visual joins.
const fwWallReach=.250001;
export function fineWaterSurfacesMeet(s,a,b,side){
 if(a.head===null||b.head===null||a.ice||b.ice||!sameRealmLand(s,a,b)&&!a.sea&&!b.sea||
    wallBlocks(s,(a.x+b.x)*.5,(a.y+b.y)*.5,fwWallReach))return false;
 // A sheltered wet basin can sit below the side even though water spills
 // into it from above. Only beds whose surfaces touch share a water plane.
 if(fwOpening(s,a,b,side,Math.min(a.head,b.head),b.bed))return true;
 // Also join short wetted riffles across an open sill. Never interpolate
 // through a wall, a dry bank, or across a tall waterfall.
 return Math.abs(a.head-b.head)<.22&&!!fwOpening(s,a,b,side,Math.max(a.head,b.head),Math.max(a.bed,b.bed));
}
// Adaptive particle-in-cell transport. The integer column bank is the
// conservative grid projection. Active mobile water splits into parcels;
// quiescent, frozen and evicted parcels coalesce back into that projection.
// Positions are relative to the owning hex. No camera or random inputs.
const parcelBudget=2048;
// 3-D compact pressure and viscosity. Density is computed in world space,
// so vertically separated layers do not transmit spurious lateral force.
export function particleForce3(p,b,dx,dy,dz,h){
 const d2=dx*dx+dy*dy+dz*dz;
 if(d2>=h*h||d2<1e-10)return;
 const d=Math.sqrt(d2),w=1-d/h;
 const pressure=44*w*w/d,visc=2.65*w;
 p.ax+=pressure*dx+visc*(b.vx-p.vx);
 p.ay+=pressure*dy+visc*(b.vy-p.vy);
 p.az+=pressure*dz+visc*(b.vz-p.vz);
 p.rho+=w*w*w;
}
function volumeStep(s,m,a,cloud,dt){
 const base=a.bed;
 const near=[{parts:cloud.parts,x:0,y:0}];
 for(const [dq,dr] of neighbors){
  const k=hexKey(a.q+dq,a.r+dr),other=m.parcels.get(k);
  if(!other||other.mass!==m.water[k]||!other.mass)continue;
  const b=fwPoint(a.q+dq,a.r+dr);
  if(wallBlocks(s,(a.x+b.x)*.5,(a.y+b.y)*.5,fwWallReach))continue;
  near.push({parts:other.parts,x:b.x-a.x,y:b.y-a.y});
 }
 let level=0;
 for(const p of cloud.parts){
  if(!p.n)continue;
  if(!Number.isFinite(p.z)){
   p.z=base+a.depth*(level+p.n*.5)/cloud.mass;p.vz=0;
  }
  level+=p.n;
  p.ax=0;p.ay=0;p.az=-9.81;p.rho=0;
 }
 for(const p of cloud.parts){
  if(!p.n)continue;
  for(const row of near)for(const b of row.parts){
   if(!b.n||!Number.isFinite(b.z))continue;
   particleForce3(p,b,p.x-row.x-b.x,p.y-row.y-b.y,p.z-b.z,.225);
  }
 }
 // Substep free flight and bed impacts independently of lateral face limits.
 const sub=Math.ceil(dt/.024),step=dt/sub;
 for(const p of cloud.parts){
  if(!p.n)continue;
  const floor=Math.max(base,Math.min(a.head,fineGroundHeight(s,a.x+p.x,a.y+p.y)));
  const r=Math.min(.04,a.depth*.18);
  const gain=1/(1+p.rho);
  p.vx+=p.ax*dt*gain;p.vy+=p.ay*dt*gain;
  for(let i=0;i<sub;i++){
   const support=Math.max(0,Math.min(1,(a.head-p.z)/(.045+a.depth*.38)));
   p.vz+=step*((p.az+9.81)*gain-9.81+support*10.4);
   if(p.z<a.head)p.vz*=.86;
   p.z+=p.vz*step;
   if(p.z<floor+r){
    const kick=Math.max(0,-p.vz);
    p.z=floor+r;p.vz=kick*.14;
    if(kick>.5){
     const l=Math.hypot(p.x,p.y)||1;
     p.vx+=kick*.19*p.x/l;p.vy+=kick*.19*p.y/l;
    }
   }
  }
 }
}
function moveParcels(s,m,a,raw,targets,dt){
 const bins=m.parcels??=new Map();
 let cloud=bins.get(a.id);
 const local=m.eyes.some(e=>(a.x-e.x)**2+(a.y-e.y)**2<=12*12);
 if(!targets.length){
  if(local&&cloud?.mass===raw&&cloud.parts.some(p=>p.n&&p.z>a.head+.06)){
   volumeStep(s,m,a,cloud,.085);fwEnqueue(m,a.q,a.r);
  }else bins.delete(a.id);
  return;
 }
 if(!cloud||cloud.mass!==raw){
  const parts=[],size=Math.min(12,raw);
  let rest=raw;
  for(let i=0;i<size;i++){
   const angle=2.39996323*i,rad=.234*Math.sqrt((i+.5)/size);
   const n=Math.floor(rest/(size-i));rest-=n;
   parts.push({x:rad*Math.cos(angle),y:rad*Math.sin(angle),vx:0,vy:0,n});
  }
  cloud={mass:raw,parts};
 }
 bins.delete(a.id);bins.set(a.id,cloud);
 if(bins.size>parcelBudget)bins.delete(bins.keys().next().value);
 if(local){
  const elapsed=Math.min(.135,Math.max(.01,(s.time-(cloud.last??s.time-.025))/.3));
  volumeStep(s,m,a,cloud,elapsed);cloud.last=s.time;
 }
 // Six compact pressure samples. Integrate velocity before position.
 let ax=0,ay=0,weight=0;
 for(const t of targets){
  t.nx=2*(t.b.x-a.x);t.ny=2*(t.b.y-a.y);
  const g=19.62*t.head*t.aperture;
  ax+=g*t.nx;ay+=g*t.ny;weight+=t.aperture;
  t.limit=t.count;t.count=0;t.chunks=[];
 }
 const k=dt/Math.max(1,weight*.52);
 let ux=0,uy=0;
 for(const p of cloud.parts){ux+=p.n*p.vx;uy+=p.n*p.vy;}
 ux/=raw;uy/=raw;
 for(const p of cloud.parts){
  if(!p.n)continue;
  p.vx=.79*p.vx+.14*ux+k*ax;p.vy=.79*p.vy+.14*uy+k*ay;
  // Resolve subcell pressure on the outward hemisphere. In a symmetric
  // release the centre gradient vanishes but each side still expands.
  let jet=null,score=-Infinity;
  for(const t of targets)if(t.count<t.limit){
   const reach=(p.x+p.vx*dt)*t.nx+(p.y+p.vy*dt)*t.ny;
   const w=reach+Math.sqrt(t.head)*.65;
   if(w>score){score=w;jet=t;}
  }
  if(jet){
   const jetSpeed=Math.sqrt(19.62*jet.head)*(local?Math.max(.7,Math.min(1.3,1+.14*p.vz+.23*(p.z-a.head))):1);
   const diff=Math.max(0,jetSpeed-p.vx*jet.nx-p.vy*jet.ny);
   p.vx+=diff*jet.nx;p.vy+=diff*jet.ny;
  }
  const scale=Math.min(1,.496/(dt*Math.hypot(p.vx,p.vy)||1));
  p.vx*=scale;p.vy*=scale;p.x+=p.vx*dt;p.y+=p.vy*dt;
  let outlet=null,best=.25;
  for(const t of targets){
   if(t.count===t.limit)continue;
   const d=p.x*t.nx+p.y*t.ny;
   if(d>best){outlet=t;best=d;}
  }
  if(outlet){
   const n=Math.min(p.n,outlet.limit-outlet.count);
   outlet.count+=n;outlet.chunks.push({p,n});
  }
  // Project untransferred mass back inside the wall or saturated face.
  const r=Math.hypot(p.x,p.y);
  if(r>.248){
   const dot=Math.max(0,(p.vx*p.x+p.vy*p.y)/(r*r));
   if(!outlet){p.vx-=1.16*dot*p.x;p.vy-=1.16*dot*p.y;}
   p.x*=.248/r;p.y*=.248/r;
  }
 }
 // Keep accelerating even while all parcels are inside their cell.
 if(!targets.some(t=>t.count))fwEnqueue(m,a.q,a.r);
}
function crossParcels(m,a,t,n,arrivals){
 const cloud=m.parcels.get(a.id);
 for(const {p,n:amount,landing} of t.chunks){
  const take=Math.min(n,amount);
  if(!take)break;
  p.n-=take;cloud.mass-=take;n-=take;
  if(t.b.sea)continue;
  let row=arrivals.get(t.b.id);
  if(!row)arrivals.set(t.b.id,row=[]);
  row.push({x:-.207*t.nx,y:-.207*t.ny,vx:p.vx,vy:p.vy,z:p.z,vz:p.vz,...landing,n:take});
 }
}
function settleParcels(m,arrivals){
 const bins=m.parcels;
 for(const [id,parts] of arrivals){
  const mass=m.water[id];
  if(!(mass>0))continue;
  const old=bins?.get(id);
  let received=0;
  for(const p of parts)received+=p.n;
  if(received>mass){bins?.delete(id);continue;} // absorbed into soil
  if(old&&old.mass===mass-received){
   for(const p of old.parts)if(p.n)parts.push(p);
  }else if(mass>received)parts.push({x:0,y:0,vx:0,vy:0,n:mass-received});
  // Merge pairs by center of mass, conserving linear momentum.
  while(parts.length>12){
   const p=parts.pop(),q=parts[parts.length%12],f=p.n/(p.n+q.n);
   if(Number.isFinite(p.z)){
    q.z=Number.isFinite(q.z)?q.z+(p.z-q.z)*f:p.z;
    q.vz=(q.vz??0)*(1-f)+p.vz*f;
   }
   q.x+=(p.x-q.x)*f;q.y+=(p.y-q.y)*f;
   q.vx+=(p.vx-q.vx)*f;q.vy+=(p.vy-q.vy)*f;q.n+=p.n;
  }
  bins.set(id,{mass,parts,last:old?.last});
  if(bins.size>parcelBudget)bins.delete(bins.keys().next().value);
 }
}
// A free overfall may clear several columns. Trace the actual launch
// velocities to first contact before committing the bank transaction.
// Resolve the flight within this authority tick so saving cannot drop
// in-transit mass. Client particles play out the arc over display time.
function traceOverfall(s,a,t,fetch){
 const grouped=new Map();
 for(const chunk of t.chunks){
  const p=chunk.p;
  let x=a.x+.26*t.nx,y=a.y+.26*t.ny,z=p.z,vz=p.vz;
  const push=Math.max(0,.85-(p.vx*t.nx+p.vy*t.ny));
  const vx=p.vx+t.nx*push,vy=p.vy+t.ny*push;
  let hit=t.b;
  for(let i=0;i<48;i++){
   const u=x+vx*.025,v=y+vy*.025;
   vz-=.025*9.81;z+=vz*.025;
   const c=fetch(...terrainHex(u,v));
   if(c.ice||c.sea||c.id===a.id||!sameRealmLand(s,a,c)||
      wallBlocks(s,u,v,.095)||s.fineSnow?.[c.id]||c.bed>=a.head)break;
   x=u;y=v;hit=c;
   if(z<=Math.max(c.head??c.bed,fineGroundHeight(s,x,y)))break;
  }
  let row=grouped.get(hit.id);
  if(!row){
   row={...t,b:hit,count:0,chunks:[]};
   grouped.set(hit.id,row);
  }
  row.count+=chunk.n;
  row.chunks.push({...chunk,landing:{z:hit.head??hit.bed,vz:Math.min(1.5,-vz*.16),vx:vx*.6,vy:vy*.6}});
 }
 return grouped.values();
}
export function tickFineWater(s,onFlow=null){
 if(!fwUse(s)||!realmOption(s,'voxelDynamics'))return 0;
 const m=fwState(s);
 if(s.time+fwEPS<m.next)return 0;
 // Revisit only active inland transfers between normal global sweeps.
 // Keep one shared deadline for the ordinary queue, including tides,
 // thawing, edits and distant work. Never multiply the world clock.
 const beat=fwSTEP/(s.waterFlowPace===2?1.6:1);
 const rapid=m.rapid??=new Map(),pulse=s.time+fwEPS<(m.sweep??-Infinity);
 if(!pulse)m.sweep=s.time+beat;
 m.next=m.sweep;
 // Prioritize inland flow fronts with a small bounded extra slice.
 // A moving donor has six neighbours, but most dry cells do no work.
 const nearSlice=fwSLICE+(!s.waterCycle||!s.waterWaves?.volumeModel?12:0),extra=m.extended&&m.outer.size?8:0,slice=nearSlice+extra;
 const selected=[],cache=new Map(),delta=new Map(),changed=new Set();
 const take=id=>{
  const spot=m.queue.get(id);if(!spot)return;
  selected.push(spot);m.queue.delete(id);m.near.delete(id);m.outer.delete(id);
 };
 if(pulse){
  for(const [id,spot] of rapid){
   rapid.delete(id);
   if(m.water[id]>0)selected.push(spot);
   if(selected.length>=26)break;
  }
 }else{
  if(m.priority)take(m.priority);m.priority=null;
  // Reserve six slots for globally oldest work regardless of view.
  if(m.near.size)for(const id of m.near){if(selected.length>=nearSlice-6)break;take(id);}
  // Dedicated outer-ring slots never steal near or oldest-global work.
  if(extra){const end=selected.length+extra;for(const id of m.outer){if(selected.length>=end)break;take(id);}}
  for(const id of m.queue.keys()){if(selected.length>=slice)break;take(id);}
 }
 if(!selected.length)return 0;
 const fluid=fwPhase(s,'water'),solidify=[],liquefy=[],unit=fwProjectedUnit(s),limit=FINE_WATER_BUCKET*mobileColumnLimit(s);
 const fetch=(q,r)=>{
  const id=hexKey(q,r);
  if(!cache.has(id))cache.set(id,fineWaterCell(s,q,r,{legacy:false}));
  return cache.get(id);
 };
 const imported=new Set();
 const pending=c=>{
  const key=cellKey(c.x0,c.y0);
  if(imported.has(key))return true;
  const stock=fwSourceStock(s,c.x0,c.y0);
  if(!stock.loose&&!stock.feed)return false;
  // Migrate neighbors outside the common snapshot before scheduling edges,
  // or defer edges touching that square until the next pressure step.
  if(fwImportParent(s,m,c.x0,c.y0,stock))imported.add(key);
  return true;
 };
 // Only the conserved face oscillator supplies run-up pressure. Never
 // feed camera interpolation, foam or the local SPH residual into mass.
 const marineHead=c=>{
  const h=s.waterWaves?.volumeModel===1?s.waterWaves.cells[cellKey(c.x0,c.y0)]?.h??0:0;
  return c.head+Math.max(-c.depth*.55,Math.min(.12,.48*h));
 };
 const arrivals=new Map(),crossings=new Map(),incoming=new Map(),outgoing=new Map();
 const add=(a,n)=>{delta.set(a.id,(delta.get(a.id)??0)+n);changed.add(cellKey(a.x0,a.y0));};
 let ocean=0,edges=0,allocated=0;
 const emit=(a,b,n,head)=>{
  if(!onFlow||n<=0||a.x0===b.x0&&a.y0===b.y0)return;
  const key=cellKey(a.x0,a.y0)+'/'+cellKey(b.x0,b.y0),v=crossings.get(key);
  if(v){v.n+=n;v.energy=Math.max(v.energy,head);}
  else crossings.set(key,{a,b,n,energy:head});
 };
 for(const [q,r] of selected){
  const a=fetch(q,r),raw=m.water[a.id]??0;
  if(raw<0){
   if(voxelProperties('ice',{temperature:m.temperature}).phaseTarget==='water')liquefy.push(a);
   continue;
  }
  if((!raw&&!a.sea)||(pulse&&a.sea))continue;
  if(a.sea&&s.waterCycle&&raw){add(a,-raw);ocean+=raw;}
  if(!a.sea&&fluid.phaseTarget==='ice'&&a.depth<.26&&!(s.fineSnowVersion===1&&s.fineSnowWet?.[a.id]>0)){
   const cold=(m.cold??=new Map()),since=cold.get(a.id)??s.time;
   if(cold.size<4096||cold.has(a.id))cold.set(a.id,since);
   if(s.time-since>=5){solidify.push(a);continue;}
  }else m.cold?.delete(a.id);
  if(a.sea&&!s.waterCycle)continue;
  if(pending(a))continue;
  const aHead=a.sea?marineHead(a):a.bed+raw*unit;
  const targets=[];
  for(let side=0;side<neighbors.length;side++){
   const [dq,dr]=neighbors[side],b=fetch(q+dq,r+dr),midX=(a.x+b.x)*.5,midY=(a.y+b.y)*.5;
   if(b.ice||pulse&&b.sea||a.sea&&b.sea||b.sea&&!s.waterCycle||
      !sameRealmLand(s,a,b)&&!a.sea&&!b.sea||wallBlocks(s,midX,midY,fwWallReach))continue;
   if(pending(b)){fwEnqueue(m,q,r);continue;}
   const cover=b.ice?0:fineSnowDepth(s,b.q,b.r);
   const snowBed=cover&&roadSurfaceHeight(s,b.x,b.y)==null?cover:0;
   const other=b.sea?marineHead(b):b.bed+b.mass*unit,gap=aHead-other;
   if(gap<unit*1.99)continue;
   const face=fwOpening(s,a,b,side,aHead,b.bed+snowBed);
   if(!face)continue;
   const {sill,fraction}=face,opening=aHead-sill;
   if(opening<unit)continue;
   const under=Math.max(0,Math.min(aHead,other)-sill),fall=Math.max(0,sill-other);
   const head=Math.min(gap,opening);
   // Hydraulic discharge increases with open depth and pressure, with a
   // shallow film limited by its wet cross-section instead of sticky
   // "cohesion". Free drops use the over-sill head (weir flow).
   const inland=!a.sea&&!b.sea;
   const drop=inland?Math.max(0,a.bed-b.bed):0;
   const section=Math.min(.40,under+(inland?.92:.70)*head);
   // Local shallow-water face velocity. Resist thin films and accelerate
   // over a free lip without drawing from below the wetted sill.
   const speed=Math.sqrt(2*9.81*(head+Math.min(.18,drop)));
   const transmission=section/(section+(inland?.003:.012));
   const rate=section*speed*fwSTEP/.5*transmission*(fall>.012?1.22:1)+.058*head;
   // Enlarge inland conveyance, retaining the side aperture and stock
   // limits. A dry receiving channel can accept a larger fraction.
   const discharge=Math.min(head,rate*(inland?2.85:1))*fraction;
   // Use the bed drop separately from the pressure in a shared pool.
   // Retain the six-face pressure limit on level pools and sea edges.
   const downhill=Math.min(gap,drop);
   const pressure=(gap-downhill)/7+downhill*.82;
   const count=Math.min(Math.floor(pressure/unit+fwEPS),Math.floor(opening/unit*(drop>0?.82:1/3)+fwEPS),Math.floor(discharge/unit));
   if(count>0)targets.push({b,aperture:fraction,count,head});
   else if((fraction===1||discharge>=unit*.25)&&Math.floor(gap/unit+fwEPS)>=2)targets.push({b,aperture:fraction,count:1,head,min:true});
  }
  // The last few integer quanta touch an edge only when there is a real
  // two-quantum pressure gradient. Restrict these low-depth adjustments
  // to one best face per donor to prevent one-quantum checkerboarding.
  if(targets.some(t=>!t.min))targets.splice(0,targets.length,...targets.filter(t=>!t.min));
  else if(targets.length>1)targets.splice(0,targets.length,targets.reduce((a,b)=>a.head>=b.head?a:b));
  // Allocate a limited donor proportionally rather than draining into
  // the first axial direction. Integer largest remainders conserve stock.
  if(!a.sea&&targets.length>1){
   const stock=raw-(outgoing.get(a.id)??0);
   let demand=0;
   for(const t of targets)demand+=t.count;
   if(demand>stock&&stock>0){
    let spare=stock;
    for(const t of targets){
     const scaled=t.count*stock;
     t.count=Math.floor(scaled/demand);spare-=t.count;
     t.remainder=scaled%demand;
    }
    targets.sort((a,b)=>b.remainder-a.remainder||b.head-a.head);
    for(let i=0;i<spare;i++)targets[i].count++;
   }
  }
  if(!a.sea)moveParcels(s,m,a,raw,targets,fwSTEP*3.4);
  let left=a.sea?Infinity:Math.max(0,raw-(outgoing.get(a.id)??0));
  let transfers=targets;
  if(!a.sea&&m.eyes.some(e=>(a.x-e.x)**2+(a.y-e.y)**2<=144)&&
     targets.some(t=>t.count&&!t.b.sea&&a.bed-(t.b.head??t.b.bed)>.45)){
   transfers=[];
   for(const t of targets){
    if(t.count&&!t.b.sea&&a.bed-(t.b.head??t.b.bed)>.45)
     transfers.push(...traceOverfall(s,a,t,fetch));
    else transfers.push(t);
   }
  }
  for(const t of transfers){
   const {b,count,head,min}=t;
   const inflow=incoming.get(b.id)??0;
   const room=b.sea?Infinity:Math.max(0,limit-b.mass-inflow);
   if(min&&inflow||!b.sea&&!m.water[b.id]&&!delta.has(b.id)&&m.n+allocated>=fwLIMIT)continue;
   const continuous=a.sea?Math.max(0,ocean+oceanWaterAvailable(s)*FINE_WATER_BUCKET+(s.fineOceanCarry??0)):Infinity;
   const n=Math.min(count,left,room,continuous);
   if(n<1)continue;
   if(a.sea)ocean-=n;else{crossParcels(m,a,t,n,arrivals);add(a,-n);outgoing.set(a.id,(outgoing.get(a.id)??0)+n);}
   if(b.sea)ocean+=n;
   else{
    if(!m.water[b.id]&&!delta.has(b.id))allocated++;
    incoming.set(b.id,inflow+n);add(b,n);
   }
   if(n>=3&&!a.sea&&!b.sea){
    // FIFO, no duplicates. Preserve a place for both the wetting front
    // and the pool feeding it, even if the viewer moves away.
    if(rapid.size<96)rapid.set(b.id,[b.q,b.r]);
    if(left>n&&rapid.size<96)rapid.set(a.id,[a.q,a.r]);
   }
   left-=n;edges++;
   emit(a,b,n,head);
  }
 }
 if(ocean>=0){if(ocean)returnFineOceanWater(s,ocean);}
 else{
  // The ledger stores whole square buckets, plus a bounded credit for
  // the remainder. Intake and discharge are netted in the same beat.
  const credit=(s.fineOceanCarry??0)+ocean,withdraw=Math.max(0,Math.ceil(-credit/FINE_WATER_BUCKET));
  if(withdraw&&!drawOceanWater(s,withdraw))return 0;
  s.fineOceanCarry=credit+withdraw*FINE_WATER_BUCKET;
 }
 for(const [id,n] of delta){
  if(!n)continue;
  const [q,r]=fwCoords(id),c=fwMake(q,r),old=m.water[id]??0;
  if(old<0)continue;
  let raw=Math.max(0,old+n);
  if(n>0&&s.fineSoilVersion===1&&canSoakSurface(s,c)){
   const fill=Math.min(n,SOIL_CAP-soilWaterQuanta(s,q,r));
   if(fill>0&&depositSoilWater(s,q,r,fill))raw-=fill;
  }
  fwWrite(m,c,raw);fwWakeFine(m,q,r);
 }
 for(const a of liquefy){
  if((m.water[a.id]??0)>=0)continue;
  const mass=-m.water[a.id];
  if(a.oceanUnderIce&&s.waterCycle){returnFineOceanWater(s,mass);fwWrite(m,a,0);}
  else fwWrite(m,a,mass);
  fwWakeFine(m,a.q,a.r,true);changed.add(cellKey(a.x0,a.y0));
 }
 for(const a of solidify){
  if(!(m.water[a.id]>0))continue;
  fwWrite(m,a,-m.water[a.id]);changed.add(cellKey(a.x0,a.y0));
 }
 settleParcels(m,arrivals);
 if(rapid.size)m.next=Math.min(m.sweep,s.time+beat/3);
 if(onFlow)for(const {a,b,n,energy} of crossings.values())onFlow(a,b,n/FINE_WATER_BUCKET,energy);
 fwPublish(s,changed);
 return edges;
}
