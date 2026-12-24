// A real cart axle provides the launch support. The cart remains a parked
// physical object and its load/ownership never changes. Vault and reset run
// are two separately checked motions with one actual landing kick.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=p=>p&&p.hp>0&&!p.dead&&!p.ghost&&!p.offline&&!p.rescue;
const casts=new WeakSet();
export function axleHeight(r,t){
 const x=Math.max(0,Math.min(1,t)),k=r.axleT;
 return r.height*(x<=k?Math.sin(Math.PI/2*x/Math.max(.01,k)):Math.cos(Math.PI/2*(x-k)/Math.max(.01,1-k)));
}
function plan(ctx){
 const {s,p,api,plan,v}=ctx,ops=plan.ops.filter(o=>o.action==='axleVault'),has=m=>ops.some(o=>o.mode===m);
 if(!api.pierVaultAllowed(s,p)||p.mount||p.tradeCart)return null;
 const r=api.axlePlan(s,p,v,has('long'));if(!r)return null;
 r.ward=has('ward');r.kick=has('kick');r.reset=has('reset');
 if(!api.axlePath(s,p,r.to,r)||!api.pierVaultLanding(s,p,r.to,null))return null;
 if(r.reset){r.exit={x:r.to.x+v.x*2,y:r.to.y+v.y*2};if(!api.axleResetPath(s,p,r.to,r.exit,r))return null;}
 if(r.kick){r.foe=api.axleKickTarget(s,p,r);if(!r.foe)return null;}
 return r;
}
export function canApplyAxle(ctx){return casts.has(ctx.plan)||!!plan(ctx);}
export function applyAxle(ctx){
 if(casts.has(ctx.plan))return true;const r=plan(ctx);if(!r)return false;const {s,p,api}=ctx;
 (s.subclassAxleVaults??={})[p.id]={...r,id:p.id,role:p.role,life:api.ownerLife(p),phase:'vault',elapsed:0,duration:r.long?1.06:.72,lastSafe:{x:p.x,y:p.y}};
 p.subclassPierVaultUntil=s.time+5*(api.wallRate??.3);p.subclassRopeLift=0;api.pierVaultStart(s,p,{vx:r.v.x,vy:r.v.y});casts.add(ctx.plan);return true;
}
function finish(s,p,r,api,complete){
 delete s.subclassAxleVaults[r.id];
 if(!p||api.ownerLife(p)!==r.life)return;
 delete p.subclassPierVaultUntil;delete p.subclassRopeLift;api.pierVaultFinish(s,p,r,complete);
}
function abort(s,p,r,api){
 // Do not grant a reset or kick on a disrupted vault. Real fall from the
 // actual attained height, with only the selected landing protection.
 delete s.subclassAxleVaults[r.id];const h=p.subclassRopeLift??0;
 if(h>.1){api.axleFall(s,p,h,r.lastSafe,r.ward);return;}finish(s,p,r,api,false);
}
export function stepAxleVaults(s,api,dt){
 for(const r of Object.values(s.subclassAxleVaults??{})){
  const p=s.players?.[r.role];if(!live(p)||api.ownerLife(p)!==r.life){finish(s,p,r,api,false);continue;}
  // Long landing without Earth genuinely knocks the caster prone. Water
  // keeps the earned reset pending until that actual recovery finishes,
  // never gives the unlearned Earth immunity.
  if(r.phase==='waitReset'){
   if(api.axleProne(s,p)){if(r.waitUntil<=s.time)finish(s,p,r,api,false);continue;}
   if(!api.pierVaultAllowed(s,p,true)||!api.axleResetPath(s,p,p,r.exit,r)){finish(s,p,r,api,false);continue;}
   r.phase='reset';r.elapsed=0;r.duration=.55;
  }
  if(!api.pierVaultAllowed(s,p,true)){abort(s,p,r,api);continue;}
  if(r.phase==='vault'){
   if(!api.axleAnchorValid(s,p,r)){abort(s,p,r,api);continue;}
   r.elapsed=Math.min(r.duration,r.elapsed+dt);const t=r.elapsed/r.duration,to={x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t};
   if(!api.axlePath(s,p,to,r)){abort(s,p,r,api);continue;}
   p.x=to.x;p.y=to.y;p.subclassRopeLift=axleHeight(r,t);
   if(p.subclassRopeLift<.1&&api.pierVaultLanding(s,p,to,null))r.lastSafe={x:p.x,y:p.y};
   if(r.kick&&!r.kicked&&t>r.axleT&&p.subclassRopeLift<=.86&&api.axleKick(s,p,r.foe,p.subclassRopeLift))r.kicked=true;
   if(t>=1){
    if(!api.pierVaultLanding(s,p,to,null)){abort(s,p,r,api);continue;}
    delete p.subclassRopeLift;
    api.axleLand(s,p,r);
    if(r.reset&&api.axleResetPath(s,p,p,r.exit,r)){r.phase=api.axleProne(s,p)?'waitReset':'reset';r.waitUntil=s.time+3*(api.wallRate??.3);r.elapsed=0;r.duration=.55;}
    else finish(s,p,r,api,true);
   }
  }else{
   r.elapsed=Math.min(r.duration,r.elapsed+dt);const t=r.elapsed/r.duration,to={x:r.to.x+(r.exit.x-r.to.x)*t,y:r.to.y+(r.exit.y-r.to.y)*t};
   if(!api.axleResetPath(s,p,p,to,r)){finish(s,p,r,api,false);continue;}
   p.x=to.x;p.y=to.y;if(t>=1)finish(s,p,r,api,true);
  }
 }
 if(s.subclassAxleVaults&&!Object.keys(s.subclassAxleVaults).length)delete s.subclassAxleVaults;
}
