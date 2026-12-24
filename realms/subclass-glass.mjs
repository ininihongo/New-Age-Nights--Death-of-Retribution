// Glassblower constructs consume a real carried glass resource, are normal
// damageable owned actors, and can shatter only once.
import {canSummonSubclassMinion,summonSubclassMinion,handleElementalGolemDeath,elementalGolemOwner} from './elemental-golems.mjs';
import {groundHeight,sameRealmLand,hash} from './world.mjs';
import {applyElementalStatus,releaseElementalEffect} from './elemental-effects.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const glassBank=s=>Object.values(s.elementalGolems??{}).filter(g=>g.glassObstacle&&g.hp>0&&!g.dead);
export function subclassGlassContact(s,x,y,z=null,except=null){
 if(!(s.subclassGlassCount>0))return null;
 for(const g of glassBank(s)){
  if(g.id===except||g===except||g.inside||Math.hypot(g.x-x,g.y-y)>(g.radius??.42))continue;
  if(z!=null&&z>groundHeight(s,g.x,g.y)+(g.glassHeight??1))continue;
  return g;
 }
 return null;
}
function ownGlass(ctx,at,o){
 const {s,p,api}=ctx,r=clamp(o.radius??1.5,.4,7),reach=Math.min(26,ctx.plan.range??2.5);
 return glassBank(s).filter(g=>elementalGolemOwner(s,g)===p&&api.sameSpace(s,p,g)&&gap(p,g)<=reach&&gap(g,at)<=r)
  .sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id));
}
function spot(ctx,at){
 return [at,...Array.from({length:8},(_,i)=>({x:at.x+.6*Math.cos(i*Math.PI/4),y:at.y+.6*Math.sin(i*Math.PI/4)}))]
 .find(q=>canSummonSubclassMinion(ctx.s,ctx.p,'glass-spire',q,ctx.api.golemRuntime));
}
const merged=(ctx,at)=>glassBank(ctx.s).find(g=>g.born===ctx.s.time&&g.ownerId===ctx.p.id&&g.ownerLife===ctx.api.ownerLife(ctx.p)&&gap(g,at)<.8);
const derived=o=>({height:clamp(o.height??1,1,3),attack:o.attack===true});
const roll=(s,o)=>{
 if(!o.dice)return o.amount??0;const [n,d]=o.dice;
 let q=0;for(let i=0;i<Math.min(12,n);i++)q+=1+Math.floor(hash(s.seed??0,(s.subclassGlassHitSerial=(s.subclassGlassHitSerial??0)+1),Math.floor(s.time*100)+i,28271)*Math.max(1,Math.min(100,d)));return q;
};
function ownShards(ctx,at,o){
 const {s,p,api}=ctx,r=clamp(o.radius??1.5,.4,7),reach=Math.min(26,ctx.plan.range??2.5);
 return Object.values(s.drops??{}).filter(d=>d.glassShard?.ownerId===p.id&&d.glassShard.ownerLife===api.ownerLife(p)&&
  Number.isSafeInteger(d.pack?.glass)&&d.pack.glass>0&&d.pack.glass<=d.glassShard.cost&&api.sameSpace(s,p,d)&&gap(p,d)<=reach&&gap(d,at)<=r&&
  !api.golemRuntime.cover(s,p,d))
  .sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id));
}
const planHas=(ctx,action)=>ctx.plan.ops?.some(q=>q.op==='world'&&q.action===action);
function canReshape(ctx,at,o){const d=ownShards(ctx,at,o).find(d=>d.glassShard.kind!=='chandelier'&&d.pack.glass===d.glassShard.cost);return !!d&&!!spot(ctx,d);}
const chandelierCast=new WeakSet();
function chandelierOps(ctx,o){return ctx.plan.ops?.filter(q=>q.action==='glassChandelier')??[o];}
function canChandelier(ctx,at,o){
 const {s,p,api}=ctx,ops=chandelierOps(ctx,o),height=Math.max(1.2,...ops.map(q=>q.height??1.2));
 if(chandelierCast.has(ctx.plan))return true;
 // A full 30ft drop requires genuine open air overhead. Ordinary indoor
 // rooms have a low ceiling, therefore only the smaller base drop fits.
 return (!at.inside||height<=1.3)&&api.sameSpace(s,p,at)&&!api.golemRuntime.cover(s,p,at)&&
  sameRealmLand(s,p,at)&&Object.keys(s.subclassGlassDrops??{}).length<12&&api.canPayTrap?.(p,{glass:2})===true;
}
function createChandelier(ctx,at,o){
 if(chandelierCast.has(ctx.plan))return true;
 const {s,p,api}=ctx,ops=chandelierOps(ctx,o);
 if(!canChandelier(ctx,at,o)||!api.payTrap(p,{glass:2}))return false;
 chandelierCast.add(ctx.plan);const height=clamp(Math.max(1.2,...ops.map(q=>q.height??1.2)),1.2,6),id='glass-drop-'+(s.subclassGlassDropSerial=(s.subclassGlassDropSerial??0)+1);
 (s.subclassGlassDrops??={})[id]={id,x:at.x,y:at.y,inside:at.inside??null,houseHeight:at.houseHeight??0,
  ownerId:p.id,ownerRole:p.role,ownerLife:api.ownerLife(p),ownerFlag:p.flag??null,lift:height,vz:0,paid:2,
  root:ops.some(q=>q.restrain),damage:4+ops.filter(q=>q.damage).reduce((n,q)=>n+roll(s,q),0),shrapnel:ops.some(q=>q.damage),
  ward:ops.some(q=>q.ward),radius:clamp(Math.max(2,...ops.map(q=>q.radius??2)),.7,7)};
 return true;
}
export function subclassGlassDropView(s,p,api){
 return Object.values(s.subclassGlassDrops??{}).filter(d=>api.sameSpace(s,p,d)&&gap(p,d)<=26&&!api.golemRuntime.cover(s,p,d))
  .map(({id,x,y,lift,inside,houseHeight,radius})=>({id,x,y,lift,inside,houseHeight,radius}));
}
export function stepSubclassGlassDrops(s,api,dt){
 const bank=s.subclassGlassDrops;if(!bank||!(dt>0))return;
 for(const [id,d]of Object.entries(bank)){
  d.vz-=9.81*dt;d.lift=Math.max(0,d.lift+d.vz*dt);
  if(d.lift>0)continue;
  delete bank[id];
  const owner=api.actor(s,d.ownerId),aliveOwner=owner&&api.ownerLife(owner)===d.ownerLife;
  const origin={x:d.x,y:d.y,inside:d.inside,houseHeight:d.houseHeight};
  if(aliveOwner){
   for(const a of api.near(s,d.x,d.y,d.radius)){
    if(a===owner||a.hp<=0||!api.sameSpace(s,origin,a)||!api.golemRuntime.hostile(s,owner,a)||api.golemRuntime.cover(s,origin,a))continue;
    const g=gap(a,d);
    if(g<=(d.shrapnel?d.radius:.7))api.golemRuntime.damage(s,owner,a,d.damage,{id:'glass-chandelier',name:'Falling glass chandelier',damageType:'shrapnel'},origin);
    if(d.root&&g<=1.1&&a.hp>0)applyElementalStatus(s,a,{id:'root',duration:6,magnitude:1},owner,api.golemRuntime);
   }
   if(d.ward)releaseElementalEffect(s,{sourceId:owner.id,actor:owner,origin,dir:{x:1,y:0},power:1,fundedSeconds:0},
    {kind:'spell',name:'Prismatic ward',recipe:'W',elements:['W'],profile:{color:'#c5d7fa',weights:{}},effect:{phases:[{mode:'field',trigger:'release',anchor:'caster',radius:d.radius,duration:6,interval:1,allyStatus:[{id:'shield',duration:1.5,magnitude:4}]}]}},
    {...api.golemRuntime,prepareMaterials:()=>null,materials:()=>false});
  }
  // Return the exact material once even if the caster died mid-fall.
  const shard='glass-shard-'+(s.glassShardSerial=(s.glassShardSerial??0)+1);
  (s.drops??={})[shard]={id:shard,...origin,flag:d.ownerFlag,ownerRole:d.ownerRole,ownerPerson:d.ownerLife,pack:{glass:d.paid},
   glassShard:{kind:'chandelier',ownerId:d.ownerId,ownerLife:d.ownerLife,cost:d.paid}};
  api.cue?.(s,{...origin,mode:'impact',color:'#c8ecf9',name:'Chandelier shatters',radius:d.radius,lifetime:.8});
 }
}
const processed=new WeakSet();
export function canApplySubclassGlass(ctx,o,at){
 const {s,p,api}=ctx;
 if(o.action==='glassChandelier')return canChandelier(ctx,at,o);
 if(o.action==='glassSpire')return !!api.golemRuntime&&(!!merged(ctx,at)||!!spot(ctx,at)&&api.canPayTrap?.(p,{glass:1})===true);
 if(o.action==='glassSpireShatter')return !!ctx.plan.ops?.some(q=>q.op==='world'&&q.action==='glassSpire')||ownGlass(ctx,at,o).length>0;
 if(o.action==='glassShatter')return processed.has(ctx.plan)||ownGlass(ctx,at,o).length>0;
 if(o.action==='glassFortify')return ownGlass(ctx,at,o).some(g=>!g.glassSpareHit)||!!planHas(ctx,'glassReshape')&&canReshape(ctx,at,o);
 if(o.action==='glassAmplify')return ownGlass(ctx,at,o).some(g=>!(g.glassShatterRadiusBonus>0))||!!planHas(ctx,'glassReshape')&&canReshape(ctx,at,o);
 if(o.action==='glassReshape')return canReshape(ctx,at,o)&&(!planHas(ctx,'glassRecycle')||ownShards(ctx,at,o).length>=2);
 if(o.action==='glassRecycle')return ownShards(ctx,at,o).length>=(planHas(ctx,'glassReshape')?2:1);
 return false;
}
function shatter(ctx,at,o){
 if(processed.has(ctx.plan))return true;
 const {s,p,api}=ctx,ops=ctx.plan.ops?.filter(q=>q.op==='world'&&q.action==='glassShatter')??[o],rows=ownGlass(ctx,at,o);
 if(!rows.length)return false;
 processed.add(ctx.plan);
 for(const g of rows){
  // Copy before release so one shattering actor cannot be harvested twice.
  const origin={x:g.x,y:g.y,inside:g.inside??null,houseHeight:g.houseHeight??0};
  g.hp=0;handleElementalGolemDeath(s,g,api.golemRuntime);
  const radius=clamp(Math.max(...ops.map(q=>q.shatterRadius??2))+(g.glassShatterRadiusBonus??0),.5,7),damage=ops.filter(q=>q.damage).reduce((n,q)=>n+roll(s,q),0);
  for(const a of api.near(s,origin.x,origin.y,radius)){
   if(a===p||a.hp<=0||gap(a,origin)>radius||!api.sameSpace(s,origin,a)||!api.golemRuntime.hostile(s,p,a)||api.golemRuntime.cover(s,origin,a))continue;
   if(damage)api.golemRuntime.damage(s,p,a,damage,{id:'glassShatter',name:'Glass shrapnel',damageType:'shrapnel'},origin);
   for(const q of ops){
    const until=s.time+(q.duration??6)*(api.wallRate??1);
    if(Number.isFinite(q.moveFlat)&&q.moveFlat<0){const bag=a.subclassBuffs??={},prior=bag.moveFlat;if(!prior||prior.until<=s.time||Math.abs(q.moveFlat)>=Math.abs(prior.amount))bag.moveFlat={amount:q.moveFlat,until};else prior.until=Math.max(prior.until,until);}
    for(const status of q.status??[]){
     if(status.id==='blind')a.subclassBlindUntil=Math.max(a.subclassBlindUntil??0,s.time+(status.duration??6)*(api.wallRate??1));
     else applyElementalStatus(s,a,status,p,api.golemRuntime);
    }
   }
  }
  const heal=ops.filter(q=>q.heal).reduce((n,q)=>n+roll(s,q),0);
  if(heal>0)api.golemRuntime.heal(s,p,p,heal);
  api.cue?.(s,{...origin,mode:'impact',color:'#bde9f8',name:'Glass shatter',radius,lifetime:.7});
 }
 return true;
}
export function applySubclassGlass(ctx,o,at){
 if(o.action!=='glassRecycle'&&!canApplySubclassGlass(ctx,o,at))return false;
 const {s,p,api}=ctx;
 if(o.action==='glassChandelier')return createChandelier(ctx,at,o);
 if(o.action==='glassSpire'){
  const existing=merged(ctx,at),opts=derived(o);
  if(existing){existing.glassHeight=Math.max(existing.glassHeight,opts.height);existing.glassAttack=existing.glassAttack||opts.attack;return true;}
  const where=spot(ctx,at);
  if(!where||!api.payTrap(p,{glass:1}))return false;
  const g=summonSubclassMinion(s,p,'glass-spire',where,api.golemRuntime,null,{...opts,glassCost:1});
  return !!g;
 }
 if(o.action==='glassSpireShatter'){
  const creating=ctx.plan.ops?.some(q=>q.op==='world'&&q.action==='glassSpire');
  const g=creating?merged(ctx,at):ownGlass(ctx,at,o)[0];if(!g)return false;
  g.glassShatterOnDeath=true;
  if(!creating){g.hp=0;handleElementalGolemDeath(s,g,api.golemRuntime);}
  return true;
 }
 if(o.action==='glassShatter')return shatter(ctx,at,o);
 if(o.action==='glassReshape'){
  const d=ownShards(ctx,at,o).find(d=>d.glassShard.kind!=='chandelier'&&d.pack.glass===d.glassShard.cost),where=d&&spot(ctx,d);if(!d||!where)return false;
  const design=d.glassShard,g=summonSubclassMinion(s,p,'glass-spire',where,api.golemRuntime,null,{height:design.height,attack:design.attack,glassCost:d.pack.glass});
  if(!g)return false;
  g.glassShatterOnDeath=design.onDeath;
  g.glassShatterRadiusBonus=planHas(ctx,'glassAmplify')?2:design.bonus??0;
  if(planHas(ctx,'glassFortify'))g.glassSpareHit=true;
  delete s.drops[d.id];return true;
 }
 if(o.action==='glassRecycle'){
  const d=ownShards(ctx,at,o)[0];if(!d)return false;
  const amount=d.pack.glass*Math.max(1,o.amount??4);delete s.drops[d.id];
  return applyElementalStatus(s,p,{id:'shield',duration:o.duration??6,magnitude:amount},p,api.golemRuntime);
 }
 if(o.action==='glassAmplify'){const rows=ownGlass(ctx,at,o).filter(g=>!(g.glassShatterRadiusBonus>0));for(const g of rows)g.glassShatterRadiusBonus=2;return rows.length>0||!!planHas(ctx,'glassReshape');}
 if(o.action==='glassFortify'){const rows=ownGlass(ctx,at,o).filter(g=>!g.glassSpareHit);for(const g of rows)g.glassSpareHit=true;return rows.length>0||!!planHas(ctx,'glassReshape');}
 return false;
}
