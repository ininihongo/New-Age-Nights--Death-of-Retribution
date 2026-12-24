// Surface Surge is genuine vertical motion, and a Lantern Buoy points only
// to the same real registered physical light fixture and its finite fuel.
const live=p=>p&&p.hp>0&&!p.dead&&!p.offline&&!p.ghost&&!p.rescue;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const casts=new WeakSet(),gravity=9.81,peak=4;
function surgePlan(ctx){
 const {s,p,api}=ctx;if(!api.surgeAllowed(s,p)||s.subclassSurfaceSurges?.[p.id])return null;
 const z=api.surgeFloor(s,p);if(!Number.isFinite(z))return null;
 for(let i=0;i<=40;i++)if(!api.surgeClear(s,p,z+i*.1))return null;
 return {id:p.id,role:p.role,life:api.ownerLife(p),origin:{x:p.x,y:p.y},start:z,z,peak:z,vz:Math.sqrt(2*gravity*peak),elapsed:0};
}
export function canApplySurge(ctx){return casts.has(ctx.plan)||!!surgePlan(ctx);}
export function applySurge(ctx){
 if(casts.has(ctx.plan))return true;const r=surgePlan(ctx);if(!r)return false;const {s,p,api}=ctx;
 (s.subclassSurfaceSurges??={})[p.id]=r;p.subclassPierVaultUntil=s.time+4*(api.wallRate??.3);
 p.subclassRopeLift=Math.max(.001,r.z-api.updraftGround(s,p.x,p.y));api.pierVaultStart(s,p,{vx:ctx.v.x,vy:ctx.v.y});casts.add(ctx.plan);return true;
}
export function stepSurfaceSurges(s,api,dt){
 for(const r of Object.values(s.subclassSurfaceSurges??{})){
  const p=s.players?.[r.role];if(!live(p)||api.ownerLife(p)!==r.life){delete s.subclassSurfaceSurges[r.id];if(p&&api.ownerLife(p)===r.life){delete p.subclassRopeLift;delete p.subclassPierVaultUntil;}continue;}
  if(!api.surgeAllowed(s,p,true)||gap(p,r.origin)>.08)r.vz=Math.min(0,r.vz);
  // Actual vertical ballistic integration on the existing bounded substep.
  const floor=api.surgeFloor(s,p),old=r.z,v=r.vz,next=Math.max(floor,old+v*dt-.5*gravity*dt*dt);
  const steps=Math.max(1,Math.ceil(Math.abs(next-old)/.08));let z=old,clear=true;
  for(let i=1;i<=steps;i++){const q=old+(next-old)*i/steps;if(!api.surgeClear(s,p,q)){clear=false;break;}z=q;}
  r.vz=clear?v-gravity*dt:Math.min(-.1,v-gravity*dt);
  r.z=z;r.peak=Math.max(r.peak,z);r.elapsed+=dt;p.subclassRopeLift=Math.max(.001,z-api.updraftGround(s,p.x,p.y));
  if((clear&&r.z<=floor+.002&&r.vz<0)||(!clear&&r.vz<0&&r.elapsed>2.1)){
   delete s.subclassSurfaceSurges[r.id];delete p.subclassPierVaultUntil;delete p.subclassRopeLift;api.surgeLand(s,p,r,clear);api.pierVaultFinish(s,p,r,clear);
  }
 }
 if(s.subclassSurfaceSurges&&!Object.keys(s.subclassSurfaceSurges).length)delete s.subclassSurfaceSurges;
}
function bank(p){return p.subclassLanternBeacons??{};}
export function registerLanternBeacon(s,p,id,enabled,api){
 if(typeof id!=='string'||id.length>180||typeof enabled!=='boolean')return false;
 if(!enabled){if(p.subclassLanternBeacons)delete p.subclassLanternBeacons[id];return true;}
 const lamp=api.lanternBeaconFixture(s,p,id,true);if(!lamp)return false;
 const b=p.subclassLanternBeacons??={};for(const [k,r] of Object.entries(b))if(!api.lanternBeaconValid(s,p,r,false))delete b[k];
 if(!b[id]&&Object.keys(b).length>=6)return false;
 b[id]={id,life:api.ownerLife(p),x:lamp.x,y:lamp.y,item:lamp.item,ownerRole:lamp.ownerRole??null,ownerPerson:lamp.ownerPerson??null,flag:lamp.flag??null};return true;
}
export function lanternBeaconView(s,p,api){
 return Object.values(bank(p)).filter(r=>api.lanternBeaconValid(s,p,r,false)).map(r=>({id:r.id,x:r.x,y:r.y,lit:!!api.lanternBeaconValid(s,p,r,true)}));
}
function lanternPlan(ctx){
 const {s,p,api,cast,v}=ctx;
 if(!api.pierVaultAllowed(s,p)||p.mount||p.tradeCart)return null;
 const aim=cast?.aim;
 for(const row of Object.values(bank(p)).filter(r=>gap(p,r)<=3.0&&gap(p,r)>.45&&api.lanternBeaconValid(s,p,r,true))
  .sort((a,b)=>aim?gap(aim,a)-gap(aim,b):gap(p,a)-gap(p,b))){
  const d=gap(p,row),dot=((row.x-p.x)*v.x+(row.y-p.y)*v.y)/d;
  if(dot<.55&&(!aim||gap(aim,row)>.65))continue;
  const landing=api.lanternBeaconLanding(s,p,row);if(landing)return {row,landing};
 }
 return null;
}
export function canApplyLanternBeacon(ctx){return casts.has(ctx.plan)||!!lanternPlan(ctx);}
export function applyLanternBeacon(ctx){if(casts.has(ctx.plan))return true;const r=lanternPlan(ctx);if(!r)return false;const {s,p,api}=ctx;if(!api.lanternBeaconBlink(s,p,r.row,r.landing))return false;casts.add(ctx.plan);return true;}
