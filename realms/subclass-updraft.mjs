// Real surface climbing uses the same fortification deck as defenders.
// Descents use gravity from actual attained height; a shaft slow-fall
// requires an actual open excavation, not an arbitrary lower terrain decal.
import {canApplyEave,applyEave} from './subclass-rope.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=p=>p&&p.hp>0&&!p.dead&&!p.ghost&&!p.offline&&!p.rescue;
const casts=new WeakSet();
function plan(ctx){
 const {s,p,api,plan,v}=ctx,ops=plan.ops.filter(o=>o.action==='updraft'),hold=ops.some(o=>o.mode==='cling'),fast=ops.some(o=>o.mode==='climb'),plunge=ops.some(o=>o.mode==='plunge'),slow=ops.some(o=>o.mode==='shaft');
 if(s.subclassWallClimbs?.[p.id]||s.subclassShaftFalls?.[p.id]||p.mount||p.tradeCart)return null;
 if(!hold&&!fast){
  if(slow){
   const shaft=api.updraftShaftPlan(s,p,v);if(!shaft)return null;
   const strike=plunge?api.updraftShaftStrike(s,p,shaft,v):null;if(plunge&&!strike)return null;
   return {shaft,strike,slow};
  }
  if(plunge){
   if(p.fortWall){const edge=api.updraftPlungeDeck(s,p,v);if(!edge)return null;const strike=api.aerialStrikePlan(s,p,edge.to,v,8);return strike?{edge,strike,plunge}:null;}
   const fallCtx={...ctx,plan:{...plan,ops:[{action:'eaveDrop',mode:'strike'}]}};
   return canApplyEave(fallCtx)?{fallCtx}:null;
  }
  return null;
 }
 if(!api.pierVaultAllowed(s,p))return null;
 const anchor=api.updraftAnchor(s,p,v,!hold&&!plunge&&!slow);if(!anchor)return null;
 const shaft=slow?api.updraftShaftPlan(s,p,{x:-v.x,y:-v.y},anchor.top):null;if(slow&&!shaft)return null;
 const strike=plunge?(shaft?api.updraftShaftStrike(s,p,shaft,{x:-v.x,y:-v.y}):api.aerialStrikePlan(s,p,p,{x:-v.x,y:-v.y},8)):null;if(plunge&&!strike)return null;
 return {anchor,hold,fast,plunge,slow,shaft,strike};
}
function lock(s,p,api,v){p.subclassPierVaultUntil=s.time+10*(api.wallRate??.3);api.pierVaultStart(s,p,{vx:v.x,vy:v.y});}
function startShaft(s,p,shaft,strike,api){
 const from={x:p.x,y:p.y},duration=Math.max(.15,gap(from,shaft.to)/(api.updraftPace(s,p)*(api.wallRate??.3)));
 const row={...shaft,id:p.id,role:p.role,life:api.ownerLife(p),from,phase:'enter',elapsed:0,duration,z:shaft.startZ,vz:0,strike};
 (s.subclassShaftFalls??={})[p.id]=row;delete p.subclassRopeLift;delete p.subclassWallClinging;
 p.excavationZ=shaft.startZ;lock(s,p,api,{x:(shaft.to.x-p.x)/(gap(shaft.to,p)||1),y:(shaft.to.y-p.y)/(gap(shaft.to,p)||1)});return true;
}
export function canApplyUpdraft(ctx){return casts.has(ctx.plan)||!!plan(ctx);}
export function applyUpdraft(ctx){
 if(casts.has(ctx.plan))return true;const q=plan(ctx);if(!q)return false;const {s,p,api}=ctx;
 if(q.fallCtx){if(!applyEave(q.fallCtx))return false;}
 else if(q.shaft&&!q.anchor)startShaft(s,p,q.shaft,q.strike,api);
 else{
  (s.subclassWallClimbs??={})[p.id]={id:p.id,role:p.role,life:api.ownerLife(p),...q,origin:{x:p.x,y:p.y},phase:q.edge?'dropEdge':'ascend',height:q.edge?.height??0};
  lock(s,p,api,ctx.v);if(!q.edge)p.subclassRopeLift=0;p.subclassWallClinging=!q.edge;
 }
 casts.add(ctx.plan);return true;
}
function fall(s,p,r,api,plunge=false){
 delete s.subclassWallClimbs[r.id];if(p&&api.ownerLife(p)===r.life){delete p.subclassWallClinging;api.updraftFall(s,p,r.height,r.origin,plunge?{strike:r.strike}:null);}
}
export function releaseUpdraft(s,p,api){const r=s.subclassWallClimbs?.[p.id];if(!r||r.phase==='dropEdge'||api.ownerLife(p)!==r.life)return false;fall(s,p,r,api);return true;}
function finishShaft(s,p,r,api,complete){
 delete s.subclassShaftFalls[r.id];
 if(!p||api.ownerLife(p)!==r.life)return;
 delete p.subclassPierVaultUntil;
 if(!complete){if(live(p))api.updraftShaftRecover(s,p,r);api.pierVaultFinish(s,p,r,false);return;}
 api.updraftShaftLand(s,p,r);api.pierVaultFinish(s,p,r,true);
 if(live(p)&&r.strike)api.aerialStrike(s,p,r.strike,8);
}
function stepShaft(s,api,dt){
 for(const r of Object.values(s.subclassShaftFalls??{})){
  const p=s.players?.[r.role];if(!live(p)||api.ownerLife(p)!==r.life||!api.updraftShaftActive(s,p)||!api.updraftShaftValid(s,p,r)){finishShaft(s,p,r,api,false);continue;}
  if(r.phase==='enter'){
   r.elapsed=Math.min(r.duration,r.elapsed+dt);const t=r.elapsed/r.duration,to={x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t};
   if(!api.updraftShaftPath(s,p,to,r.z)){finishShaft(s,p,r,api,false);continue;}
   Object.assign(p,to);p.excavationZ=r.z;if(t>=1)r.phase='fall';
  }else{
   // Reduced acceleration and terminal speed, preserving actual height and
   // a real collision/impact receipt, not instant movement to the bottom.
   r.vz=Math.min(.9,r.vz+2.2*dt);const z=Math.max(r.floor,r.z-r.vz*dt);
   if(!api.updraftShaftColumn(s,p,r.to,z,r.z)){finishShaft(s,p,r,api,false);continue;}
   p.excavationZ=r.z=z;
   if(z<=r.floor+.001)finishShaft(s,p,r,api,true);
  }
 }
 if(s.subclassShaftFalls&&!Object.keys(s.subclassShaftFalls).length)delete s.subclassShaftFalls;
}
export function stepUpdraft(s,api,dt){
 stepShaft(s,api,dt);
 for(const r of Object.values(s.subclassWallClimbs??{})){
  const p=s.players?.[r.role];if(!live(p)||api.ownerLife(p)!==r.life){fall(s,p,r,api);continue;}
  if(r.phase==='dropEdge'){
   if(!api.updraftDeckAllowed(s,p,r.edge)){
    if(p.fortWall===r.edge.id&&!api.updraftAnchorValid(s,p,r.edge,'dropEdge')){api.updraftLeaveDeck(s,p);r.height=Math.max(0,r.edge.top-api.updraftGround(s,p.x,p.y));r.origin={x:p.x,y:p.y};fall(s,p,r,api,false);}
    else{delete s.subclassWallClimbs[r.id];delete p.subclassPierVaultUntil;delete p.subclassWallClinging;}
    continue;}
   const speed=api.updraftPace(s,p)*(api.wallRate??.3),d=gap(p,r.edge.to),f=Math.min(1,speed*dt/Math.max(.0001,d)),next={x:p.x+(r.edge.to.x-p.x)*f,y:p.y+(r.edge.to.y-p.y)*f};
   if(!api.updraftDeckPath(s,p,next,r.edge)){delete s.subclassWallClimbs[r.id];delete p.subclassPierVaultUntil;continue;}
   Object.assign(p,next);
   if(f>=1){api.updraftLeaveDeck(s,p);r.height=Math.max(0,r.edge.top-api.updraftGround(s,p.x,p.y));r.origin={x:p.x,y:p.y};fall(s,p,r,api,true);}
   continue;
  }
  if(!api.pierVaultAllowed(s,p,true)||gap(p,r.origin)>.05&&r.phase!=='deck'||!api.updraftAnchorValid(s,p,r.anchor,r.phase)){fall(s,p,r,api);continue;}
  const speed=api.updraftPace(s,p)*(r.fast?1:.48)*(api.wallRate??.3);
  if(r.phase==='ascend'){
   r.height=Math.min(r.anchor.height,r.height+speed*dt);p.subclassRopeLift=r.height;
   if(r.height>=r.anchor.height-.001){
    if(r.shaft){if(!api.updraftShaftValid(s,p,r.shaft)||!api.updraftShaftPath(s,p,r.shaft.to,r.shaft.startZ)){fall(s,p,r,api);continue;}delete s.subclassWallClimbs[r.id];startShaft(s,p,r.shaft,r.strike,api);}
    else if(r.plunge)fall(s,p,r,api,true);
    else if(r.hold){r.phase='cling';r.until=s.time+6*(api.wallRate??.3);}else r.phase='deck';
   }
  }else if(r.phase==='cling'){
   if(r.until<=s.time)fall(s,p,r,api);
  }else if(r.phase==='deck'){
   const to=r.anchor.deck,d=gap(p,to),f=Math.min(1,speed*dt/Math.max(.0001,d)),next={x:p.x+(to.x-p.x)*f,y:p.y+(to.y-p.y)*f};
   if(!api.updraftDeckPath(s,p,next,r.anchor)){fall(s,p,r,api);continue;}
   p.x=next.x;p.y=next.y;p.subclassRopeLift=Math.max(0,r.anchor.top-api.updraftGround(s,p.x,p.y));
   if(f>=1){delete s.subclassWallClimbs[r.id];delete p.subclassWallClinging;delete p.subclassRopeLift;delete p.subclassPierVaultUntil;api.updraftDeck(s,p,r.anchor);}
  }
 }
 if(s.subclassWallClimbs&&!Object.keys(s.subclassWallClimbs).length)delete s.subclassWallClimbs;
}
