// Marionette strings manipulate actual world bodies. A corpse or reanimated
// thrall retains its unique ID and cargo; movement, contact, and swaps never
// construct a substitute body. All authority decisions are server-side.
import {coreHasLink,coreLinkThread,coreUnlinkThread} from './subclass-cores.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const point=n=>({x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0});
const same=(a,b)=>a?.id===b?.id;
const life=n=>String(n?.life??n?.ownerLife??n?.corpse?.actorId??'');
const ref=n=>({id:n.id,life:life(n)});
const match=(r,n)=>!!r&&!!n&&same(r,n)&&r.life===life(n);
const isCorpse=d=>!!d?.corpse&&!d.corpse.person&&!d.corpse.estatePending&&!d.corpse.wild&&(!d.corpse.shape||d.corpse.shape==='person')&&
 !d.burial&&!d.carriedByRole&&!d.carriedByPerson&&!d.cartId&&!d.bodyBench&&!d.cemeteryWorker&&!d.reserved;
const eligible=(s,p,d,api)=>d&&api.sameSpace(s,p,d)&&
 (isCorpse(d)&&s.drops?.[d.id]===d&&api.canUseBody?.(s,p,d)===true||live(d)&&d.golemId==='class-thrall'&&d.subclassCorpse&&api.owner(s,d)===p&&api.canUseBody?.(s,p,d.subclassCorpse)===true);
const resolve=(s,id,api)=>s.drops?.[id]??api.actor(s,id);
const linked=(s,p,d,api)=>eligible(s,p,d,api)&&coreHasLink(p,'threads',d,s.time);
function pickBody(s,p,ctx,api,{raise=false,linkedOnly=false}={}){
 const at=ctx.cast?.aim??p;
 const bodies=[...Object.values(s.drops??{}),...Object.values(s.elementalGolems??{})];
 return bodies.filter(d=>eligible(s,p,d,api)&&(!raise||isCorpse(d))&&(!linkedOnly||linked(s,p,d,api))&&
  gap(p,d)<=ctx.plan.range&&!api.cover(s,p,d))
  .sort((a,b)=>(Number(linked(s,p,b,api))-Number(linked(s,p,a,api)))||gap(a,at)-gap(b,at)||String(a.id).localeCompare(String(b.id)))[0]??null;
}
function canStep(s,d,at,api){
 return gap(d,at)<.001||api.canStep(s,d,at.x,at.y);
}
function clearRoute(s,d,end,api){
 const len=gap(d,end),n=Math.ceil(len/.15);
 if(!n)return true;
 let prev=d;
 for(let j=1;j<=n;j++){
  const at={...d,x:d.x+(end.x-d.x)*j/n,y:d.y+(end.y-d.y)*j/n};
  if(!canStep(s,prev,at,api))return false;
  prev=at;
 }
 return true;
}
function resolveGoal(d,at,limit){
 const dx=at.x-d.x,dy=at.y-d.y,n=Math.hypot(dx,dy);if(n<.03)return null;
 const dist=Math.min(n,limit);
 return {...point(d),x:d.x+dx/n*dist,y:d.y+dy/n*dist};
}
export function preparePuppetCast(ctx,api){
 const {s,p,plan}=ctx,ops=plan.ops.filter(o=>o.op==='puppetAction');
 if(!ops.length)return null;
 if(p.subclassPuppetMove?.until>s.time)return {error:'Wait for the current puppet motion to finish.'};
 const modes=new Set(ops.map(o=>o.mode)),swap=modes.has('swap'),raise=modes.has('raise'),
  shield=modes.has('shield'),move=modes.has('move'),lunge=modes.has('lunge');
 const d=pickBody(s,p,ctx,api,{raise,linkedOnly:swap});
 if(!d)return {error:swap?'Bind a reachable corpse before swapping with it.':'Choose a nearby unreserved hostile body or your reanimated puppet.'};
 if(raise&&!api.canRaise(s,p,d))return {error:'The selected body cannot be reanimated here or your binding limit is full.'};
 if(swap){
  if(api.teleportAnchored?.(s,d)||!api.canSwap(s,p,d)||!clearRoute(s,p,d,api)||!clearRoute(s,d,p,api))return {error:'Both sides of the swap must be clear and on the same level.'};
  return {body:d,modes,swap:true};
 }
 if(shield&&gap(d,p)>4)return {error:'Your puppet must be within four tiles to intercept a hit.'};
 let dest=null,foe=null;
 if(lunge){
  const aim=ctx.cast?.aim??p;
  const reach=move?4:2;
  foe=api.near(s,d.x,d.y,reach+.75).filter(n=>live(n)&&api.hostile(s,p,n)&&api.sameSpace(s,d,n)&&gap(d,n)<=reach+.45&&api.visible(s,p,n)&&!api.cover(s,d,n))
   .sort((a,b)=>gap(a,aim)-gap(b,aim)||gap(a,d)-gap(b,d))[0];
  if(!foe)return {error:'Your puppet needs a reachable hostile to lunge at.'};
  const len=gap(d,foe);
  dest=len>.35?resolveGoal(d,{x:foe.x-(foe.x-d.x)/len*.35,y:foe.y-(foe.y-d.y)/len*.35},reach):point(d);
 }else if(move){
  const at=ctx.cast?.aim??{x:d.x+ctx.v.x*4,y:d.y+ctx.v.y*4};
  dest=resolveGoal(d,at,4);
 }
 if((move||lunge)&&(!dest||!clearRoute(s,d,dest,api)))return {error:'The puppet’s path is blocked.'};
 return {body:d,modes,dest,foe};
}
export function beginPuppetCast(s,p,prepared,api,roll){
 if(!prepared||prepared.error)return false;
 let d=prepared.body;if(!eligible(s,p,d,api))return false;
 const {modes,dest,foe}=prepared;
 if(modes.has('swap')){
  if(!linked(s,p,d,api)||api.teleportAnchored?.(s,d)||!api.canSwap(s,p,d)||!clearRoute(s,p,d,api)||!clearRoute(s,d,p,api))return false;
  const a=point(p),b=point(d);
  Object.assign(p,b);Object.assign(d,a);if(d.golemId){d.anchor=point(d);d.command='hold';}
  api.moved(s,p,a);api.cue(s,p,d,'swap');return true;
 }
 if(modes.has('raise')){
  const revived=api.raise(s,p,d);if(!revived)return false;d=revived;
 }
 const until=s.time+30*(api.wallRate??.3);
 if(!coreLinkThread(p,d,until,s.time,d.golemId?'puppet':'corpse'))return false;
 // A shield is a single intercept, armed only by a valid actual body.
 if(modes.has('shield'))p.subclassPuppetShield={body:ref(d),until:s.time+6*(api.wallRate??.3)};
 if(dest){
  const duration=Math.max(.35,gap(d,dest)/10+.25),job={body:ref(d),end:dest,until:s.time+duration,damage:foe?roll(1,6):0,
    ...(foe?{foe:{id:foe.id,life:api.life(foe)}}:{})};
  p.subclassPuppetMove=job;
  if(d.golemId){d.command='hold';d.subclassPuppetMovingUntil=job.until;}
 }
 api.cue(s,p,d,'bind');return true;
}
function drag(s,d,at,api){
 const n=Math.ceil(gap(d,at)/.15),start=point(d);if(!n)return true;
 for(let j=1;j<=n;j++){
  const pos={...start,x:start.x+(at.x-start.x)*j/n,y:start.y+(at.y-start.y)*j/n};
  if(!canStep(s,d,pos,api))return false;
  d.x=pos.x;d.y=pos.y;
 }
 if(d.corpse)d.corpse.angle=Math.atan2(at.y-start.y,at.x-start.x);
 return true;
}
export function stepPuppetry(s,dt,api){
 for(const p of Object.values(s.players??{})){
  // Revoked property/access, burial or consent must remove actual links,
  // not merely make the action visually stop until a stale timer expires.
  for(const link of [...(p.subclassCores?.threads?.links??[])]){
   const d=resolve(s,link.id,api);
   if(link.kind==='corpse'||link.kind==='puppet'){
    if(!eligible(s,p,d,api)||!coreHasLink(p,'threads',d,s.time))coreUnlinkThread(p,{id:link.id},link.kind);
   }else if(link.kind==='ally'&&(!d||api.consent?.(s,p,d)!==true))coreUnlinkThread(p,{id:link.id},'ally');
   else if(link.kind==='enemy'&&(!live(d)||!api.hostile(s,p,d)))coreUnlinkThread(p,{id:link.id},'enemy');
  }
  const shield=p.subclassPuppetShield,body=shield&&resolve(s,shield.body.id,api);
  if(shield&&(shield.until<=s.time||!match(shield.body,body)||!linked(s,p,body,api)))delete p.subclassPuppetShield;
  const r=p.subclassPuppetMove;
  if(!r)continue;
  const d=resolve(s,r.body.id,api);
  const end=()=>{if(d?.golemId){delete d.subclassPuppetMovingUntil;d.anchor=point(d);}delete p.subclassPuppetMove;};
  if(!live(p)||!match(r.body,d)||!linked(s,p,d,api)||r.until<=s.time){end();continue;}
  const len=gap(d,r.end),dist=Math.min(len,dt*10),at=len>.00001?resolveGoal(d,r.end,dist):point(d);
  if(!at||!drag(s,d,at,api)){end();continue;}
  if(gap(d,r.end)>.035)continue;
  const n=r.foe?api.actor(s,r.foe.id):null;
  if(live(n)&&api.life(n)===r.foe.life&&api.hostile(s,p,n)&&api.sameSpace(s,d,n)&&gap(d,n)<=.78&&!api.cover(s,d,n)){
   api.damage(s,p,d,n,r.damage,'slashing');api.cue(s,p,d,'lunge',n);
  }
  end();
 }
}
export function puppetShieldIntercept(s,p,attacker,api,incoming=null){
 const r=p?.subclassPuppetShield;if(!r||r.until<=s.time||!live(p)||!api.hostile(s,attacker,p))return null;
 const d=resolve(s,r.body.id,api),len=gap(attacker,p);
 if(!match(r.body,d)||!linked(s,p,d,api)||gap(d,p)>4||!api.sameSpace(s,d,attacker)||len<.06)return null;
 const dir=incoming??{x:attacker.x-p.x,y:attacker.y-p.y},mag=Math.hypot(dir.x,dir.y);if(mag<.01)return null;
 const step=Math.min(.55,len*.5),at={...point(p),x:p.x+dir.x/mag*step,y:p.y+dir.y/mag*step};
 if(!clearRoute(s,d,at,api)||!drag(s,d,at,api))return null;
 // One actual intercepted hit. Keeping the same original corpse protects
 // its loot; a reanimated body can be damaged or destroyed normally.
 delete p.subclassPuppetShield;delete p.subclassPuppetMove;
 if(d.golemId){d.anchor=point(d);delete d.subclassPuppetMovingUntil;}
 api.cue(s,p,d,'intercept',attacker);
 return d;
}

// A dummy is a real one-HP, stationary owned actor. A caster may arm one
// configurable decoy; no hidden free teleport or duplicate actors are made.
const decoy=(s,p,r,api)=>{
 const d=r&&api.actor(s,r.body.id);
 return match(r?.body,d)&&live(d)&&d.golemId==='class-thread-decoy'&&api.owner(s,d)===p?d:null;
};
function decoyPoint(ctx){
 const {p,cast,v,plan}=ctx,at=cast?.aim??{x:p.x+v.x*2,y:p.y+v.y*2};
 const len=gap(p,at);if(len<.35)return {...point(p),x:p.x+v.x,y:p.y+v.y};
 const dist=Math.min(len,plan.range,6);
 return {...point(p),x:p.x+(at.x-p.x)/len*dist,y:p.y+(at.y-p.y)/len*dist};
}
export function prepareDecoyCast(ctx,api){
 const {s,p,plan}=ctx,ops=plan.ops.filter(o=>o.op==='decoyAction');
 if(!ops.length)return null;
 const modes=new Set(ops.map(o=>o.mode)),old=decoy(s,p,p.subclassDecoyLink,api),at=old??decoyPoint(ctx);
 if(old&&gap(p,old)>6)return {error:'Your existing puppet is out of reach.'};
 if(!old&&!api.canDecoy(s,p,at))return {error:'Choose a clear place on this level for the thread dummy.'};
 return {modes,old,at};
}
export function beginDecoyCast(s,p,q,api,roll){
 if(!q||q.error)return false;
 const d=q.old??api.makeDecoy(s,p,q.at);if(!live(d))return false;
 const prev=p.subclassDecoyLink,prior=match(prev?.body,d)?prev:null;
 const r=p.subclassDecoyLink={body:ref(d),until:Math.min(d.subclassExpiresAt??Infinity,s.time+15*(api.wallRate??.3)),
   shield:q.modes.has('shield')||!!prior?.shield,swap:q.modes.has('swap')||q.modes.has('cleanse')||!!prior?.swap,
   cleanse:q.modes.has('cleanse')||!!prior?.cleanse,damage:q.modes.has('blast')?roll(2,6):prior?.damage??0};
 if(r.damage)r.blastAt=r.shield||r.swap?r.until-.01:s.time+1*(api.wallRate??.3);
 api.cue(s,p,d,'bind');return true;
}
function swapDecoy(s,p,d,r,api){
 if(!live(p)||!live(d)||api.teleportAnchored?.(s,d)||!api.canSwap(s,p,d)||gap(p,d)>6||!clearRoute(s,p,d,api)||!clearRoute(s,d,p,api))return false;
 const a=point(p),b=point(d);Object.assign(p,b);Object.assign(d,a);d.anchor=point(d);
 api.moved(s,p,a);if(r.cleanse)api.cleanse(s,p);api.cue(s,p,d,'swap');return true;
}
function finishDecoy(s,p,d,r,api){
 // Callers clear the owner record before invoking damage; chain reactions
 // are impossible for the same decoy and no other decoy is taken.
 if(r.damage>0&&live(p)){
  for(const n of api.near(s,d.x,d.y,1.5).filter(n=>live(n)&&api.hostile(s,p,n)&&api.sameSpace(s,d,n)&&gap(d,n)<=1.5&&!api.cover(s,d,n)).slice(0,12))
   api.damage(s,p,d,n,r.damage,'shadow',true);
  api.cue(s,p,d,'blast');
 }
 api.removeDecoy(s,d);
}
export function interceptDecoy(s,p,attacker,api,incoming=null){
 const r=p?.subclassDecoyLink,d=decoy(s,p,r,api);
 if(!r?.shield||r.until<=s.time||!d||!live(p)||!api.hostile(s,attacker,p)||!api.sameSpace(s,p,attacker)||gap(p,d)>6)return null;
 if(r.swap){if(!swapDecoy(s,p,d,r,api))return null;}
 else {
  const len=gap(attacker,p),dir=incoming??{x:attacker.x-p.x,y:attacker.y-p.y},mag=Math.hypot(dir.x,dir.y);
  if(len<.06||mag<.01||gap(p,d)>4)return null;
  const step=Math.min(.55,len*.5),at={...point(p),x:p.x+dir.x/mag*step,y:p.y+dir.y/mag*step};
  if(!clearRoute(s,d,at,api)||!drag(s,d,at,api))return null;
 }
 delete p.subclassDecoyLink;
 api.cue(s,p,d,'intercept',attacker);
 return {d,finish:()=>finishDecoy(s,p,d,r,api)};
}
export function decoyAfterContact(s,target,attacker,api){
 if(target?.golemId==='class-thread-decoy'){
  const p=api.owner(s,target),r=p?.subclassDecoyLink;
  if(!r||!match(r.body,target)||r.until<=s.time||!api.hostile(s,attacker,p))return;
  delete p.subclassDecoyLink;finishDecoy(s,p,target,r,api);return;
 }
 const r=target?.subclassDecoyLink,d=decoy(s,target,r,api);
 if(!r?.swap||r.until<=s.time||!d||!api.hostile(s,attacker,target)||!swapDecoy(s,target,d,r,api))return;
 delete target.subclassDecoyLink;finishDecoy(s,target,d,r,api);
}
export function stepDecoys(s,api){
 for(const p of Object.values(s.players??{})){
  const r=p.subclassDecoyLink;if(!r)continue;
  const d=decoy(s,p,r,api);
  if(!live(p)||!d){delete p.subclassDecoyLink;continue;}
  if((r.damage>0&&r.blastAt<=s.time)||r.until<=s.time){
    delete p.subclassDecoyLink;finishDecoy(s,p,d,r,api);
  }
 }
}

// A Tandem Strike is a real allied NPC melee windup joined by the bound
// body on the opposite side. A miss/guard cannot pretend both hits landed.
export function prepareTandemCast(ctx,api){
 const {s,p,plan}=ctx,ops=plan.ops.filter(o=>o.op==='tandemAction');
 if(!ops.length)return null;
 if(p.subclassTandem?.until>s.time||p.subclassPuppetMove?.until>s.time)return {error:'Finish the active puppet action first.'};
 const d=pickBody(s,p,ctx,api);
 if(!d)return {error:'A nearby eligible corpse or reanimated puppet is required.'};
 const at=ctx.cast?.aim??p;
 const enemies=api.near(s,d.x,d.y,3).filter(n=>live(n)&&api.hostile(s,p,n)&&api.sameSpace(s,d,n)&&gap(p,n)<=plan.range&&api.visible(s,p,n))
  .sort((a,b)=>gap(a,at)-gap(b,at));
 for(const foe of enemies){
  const companions=api.near(s,foe.x,foe.y,3).filter(n=>n!==p&&live(n)&&api.canTandem(s,p,n,foe));
  for(const ally of companions.sort((a,b)=>gap(a,foe)-gap(b,foe))){
   const len=gap(ally,foe);if(len<.15)continue;
   const dest={...point(d),x:foe.x+(foe.x-ally.x)/len*.52,y:foe.y+(foe.y-ally.y)/len*.52};
   if(gap(d,dest)>2||!clearRoute(s,d,dest,api))continue;
   return {body:d,foe,ally,dest,modes:new Set(ops.map(o=>o.mode))};
  }
 }
 return {error:'Place a living party swordsman and a bound body on reachable sides of a hostile.'};
}
export function beginTandemCast(s,p,q,api,roll){
 if(!q||q.error||!eligible(s,p,q.body,api)||!api.canTandem(s,p,q.ally,q.foe))return false;
 const {body:d,foe,ally,dest,modes}=q;
 if(!coreLinkThread(p,d,s.time+30*(api.wallRate??.3),s.time,d.golemId?'puppet':'corpse'))return false;
 if(!coreLinkThread(p,ally,s.time+6*(api.wallRate??.3),s.time,'ally'))return false;
 if(!api.startTandem(s,ally,foe)){coreUnlinkThread(p,ally,'ally');return false;}
 const at=ally.combat?.impact??s.time+.3,until=Math.min(s.time+1.3,at+.45);
 p.subclassTandem={body:ref(d),ally:{id:ally.id,life:api.life(ally)},foe:{id:foe.id,life:api.life(foe)},dest,contactAt:at,last:s.time,until,
  base:roll(1,4),bonus:modes.has('bonus')?roll(1,8):0,heal:modes.has('heal')?roll(1,6):0,pin:modes.has('pin')};
 s.subclassTandemUntil=Math.max(s.subclassTandemUntil??0,until);
 if(d.golemId){d.command='hold';d.subclassPuppetMovingUntil=until;}
 api.cue(s,p,d,'bind',foe);return true;
}
function tandemActors(s,p,r,api){
 const d=resolve(s,r.body.id,api),ally=api.actor(s,r.ally.id),foe=api.actor(s,r.foe.id);
 return match(r.body,d)&&linked(s,p,d,api)&&live(ally)&&r.ally.life===api.life(ally)&&api.consent?.(s,p,ally)===true&&coreHasLink(p,'threads',ally,s.time)&&live(foe)&&r.foe.life===api.life(foe)&&api.hostile(s,p,foe)&&api.sameSpace(s,d,foe)&&api.sameSpace(s,ally,foe)?{d,ally,foe}:null;
}
function clearTandem(p,d,ally){
 if(ally)coreUnlinkThread(p,ally,'ally');
 delete p.subclassTandem;
 if(d?.golemId){delete d.subclassPuppetMovingUntil;d.anchor=point(d);}
}
function strikeTandem(s,p,r,a,api){
 const {d,ally,foe}=a,contact=gap(d,foe)<=.78&&!api.cover(s,d,foe),
  paired=contact&&Number.isFinite(r.allyHitAt)&&Math.abs(s.time-r.allyHitAt)<.31;
 clearTandem(p,d,ally);
 if(!contact)return false;
 const dealt=api.damage(s,p,d,foe,r.base+(paired?r.bonus:0),'slashing',true);
 if(dealt>0){
  const x=ally.x-foe.x,y=ally.y-foe.y,u=d.x-foe.x,v=d.y-foe.y,
   between=Math.hypot(x,y)>.1&&Math.hypot(u,v)>.1&&(x*u+y*v)/(Math.hypot(x,y)*Math.hypot(u,v))<-.35;
  if(paired&&r.pin&&between&&live(foe))api.pin(s,p,foe);
  if(paired&&r.heal)api.heal(s,p,r.heal);
  api.cue(s,p,d,'lunge',foe);
 }
 return dealt>0;
}
export function tandemOnHit(s,ally,foe,api){
 if(!(s.subclassTandemUntil>s.time))return;
 for(const p of Object.values(s.players??{})){
  const r=p.subclassTandem;
  if(!r||r.until<=s.time||r.ally.id!==ally.id||r.ally.life!==api.life(ally)||r.foe.id!==foe.id||r.foe.life!==api.life(foe)||Number.isFinite(r.allyHitAt))continue;
  const a=tandemActors(s,p,r,api);if(!a){clearTandem(p,resolve(s,r.body.id,api),api.actor(s,r.ally.id));continue;}
  r.allyHitAt=s.time;
  if(gap(a.d,a.foe)<=.78&&!api.cover(s,a.d,a.foe))strikeTandem(s,p,r,a,api);
 }
}
export function stepTandems(s,api){
 if(s.subclassTandemUntil==null)return;
 for(const p of Object.values(s.players??{})){
  const r=p.subclassTandem;if(!r)continue;
  const a=tandemActors(s,p,r,api);
  if(!live(p)||!a||r.until<=s.time){clearTandem(p,resolve(s,r.body.id,api),api.actor(s,r.ally.id));continue;}
  const {d}=a,dist=Math.min(gap(d,r.dest),Math.max(0,s.time-r.last)*14);
  r.last=s.time;
  if(dist>.01){const next=resolveGoal(d,r.dest,dist);if(!next||!drag(s,d,next,api)){clearTandem(p,d,a.ally);continue;}}
  // A genuine companion contact may trigger the synchronized hit now. If
  // the companion misses, the physical puppet still performs its own hit.
  if(Number.isFinite(r.allyHitAt)&&gap(d,r.dest)<.05||s.time>=r.contactAt+.27)strikeTandem(s,p,r,a,api);
 }
 if(!Object.values(s.players??{}).some(p=>p.subclassTandem))delete s.subclassTandemUntil;
}

export function prepareGrandPuppetry(s,p,v,api){
 const bodies=[...Object.values(s.drops??{}),...Object.values(s.elementalGolems??{})].filter(d=>eligible(s,p,d,api)&&gap(p,d)<=6&&!api.cover(s,p,d));
 return bodies.map(d=>({d,to:{...point(d),x:d.x+v.x*6,y:d.y+v.y*6}})).filter(r=>clearRoute(s,r.d,r.to,api)).slice(0,24);
}
export function beginGrandPuppetry(s,p,rows,api){
 for(const r of rows){if(!eligible(s,p,r.d,api)||!clearRoute(s,r.d,r.to,api))continue;drag(s,r.d,r.to,api);if(r.d.golemId){r.d.command='hold';r.d.anchor=point(r.d);}api.cue(s,p,r.d,'bind');}
}
