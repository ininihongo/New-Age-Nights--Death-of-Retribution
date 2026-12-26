import {cellKey} from './world.mjs';

// A bounded, coupled SPH free-surface layer inspired by Müller, Charypar &
// Gross (SCA '03), §§2–5. The column solver owns volume, terrain and long
// travel. These are equal-mass surface samples, not extra water in the save.
const FD_H=1.52,FD_MAX=88,FD_EPS=1e-7;
// Derived surface particles stay out of saves, snapshots and the mass ledger.
const fdStates=new WeakMap();
const fdH2=FD_H*FD_H,fdPolyCoef=315/(64*Math.PI*FD_H**9);
const fdSpikyCoef=45/(Math.PI*FD_H**6),fdViscCoef=fdSpikyCoef;
const fdClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fdRound=(n,step)=>Math.round(n/step)*step;
function fdPoly(r2){return r2<fdH2?fdPolyCoef*(fdH2-r2)**3:0;}
export function waterParticleKernels(r){
 const d=FD_H-r;
 return d>0&&r>=0?{density:fdPoly(r*r),spiky:fdSpikyCoef*d*d,viscosity:fdViscCoef*d}:
  {density:0,spiky:0,viscosity:0};
}
function fdPairs(cells,closed,pairs){
 // Bucket by integer coordinates, and reuse one flat pair buffer across
 // substeps. No per-candidate strings or per-pair temporary arrays.
 const bins=new Map();pairs.length=0;
 for(let i=0;i<cells.length;i++){
  const a=cells[i],gx=Math.floor(a.px/FD_H),gy=Math.floor(a.py/FD_H);
  for(let y=gy-1;y<=gy+1;y++)for(let x=gx-1;x<=gx+1;x++){
   const row=bins.get(x)?.get(y);if(!row)continue;
   for(const j of row){
    const b=cells[j],du=b.px-a.px,dv=b.py-a.py,dz=b.pz-a.pz,r2=du*du+dv*dv+dz*dz;
    if(r2<FD_EPS||r2>=fdH2||closed(i,j))continue;
    pairs.push(i,j,du,dv,dz,Math.sqrt(r2));
   }
  }
  let col=bins.get(gx);if(!col)bins.set(gx,col=new Map());
  let row=col.get(gy);if(!row)col.set(gy,row=[]);row.push(i);
 }
 return pairs;
}
function fdCanReach(blocked,bedAt,a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(Math.abs(dx)>1||Math.abs(dy)>1)return false;
 // Diagonal samples can exchange force only through a wet, unobstructed
 // orthogonal route. This prevents smoothing across the corner of a dam.
 if(dx&&dy){
  const at=bedAt(a.x+dx,a.y),bt=bedAt(a.x,a.y+dy);
  return (at.head!==null&&!blocked(at.x,at.y,a)&&!blocked(b.x,b.y,at))||
   (bt.head!==null&&!blocked(bt.x,bt.y,a)&&!blocked(b.x,b.y,bt));
 }
 return !blocked(b.x,b.y,a);
}
function fdIntegrate(cells,closed,seconds){
 const FD_STEPS=Math.ceil(seconds/.03),FD_STEP=seconds/FD_STEPS,n=cells.length;
 const pairs=[],rho=new Float64Array(n),rest=new Float64Array(n),ax=new Float64Array(n),ay=new Float64Array(n),az=new Float64Array(n),
  nx=new Float64Array(n),ny=new Float64Array(n),nz=new Float64Array(n),lap=new Float64Array(n),baseDensity=fdPoly(0);
 for(let tick=0;tick<FD_STEPS;tick++){
  // Evaluate density at predicted positions to resist compression
  // before particles overlap, then integrate the corrected velocities.
  for(const p of cells){
   p.px=p.u+p.vx*FD_STEP;p.py=p.v+p.vy*FD_STEP;p.pz=p.z+p.vz*FD_STEP;
  }
  fdPairs(cells,closed,pairs);rho.fill(baseDensity);rest.fill(baseDensity);
  for(let i=0;i<cells.length;i++){
   const p=cells[i];
   // Gravity plus the hydrostatic support of the authoritative column.
   // Relative displacement then feels a restoring surface pressure.
   ax[i]=(p.x+.5-p.u)*10+p.fx-1.8*p.vx;ay[i]=(p.y+.5-p.v)*10+p.fy-1.8*p.vy;
   az[i]=-9.81+(9.81+22*(p.target-p.z)-2.8*p.vz);nx[i]=ny[i]=nz[i]=0;
  }
  for(let offset=0;offset<pairs.length;offset+=6){
   const i=pairs[offset],j=pairs[offset+1],du=pairs[offset+2],dv=pairs[offset+3],dz=pairs[offset+4],r=pairs[offset+5];
   const a=cells[i],b=cells[j],k=fdPoly(r*r);
   const r0=fdPoly((a.x-b.x)**2+(a.y-b.y)**2+(a.target-b.target)**2);
   rho[i]+=k;rho[j]+=k;rest[i]+=r0;rest[j]+=r0;
  }
  for(let i=0;i<cells.length;i++)lap[i]=-18*fdPolyCoef*fdH2**2/rho[i];
  for(let offset=0;offset<pairs.length;offset+=6){
   const i=pairs[offset],j=pairs[offset+1],du=pairs[offset+2],dv=pairs[offset+3],dz=pairs[offset+4],r=pairs[offset+5];
   const r2=r*r,f=fdH2-r2,g=6*fdPolyCoef*f*f,dd=-6*fdPolyCoef*f*(3*fdH2-7*r2);
   nx[i]+=g*du/rho[j];nx[j]-=g*du/rho[i];ny[i]+=g*dv/rho[j];ny[j]-=g*dv/rho[i];
   nz[i]+=g*dz/rho[j];nz[j]-=g*dz/rho[i];lap[i]+=dd/rho[j];lap[j]+=dd/rho[i];
  }
  for(let offset=0;offset<pairs.length;offset+=6){
   const i=pairs[offset],j=pairs[offset+1],du=pairs[offset+2],dv=pairs[offset+3],dz=pairs[offset+4],r=pairs[offset+5];
   const a=cells[i],b=cells[j],remaining=FD_H-r;
   // Equation of state with local rest-density correction at the free
   // boundary; shared pressures apply equal and opposite impulses.
   const pressure=fdClamp((rho[i]-rest[i])+(rho[j]-rest[j]),-.11,.26)*2.2;
   const repel=-pressure*fdSpikyCoef*remaining*remaining/(r*(rho[i]+rho[j]));
   const mix=.055*fdViscCoef*remaining/(rho[i]+rho[j]);
   const fx=repel*du+mix*(b.vx-a.vx),fy=repel*dv+mix*(b.vy-a.vy);
   const fz=repel*dz+mix*(b.vz-a.vz);
   ax[i]+=fx;ax[j]-=fx;ay[i]+=fy;ay[j]-=fy;az[i]+=fz;az[j]-=fz;
  }
  for(let i=0;i<cells.length;i++){
   const p=cells[i];
   // Color-field normal and curvature (paper Eq. 19). At a level
   // interior the vertical normal is zero, so no phantom wave forms.
   const len=Math.hypot(nx[i],ny[i],nz[i]);
   if(len>.09)az[i]+=fdClamp(-.024*lap[i]*nz[i]/len,-.36,.36);
   // Leapfrog: velocity is stored at the half step. Clip only at a
   // physical bed or the subgrid interface to the column solver.
   p.vx=fdClamp(p.vx+ax[i]*FD_STEP,-1.3,1.3);
   p.vy=fdClamp(p.vy+ay[i]*FD_STEP,-1.3,1.3);
   p.vz=fdClamp(p.vz+az[i]*FD_STEP,-1.4,1.4);
   const u=p.u+p.vx*FD_STEP,v=p.v+p.vy*FD_STEP,z=p.z+p.vz*FD_STEP;
   p.u=fdClamp(u,p.x+.14,p.x+.86);if(p.u!==u)p.vx*=-.42;
   p.v=fdClamp(v,p.y+.14,p.y+.86);if(p.v!==v)p.vy*=-.42;
   p.z=fdClamp(z,Math.max(p.floor+.012,p.target-.17),p.target+.17);
   if(p.z!==z)p.vz*=-.42;
  }
 }
}
export function tickWaterDetail(s,w,active,bedAt,blocked,seconds=.18){
 const heroes=active.slice(0,5).map(id=>s.players?.[id]).filter(p=>p?.hp>0&&!p.offline);
 const prev=fdStates.get(s);
 const memo=prev?.world===w&&prev.time<=s.time&&s.time-prev.time<.9?prev.cells:{};
 const candidate=[];
 // Fine hex transfers have no square oscillator. Sample their measured
 // momentum directly, with a short decay when the last influx stops.
 const sources=Object.values(w.cells);
 for(const [key,c] of Object.entries(w.currents??{})){
  if(w.cells[key]||s.time-c.at>1.1)continue;
  const [x,y]=key.split(',').map(Number);
  const speed=c.speed*Math.max(0,1-(s.time-c.at)/1.1);
  sources.push({x,y,h:0,v:0,foam:0,dx:c.x,dy:c.y,speed});
 }
 for(const q of sources){
  let d=Infinity;
  for(const p of heroes)d=Math.min(d,(p.x-q.x)**2+(p.y-q.y)**2);
  if(d<23**2)candidate.push({q,d});
 }
 candidate.sort((a,b)=>(a.d-b.d)||
  Math.abs(b.q.h)+Math.abs(b.q.v)-Math.abs(a.q.h)-Math.abs(a.q.v));
 const next={},cells=[];
 for(const {q} of candidate.slice(0,FD_MAX)){
  const k=cellKey(q.x,q.y),b=bedAt(q.x,q.y);
  if(b.head===null||b.head-b.floor<.022||blocked(q.x,q.y))continue;
  const target=Math.max(b.floor+.021,b.head+q.h);
  const p=memo[k]??{u:q.x+.5,v:q.y+.5,z:target,vx:0,vy:0,vz:q.v*.24};
  const delta=target-(p.target??target);
  p.vz=fdClamp(p.vz+.47*q.v+fdClamp(delta,-.12,.12)*1.6,-1,1);
  const amount=fdClamp((q.speed??0)*.62+q.v*.9+(w.momentum?.[k]?.energy??0)*4,-.4,.5);
  Object.assign(p,{x:q.x,y:q.y,target,floor:b.floor,fx:q.dx*amount,fy:q.dy*amount});
  next[k]=p;cells.push(p);
 }
 // The same pair may be tested on any of six integration substeps.
 // Its original cell geometry is unchanged for this pulse.
 const count=cells.length,closedMemo=new Uint8Array(count*count);
 const closed=(i,j)=>{
  const id=i*count+j;
  if(!closedMemo[id])closedMemo[id]=fdCanReach(blocked,bedAt,cells[i],cells[j])?1:2;
  return closedMemo[id]===2;
 };
 if(cells.length)fdIntegrate(cells,closed,fdClamp(seconds,.001,.18));
 fdStates.set(s,{cells:next,time:s.time,world:w});
 const samples={};
 for(const [id,p] of Object.entries(next)){
  const q=w.cells[id]??{v:0};
  const current=w.currents?.[id];
  const speed=current?current.speed*fdClamp(1-(s.time-current.at)/1.1,0,1):0;
  // Preserve the base crest; sample only a bounded sub-voxel residual
  // and variation in the moving surface. This data cannot create water.
  const lift=fdRound(fdClamp(p.z-p.target+q.v*.035,-.08,.08),.01);
  const breaking=Math.max(0,Math.abs(p.vz)+Math.abs(q.v)*.8+speed*.37+Math.hypot(p.vx,p.vy)*.58-.075);
  const froth=fdRound(Math.min(.37,breaking*1.35),.04);
  if(lift||froth)samples[id]={lift:Number(lift.toFixed(2)),froth};
 }
 return samples;
}
