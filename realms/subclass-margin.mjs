import {sameRealmLand} from './world.mjs';
// A margin is a short-lived actual phase of the same living actor. No new
// actor/corpse is constructed and no inventory is copied to another body.
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.rescue&&!n.offline;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),done=new WeakSet();
const pos=n=>({x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0,excavationZ:n.excavationZ});
const owner=(s,r,api)=>{const n=api.actor(s,r.owner);return live(n)&&api.ownerLife(n)===r.life?n:null;};
export function marginPhased(s,n){return !!n?.subclassMarginPocket&&s.subclassMarginPockets?.[n.subclassMarginPocket]?.target===n.id;}
function getStorage(s,p,api){const r=s.subclassMarginStorage?.[p.id];return r&&api.ownerLife(p)===r.life?r:null;}
function plan(ctx,at){const {s,p,api,plan}=ctx,has=m=>plan.ops.some(o=>o.action==='marginNote'&&o.mode===m),hold=has('hold'),burn=has('burn'),reaction=has('react'),store=has('store');
 let target=null;if(hold||burn){
  if(Object.keys(s.subclassMarginPockets??{}).length>=24||Object.values(s.subclassMarginPockets??{}).some(r=>r.owner===p.id))return null;
  target=api.near(s,at.x,at.y,1.1).filter(n=>n!==p&&live(n)&&!n.role&&!n.golemId&&gap(n,at)<=1.05&&gap(p,n)<=(ctx.plan.range??2.5)+.3&&api.marginTarget(s,p,n)&&!marginPhased(s,n)).sort((a,b)=>gap(a,at)-gap(b,at))[0];
  if(!target)return null;
 }
 if(reaction&&p.subclassMarginReaction?.until>s.time)return null;
 if(store&&getStorage(s,p,api))return null;
 return {target,hold,burn,reaction,store};
}
export function canApplyMargin(ctx,at){return done.has(ctx.plan)||!!plan(ctx,at);}
export function applyMargin(ctx,at){
 if(done.has(ctx.plan))return true;const r=plan(ctx,at);if(!r)return false;const {s,p,api}=ctx;
 if(r.target){const n=r.target,id='margin-'+(s.subclassMarginSerial=(s.subclassMarginSerial??0)+1),duration=r.hold?6:.35;
  (s.subclassMarginPockets??={})[id]={id,owner:p.id,life:api.ownerLife(p),target:n.id,targetLife:api.ownerLife(n),at:pos(n),fallback:api.marginFallback(s,n),burn:r.burn,until:s.time+duration*(api.wallRate??.3)};
  n.subclassMarginPocket=id;n.subclassMarginUntil=s.subclassMarginPockets[id].until;api.marginHold(s,n);
 }
 if(r.reaction)p.subclassMarginReaction={life:api.ownerLife(p),until:s.time+6*(api.wallRate??.3)};
 if(r.store)(s.subclassMarginStorage??={})[p.id]={owner:p.id,life:api.ownerLife(p),role:p.role,until:s.time+30*(api.wallRate??.3),at:pos(p),cargo:null};
 done.add(ctx.plan);return true;
}
export function marginReaction(s,n,attacker,w,incoming,api){
 const r=n?.subclassMarginReaction;if(!r||r.life!==api.ownerLife(n)||r.until<=s.time||!live(n)||!live(attacker)||!api.marginReactionEligible(s,n,attacker))return false;
 if(!api.marginDodge(s,n,attacker,w,incoming))return false;delete n.subclassMarginReaction;return true;
}
export function marginStorageView(s,p,api){
 const r=getStorage(s,p,api);if(!r||r.until<=s.time)return null;
 return {until:r.until,item:r.cargo?Object.keys(r.cargo.pack??{})[0]??null:null,choices:r.cargo?[]:api.marginItemChoices(s,p)};
}
export function marginStoreItem(s,p,item,api){
 const r=getStorage(s,p,api);if(!r||r.until<=s.time||r.cargo||!live(p)||typeof item!=='string')return false;
 const cargo=api.marginTakeItem(s,p,item);if(!cargo)return false;r.cargo=cargo;r.at=pos(p);return true;
}
export function marginRetrieve(s,p,api){
 const r=getStorage(s,p,api);if(!r||!r.cargo||!live(p)||!api.marginReturnItem(s,p,r.cargo))return false;
 delete s.subclassMarginStorage[p.id];return true;
}
export function marginView(s,p,api){return Object.values(s.subclassMarginPockets??{}).filter(r=>api.sameSpace(s,p,r.at)&&sameRealmLand(s,p,r.at)&&gap(p,r.at)<=26).map(r=>({id:r.id,kind:'marginPocket',...r.at,radius:.48,until:r.until}));}
function release(s,r,api){
 const n=api.actor(s,r.target),p=owner(s,r,api);delete s.subclassMarginPockets[r.id];
 if(!n||api.ownerLife(n)!==r.targetLife)return;
 delete n.subclassMarginPocket;delete n.subclassMarginUntil;
 if(!live(n))return;
 api.marginRelease(s,n,r);
 if(r.burn&&p&&api.golemRuntime.hostile(s,p,n))api.marginBurn(s,p,n);
 api.cue(s,{...pos(n),mode:'impact',radius:.48,color:r.burn?'#dca260':'#b5a0d9',lifetime:.45,name:'Margin opened'});
}
export function stepMargin(s,api){
 if(s.subclassMarginPockets){for(const r of Object.values(s.subclassMarginPockets))if(r.until<=s.time||!owner(s,r,api))release(s,r,api);if(!Object.keys(s.subclassMarginPockets).length)delete s.subclassMarginPockets;}
 if(s.subclassMarginStorage){
  for(const [id,r]of Object.entries(s.subclassMarginStorage)){
   const p=owner(s,r,api);if(p&&r.until>s.time)continue;
   if(!r.cargo||p&&api.marginReturnItem(s,p,r.cargo)||api.marginDropItem(s,p,r))delete s.subclassMarginStorage[id];
  }if(!Object.keys(s.subclassMarginStorage).length)delete s.subclassMarginStorage;
 }
}
