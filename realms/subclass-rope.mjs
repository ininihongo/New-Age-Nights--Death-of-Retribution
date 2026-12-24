// A finite paid line with two real grounded anchors. Hosted snapshots use
// the safe view; owner/consent/ride ledgers never enter public projection.
import {groundHeight,sameRealmLand} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const rows=s=>Object.values(s.subclassRopes??{});
const casts=new WeakSet();
const lift=1.35;
const owner=(s,z,api)=>{const p=api.actor(s,z.ownerId);return live(p)&&api.ownerLife(p)===z.ownerLife?p:null;};
export function ropeContact(s,x,y,except=null){
 if(!s.subclassRopeCount)return null;
 return rows(s).find(r=>r.id!==except&&(gap(r.a,{x,y})<.22||gap(r.b,{x,y})<.22))??null;
}
function permit(s,p,r,api){const q=owner(s,r,api);return !!q&&(q===p||api.ropeAllied(s,q,p));}
export function ropeView(s,p,api){
 return rows(s).filter(r=>!p.inside&&sameRealmLand(s,p,r.a)&&Math.min(gap(p,r.a),gap(p,r.b))<=26).map(r=>{
  const q=owner(s,r,api),near=Math.min(gap(p,r.a),gap(p,r.b))<=1.3,permitted=!!q&&permit(s,p,r,api);
  return {id:r.id,kind:'rope',x:(r.a.x+r.b.x)/2,y:(r.a.y+r.b.y)/2,a:r.a,b:r.b,radius:gap(r.a,r.b)/2,anchorHeight:lift,canRide:near&&permitted&&!s.subclassRopeRides?.[r.id],canRemove:near&&q===p&&!s.subclassRopeRides?.[r.id],canConsent:near&&permitted&&q!==p,consented:s.subclassRopeConsents?.[p.id]?.rope===r.id};
 });
}
export function buildRope(s,p,b,api){
 if(!api.ropeBuildAllowed(s,p)||!Number.isFinite(b?.x+b?.y)||rows(s).length>=24||rows(s).filter(q=>q.ownerId===p.id).length>=3)return false;
 const d=gap(p,b);if(d<2.6||d>6.5)return false;
 const vx=(b.x-p.x)/d,vy=(b.y-p.y)/d,a={x:p.x+vx*.65,y:p.y+vy*.65},end={x:b.x,y:b.y};
 if(!api.ropeAnchor(s,p,a)||!api.ropeAnchor(s,p,end)||!api.ropeBuildPath(s,p,a,end,lift))return false;
 const paid=api.ropePay(s,p,{wood:2,fiber:2});if(!paid)return false;
 const id='line-zip-'+(s.subclassRopeSerial=(s.subclassRopeSerial??0)+1);
 (s.subclassRopes??={})[id]={id,a,b:end,ownerId:p.id,ownerRole:p.role,ownerLife:api.ownerLife(p),flag:p.flag??null,paid};
 s.subclassRopeCount=(s.subclassRopeCount??0)+1;api.changed(s);return true;
}
function remove(s,r,api,at){delete s.subclassRopes[r.id];s.subclassRopeCount=Math.max(0,(s.subclassRopeCount??1)-1);if(Object.keys(r.paid??{}).length){
 const id='line-zip-debris-'+(s.subclassRopeDebris=(s.subclassRopeDebris??0)+1);
 (s.drops??={})[id]={id,x:at.x,y:at.y,flag:r.flag,ownerRole:r.ownerRole,ownerPerson:r.ownerLife,pack:r.paid};r.paid={};
 }api.changed(s);}
export function removeRope(s,p,id,api){const r=s.subclassRopes?.[id];if(!r||owner(s,r,api)!==p||s.subclassRopeRides?.[id]||Math.min(gap(p,r.a),gap(p,r.b))>1.3)return false;remove(s,r,api,gap(p,r.a)<gap(p,r.b)?r.a:r.b);return true;}
export function ropeConsent(s,p,id,enabled,api){
 const r=s.subclassRopes?.[id],q=r&&owner(s,r,api);
 if(!enabled){if(s.subclassRopeConsents?.[p.id]?.rope===id)delete s.subclassRopeConsents[p.id];return true;}
 if(!r||!q||q===p||!api.ropeAllied(s,p,q)||!api.ropeRideAllowed(s,p)||Math.min(gap(p,r.a),gap(p,r.b))>1.3)return false;
 (s.subclassRopeConsents??={})[p.id]={rope:id,ownerLife:api.ownerLife(p),driver:q.id,driverLife:api.ownerLife(q),until:s.time+30*(api.wallRate??.3)};
 return true;
}
function plan(s,p,r,ops,api){
 if(!r||!permit(s,p,r,api)||s.subclassRopeRides?.[r.id]||!api.ropeRideAllowed(s,p))return null;
 const a=gap(p,r.a)<=gap(p,r.b)?r.a:r.b,b=a===r.a?r.b:r.a;if(gap(p,a)>1.3)return null;
 const len=gap(a,b),dx=(b.x-a.x)/len,dy=(b.y-a.y)/len,exit={x:b.x+dx*.55,y:b.y+dy*.55};
 const has=mode=>ops.some(o=>o.mode===mode),carry=has('carry'),passExit={x:exit.x-dy*.52,y:exit.y+dx*.52};
 if(!api.ropeBuildPath(s,p,a,b,lift,r.id)||!api.ropeLanding(s,p,exit,r.id))return null;
 let passenger=null,consent=null;
 if(carry){
  if(owner(s,r,api)!==p)return null;
  for(const q of Object.values(s.players??{})){
   const c=s.subclassRopeConsents?.[q.id];
   if(q===p||!c||c.rope!==r.id||c.ownerLife!==api.ownerLife(q)||c.driver!==p.id||c.driverLife!==api.ownerLife(p)||c.until<=s.time||gap(q,a)>1.3||gap(q,p)>1.35||!api.ropeAllied(s,p,q)||!api.ropeRideAllowed(s,q)||!api.ropeLanding(s,q,passExit,r.id))continue;
   passenger=q;consent=c;break;
  }
  if(!passenger)return null;
 }
 const foe=has('kick')?api.ropeKickTarget(s,p,exit):null;if(has('kick')&&!foe)return null;
 return {a,b,exit,passExit,len,dx,dy,steady:has('steady'),fast:has('fast'),foe,passenger,consent};
}
function nearest(ctx){
 const {s,p,plan:castPlan,api}=ctx,ops=castPlan.ops.filter(o=>o.action==='lineZip');
 for(const r of rows(s).sort((a,b)=>Math.min(gap(p,a.a),gap(p,a.b))-Math.min(gap(p,b.a),gap(p,b.b)))){
  const q=plan(s,p,r,ops,api);if(q)return {r,q};
 }return null;
}
function arm(s,p,r,q,api){
 const duration=(gap(p,q.a)+q.len+.55)/(q.fast?8:4),passenger=q.passenger;
 (s.subclassRopeRides??={})[r.id]={...q,consent:undefined,rid:r.id,driver:p.id,role:p.role,life:api.ownerLife(p),from:{x:p.x,y:p.y},elapsed:0,duration,hp:p.hp,passenger:passenger?{id:passenger.id,role:passenger.role,life:api.ownerLife(passenger),hp:passenger.hp}:null,foe:q.foe?{id:q.foe.id,life:api.ownerLife(q.foe)}:null,lastSafe:{x:p.x,y:p.y},passSafe:passenger?{x:passenger.x,y:passenger.y}:null};
 if(passenger)passenger.subclassRopePassenger=true;
 for(const n of [p,passenger].filter(Boolean)){n.subclassPierVaultUntil=s.time+(duration+2)*(api.wallRate??.3);n.subclassRopeLift=0;api.pierVaultStart(s,n,{vx:q.dx,vy:q.dy});}
 return true;
}
export function ordinaryRide(s,p,id,api){const r=s.subclassRopes?.[id],q=plan(s,p,r,[],api);return q?arm(s,p,r,q,api):false;}
export function canApplyLineZip(ctx){return casts.has(ctx.plan)||!!nearest(ctx);}
export function applyLineZip(ctx){if(casts.has(ctx.plan))return true;const v=nearest(ctx);if(!v)return false;arm(ctx.s,ctx.p,v.r,v.q,ctx.api);casts.add(ctx.plan);return true;}
function unlock(s,p,api){if(!p)return;delete p.subclassPierVaultUntil;delete p.subclassRopeLift;delete p.subclassRopePassenger;delete p.subclassAwnArmorUntil;delete p.subclassAwnHazardUntil;api.pierVaultFinish(s,p,null,true);}
function drop(s,p,api,height,safe){
 if(!live(p))return unlock(s,p,api);
 if(!api.ropeLanding(s,p,p,null)&&safe&&api.ropeLanding(s,p,safe,null))Object.assign(p,safe);
 (s.subclassRopeFalls??={})[p.id]={id:p.id,role:p.role,life:api.ownerLife(p),height:Math.max(0,height),start:Math.max(0,height),vz:0};
 delete p.subclassRopePassenger;p.subclassPierVaultUntil=s.time+2*(api.wallRate??.3);p.subclassRopeLift=Math.max(0,height);
}
export function startRopeFall(s,p,api,height,safe,mod=null){drop(s,p,api,height,safe);if(mod&&s.subclassRopeFalls?.[p.id])s.subclassRopeFalls[p.id].eave=mod;}
function stop(s,r,p,passenger,api,complete){
 delete s.subclassRopeRides[r.rid];
 if(r.passenger&&s.subclassRopeConsents?.[r.passenger.id]?.rope===r.rid)delete s.subclassRopeConsents[r.passenger.id];
 if(complete){if(p)Object.assign(p,r.exit);if(passenger)Object.assign(passenger,r.passExit);unlock(s,p,api);unlock(s,passenger,api);if(p&&r.foe)api.ropeExitKick(s,p,r.foe);}
 else{if(p)drop(s,p,api,p.subclassRopeLift??0,r.lastSafe);if(passenger)drop(s,passenger,api,passenger.subclassRopeLift??0,r.passSafe);}
}
// Eave Drop modifies an actual airborne descent, never grants a ground
// attack, teleport or blanket fall immunity. A solo occupied line can release.
function eavePlan(ctx){
 const {s,p,api,plan,v}=ctx,ops=plan.ops.filter(o=>o.action==='eaveDrop'),has=mode=>ops.some(o=>o.mode===mode);
 const f=s.subclassRopeFalls?.[p.id],r=Object.values(s.subclassRopeRides??{}).find(r=>r.driver===p.id&&!r.passenger);
 if(!(p.subclassRopeLift>.30)||!f&&!r||f?.eave||!api.ropeRideAllowed(s,p,true))return null;
 const at=api.ropeLanding(s,p,p,null)?{x:p.x,y:p.y}:r?.lastSafe;
 if(!at||!api.ropeLanding(s,p,at,null))return null;
 const strike=has('strike')?api.aerialStrikePlan(s,p,at,v,8):null;if(has('strike')&&!strike)return null;
 const to={x:at.x+v.x*2,y:at.y+v.y*2};
 if(has('bounce')&&(!api.pierVaultPath(s,p,to,null)||!api.pierVaultLanding(s,p,to,null)))return null;
 return {f,r,mod:{protect:has('protect'),silent:has('silent'),bounce:has('bounce'),strike,v:{x:v.x,y:v.y}}};
}
export function canApplyEave(ctx){return casts.has(ctx.plan)||!!eavePlan(ctx);}
export function applyEave(ctx){
 if(casts.has(ctx.plan))return true;const q=eavePlan(ctx);if(!q)return false;
 const {s,p,api}=ctx;if(q.r)stop(s,q.r,p,null,api,false);
 const f=s.subclassRopeFalls?.[p.id];if(!f)return false;f.eave=q.mod;casts.add(ctx.plan);return true;
}
function routePoint(s,r,t){
 const first=gap(r.from,r.a),last=gap(r.b,r.exit),total=first+r.len+last,walk=t*total;
 if(walk<first&&first>0){const f=walk/first;return {x:r.from.x+(r.a.x-r.from.x)*f,y:r.from.y+(r.a.y-r.from.y)*f,h:f*lift};}
 if(walk<=first+r.len){const f=(walk-first)/r.len,x=r.a.x+(r.b.x-r.a.x)*f,y=r.a.y+(r.b.y-r.a.y)*f,absolute=groundHeight(s,r.a.x,r.a.y)*(1-f)+groundHeight(s,r.b.x,r.b.y)*f+lift;return {x,y,h:Math.max(0,absolute-groundHeight(s,x,y))};}
 const f=Math.max(0,Math.min(1,(walk-first-r.len)/Math.max(.01,last)));return {x:r.b.x+(r.exit.x-r.b.x)*f,y:r.b.y+(r.exit.y-r.b.y)*f,h:lift*(1-f)};
}
export function stepRopes(s,api,dt){
 if(s.subclassRopeRides)for(const r of Object.values(s.subclassRopeRides)){
  const p=s.players?.[r.role],passenger=r.passenger?s.players?.[r.passenger.role]:null,z=s.subclassRopes?.[r.rid],valid=live(p)&&api.ownerLife(p)===r.life&&z&&permit(s,p,z,api)&&api.ropeRideAllowed(s,p,true),qValid=!r.passenger||!!p&&live(passenger)&&api.ownerLife(passenger)===r.passenger.life&&api.ropeAllied(s,p,passenger)&&api.ropeRideAllowed(s,passenger,true)&&s.subclassRopeConsents?.[passenger.id]?.rope===r.rid;
  if(!valid||!qValid||!r.steady&&(p.hp<r.hp||passenger&&passenger.hp<r.passenger.hp)||!api.ropeBuildPath(s,p,r.a,r.b,lift,z?.id)){stop(s,r,p,passenger,api,false);continue;}
  r.hp=p.hp;if(passenger)r.passenger.hp=passenger.hp;
  r.elapsed=Math.min(r.duration,r.elapsed+dt);const t=r.elapsed/r.duration,next=routePoint(s,r,t);
  if(!api.ropeRidePath(s,p,next,r.rid,passenger?.id,next.h)||passenger&&!api.ropeRidePath(s,passenger,next,r.rid,p.id,next.h+.20)){stop(s,r,p,passenger,api,false);continue;}
  p.x=next.x;p.y=next.y;p.subclassRopeLift=next.h;
  if(api.ropeLanding(s,p,p,null,passenger?.id))r.lastSafe={x:p.x,y:p.y};
  if(passenger){
   passenger.x=next.x-r.dy*.12;passenger.y=next.y+r.dx*.12;passenger.subclassRopeLift=next.h+.20;
   if(api.ropeLanding(s,passenger,passenger,null,p.id))r.passSafe={x:passenger.x,y:passenger.y};
  }
  if(t>=1){const ok=api.ropeLanding(s,p,r.exit,r.rid,passenger?.id)&&(!passenger||api.ropeLanding(s,passenger,r.passExit,r.rid,p.id));stop(s,r,p,passenger,api,ok);}
 }
 // An owner that has truly lost their life cannot leave an unreachable paid line.
 for(const z of rows(s)){const q=api.actor(s,z.ownerId);if(!s.subclassRopeRides?.[z.id]&&(!q||api.ownerLife(q)!==z.ownerLife||q.hp<=0&&!q.rescue))remove(s,z,api,z.a);}
 if(s.subclassRopeFalls)for(const [id,f]of Object.entries(s.subclassRopeFalls)){
  const p=s.players?.[f.role];if(!live(p)||api.ownerLife(p)!==f.life){delete s.subclassRopeFalls[id];unlock(s,p,api);continue;}
  const tether=api.ropeAnchorFall?.(s,p,f);if(tether)f.tethered=true;f.vz=tether?Math.min(.6,f.vz+9.81*dt):f.vz+9.81*dt;f.height=Math.max(0,f.height-f.vz*dt);p.subclassRopeLift=f.height;
  if(f.height<=0){delete s.subclassRopeFalls[id];unlock(s,p,api);if(tether)api.ropeAnchorLand?.(s,p);api.ropeFallDamage(s,p,f.tethered?f.vz*f.vz/(2*9.81):f.start,f.eave);if(live(p)&&f.eave?.axleLanding)api.axleLand(s,p,{ward:f.eave.ward,long:f.start>.6});if(live(p)&&f.eave?.strike)api.aerialStrike(s,p,f.eave.strike,8);if(live(p)&&f.eave?.bounce)api.eaveBounce(s,p,f.eave.v);}
 }
}
