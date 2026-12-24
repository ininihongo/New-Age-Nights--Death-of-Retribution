// Authored voluntary leaps: timed positions and vertical clearance against
// real actors, with no client-declared hit or instant displacement.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const casts=new WeakSet();
// Two genuine airborne impulses: first rise peaks just before the second
// launch; the second apex follows without returning to the ground.
export const awnHeight=t=>t<=.42?Math.sin(t/.42*Math.PI*.74)*1.12:.816+Math.sin((t-.42)/.58*Math.PI)*.88-.816*((t-.42)/.58);
export function airHeight(s,p){
 if(p.subclassRopeLift>0)return p.subclassRopeLift;
 const r=s.subclassVerticalLeaps?.[p.id];if(!r?.jump)return 0;
 const t=Math.min(1,r.elapsed/r.duration);return r.family==='awn'?Math.max(0,awnHeight(t)):Math.sin(Math.PI*t)*r.height;
}

function verticalPlan(ctx){
 const {s,p,api,plan,v}=ctx,ops=plan.ops.filter(o=>o.action==='verticalLeap'),family=ops[0]?.family,has=mode=>ops.some(o=>o.mode===mode);
 if(family==='awn'){
  const aerial=has('doubleJump'),from={x:p.x,y:p.y},to=aerial?{x:p.x+v.x*3,y:p.y+v.y*3}:from;
  if(aerial?!api.pierVaultAllowed(s,p):!(airHeight(s,p)>.25)||!api.pierVaultAllowed(s,p,true))return null;
  const r={family,jump:aerial,from,to,height:1.6,armor:has('armor'),hazards:has('hazards'),slash:has('slash'),v:{x:v.x,y:v.y}};
  if(aerial&&(!api.awnPath(s,p,to,r)||!api.pierVaultLanding(s,p,to,null)))return null;
  if(r.slash){const q=api.awnStrikePlan(s,p,r);if(!q)return null;r.strike=q;}
  return r;
 }
 if(family==='fence'){
  const escaping=plan.ops.some(o=>o.op==='escapeGrapple'&&o.target==='self');
  if(!api.pierVaultAllowed(s,p,false,escaping))return null;
  const wall=has('wall'),kick=has('kick'),hide=has('hide'),from={x:p.x,y:p.y},d=wall?2.6:2,to={x:p.x+v.x*d,y:p.y+v.y*d};
  const anchor=wall?api.fenceObstacle(s,p,to):null;if(wall&&!anchor)return null;
  const target=kick?(wall?api.verticalTargets(s,p,to,.85)[0]:api.candleTarget(s,p,v)):null;if(kick&&!target)return null;
  const r={family,jump:true,from,to,height:wall?1.9:1.65,wall:anchor?.id??null,kick,hide,target:target?.id,targetLife:target&&api.ownerLife(target)};
  if(!(wall?api.fencePath(s,p,to,r):api.verticalLeapPath(s,p,to,r))||!api.pierVaultLanding(s,p,to,null)||hide&&!api.fenceHidePlan(s,p,to))return null;
  return r;
 }
 if(!api.pierVaultAllowed(s,p))return null;
 const jump=has('leap'),from={x:p.x,y:p.y},to=jump?{x:p.x+v.x*2,y:p.y+v.y*2}:from;
 if(family==='guillotine'){
  const target=api.guillotineTarget(s,p,v,jump?4.8:1.2);if(!target&&(jump||has('damage')||has('prone')))return null;
  const d=target?gap(p,target)||1:1,dx=target?(target.x-p.x)/d:0,dy=target?(target.y-p.y)/d:0;
  const to=jump?{x:target.x+dx*.72,y:target.y+dy*.72}:from;
  const r={family,jump:jump||has('damage')||has('silent'),from,to,height:jump?4:1.35,apex:jump?{x:target.x,y:target.y}:null,target:target?.id,targetLife:target&&api.ownerLife(target),damage:has('damage'),prone:has('prone'),silent:has('silent')};
  if(!api.guillotinePath(s,p,to,r)||!api.pierVaultLanding(s,p,to,null))return null;
  return r;
 }
 if(family==='spool'){
  const r={family,jump,from,to:jump?{x:p.x+v.x*6,y:p.y+v.y*6}:from,height:3.4,kick:has('kick'),evasion:has('evasion'),cushion:has('cushion')};
  if(jump){const anchor=api.spoolAnchor(s,p,r);if(!anchor)return null;r.anchor=anchor;if(!api.spoolPath(s,p,r.to,r)||!api.pierVaultLanding(s,p,r.to,null))return null;}
  if(r.kick){const target=api.spoolKickTarget(s,p,v);if(!target)return null;r.target=target.id;r.targetLife=api.ownerLife(target);}
  return r;
 }
 if(family==='tariff'){
  const targets=api.verticalTargets(s,p,to,.92);
  if(!jump&&!targets.length)return null;
  if(jump&&(!api.pierVaultPath(s,p,to,null)||!api.pierVaultLanding(s,p,to,null)))return null;
  return {family,jump,from,to,height:jump?1.02:0,prone:has('prone'),damage:has('damage')};
 }
 if(family==='grapple'){
  if(!api.grapplePoleHeld(p))return null;
  const to=jump?{x:p.x+v.x*4,y:p.y+v.y*4}:from,r={family,jump,from,to,height:2.1,sweep:has('sweep'),landingWard:has('landingWard')};
  if(jump&&(!api.grappleVaultPath(s,p,to,r)||!api.pierVaultLanding(s,p,to,null)))return null;
  if(has('hook')){r.hook=api.grappleHookPlan(s,p,to,v);if(!r.hook)return null;}
  if(r.sweep){const n=api.grappleSweepTarget(s,p,to);if(!n)return null;r.target=n.id;r.targetLife=api.ownerLife(n);}
  return r;
 }
 if(family==='candle'){
  const target=jump?api.candleTarget(s,p,v):api.verticalTargets(s,p,p,.85)[0];
  if(!target)return null;
  if(!jump&&!api.canHeelKick(s,p,target))return null;
  const r={family,jump,from,to,height:1.65,target:target.id,targetLife:api.ownerLife(target),kick:has('kick')};
  if(jump&&(!api.verticalLeapPath(s,p,to,r)||!api.pierVaultLanding(s,p,to,null)))return null;
  return r;
 }
 return null;
}
export function canApplyVertical(ctx){return casts.has(ctx.plan)||!!verticalPlan(ctx);}
export function applyVertical(ctx){
 if(casts.has(ctx.plan))return true;const r=verticalPlan(ctx);if(!r)return false;
 const {s,p,api}=ctx;
 if(r.family==='spool'){if(r.evasion)api.spoolEvasion(s,p);if(r.cushion)api.spoolCushion(s,p);}
 if(r.family==='spool'&&!r.jump){if(r.kick&&!api.spoolKick(s,p,r))return false;}else if(r.family==='awn'&&!r.jump){
  const end=s.time+3*(api.wallRate??.3);
  if(r.armor)p.subclassAwnArmorUntil=end;
  if(r.hazards)p.subclassAwnHazardUntil=end;
  if(r.slash&&!api.awnStrike(s,p,r.strike,airHeight(s,p)))return false;
 }else if(r.family==='grapple'&&!r.jump){
  if(r.landingWard)p.subclassLandingWardUntil=s.time+6*(api.wallRate??.3);
  if(r.sweep&&!api.grappleSweep(s,p,{id:r.target,life:r.targetLife}))return false;
  if(r.hook&&!startHookPull(s,p,r.hook,api))return false;
 }else if(r.family==='candle'&&!r.jump){
  const n=api.actor(s,r.target);if(!n||!api.heelKick(s,p,n))return false;
 }else{
  const duration=r.family==='guillotine'?1.05:r.family==='spool'?1.15:r.family==='awn'?1.0:r.family==='grapple'?.85:r.family==='fence'?.75:r.jump?.65:.33;
  (s.subclassVerticalLeaps??={})[p.id]={...r,id:p.id,role:p.role,life:api.ownerLife(p),elapsed:0,duration,lastSafe:r.from};
  p.subclassPierVaultUntil=s.time+duration*(api.wallRate??.3);
  if(r.family==='awn'){p.subclassRopeLift=0;if(r.armor)p.subclassAwnArmorUntil=p.subclassPierVaultUntil;if(r.hazards)p.subclassAwnHazardUntil=p.subclassPierVaultUntil;}
  else if(r.height)p.elementalRise={from:s.time,to:p.subclassPierVaultUntil,height:r.height};
  api.pierVaultStart(s,p,{vx:ctx.v.x,vy:ctx.v.y});
  if(r.family==='spool')api.spoolCue(s,p,r);
 }
 casts.add(ctx.plan);return true;
}
function finish(s,p,r,api,complete){
 if(p&&api.ownerLife(p)===r.life){
  if(!complete&&!api.pierVaultLanding(s,p,p,null)&&api.pierVaultLanding(s,p,r.lastSafe,null))Object.assign(p,r.lastSafe);
  delete p.elementalRise;delete p.subclassPierVaultUntil;if(r.family==='awn')delete p.subclassRopeLift;delete p.subclassAwnArmorUntil;delete p.subclassAwnHazardUntil;api.pierVaultFinish(s,p,r,complete);
  if(complete&&r.family==='guillotine')api.guillotineLanding(s,p,r);
  if(complete&&r.family==='tariff')api.tariffLanding(s,p,r);
  if(complete&&r.family==='fence'&&r.wall&&r.kick){const n=api.actor(s,r.target);if(live(n)&&api.ownerLife(n)===r.targetLife&&api.canHeelKick(s,p,n))api.heelKick(s,p,n);}
  if(complete&&r.family==='fence'&&r.hide)api.fenceHideFinish(s,p);
  if(complete&&r.jump&&(r.landingWard||p.subclassLandingWardUntil>s.time)){delete p.subclassLandingWardUntil;api.grappleLandingWard(s,p);}
  if(complete&&r.family==='grapple'&&r.sweep)api.grappleSweep(s,p,{id:r.target,life:r.targetLife});
  if(complete&&r.family==='grapple'&&r.hook)startHookPull(s,p,r.hook,api);
 }
 delete s.subclassVerticalLeaps[r.id];
}
export function stepVerticalLeaps(s,api,dt){
 stepHookPulls(s,api,dt);
 if(!s.subclassVerticalLeaps)return;
 for(const r of Object.values(s.subclassVerticalLeaps)){
  const p=s.players?.[r.role];
  if(!live(p)||api.ownerLife(p)!==r.life||!api.pierVaultAllowed(s,p,true)||r.family==='grapple'&&!api.grapplePoleHeld(p)){finish(s,p,r,api,false);continue;}
  r.elapsed=Math.min(r.duration,r.elapsed+dt);const t=r.elapsed/r.duration,to=r.family==='guillotine'&&r.apex?(t<=.5?{x:r.from.x+(r.apex.x-r.from.x)*t*2,y:r.from.y+(r.apex.y-r.from.y)*t*2}:{x:r.apex.x+(r.to.x-r.apex.x)*(t*2-1),y:r.apex.y+(r.to.y-r.apex.y)*(t*2-1)}):{x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t};
  if(r.jump){
   const old={x:p.x,y:p.y};
   const fits=r.family==='guillotine'?api.guillotinePath(s,p,to,r):r.family==='spool'?api.spoolPath(s,p,to,r):r.family==='grapple'?api.grappleVaultPath(s,p,to,r):r.family==='candle'?api.verticalLeapPath(s,p,to,r):r.family==='fence'?(r.wall?api.fencePath(s,p,to,r):api.verticalLeapPath(s,p,to,r)):r.family==='awn'?api.awnPath(s,p,to,r):api.pierVaultPath(s,p,to,null);
   if(!fits){finish(s,p,r,api,false);continue;}p.x=to.x;p.y=to.y;
   if(api.pierVaultLanding(s,p,to,null))r.lastSafe={...to};
   if(r.family==='spool'&&r.kick&&!r.kicked&&t>0&&t<.52&&api.spoolKick(s,p,r))r.kicked=true;
   if(r.family==='awn'){
    p.subclassRopeLift=Math.max(0,awnHeight(t));
    if(r.slash&&!r.struck&&p.subclassRopeLift>.25&&api.awnStrike(s,p,r.strike,p.subclassRopeLift))r.struck=true;
   }
   if((r.family==='candle'||r.family==='fence'&&!r.wall)&&r.kick&&!r.kicked){
    const n=api.actor(s,r.target);if(live(n)&&api.ownerLife(n)===r.targetLife){
     const dx=to.x-old.x,dy=to.y-old.y,len=dx*dx+dy*dy,f=len?Math.max(0,Math.min(1,((n.x-old.x)*dx+(n.y-old.y)*dy)/len)):0;
     const x=old.x+dx*f,y=old.y+dy*f,d=gap(r.from,r.to),progress=d>0?gap(r.from,{x,y})/d:0,h=Math.sin(Math.PI*progress)*r.height;
     if(gap(n,{x,y})<=.42&&h>=1.08&&h<=1.7&&api.candleAirKick(s,p,n)){r.kicked=true;}
    }
   }
  }
  if(t>=1)finish(s,p,r,api,!r.jump||api.pierVaultLanding(s,p,to,null));
 }
 if(!Object.keys(s.subclassVerticalLeaps).length)delete s.subclassVerticalLeaps;
}

export function startEaveBounce(s,p,v,api){
 if(!api.pierVaultAllowed(s,p))return false;
 const from={x:p.x,y:p.y},to={x:p.x+v.x*2,y:p.y+v.y*2},duration=.55;
 if(!api.pierVaultPath(s,p,to,null)||!api.pierVaultLanding(s,p,to,null))return false;
 (s.subclassVerticalLeaps??={})[p.id]={family:'eaveBounce',id:p.id,role:p.role,life:api.ownerLife(p),jump:true,from,to,height:.85,elapsed:0,duration,lastSafe:from};
 p.subclassPierVaultUntil=s.time+duration*(api.wallRate??.3);p.elementalRise={from:s.time,to:p.subclassPierVaultUntil,height:.85};
 api.pierVaultStart(s,p,{vx:v.x,vy:v.y});return true;
}

// A named allied player grants one short, revocable consent. Never hook a
// random ally, detained player, mount or body. Destination is calculated
// from the real pole wielder, then movement is rechecked in small steps.
export function hookConsent(s,p,q,enabled,api){
 if(!enabled){if(!q||p.subclassHookConsent?.caster===q.id)delete p.subclassHookConsent;return true;}
 if(!live(p)||!live(q)||!api.grappleHookEligible(s,p,q,true)||gap(p,q)>6)return false;
 p.subclassHookConsent={caster:q.id,casterLife:api.ownerLife(q),life:api.ownerLife(p),until:s.time+30*(api.wallRate??.3)};return true;
}
export function hookConsentValid(s,p,q,api){
 const c=p?.subclassHookConsent;return !!c&&c.until>s.time&&c.caster===q.id&&c.casterLife===api.ownerLife(q)&&c.life===api.ownerLife(p);
}
function startHookPull(s,p,row,api){
 const q=api.actor(s,row.id);if(!live(q)||api.ownerLife(q)!==row.life||!api.grappleHookEligible(s,q,p,true)||!hookConsentValid(s,q,p,api))return false;
 const to=api.grappleHookDestination(s,q,p);if(!to)return false;
 const duration=.45;const from={x:q.x,y:q.y};
 (s.subclassHookPulls??={})[q.id]={id:q.id,role:q.role,life:api.ownerLife(q),caster:p.id,casterLife:api.ownerLife(p),from,to,elapsed:0,duration,origin:{x:p.x,y:p.y}};
 q.subclassPierVaultUntil=s.time+(duration+.04)*(api.wallRate??.3);api.pierVaultStart(s,q,{vx:(to.x-from.x)/(gap(to,from)||1),vy:(to.y-from.y)/(gap(to,from)||1)});
 return true;
}
function stepHookPulls(s,api,dt){
 for(const [id,r] of Object.entries(s.subclassHookPulls??{})){
  const q=s.players?.[r.role],p=api.actor(s,r.caster),valid=live(q)&&live(p)&&api.ownerLife(q)===r.life&&api.ownerLife(p)===r.casterLife&&hookConsentValid(s,q,p,api)&&api.grappleHookEligible(s,q,p,true,true)&&api.grapplePoleHeld(p)&&gap(p,r.origin)<.45;
  const finish=()=>{delete s.subclassHookPulls[id];if(q&&api.ownerLife(q)===r.life){delete q.subclassHookConsent;delete q.subclassPierVaultUntil;api.pierVaultFinish(s,q,r,true);}};
  if(!valid){finish();continue;}
  r.elapsed=Math.min(r.duration,r.elapsed+dt);const t=r.elapsed/r.duration,to=r.family==='guillotine'&&r.apex?(t<=.5?{x:r.from.x+(r.apex.x-r.from.x)*t*2,y:r.from.y+(r.apex.y-r.from.y)*t*2}:{x:r.apex.x+(r.to.x-r.apex.x)*(t*2-1),y:r.apex.y+(r.to.y-r.apex.y)*(t*2-1)}):{x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t};
  if(!api.pierVaultPath(s,q,to,null)){finish();continue;}
  q.x=to.x;q.y=to.y;if(t>=1)finish();
 }
 if(s.subclassHookPulls&&!Object.keys(s.subclassHookPulls).length)delete s.subclassHookPulls;
}
