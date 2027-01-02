// Sparse, deterministic Cartesian terrain. Coordinates are world units, z is up.
// The generated substrate is implicit: only touched lattice voxels are stored.
export const VOXEL_RESOLUTION=.25;
export const VOXEL_MATERIALS=Object.freeze({
 dirt:Object.freeze({weight:1,cohesion:.52,friction:.68}),
 sand:Object.freeze({weight:.86,cohesion:.16,friction:.54}),
 clay:Object.freeze({weight:1.22,cohesion:1.12,friction:.8}),
 stone:Object.freeze({weight:2.5,cohesion:3.4,friction:.86}),
 mineral:Object.freeze({weight:3.1,cohesion:5.8,friction:.9}),
 ice:Object.freeze({weight:.92,cohesion:1.55,friction:.19}),
 snow:Object.freeze({weight:.27,cohesion:.15,friction:.46}),
 packedSnow:Object.freeze({weight:.65,cohesion:.8,friction:.59}),
 bedrock:Object.freeze({weight:3.4,cohesion:12,friction:.94})
});
const H=VOXEL_RESOLUTION,HALF=H*.5,MAX_ACTIVE=1536,MAX_EDITS=65536,MAX_IMPULSE_PROBES=8192,DT=1/30;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n)),key=(a,b,c)=>`${a},${b},${c}`,coords=k=>k.split(',').map(Number);
const finite=n=>Number.isFinite(n),own=(obj,k)=>Object.hasOwn(obj,k);
const property=t=>VOXEL_MATERIALS[t]??VOXEL_MATERIALS.dirt;
function kindOf(raw){if(typeof raw==='object')raw=raw?.type==='dirt'&&raw.drop==='sand'?'sand':raw?.type;return own(VOXEL_MATERIALS,raw)?raw:'dirt';}
export function createVoxelTerrainState(){return {version:1,cells:{},active:{},revision:0,clock:0,cursor:0,edits:0,moved:0};}
function baselineAt(base,i,j,k){const d=base(i*H,j*H,k*H);return finite(d)?d:-H;}
function at(state,base,i,j,k){const row=state?.cells?.[key(i,j,k)];return row?row.solid?Math.max(HALF,baselineAt(base,i,j,k)):Math.min(-HALF,baselineAt(base,i,j,k)):baselineAt(base,i,j,k);}
// Blend corrections independently of the procedural field, keeping its
// original smoothness in unaffected chunks. At lattice vertices this equals
// the signed occupied/empty voxel sample, shared identically by adjacent meshes.
const editIndex=new WeakMap(),EDIT_CHUNK=16;
function indexedEdits(state){
 let v=editIndex.get(state);if(v?.revision===state.revision&&v?.count===state.edits)return v.chunks;
 const chunks=new Set();for(const id in state.cells){const [i,j,k]=coords(id);
  // Halo of one lattice node permits cell interpolation across chunk boundaries.
  for(const a of [Math.floor((i-1)/EDIT_CHUNK),Math.floor(i/EDIT_CHUNK)])for(const b of [Math.floor((j-1)/EDIT_CHUNK),Math.floor(j/EDIT_CHUNK)])for(const c of [Math.floor((k-1)/EDIT_CHUNK),Math.floor(k/EDIT_CHUNK)])chunks.add(key(a,b,c));
 }editIndex.set(state,{revision:state.revision,count:state.edits,chunks});return chunks;
}
export function voxelDensity(state,baseline,x,y,z){
 let value=baseline(x,y,z);if(!finite(value))value=-H;
 if(!state?.edits)return value;
 const u=x/H,v=y/H,w=z/H,i=Math.floor(u),j=Math.floor(v),k=Math.floor(w),a=u-i,b=v-j,c=w-k;
 // A mesher sample is exactly a lattice node. Only its own correction
 // can contribute, so skip the chunk index and eight-corner loop.
 if(!a&&!b&&!c){const row=state.cells[key(i,j,k)];if(!row)return value;
  const original=finite(value)?value:-H,d=row.solid?Math.max(HALF,original):Math.min(-HALF,original);return value+(d-original);}
 if(!indexedEdits(state).has(key(Math.floor(i/EDIT_CHUNK),Math.floor(j/EDIT_CHUNK),Math.floor(k/EDIT_CHUNK))))return value;
 for(let dz=0;dz<2;dz++)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
  const q=(dx?a:1-a)*(dy?b:1-b)*(dz?c:1-c);if(q===0)continue;
  const r=state.cells[key(i+dx,j+dy,k+dz)];if(!r)continue;
  const original=baselineAt(baseline,i+dx,j+dy,k+dz),d=r.solid?Math.max(HALF,original):Math.min(-HALF,original);
  value+=q*(d-original);
 }return value;
}
// Height query is local and deliberately returns null when the bracket contains
// no surface. An overhang uses the uppermost solid -> air crossing. The
// caller may choose a different reference region for an underground floor.
export function voxelSurfaceHeight(state,baseline,x,y,reference,range=8){
 if(![x,y,reference,range].every(finite))return null;
 range=clamp(range,H,64);let high=reference+range,last=voxelDensity(state,baseline,x,y,high);
 for(let low=high-H;low>=reference-range-1e-8;low-=H){
  let d=voxelDensity(state,baseline,x,y,low);
  if(last<=0&&d>0){let l=low,h=low+H;for(let n=0;n<12;n++){const m=(l+h)*.5;if(voxelDensity(state,baseline,x,y,m)>0)l=m;else h=m;}return (l+h)*.5;}
  last=d;
 }return null;
}
export function voxelMaterialAt(state,baseline,materialAt,x,y,z){
 const i=Math.round(x/H),j=Math.round(y/H),k=Math.round(z/H),r=state?.cells?.[key(i,j,k)];
 return at(state,baseline,i,j,k)<=0?'air':r?.type??kindOf(materialAt?.(i*H,j*H,k*H));
}
export function applyVoxelImpulse(state,baseline,impulse,materialAt,options={}){
 if(state?.version!==1||!impulse||![impulse.x,impulse.y,impulse.z,impulse.radius,impulse.force].every(finite)||impulse.radius<=0||impulse.force<=0)return 0;
 const {x,y,z}=impulse,r=Math.min(24,impulse.radius),f=Math.min(100,impulse.force),v=[impulse.vx,impulse.vy,impulse.vz].map(n=>finite(n)?clamp(n,-12,12):0);
 const min=[x,y,z].map(n=>Math.ceil((n-r)/H)),max=[x,y,z].map(n=>Math.floor((n+r)/H));
 const volume=(max[0]-min[0]+1)*(max[1]-min[1]+1)*(max[2]-min[2]+1),stride=Math.max(1,Math.ceil(Math.cbrt(volume/MAX_IMPULSE_PROBES)));
 const existing=Object.keys(state.active).length,limit=Math.min(options.maxActive??MAX_ACTIVE,MAX_ACTIVE);let added=0;
 // Stable lattice phase; sparse deterministic probes for extreme impulses.
 for(let k=min[2];k<=max[2];k+=stride)for(let j=min[1];j<=max[1];j+=stride)for(let i=min[0];i<=max[0];i+=stride){
  const d=Math.hypot(i*H-x,j*H-y,k*H-z);if(d>r||at(state,baseline,i,j,k)<=0)continue;
  if(options.protectedAt?.(i*H,j*H,k*H))continue;
  const id=key(i,j,k),old=state.active[id],type=state.cells[id]?.type??kindOf(materialAt?.(i*H,j*H,k*H)),mat=property(type);
  const bonds=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].filter(([a,b,c])=>at(state,baseline,i+a,j+b,k+c)>0).length;
  const bondStrength=mat.cohesion*(.75+.075*bonds),energy=f*(1-d/r);if(energy<=bondStrength)continue;
  if(!old&&existing+added>=limit)continue;
  // Fracture only exposed points; buried points cannot teleport through rock.
  if(!old&&![[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([a,b,c])=>at(state,baseline,i+a,j+b,k+c)<=0))continue;
  const power=Math.min(8,(energy-bondStrength)/mat.weight),n=d>1e-8?[(i*H-x)/d,(j*H-y)/d,(k*H-z)/d]:[0,0,1];
  const vx=clamp((old?.vx??0)+v[0]+n[0]*power,-12,12),vy=clamp((old?.vy??0)+v[1]+n[1]*power,-12,12),vz=clamp((old?.vz??0)+v[2]+n[2]*power,-12,12);
  state.active[id]={type,weight:mat.weight,vx,vy,vz,rx:old?.rx??0,ry:old?.ry??0,rz:old?.rz??0,age:0};if(!old)added++;
 }return added;
}
// Natural crumbling is local to an explicitly loosened region. Discover
// a real air path before changing anything, then awaken the occupied
// source voxel without removing its mass; the ordinary conservative
// mover transports it and commits the sparse density edits.
const edgeDirs=[[1,0],[-1,0],[0,1],[0,-1]];
export function awakenUnstableVoxels(state,baseline,candidates,materialAt,options={}){
 if(state?.version!==1||!candidates?.[Symbol.iterator])return 0;
 const strength=clamp(finite(options.strength)?options.strength:1,0,20);
 if(!strength)return 0;
 const budget=clamp(Math.floor(options.budget??96),0,MAX_ACTIVE),limit=clamp(Math.floor(options.maxActive??MAX_ACTIVE),0,MAX_ACTIVE),probes=clamp(Math.floor(options.maxProbes??2048),0,8192);
 const existing=Object.keys(state.active).length,seen=new Set(),protectedAt=options.protectedAt;
 let added=0,checked=0;
 // Treat protected space as occupied for support and opening tests. This
 // prevents loosening a bank through a structure or into a reserved plot.
 const protectedCell=(i,j,k)=>!!protectedAt?.(i*H,j*H,k*H);
 const solid=(i,j,k)=>protectedCell(i,j,k)||at(state,baseline,i,j,k)>0;
 for(const q of candidates){
  if(added>=budget||existing+added>=limit||checked++>=probes)break;
  const xyz=Array.isArray(q)?q:[q?.x,q?.y,q?.z];
  if(xyz.length<3||!xyz.slice(0,3).every(finite))continue;
  const [i,j,k]=xyz.map(v=>Math.round(v/H)),id=key(i,j,k);
  if(seen.has(id))continue;seen.add(id);
  if(state.active[id]||protectedCell(i,j,k)||at(state,baseline,i,j,k)<=0)continue;
  const type=state.cells[id]?.type??kindOf(materialAt?.(i*H,j*H,k*H)),mat=property(type);
  const grounded=solid(i,j,k-1),top=solid(i,j,k+1);
  const sides=edgeDirs.map(([a,b])=>({a,b,solid:solid(i+a,j+b,k)}));
  const sideBonds=sides.filter(n=>n.solid).length;
  if(grounded&&sideBonds===4)continue; // ordinary flat/surface soil
  const bonds=sideBonds+Number(top)+Number(grounded);
  // An unsupported protruding voxel must have space directly underneath;
  // a grounded lip must have an adjacent open column with >=2 clear layers
  // below the source. A single-lattice step isn't a chasm.
  let drop=null;
  for(const n of sides){
   if(n.solid)continue;
   let depth=0;while(depth<6&&!solid(i+n.a,j+n.b,k-depth-1))depth++;
   if(depth>=2&&(!drop||depth>drop.depth))drop={...n,depth};
  }
  if(grounded&&!drop)continue;
  // The tighter the bond count, the more energy is required. Independently
  // suspended unsupported material without any remaining bond falls,
  // but intact stone/bedrock needs appreciably more loosening than dirt.
  const stress=strength*(grounded?.82:1.15)*(1+.10*(4-sideBonds));
  const resistance=mat.cohesion*(.82+.10*bonds);
  if(bonds>0&&stress<=resistance)continue;
  const reach=grounded?clamp(2.6+strength*.16,2.6,4):0;
  state.active[id]={type,weight:mat.weight,vx:grounded?drop.a*reach:0,vy:grounded?drop.b*reach:0,vz:grounded?0:-.8,rx:0,ry:0,rz:0,age:0};
  added++;
 }
 return added;
}
function setCell(state,id,row){if(!own(state.cells,id))state.edits++;state.cells[id]=row;}
function moveCell(state,baseline,id,to,active,protectedAt,changed){
 if(state.active[to]||state.edits+Number(!own(state.cells,id))+Number(!own(state.cells,to))>MAX_EDITS)return false;
 const [i,j,k]=coords(to);if(at(state,baseline,i,j,k)>0||protectedAt?.(i*H,j*H,k*H))return false;
 const [a,b,c]=coords(id);if(protectedAt?.(a*H,b*H,c*H))return false;
 // One occupied lattice voxel removed, one placed. Keep explicit overrides
 // even when deposited into a pre-existing vacancy (materials may differ).
 if(baselineAt(baseline,a,b,c)>0)setCell(state,id,{solid:false});
 else if(own(state.cells,id)){delete state.cells[id];state.edits--;}
 setCell(state,to,{solid:true,type:active.type,weight:active.weight});
 changed.add(Math.floor(a*H)+','+Math.floor(b*H));changed.add(Math.floor(i*H)+','+Math.floor(j*H));
 delete state.active[id];state.active[to]=active;state.moved++;return true;
}
export function stepVoxelTerrain(state,baseline,dt,options={}){
 if(state?.version!==1||!finite(dt)||dt<=0)return {moved:0,processed:0,active:Object.keys(state?.active??{}).length};
 const cap=clamp(Math.floor(options.budget??192),1,2048),protectedAt=options.protectedAt;
 state.clock=Math.min(DT*4,(state.clock??0)+Math.min(dt,.5));let moved=0,processed=0;const changed=new Set();
 while(state.clock+1e-9>=DT&&processed<cap){
  state.clock-=DT;const ids=Object.keys(state.active).sort();if(!ids.length){state.clock=0;break;}
  const count=Math.min(cap-processed,ids.length),start=(state.cursor??0)%ids.length;
  for(let n=0;n<count;n++){
   let id=ids[(start+n)%ids.length],p=state.active[id];if(!p)continue;processed++;
   let [i,j,k]=coords(id);if(at(state,baseline,i,j,k)<=0){delete state.active[id];continue;}
   p.age+=DT;const mat=property(p.type);
   const coupling=Math.min(.16,mat.cohesion*.025);
   if(coupling)for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
    const n=state.active[key(i+a,j+b,k+c)];if(n?.type!==p.type)continue;
    for(const axis of ['vx','vy','vz']){const delta=(n[axis]-p[axis])*coupling;p[axis]+=delta;n[axis]-=delta;}
   }
   const floor=at(state,baseline,i,j,k-1)>0||protectedAt?.(i*H,j*H,(k-1)*H);
   if(floor&&p.vz<0){p.vz=0;p.rz=Math.max(0,p.rz);p.vx*=1-mat.friction*.19;p.vy*=1-mat.friction*.19;}else p.vz=Math.max(-9,p.vz-9.8*DT);
   p.rx=clamp(p.rx+p.vx*DT,-H*2,H*2);p.ry=clamp(p.ry+p.vy*DT,-H*2,H*2);p.rz=clamp(p.rz+p.vz*DT,-H*2,H*2);
   const axes=[['rx','vx',0],['ry','vy',1],['rz','vz',2]].sort((a,b)=>Math.abs(p[b[0]])-Math.abs(p[a[0]]));
   for(const [res,vel,axis] of axes){
    if(Math.abs(p[res])+1e-9<H)continue;
    const stride=Math.sign(p[res]),pos=coords(id);pos[axis]+=stride;const to=key(...pos);
    if(moveCell(state,baseline,id,to,p,protectedAt,changed)){id=to;p[res]-=stride*H;moved++;}
    else{p[res]=0;p[vel]=0;}
   }
   [i,j,k]=coords(id);const grounded=at(state,baseline,i,j,k-1)>0||protectedAt?.(i*H,j*H,(k-1)*H);
   if(grounded&&Math.hypot(p.vx,p.vy,p.vz)<.12&&Math.hypot(p.rx,p.ry,p.rz)<H)delete state.active[id];
   // Finite work even if a projectile falls through a theoretical unbounded void.
   else if(p.age>18)delete state.active[id];
  }
  state.cursor=(start+count)%ids.length;
 }
 if(moved)state.revision=(state.revision??0)+1;
 return {moved,processed,active:Object.keys(state.active).length,changed:[...changed]};
}
