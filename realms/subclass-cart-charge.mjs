// Real hitched handcart pushed forward along its existing physical handle.
// Authority owns the finite travel and hit ledger; no client coordinates
// are accepted as proof that a wheel or enemy was contacted.
import {hash,groundHeight} from './world.mjs';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=p=>p&&p.hp>0&&!p.dead&&!p.ghost&&!p.offline&&!p.rescue;
const casts=new WeakSet();
const cart=(s,p)=>{const c=s.bodyCarts?.[p?.bodyCart];return c&&p?.role!=null&&c.driverRole===p.role?c:null;};
const pose=(p,c)=>({x:p.bodyCartX??c.x,y:p.bodyCartY??c.y,inside:null,houseHeight:0});
const roll=(s,n,d)=>{let q=0;for(let i=0;i<n;i++)q+=1+Math.floor(hash(s.seed??0,(s.subclassCartSerial=(s.subclassCartSerial??0)+1),Math.floor(s.time*100)+i,9181)*d);return q;};
export function canCartCharge(ctx,o){
 if(casts.has(ctx.plan))return true;
 const {s,p,api}=ctx,c=cart(s,p),ops=ctx.plan.ops.filter(q=>q.action==='cartCharge');
 if(!live(p)||!c||p.inside||p.livestockMount||p.chassisRide||c.subclassLockedUntil>s.time||!api.cartChargeAllowed?.(s,p,c))return false;
 if(ops.some(q=>q.family==='load')&&!(api.cartSlamWeight?.(s,p,c)>0))return false;
 if(ops.some(q=>q.family==='rim'&&q.upgrade==='oil')&&(!api.canPayTrap?.(p,{classBladeOil:1})||!(api.rimOilSite?.(s,p))||Object.keys(s.subclassOilSlicks??{}).length>=24))return false;
 if(!ops.some(q=>!['terrain','armor','cover'].includes(q.upgrade)))return true;
 const at=pose(p,c),d=gap(p,at);
 if(d<.6||d>1.8||s.subclassCartCharges?.[p.id])return false;
 const vx=(at.x-p.x)/d,vy=(at.y-p.y)/d;
 return (ctx.v?.x??vx)*vx+(ctx.v?.y??vy)*vy>=.55&&api.cartPushFits(s,p,c,vx*.12,vy*.12);
}
export function applyCartCharge(ctx,o){
 if(casts.has(ctx.plan))return true;if(!canCartCharge(ctx,o))return false;
 const {s,p,api}=ctx,c=cart(s,p),ops=ctx.plan.ops.filter(q=>q.action==='cartCharge'),has=k=>ops.some(q=>q.upgrade===k),jug=ops.some(q=>q.family==='juggernaut'),tail=ops.some(q=>q.family==='tailgate'),rim=ops.some(q=>q.family==='rim');
 if(rim&&has('oil')&&!api.payTrap?.(p,{classBladeOil:1}))return false;
 if(has('terrain'))c.subclassRutUntil=s.time+6*(api.wallRate??.3);
 if(has('armor'))c.subclassTailgateArmorUntil=s.time+6*(api.wallRate??.3);
 if(has('cover')){c.subclassTailgateCoverUntil=s.time+6*(api.wallRate??.3);s.subclassCartCoverUntil=Math.max(s.subclassCartCoverUntil??0,c.subclassTailgateCoverUntil);}
 if(ops.some(q=>!['terrain','armor','cover'].includes(q.upgrade))){
  const at=pose(p,c),d=gap(p,at);
  (s.subclassCartCharges??={})[p.id]={ownerId:p.id,ownerLife:api.ownerLife(p),role:p.role,cartId:c.id,vx:(at.x-p.x)/d,vy:(at.y-p.y)/d,
   left:rim&&has('overrun')?3:jug||tail&&has('mobile')?2:has('travel')?4:1.2,rimBleed:rim&&has('bleed'),rimFire:rim&&has('sparks'),rimOil:rim&&has('oil'),oilDistance:0,mobileCover:tail&&has('mobile'),contactDamage:!tail||has('damage'),speed:jug&&has('speed')?2:1,prone:has('prone'),heal:has('heal'),loadSlam:ops.some(q=>q.family==='load'),dice:has('damage')&&!ops.some(q=>q.family==='load')?[jug?3:tail?1:2,6]:[0,0],seen:[],until:s.time+8*(api.wallRate??.3)};
  p.goal=null;p.task=null;
 }
 casts.add(ctx.plan);return true;
}
export function cartChargeFor(s,p){return s.subclassCartCharges?.[p?.id]??null;}
export function stepCartCharges(s,dt,api){
 if(s.subclassWheelChocks)stepChockExpiry(s,api);
 if(s.subclassOilSlicks)stepOilExpiry(s,api);
 const rows=s.subclassCartCharges;if(!rows)return;
 for(const [id,r]of Object.entries(rows)){
  const p=s.players?.[r.role],c=p&&cart(s,p);
  if(!live(p)||api.ownerLife(p)!==r.ownerLife||!c||c.id!==r.cartId||r.until<=s.time||r.left<=.035||!api.cartChargeAllowed(s,p,c)){delete rows[id];continue;}
  const before=pose(p,c),old={x:p.x,y:p.y};
  api.cartPushStep(s,p,r,dt);
  const after=pose(p,c),run=gap(before,after);
  if(run<.001){delete rows[id];continue;}
  r.left-=run;
  if(r.rimOil){r.oilDistance+=run;if(r.oilDistance>=.45){r.oilDistance=0;layRimOil(s,p,old,api);}}
  if(s.subclassWheelChocks&&checkWheelChock(s,p,c,r,before,after,api)){delete rows[id];continue;}
  if(r.mobileCover){c.subclassTailgateCoverUntil=Math.max(c.subclassTailgateCoverUntil??0,s.time+1*(api.wallRate??.3));s.subclassCartCoverUntil=Math.max(s.subclassCartCoverUntil??0,c.subclassTailgateCoverUntil);}
  const dx=after.x-before.x,dy=after.y-before.y;
  for(const n of api.near(s,after.x,after.y,run+1.1)){
   if(!live(n)||r.seen.includes(n.id)||!api.golemRuntime.hostile(s,p,n)||!api.sameSpace(s,p,n))continue;
   const t=clamp(((n.x-before.x)*dx+(n.y-before.y)*dy)/(run*run),0,1);
   if(Math.hypot(n.x-before.x-t*dx,n.y-before.y-t*dy)>.65+(n.radius??.2)||api.golemRuntime.cover(s,after,n))continue;
   if(r.seen.length>=24)break;r.seen.push(n.id);
   if(!r.contactDamage)continue;
   const weight=r.loadSlam?api.cartSlamWeight(s,p,c):0;
   if(r.loadSlam&&!(weight>0))continue;
   const dealt=api.cartChargeDamage(s,p,n,3+roll(s,...r.dice)+(r.loadSlam?Math.min(24,Math.ceil(weight/5)):0));
   if(r.prone&&live(n))api.cartChargeProne(s,p,n);
   if(dealt>0&&r.rimBleed&&live(n))api.rimBleed?.(s,p,n);
   if(dealt>0&&r.rimFire&&live(n))api.rimFire?.(s,p,n,roll(s,1,6));
   if(r.heal&&dealt>0){const q=roll(s,1,8);api.golemRuntime.heal(s,p,p,q,{cap:q});}
   api.cue?.(s,{x:after.x,y:after.y,tx:n.x,ty:n.y,mode:'impact',radius:.55,color:'#c0a37c',lifetime:.3,name:'Cart ram'});
  }
  if(r.left<=.035)delete rows[id];
 }
 if(!Object.keys(rows).length)delete s.subclassCartCharges;
}

function liveCartPose(s,c){if(c.driverRole){const p=s.players?.[c.driverRole];return live(p)&&p.bodyCart===c.id?pose(p,c):null;}return c;}
export function cartCoverAt(s,x,y,z=null,except=null){
 if(!(s.subclassCartCoverUntil>s.time))return null;
 for(const c of Object.values(s.bodyCarts??{})){if(c.id===except||!(c.subclassTailgateCoverUntil>s.time))continue;const at=liveCartPose(s,c);
 if(at&&gap(at,{x,y})<=.57&&(z==null||z<=groundHeight(s,at.x,at.y)+.85))return c;}
 return null;
}
export function tailgateArmor(s,p,source){
 const c=cart(s,p);if(!c||!(c.subclassTailgateArmorUntil>s.time)||!source)return 0;
 const at=pose(p,c),dx=source.x-p.x,dy=source.y-p.y,l=dx*dx+dy*dy;
 if(l<.01)return 0;const t=((at.x-p.x)*dx+(at.y-p.y)*dy)/l;
 return t>0&&t<1&&Math.hypot(at.x-p.x-t*dx,at.y-p.y-t*dy)<=.57?3:0;
}

// A finite wooden wheel-chock reaction, paid before arming and consumed
// by exactly one actual approaching charge. No inference from a client's
// claimed speed/target or ordinary walking.
const chockCasts=new WeakSet();
function activeChargeNear(ctx,at){
 const {s,p,api}=ctx;
 return Object.values(s.subclassCartCharges??{}).some(r=>{
  const n=s.players?.[r.role],c=n&&cart(s,n),a=c&&pose(n,c);
  if(!a||!live(n)||!api.golemRuntime.hostile(s,p,n)||!api.sameSpace(s,p,n)||gap(a,at)>1.6||api.golemRuntime.cover(s,p,a))return false;
  const along=(at.x-a.x)*r.vx+(at.y-a.y)*r.vy;
  return along>=-.15&&along<=r.left+.2;
 });
}
export function canWheelChock(ctx,at){
 if(chockCasts.has(ctx.plan))return true;
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='wheelChock'||o.action==='cartLock'),react=ops.some(o=>o.mode==='reaction');
 return !p.inside&&api.terrainAllowed(s,p,at.x,at.y)&&!api.golemRuntime.cover(s,p,at)&&
  !s.subclassWheelChocks?.[p.id]&&api.canPayTrap?.(p,{wood:1})&&
  (react||activeChargeNear(ctx,at));
}
export function applyWheelChock(ctx,at){
 if(chockCasts.has(ctx.plan))return true;if(!canWheelChock(ctx,at))return false;
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='wheelChock'||o.action==='cartLock'),react=ops.some(o=>o.mode==='reaction');
 if(!api.payTrap(p,{wood:1}))return false;
 (s.subclassWheelChocks??={})[p.id]={ownerId:p.id,ownerLife:api.ownerLife(p),role:p.role,x:at.x,y:at.y,flag:p.flag??null,
  until:s.time+(react?6:1.5)*(api.wallRate??.3),lock:ops.some(o=>o.action==='cartLock'),reaction:react,trip:ops.some(o=>o.mode==='trip')};
 chockCasts.add(ctx.plan);return true;
}
function releaseChock(s,r,api,at){
 const id='wheel-chock-debris-'+(s.subclassWheelChockSerial=(s.subclassWheelChockSerial??0)+1);
 (s.drops??={})[id]={id,x:at.x,y:at.y,flag:r.flag,ownerRole:r.role,ownerPerson:r.ownerLife,pack:{wood:1}};
}
function stepChockExpiry(s,api){
 for(const [id,r]of Object.entries(s.subclassWheelChocks??{})){
  const p=s.players?.[r.role];
  if(live(p)&&api.ownerLife(p)===r.ownerLife&&r.until>s.time)continue;
  delete s.subclassWheelChocks[id];releaseChock(s,r,api,r);
 }
}
function checkWheelChock(s,driver,c,charge,before,after,api){
 const dx=after.x-before.x,dy=after.y-before.y,len=dx*dx+dy*dy;
 if(len<1e-8)return false;
 for(const [id,r]of Object.entries(s.subclassWheelChocks??{})){
  const p=s.players?.[r.role];if(!live(p)||api.ownerLife(p)!==r.ownerLife||r.until<=s.time||!api.golemRuntime.hostile(s,p,driver)||!api.sameSpace(s,p,driver)||gap(p,r)>3)continue;
  const t=clamp(((r.x-before.x)*dx+(r.y-before.y)*dy)/len,0,1);
  if(Math.hypot(r.x-before.x-t*dx,r.y-before.y-t*dy)>.52||api.golemRuntime.cover(s,p,r))continue;
  delete s.subclassWheelChocks[id];releaseChock(s,r,api,r);
  const save=roll(s,1,20)+Math.min(10,Math.max(0,Math.floor(((driver.stats?.strength??1)-10)/2)));
  const lock=(r.lock||r.reaction)&&save<(r.lock?18:10),stopped=r.trip||lock;
  if(stopped){
   if(lock)c.subclassLockedUntil=s.time+(r.lock?6:3)*(api.wallRate??.3);
   if(r.trip){api.cartChargeDamage(s,p,driver,roll(s,1,6));if(live(driver))api.cartChargeProne(s,p,driver);}
   api.cue?.(s,{x:r.x,y:r.y,tx:driver.x,ty:driver.y,mode:'impact',radius:.55,color:'#9d7042',lifetime:.5,name:'Wheel chock contact'});
  }else api.cue?.(s,{x:r.x,y:r.y,mode:'impact',radius:.32,color:'#9d7042',lifetime:.3,name:'Chock knocked aside'});
  if(stopped)return true;
 }
 return false;
}

// Paid fictional oil is left only along the cart driver's actual travelled
// rear path. A real hostile foot must enter it; standing nearby never trips.
function layRimOil(s,p,at,api){
 if(!api.rimOilSite?.(s,{...p,...at})||Object.keys(s.subclassOilSlicks??{}).length>=24)return false;
 const rows=s.subclassOilSlicks??={};
 if(Object.values(rows).some(t=>t.ownerId===p.id&&gap(t,at)<.35))return false;
 const id='oil-slick-'+(s.subclassOilSerial=(s.subclassOilSerial??0)+1);
 rows[id]={id,kind:'oilSlick',x:at.x,y:at.y,radius:.36,until:s.time+6*(api.wallRate??.3),ownerId:p.id,ownerLife:api.ownerLife(p),seen:[]};
 return true;
}
function stepOilExpiry(s,api){for(const [id,t]of Object.entries(s.subclassOilSlicks??{})){const p=api.actor(s,t.ownerId);if(t.until<=s.time||!live(p)||api.ownerLife(p)!==t.ownerLife)delete s.subclassOilSlicks[id];}if(!Object.keys(s.subclassOilSlicks??{}).length)delete s.subclassOilSlicks;}
export function rimOilMotion(s,n,x,y,api){
 if(!s.subclassOilSlicks||!live(n)||!api.rimOilWalker?.(s,n))return;
 const dx=n.x-x,dy=n.y-y,len=dx*dx+dy*dy;if(len<1e-6||len>.95*.95)return;
 for(const t of Object.values(s.subclassOilSlicks)){
  const owner=api.actor(s,t.ownerId),life=api.ownerLife(n);
  if(t.until<=s.time||!live(owner)||api.ownerLife(owner)!==t.ownerLife||t.seen.includes(life)||!api.golemRuntime.hostile(s,owner,n)||!api.sameSpace(s,t,n))continue;
  const q=clamp(((t.x-x)*dx+(t.y-y)*dy)/len,0,1);
  if(Math.hypot(x+q*dx-t.x,y+q*dy-t.y)>t.radius)continue;
  if(t.seen.length>=16)continue;t.seen.push(life);api.rimSlip?.(s,owner,n);
  api.cue?.(s,{x:n.x,y:n.y,mode:'impact',radius:.35,color:'#a9a17b',lifetime:.3,name:'Oil slick slip'});
 }
}
export function rimOilView(s,p,api){return Object.values(s.subclassOilSlicks??{}).filter(t=>t.until>s.time&&api.sameSpace(s,p,t)&&gap(p,t)<=26&&api.rimOilVisible?.(s,p,t)).map(({id,kind,x,y,radius,until})=>({id,kind,x,y,radius,until}));}
