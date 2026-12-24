// Fictional bone-chassis toss: the carried actor remains the same object,
// never an inventory item or duplicate projectile. Only an actual occupied
// consenting allied seat or a separate owned reanimated corporeal thrall.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const casts=new WeakSet();
function sample(r,t){
 return {x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t,z:r.z0+(r.z1-r.z0)*t+4*r.arc*t*(1-t)};
}
function plan(ctx){
 const {s,p,api,plan,v,cast}=ctx,ops=plan.ops.filter(o=>o.action==='catapultToss'),long=ops.some(o=>o.mode==='range'),stun=ops.some(o=>o.mode==='stun'),impact=ops.some(o=>o.mode==='meteor'),cushion=ops.some(o=>o.mode==='cushion');
 for(const chassis of api.catapultPlatforms(s,p)){
  if(s.subclassCatapultFlights?.[chassis.id])continue;
  for(const q of api.catapultPassengers(s,p,chassis)){
   if(Object.values(s.subclassCatapultFlights??{}).some(r=>r.actor===q.id))continue;
   const from={x:q.x,y:q.y},max=long?6:3,aim=cast?.aim;
   const d=aim&&Number.isFinite(aim.x+aim.y)?Math.min(max,gap(from,aim)):max;
   if(d<1.5)continue;
   const dir=aim&&gap(from,aim)>.1?{x:(aim.x-from.x)/gap(from,aim),y:(aim.y-from.y)/gap(from,aim)}:v;
   const desired={x:from.x+dir.x*d,y:from.y+dir.y*d};
   const to=api.catapultLanding(s,p,q,chassis,desired,dir,stun||impact);if(!to)continue;
   const r={chassis:chassis.id,owner:p.id,ownerLife:api.ownerLife(p),actor:q.id,actorRole:q.role??null,actorLife:api.ownerLife(q),from,to,z0:api.catapultStartHeight(s,q,chassis),z1:api.updraftGround(s,to.x,to.y),arc:long?2.6:1.65,long,stun,impact,cushion,dir,source:{x:chassis.x,y:chassis.y},duration:long?1.20:.9};
   let ok=true;for(let i=1;i<=Math.ceil(gap(from,to)/.1);i++){const t=i/Math.ceil(gap(from,to)/.1);if(!api.catapultClear(s,q,sample(r,t),r,t)){ok=false;break;}}
   if(ok)return r;
  }
 }
 return null;
}
export function canApplyCatapult(ctx){return casts.has(ctx.plan)||!!plan(ctx);}
export function applyCatapult(ctx){
 if(casts.has(ctx.plan))return true;const r=plan(ctx);if(!r)return false;const {s,api}=ctx;
 r.phase='load';r.elapsed=0;r.load=.42;r.lastSafe=null;
 (s.subclassCatapultFlights??={})[r.chassis]=r;const n=api.actor(s,r.chassis);
 n.chassisCatapultCue={from:s.time,to:s.time+1.3*(api.wallRate??.3),launchAt:s.time+r.load*(api.wallRate??.3),dirX:r.dir.x,dirY:r.dir.y};
 casts.add(ctx.plan);return true;
}
function end(s,r,q,api,complete){
 delete s.subclassCatapultFlights[r.chassis];const n=api.actor(s,r.chassis);if(n)delete n.chassisCatapultCue;
 if(!q||api.ownerLife(q)!==r.actorLife||r.phase==='load')return;
 if(!live(q)){api.catapultUnlock(s,q);return;}
 api.catapultUnlock(s,q);
 api.catapultImpact(s,r,q,complete);
}
function abort(s,r,q,api){
 const safe=r.lastSafe&&api.catapultLandingValid(s,q,r.lastSafe)?r.lastSafe:api.catapultEmergency(s,q,r);
 if(!safe){r.phase='recover';r.vz=0;r.recoveryElapsed??=0;return;}
 r.phase='abort';r.abortFrom={x:q.x,y:q.y};r.abortTo={...safe};r.abortZ=r.z??api.catapultStartHeight(s,q,null);r.elapsed=0;r.abortDuration=Math.max(.12,gap(q,safe)/5);
}
export function stepCatapults(s,api,dt){
 for(const r of Object.values(s.subclassCatapultFlights??{})){
  const p=api.actor(s,r.owner),q=api.actor(s,r.actor),n=api.actor(s,r.chassis);
  if(!live(q)||api.ownerLife(q)!==r.actorLife){end(s,r,q,api,false);continue;}
  if(r.phase==='load'){
   if(!live(p)||api.ownerLife(p)!==r.ownerLife||!n||gap(n,r.source)>.1||!api.catapultPlatforms(s,p).includes(n)||!api.catapultPassengers(s,p,n).includes(q)||gap(r.from,q)>.15){end(s,r,q,api,false);continue;}
   r.elapsed+=dt;if(r.elapsed<r.load)continue;
   if(!api.catapultLandingValid(s,q,r.to)||!api.catapultDetach(s,p,n,q)){end(s,r,q,api,false);continue;}
   r.phase='flight';r.elapsed=0;r.z=r.z0;r.peak=r.z0;api.catapultLock(s,q,r);q.subclassRopeLift=Math.max(0,r.z0-api.updraftGround(s,q.x,q.y));
   continue;
  }
  if(r.phase==='flight'&&!api.catapultFlyingValid(s,q,r)){abort(s,r,q,api);}
  if(r.phase==='flight'){
   const elapsed=Math.min(r.duration,r.elapsed+dt),t=elapsed/r.duration,oldT=r.elapsed/r.duration;
   let clear=true;for(let i=1;i<=Math.max(1,Math.ceil((t-oldT)*gap(r.from,r.to)/.08));i++){const f=oldT+(t-oldT)*i/Math.max(1,Math.ceil((t-oldT)*gap(r.from,r.to)/.08));if(!api.catapultClear(s,q,sample(r,f),r,f)){clear=false;break;}}
   if(!clear){abort(s,r,q,api);continue;}
   r.elapsed=elapsed;const next=sample(r,t);q.x=next.x;q.y=next.y;r.z=next.z;r.peak=Math.max(r.peak??r.z0,next.z);q.subclassRopeLift=Math.max(0,next.z-api.updraftGround(s,q.x,q.y));
   if(api.catapultLandingValid(s,q,next))r.lastSafe={x:q.x,y:q.y};
   if(t>=1){if(api.catapultLandingValid(s,q,r.to)){r.landingHeight=Math.max(.35,(r.peak??r.z0)-r.z1);end(s,r,q,api,true);}else abort(s,r,q,api);}
  }else if(r.phase==='abort'){
   r.elapsed=Math.min(r.abortDuration,r.elapsed+dt);const t=r.elapsed/r.abortDuration,next={x:r.abortFrom.x+(r.abortTo.x-r.abortFrom.x)*t,y:r.abortFrom.y+(r.abortTo.y-r.abortFrom.y)*t,z:r.abortZ};
   if(!api.catapultClear(s,q,next,r,1)){r.phase='recover';r.recoveryElapsed??=0;continue;}
   q.x=next.x;q.y=next.y;q.subclassRopeLift=Math.max(0,r.abortZ-api.updraftGround(s,q.x,q.y));
   if(t>=1){r.phase='drop';r.z=r.abortZ;r.vz=0;r.landingHeight=Math.max(0,r.abortZ-api.updraftGround(s,q.x,q.y));}
  }else if(r.phase==='drop'){
   if(!api.catapultLandingValid(s,q,q)){r.phase='recover';r.recoveryElapsed??=0;continue;}
   const floor=api.updraftGround(s,q.x,q.y);r.vz+=9.81*dt;r.z=Math.max(floor,r.z-r.vz*dt);q.subclassRopeLift=Math.max(0,r.z-floor);
   if(r.z<=floor+.001)end(s,r,q,api,false);
  }else if(r.phase==='recover'){
   // Only a lawful nearby support is eligible. The current ascent remains
   // in the same actor record while the path is rechecked.
   const safe=api.catapultEmergency(s,q,r);if(safe){r.lastSafe=safe;abort(s,r,q,api);continue;}
   r.recoveryElapsed=(r.recoveryElapsed??0)+dt;
   // A dynamic construction can exceptionally enclose every return ray.
   // Restore only a checked last-safe support as a finite safety recovery.
   // Ordinary obstacles use the actual reverse flight above.
   if(r.recoveryElapsed>.8){const fallback=api.catapultSafeAbort(s,q,r);if(fallback){const oldZ=r.z??api.catapultStartHeight(s,q,null);q.x=fallback.x;q.y=fallback.y;r.landingHeight=Math.max(0,oldZ-api.updraftGround(s,q.x,q.y));end(s,r,q,api,false);}else api.catapultExtendLock(s,q);}

  }
 }
 if(s.subclassCatapultFlights&&!Object.keys(s.subclassCatapultFlights).length)delete s.subclassCatapultFlights;
}
