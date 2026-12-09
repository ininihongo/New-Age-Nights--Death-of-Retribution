// Soft separation, never an input or collision gate. Apply small symmetric
// shifts from an immutable snapshot so enumeration order cannot favor a unit.
const SPACE_GAP=.52,SPACE_ACTIVE_RANGE=31,SPACE_UPDATE_RATE=.08,SPACE_MAX_NEIGHBORS=18;
const spaceUpdatedAt=new WeakMap();
export function separateRealmUnits(world,active,dt,api){
 const previous=spaceUpdatedAt.get(world);
 if(previous!=null&&world.time>=previous&&world.time-previous+1e-7<SPACE_UPDATE_RATE)return;
 const elapsed=previous!=null&&world.time>=previous?Math.min(.22,world.time-previous):Math.min(.22,dt);
 if(!(elapsed>0))return;
 spaceUpdatedAt.set(world,world.time);
 const seats=active.map(role=>world.players[role]).filter(p=>p&&!p.disconnected&&Number.isFinite(p.x+p.y));
 if(!seats.length)return;
 const buckets=new Map(),list=[];
 const key=(x,y)=>x+','+y;
 const reserved=n=>n.child||n.babysitsChild||n.houseRamp!=null||n.bed||n.rest?.settled||n.rescue||n.fortTower||n.bodyCart||n.workPose?.until>world.time;
 const register=n=>{
  if(!(n?.hp>0)||n.dead||n.ghost||n.soulForm||!Number.isFinite(n.x+n.y)||
    !seats.some(p=>Math.abs(p.x-n.x)<SPACE_ACTIVE_RANGE&&Math.abs(p.y-n.y)<SPACE_ACTIVE_RANGE))return;
  const u=Math.floor(n.x),v=Math.floor(n.y),q={n,x:n.x,y:n.y,u,v,dx:0,dy:0,i:list.length,weight:n.role||reserved(n)||api.lock?.(n)?0:1};
  const id=key(u,v),rows=buckets.get(id);if(rows)rows.push(q);else buckets.set(id,[q]);
  list.push(q);
 };
 for(const pool of [seats,Object.values(world.people??{}),Object.values(world.foes??{})])for(const n of pool)register(n);
 for(const a of list){
  let peers=0;
  for(let j=-1;j<=1&&peers<SPACE_MAX_NEIGHBORS;j++)for(let k=-1;k<=1&&peers<SPACE_MAX_NEIGHBORS;k++){
   const rows=buckets.get(key(a.u+k,a.v+j));if(!rows)continue;
   // Begin near the current actor in very dense cells, rather than repeating
   // all earlier IDs for every actor. At most 18 pair probes per actor.
   let low=0,high=rows.length;
   while(low<high){const mid=(low+high)>>1;if(rows[mid].i<=a.i)low=mid+1;else high=mid;}
   for(let i=low;i<rows.length&&peers<SPACE_MAX_NEIGHBORS;i++,peers++){
    const b=rows[i],sum=a.weight+b.weight;
    // Never slide a live strike or its recipient off the contact line.
    if(!sum||a.n.combat||b.n.combat||!api.sameLayer(a.n,b.n))continue;
    const dx=a.x-b.x,dy=a.y-b.y,sq=dx*dx+dy*dy;
    // Human-controlled avatars never drift without player input. NPCs
    // step around them instead, with no new body-blocking collision.
    const r=SPACE_GAP;
    if(sq>=r*r)continue;
    const d=Math.sqrt(sq),f=r-d,az=(a.i*2.399963+b.i*.55739)%(Math.PI*2);
    const x=d>.001?dx/d:Math.cos(az),y=d>.001?dy/d:Math.sin(az);
    const fa=f*a.weight/sum,fb=f*b.weight/sum;
    a.dx+=x*fa;a.dy+=y*fa;b.dx-=x*fb;b.dy-=y*fb;
   }
  }
 }
 for(const {n,x,y,dx,dy,weight} of list){
  const len=Math.hypot(dx,dy);
  if(!weight||len<.005)continue;
  const gain=Math.min(elapsed*10,elapsed*1.65/len);
  const u=dx*gain,v=dy*gain;
  for(const [ox,oy] of [[u,v],[-v,u],[v,-u]]){
   if(!api.safe(n,x+ox,y+oy))continue;
   n.x=x+ox;n.y=y+oy;break;
  }
 }
}
