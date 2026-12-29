import {manualFineEarthCount} from './world.mjs';
import {canApplyDeadZone,applyDeadZone} from './subclass-dead-zone.mjs';
import {canApplyFaultRoof,applyFaultRoof} from './subclass-shoring.mjs';
import {canApplyMargin,applyMargin} from './subclass-margin.mjs';
import {canApplyRedraw,applyRedraw} from './subclass-redraw.mjs';
import {canApplyCollapse,applyCollapse} from './subclass-collapse.mjs';
import {canApplyScale,applyScale} from './subclass-scale.mjs';
import {canApplyErase,applyErase} from './subclass-erase.mjs';
import {markSharpChasm} from './subclass-chasm-edge.mjs';
import {canApplyFold,applyFold} from './subclass-fold.mjs';
import {canApplySlope,applySlope} from './subclass-slope.mjs';
import {canApplySurge,applySurge,canApplyLanternBeacon,applyLanternBeacon} from './subclass-surge-beacon.mjs';
import {canApplyAxle,applyAxle} from './subclass-axle.mjs';
import {canApplyCatapult,applyCatapult} from './subclass-catapult.mjs';
import {canApplyGutter,applyGutter} from './subclass-gutter.mjs';
// Authoritative physical subclass actions. No client-supplied object identifiers
// or arbitrary state mutations: targets are resolved from the server's realm.
import {hexCentersInRadius,hexKey,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {sameRealmLand,hash,terrain,fineTerrainMaterial,subclassChasmAt} from './world.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';
import {drainFineWaterCells,pourFineWater,returnFineOceanWater,FINE_WATER_BUCKET} from './fine-water.mjs';
import {gearEquippedItem} from './gear.mjs';
import {canApplyLineZip,applyLineZip,canApplyEave,applyEave} from './subclass-rope.mjs';
import {canApplyUpdraft,applyUpdraft} from './subclass-updraft.mjs';
import {canApplyVertical,applyVertical} from './subclass-vertical.mjs';
import {canApplyPier,applyPier,canApplyMarshPole,applyMarshPole} from './subclass-piling.mjs';
import {canApplySpan,applySpan} from './subclass-span.mjs';
import {canApplyBurial,applyBurial,canUnearthCache,unearthCache} from './subclass-burial.mjs';
import {canApplyPillar,applyPillar} from './subclass-pillar.mjs';
import {canApplySubclassGlass,applySubclassGlass} from './subclass-glass.mjs';
import {releaseElementalEffect,elementalVeilJobs,dispelElementalVeils,ELEMENTAL_EFFECT_LIMITS} from './elemental-effects.mjs';
import {coreCreditSoul,coreSoulCapacity,coreSoulCharges,coreSpendSoul} from './subclass-cores.mjs';
import {canApplySubclassTrap,applySubclassTrap} from './subclass-traps.mjs';
import {canApplyTrail,applyTrail} from './subclass-trails.mjs';
import {canApplySubclassScout,applySubclassScout} from './subclass-scouting.mjs';
import {canHarvestGraft,harvestGraft,expandGraftSatchel,armGraftHarvest,canBindGraft,bindGraft} from './subclass-grafting.mjs';
import {activateRapidGraft,canSummonSubclassMinion,summonSubclassMinion,elementalGolemActors,elementalGolemCountActors,elementalGolemOwner,handleElementalGolemDeath,boneChassisFor,boneChassisFits,armBoneCharge,enableBoneRig,installNecroTurret,enableBonePhalanx,advanceBonePhalanx,thrustBonePhalanx,enableBoneFortress,canTeleportBoneFortress,teleportBoneFortress,rebuildBoneFortress} from './elemental-golems.mjs';
import {canCartCharge,applyCartCharge,canWheelChock,applyWheelChock} from './subclass-cart-charge.mjs';
import {canApplyLeech,applyLeech} from './subclass-leeches.mjs';
import {applyElementalStatus} from './elemental-effects.mjs';
import {dispelMaterialEarthWall} from './elemental-world.mjs';

const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const rapidGrafts=new WeakSet();
const creviceCasts=new WeakSet();
const chasmCasts=new WeakSet();
const mergedChasm=(ctx,o)=>ctx.plan.ability.id==='cls-the-cartographer-02'?{...o,radius:Math.max(o.radius??.65,...ctx.plan.ops.filter(q=>q.action==='terrainChasm').map(q=>q.radius??.65)),sharp:ctx.plan.ops.some(q=>q.action==='terrainChasm'&&q.sharp)}:o;
const faultCasts=new WeakSet();
const faultPlan=(ctx,o)=>ctx.plan.ability.id==='cls-cartographer-of-ruin-03'&&o.action==='terrainPit'?{...o,radius:Math.max(...ctx.plan.ops.filter(x=>x.action==='terrainPit').map(x=>x.radius??.65)),amount:Math.max(...ctx.plan.ops.filter(x=>x.action==='terrainPit').map(x=>x.amount??.25)),sharp:ctx.plan.ops.some(x=>x.action==='terrainPit'&&x.sharp)}:null;
const terrainActions=new Set(['terrainPit','terrainRaise','terrainRubble','terrainClear','terrainChasm']);
function point(ctx,o){
 const {p,n,cast,v,plan}=ctx;
 if(o.behind&&o.action==='veilDispel'){const v=ctx.v??{x:1,y:0},r=clamp(o.radius??3,.5,7);return {...p,x:p.x-v.x*r,y:p.y-v.y*r};}
 if(o.target!=='point')return n??p;
 const dir=v??{x:1,y:0},reach=clamp(plan.range??2.5,.25,26);
 const aimed=finite(cast?.aim)?cast.aim:null,dist=aimed?gap(p,aimed):0;
 const d=dist>0?Math.min(dist,reach):Math.min(reach,o.distance??2.5);
 return {x:p.x+(dist>0?(aimed.x-p.x)/dist:dir.x)*d,y:p.y+(dist>0?(aimed.y-p.y)/dist:dir.y)*d,inside:p.inside??null,houseHeight:p.houseHeight??0};
}
const local=(ctx,at,r)=>[...hexCentersInRadius(at.x,at.y,r,TERRAIN_HEX_RADIUS)].filter(h=>
 sameRealmLand(ctx.s,ctx.p,h)&&ctx.api.terrainAllowed(ctx.s,ctx.p,h.x,h.y)).sort((a,b)=>gap(a,at)-gap(b,at));
const terrainRows=(ctx,at,o)=>{
 if(at.inside||!ctx.s.fineEarth)return [];
 return local(ctx,at,clamp(o.radius??.65,.29,6)).filter(h=>{
  const row=ctx.s.fineEarth[hexKey(h.q,h.r)];
  if(o.action==='terrainClear'){
   if(!(row?.subclassRubble>0)||row.opened||row.cuts||row.pools||row.wardLift||row.graveDepth||row.subclassChasm)return false;
   if(o.cone){const v=ctx.v??{x:1,y:0},dx=h.x-ctx.p.x,dy=h.y-ctx.p.y,d=Math.hypot(dx,dy);if(d>.20&&(dx*v.x+dy*v.y)/d<.65||ctx.api.golemRuntime.cover(ctx.s,ctx.p,h))return false;}
   return true;
  }
  if(Math.abs(row?.magicGrade??0)>=4)return false;
  return !row?.opened&&!row?.cuts&&!row?.pools&&!row?.wardLift&&!row?.graveDepth;
 });
};
function chasmRows(ctx,at,o){
 o=mergedChasm(ctx,o);
 const {s,p,api}=ctx;if(at.inside||!s.fineEarth)return [];
 const radius=clamp(o.radius??1.5,.65,3),all=[...hexCentersInRadius(at.x,at.y,radius,TERRAIN_HEX_RADIUS)];
 const legal=terrainRows(ctx,at,{...o,radius});
 // A true chasm must be a complete continuous opening, not isolated
 // scattered pits where foundations or actors prevented the remaining cuts.
 if(!all.length||legal.length!==all.length||legal.some(h=>(s.fineEarth[hexKey(h.q,h.r)]?.magicGrade??0)>.1||api.chasmTerrainLegal?.(s,p,h)===false))return [];
 const actors=[p,...(api.near?.(s,at.x,at.y,radius+1)??[])].filter(a=>a.hp>0&&!a.ghost&&!a.dead&&api.sameSpace(s,p,a));
 if(legal.some(h=>actors.some(a=>gap(a,h)<.48)))return [];
 const needed=legal.filter(h=>!s.fineEarth[hexKey(h.q,h.r)]).length;
 if(manualFineEarthCount(s)+needed>VOXEL_EDIT_MAX)return [];
 return legal;
}
function waterPlacementRows(ctx,at,o){
 if(!o.requiresChasm)return local(ctx,at,.65);
 return [...hexCentersInRadius(at.x,at.y,clamp(o.radius??1.5,.29,6),TERRAIN_HEX_RADIUS)].filter(h=>
  sameRealmLand(ctx.s,ctx.p,h)&&subclassChasmAt(ctx.s,h.x,h.y)).sort((a,b)=>gap(a,at)-gap(b,at));
}
function physicalCast({s,p,cast}){return {...cast,actor:p,sourceId:p.id};}
function structureRows(ctx,o,at){
 const {s,p,api}=ctx,r=clamp(o.radius??1,.25,6),cast=physicalCast(ctx),rows=[];
 for(const b of api.nearbyBuildings(s,at.x,at.y,r+2)){
  if(b.hp<=0||b.type==='flag'||!(o.action==='doorHardware'?api.doorHardwareAllowed?.(s,p,b):api.structureAllowed(s,b,cast))||o.weakOnly&&!api.structureWeak?.(b)||(o.action==='doorHardware'&&(!b.door?.hp||b.door.open||b.door.hingeBroken)||o.action==='doorSeal'&&(b.door?.hingeBroken||b.door?.lockBroken)))continue;
  const pt=o.action==='structureCollapse'?api.chimneyPoint?.(s,b):o.action==='structureDamage'?b:api.doorPoint(s,b);
  if((o.action==='structureDamage'||o.action==='structureCollapse'||b.door?.hp>0)&&finite(pt)&&gap(pt,at)<=r+(o.action==='structureDamage'?b.radius??.4:0))rows.push({obj:b,pt,kind:'building'});
 }
 if(!at.inside&&!['doorSeal','structureCollapse','doorHardware'].includes(o.action))for(const w of Object.values(s.walls??{})){
  if(w.hp===0||!api.wallAllowed(s,p,w)||o.weakOnly&&!api.structureWeak?.(w))continue;
  const pt=api.wallPoint(s,w,p);
  if(finite(pt)&&gap(at,pt)<=r&&gap(p,pt)<=(ctx.plan.range??2.5)+r)rows.push({obj:w,pt,kind:'wall'});
 }
 return rows.sort((a,b)=>gap(a.pt,at)-gap(b.pt,at)).slice(0,o.all?12:1);
}
function corpses(ctx,at,o){
 const {s,p,api}=ctx,r=clamp(o.radius??2,.5,o.action==='soulHarvest'?12:6);
 return Object.values(s.drops??{}).filter(d=>d.corpse&&!d.burial&&!d.carriedByRole&&!d.carriedByPerson&&!d.cartId&&!d.bodyBench&&!d.reserved&&!d.cemeteryWorker&&!d.cemeteryInTransit&&!d.corpse.estatePending&&
  (!d.corpse.person||o.action==='corpseLoot')&&(!d.corpse.purified||!['corpseRaise','soulHarvest'].includes(o.action))&&(o.action!=='soulHarvest'||!d.corpse.soulHarvested&&!!d.corpse.hostileType)&&gap(d,at)<=r&&gap(d,p)<=Math.max(r,ctx.plan.range??2.5)+.25&&api.sameSpace(s,p,d)&&!api.golemRuntime?.cover?.(s,p,d)&&(!api.golemRuntime?.sight||api.golemRuntime.sight(s,p,d)))
  .sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id));
}
function minions(ctx,at,o){
 return elementalGolemActors(ctx.s).filter(g=>g.ownerId===ctx.p.id&&g.ownerLife===ctx.api.ownerLife(ctx.p)&&(!o.subtype||g.golemId==='class-'+o.subtype)&&gap(g,at)<=(ctx.plan.range??2.5))
  .sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id));
}
function summonSpot(ctx,at,kind,reserved=[]){
 const {s,p,api}=ctx;
 const opts=[at,...(reserved.length?[.65,1.3,1.9]:[.65]).flatMap(r=>Array.from({length:8},(_,i)=>({...at,x:at.x+r*Math.cos(i*Math.PI/4),y:at.y+r*Math.sin(i*Math.PI/4)})))];
 return opts.find(q=>reserved.every(r=>gap(q,r)>=.64)&&canSummonSubclassMinion(s,p,kind,q,api.golemRuntime));
}
const fortressCasts=new WeakSet();
function fortressPlan(ctx,at){
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='fortress'),form=ops.some(o=>o.upgrade==='form'),jump=ops.some(o=>o.upgrade==='teleport'),volley=ops.some(o=>o.upgrade==='volley'),repair=ops.some(o=>o.upgrade==='repair');
 const ride=boneChassisFor(s,p),n=ride?.golemId==='class-bone-chassis'&&ride.ownerId===p.id?ride:elementalGolemActors(s).filter(n=>n.golemId==='class-bone-chassis'&&n.chassisCount===4&&elementalGolemOwner(s,n)===p&&gap(n,p)<=6&&api.sameSpace(s,p,n)).sort((a,b)=>gap(a,at)-gap(b,at))[0];
 if(!n||n.chassisCount!==4||n.chassisPhalanx||!n.chassisFortress&&!form)return null;
 if(form&&!boneChassisFits(s,{...n,radius:1.38,chassisFortress:true},n.x,n.y,api.golemRuntime))return null;
 if(jump&&!canTeleportBoneFortress(s,n,p,at,api.golemRuntime,form))return null;
 const aim=finite(ctx.cast?.aim)?ctx.cast.aim:at,shots=volley?api.fortressVolleyPrepare?.(s,p,n,aim,jump?at:null):null;
 if(volley&&!shots?.length)return null;
 if(repair&&!(n.chassisLimbs??[]).some(l=>l.broken&&l.fragments&&n.chassisParts?.some(p=>p.id===l.component)))return null;
 return {n,form,jump,volley,aim,shots,repair};
}
function applyFortress(ctx,at){if(fortressCasts.has(ctx.plan))return true;const q=fortressPlan(ctx,at);if(!q)return false;const {s,p,api}=ctx;if(q.form&&!enableBoneFortress(s,q.n,p,api.golemRuntime))return false;if(q.jump&&!teleportBoneFortress(s,q.n,p,at,api.golemRuntime))return false;if(q.volley&&!api.fortressVolleyFire?.(s,p,q.n,q.shots))return false;if(q.repair&&!rebuildBoneFortress(s,q.n,p,api.golemRuntime))return false;fortressCasts.add(ctx.plan);return true;}
const phalanxCasts=new WeakSet();
function phalanxTarget(ctx,at){
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='phalanx'),create=ops.some(o=>o.upgrade==='form');
 return elementalGolemActors(s).filter(n=>n.golemId==='class-bone-chassis'&&n.chassisCount===3&&(!create?n.chassisPhalanx:!n.chassisSeats?.some(Boolean))&&elementalGolemOwner(s,n)===p&&gap(n,p)<=6&&api.sameSpace(s,p,n)&&!api.golemRuntime.cover(s,p,n)).sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id))[0];
}
function canPhalanx(ctx,at,o){
 if(phalanxCasts.has(ctx.plan))return true;
 const {s,p,api}=ctx,n=phalanxTarget(ctx,at),ops=ctx.plan.ops.filter(q=>q.action==='phalanx');if(!n)return false;
 const form=ops.some(q=>q.upgrade==='form'),d=form?{x:p.aimX??1,y:p.aimY??0}:{x:n.aimX??1,y:n.aimY??0},l=Math.hypot(d.x,d.y)||1,wall={...n,chassisPhalanx:true,aimX:d.x/l,aimY:d.y/l};
 if(form&&!boneChassisFits(s,wall,n.x,n.y,api.golemRuntime))return false;
 if(ops.length>1||o.upgrade==='form'||o.upgrade==='intercept')return true;
 if(o.upgrade==='advance')return !n.chassisPhalanxMove&&boneChassisFits(s,wall,n.x+wall.aimX*.12,n.y+wall.aimY*.12,api.golemRuntime);
 if(o.upgrade==='thrust')return !(n.nextPhalanxHit>s.time)&&api.near(s,n.x,n.y,2).some(t=>t.hp>0&&api.golemRuntime.hostile(s,p,t)&&api.sameSpace(s,n,t)&&!api.golemRuntime.cover(s,n,t)&&(t.x-n.x)*wall.aimX+(t.y-n.y)*wall.aimY>=.1&&(t.x-n.x)*wall.aimX+(t.y-n.y)*wall.aimY<=1.65&&Math.abs((t.x-n.x)*-wall.aimY+(t.y-n.y)*wall.aimX)<=1.12);
 return false;
}
function applyPhalanx(ctx,at){
 if(phalanxCasts.has(ctx.plan))return true;const {s,p,api}=ctx,n=phalanxTarget(ctx,at),ops=ctx.plan.ops.filter(o=>o.action==='phalanx');if(!n)return false;
 if(ops.some(o=>o.upgrade==='form')&&!enableBonePhalanx(s,n,p,api.golemRuntime))return false;
 let changed=ops.some(o=>o.upgrade==='form');
 if(ops.some(o=>o.upgrade==='intercept')&&n.chassisPhalanx){n.subclassPhalanxInterceptUntil=s.time+6*(api.wallRate??.3);s.subclassPhalanxInterceptUntil=Math.max(s.subclassPhalanxInterceptUntil??0,n.subclassPhalanxInterceptUntil);changed=true;}
 if(ops.some(o=>o.upgrade==='advance'))changed=advanceBonePhalanx(s,n,api.golemRuntime)||changed;
 if(ops.some(o=>o.upgrade==='thrust'))changed=thrustBonePhalanx(s,n,p,api.golemRuntime)||changed;
 if(changed)phalanxCasts.add(ctx.plan);return changed;
}
const marrowCasts=new WeakSet();
function marrowTarget(ctx,at){
 const {s,p,api}=ctx,ride=boneChassisFor(s,p);if(ride?.golemId==='class-bone-chassis'&&ride.ownerId===p.id)return ride;
 return minions(ctx,at,{subtype:'bone-chassis'}).find(g=>gap(g,at)<=1.5&&gap(g,p)<=6&&api.sameSpace(s,p,g)&&!api.golemRuntime.cover(s,p,g));
}
function applyMarrow(ctx,at){
 if(marrowCasts.has(ctx.plan))return true;
 const n=marrowTarget(ctx,at);if(!n)return false;
 const {s,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='marrow'),rate=api.wallRate??.3;
 for(const o of ops){
  if(o.upgrade==='immune'){n.subclassMarrowImmuneUntil=s.time+6*rate;delete n.elementalStatuses?.prone;for(const seat of n.chassisSeats??[]){const rider=seat&&api.actor?.(s,seat.id);if(rider&&boneChassisFor(s,rider)===n)delete rider.elementalStatuses?.prone;}}
  if(o.upgrade==='brace'){n.subclassMarrowBraceUntil=s.time+6*rate;s.subclassMarrowBraceUntil=Math.max(s.subclassMarrowBraceUntil??0,n.subclassMarrowBraceUntil);}
  if(o.upgrade==='retaliate'){n.subclassMarrowSlamUntil=s.time+6*rate;n.subclassMarrowSlamAt=s.time;}
  if(o.upgrade==='regen')n.subclassMarrowRegen={until:s.time+18*rate+.001,next:s.time+6*rate,remaining:3};
 }
 marrowCasts.add(ctx.plan);return true;
}
const charnelCasts=new WeakSet();
function ramPlan(ctx,at){
 const {s,p,api}=ctx,n=boneChassisFor(s,p),ops=ctx.plan.ops.filter(o=>o.action==='charnelRam');
 if(n?.golemId!=='class-bone-chassis'||n.chassisPhalanx||n.ownerId!==p.id||n.chassisCharge)return null;
 const dx=at.x-n.x,dy=at.y-n.y,d=Math.hypot(dx,dy);if(d<.4)return null;
 const travel=ops.some(o=>o.upgrade==='dash')?Math.min(4,d):Math.min(1.6,d),end={...at,x:n.x+dx/d*travel,y:n.y+dy/d*travel},next={...at,x:n.x+dx/d*.18,y:n.y+dy/d*.18};
 if(!boneChassisFits(s,n,next.x,next.y,api.golemRuntime)&&!api.golemRuntime.chassisRamContact?.(s,n,p,next))return null;
 return {end,range:Math.max(2.5,travel),ram:true,breach:ops.some(o=>o.upgrade==='breach'),shield:ops.some(o=>o.upgrade==='shield'),dice:ops.some(o=>o.upgrade==='damage')?[2,6]:[0,0]};
}
function applyCharnel(ctx,at){if(charnelCasts.has(ctx.plan))return true;const q=ramPlan(ctx,at);if(!q||!armBoneCharge(ctx.s,ctx.p,q.end,ctx.api.golemRuntime,q))return false;charnelCasts.add(ctx.plan);return true;}
const graftArmorCasts=new WeakSet();
function graftArmorTargets(ctx,at){
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='graftArmor'),g=elementalGolemActors(s).filter(n=>n.golemId==='class-graft'&&elementalGolemOwner(s,n)===p&&gap(n,at)<=2.5&&gap(n,p)<=6&&api.sameSpace(s,p,n)&&!api.golemRuntime.cover(s,p,n)).sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id))[0];
 const ally=[p,...api.near(s,at.x,at.y,2.5)].filter(n=>n.hp>0&&!n.golemId&&!n.ghost&&!n.dead&&!n.rescue&&gap(n,at)<=2.5&&api.sameSpace(s,p,n)&&api.allied(s,p,n)&&!api.golemRuntime.cover(s,p,n)).sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id))[0];
 return {g,ally,ops};
}
function canGraftArmor(ctx,at){if(graftArmorCasts.has(ctx.plan))return true;const {g,ally,ops}=graftArmorTargets(ctx,at);return !!g&&(!ops.some(o=>o.upgrade==='guard')||!!ally&&gap(g,ally)<=1.5);}
function applyGraftArmor(ctx,at){
 if(graftArmorCasts.has(ctx.plan))return true;
 if(!canGraftArmor(ctx,at))return false;const {g,ally,ops}=graftArmorTargets(ctx,at),{s,p,api}=ctx,until=s.time+6*(api.wallRate??.3);
 const buff=(key,amount)=>{const b=g.subclassBuffs??={},old=b[key];if(!old||old.until<=s.time||old.amount<=amount)b[key]={amount,until};};
 for(const o of ops){
  if(o.upgrade==='armor'){buff('armor',3);buff('physicalDR',2);}
  if(o.upgrade==='guard')ally.subclassGraftGuard={id:g.id,life:api.ownerLife(g),ownerId:p.id,ownerLife:api.ownerLife(p),until};
  if(o.upgrade==='thorns')g.subclassGraftThornsUntil=until;
  if(o.upgrade==='immune')for(const k of ['poison','bleed']){buff('immune:'+k,1);delete g.elementalStatuses?.[k];}
 }
 graftArmorCasts.add(ctx.plan);return true;
}
function immortalPool(ctx){
 const {s,p,api}=ctx,reach=Math.min(12,Math.max(3,ctx.plan.range??3));
 const bank=[p,...api.near(s,p.x,p.y,reach),...elementalGolemActors(s).filter(n=>n.golemId==='class-thrall'&&elementalGolemOwner(s,n)===p)];
 const seen=new Set();return bank.filter(n=>n?.hp>0&&!n.dead&&!n.ghost&&!n.rescue&&!n.offline&&gap(p,n)<=reach&&api.sameSpace(s,p,n)&&api.allied(s,p,n)&&!api.golemRuntime.cover(s,p,n)&&(!n.golemId||n.golemId==='class-thrall'&&elementalGolemOwner(s,n)===p)&&!seen.has(n.id)&&seen.add(n.id)).slice(0,16);
}
function immortalEqualize(ctx){
 const {s,p,api}=ctx,rows=immortalPool(ctx).map(n=>({n,max:api.golemRuntime.maxHp(s,n)})).filter(r=>Number.isFinite(r.max)&&r.max>0);
 if(!rows.length)return false;
 const total=rows.reduce((q,r)=>q+Math.min(r.n.hp,r.max),0),capacity=rows.reduce((q,r)=>q+r.max,0),ratio=Math.max(0,Math.min(1,total/capacity));
 // Move existing vitality as a conserved ledger; don't invoke healing
 // effects or create temporary HP during the equalization step.
 let left=total;for(const [i,r]of rows.entries()){r.n.hp=i===rows.length-1?Math.min(r.max,Math.max(0,left)):r.max*ratio;left-=r.n.hp;}
 for(const r of rows){const q=worldRoll(s,{dice:[2,8]});api.golemRuntime.heal(s,p,r.n,q,{cap:q});}
 api.cue?.(s,{x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,mode:'area',color:'#c55472',radius:3,lifetime:.65,name:'Immortal Choir'});return true;
}
function immortalNova(ctx){
 const {s,p,api}=ctx;for(const n of api.near(s,p.x,p.y,3))if(n.hp>0&&gap(p,n)<=3&&api.sameSpace(s,p,n)&&api.golemRuntime.hostile(s,p,n)&&!api.golemRuntime.cover(s,p,n))
 api.golemRuntime.damage(s,p,n,worldRoll(s,{dice:[3,6]}),{id:'immortal-nova',name:'Crimson nova',damageType:'necrotic'},p);
 api.cue?.(s,{x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,mode:'area',color:'#d62d55',radius:3,lifetime:.75,name:'Crimson nova'});return true;
}
const ichorCasts=new WeakSet();
function ichorRows(ctx,at){
 const {s,p,api}=ctx;return elementalVeilJobs(s,at,1,['ichor']).filter(j=>{
 const c=s.elementalEffects.casts[j.cast];return c.sourceId===p.id&&c.ichorOwnerLife===api.ownerLife(p)&&gap(j.at,at)<=2.5;
 }).sort((a,b)=>gap(a.at,at)-gap(b.at,at));
}
function canIchor(ctx,at){
 if(ichorCasts.has(ctx.plan))return true;
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='ichor'),root=ops.some(o=>o.upgrade==='root');
 return root?(sameRealmLand(s,p,at)&&api.sameSpace(s,p,at)&&!api.golemRuntime.cover(s,p,at)&&Object.keys(s.elementalEffects?.casts??{}).length<ELEMENTAL_EFFECT_LIMITS.casts&&(s.elementalEffects?.jobs?.length??0)<ELEMENTAL_EFFECT_LIMITS.jobs-2):ichorRows(ctx,at).length>0;
}
function applyIchor(ctx,at){
 if(ichorCasts.has(ctx.plan))return true;if(!canIchor(ctx,at))return false;
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='ichor'),root=ops.some(o=>o.upgrade==='root'),fire=ops.some(o=>o.upgrade==='ignite');
 let job=ichorRows(ctx,at)[0];
 if(root){
  const prior=new Set(Object.keys(s.elementalEffects?.casts??{}));
  const phase={mode:'field',trigger:'release',anchor:'caster',radius:2,duration:6,interval:.5,veil:0,veilKind:'ichor',status:[{id:'root',duration:.8,magnitude:1}]};
  const ok=releaseElementalEffect(s,{sourceId:p.id,actor:p,origin:at,dir:ctx.v,power:1,fundedSeconds:0},{kind:'spell',name:ctx.plan.ability.name,recipe:'E',elements:['E'],profile:{id:ctx.plan.ability.id,color:'#92283f',weights:{}},effect:{phases:[phase]}},{...api.golemRuntime,prepareMaterials:()=>null,materials:()=>false});
  if(!ok)return false;
  const state=s.elementalEffects,created=Object.values(state.casts).find(c=>!prior.has(c.id)&&c.sourceId===p.id);if(!created)return false;created.ichorOwnerLife=api.ownerLife(p);
  job=state.jobs.find(j=>j.cast===created.id);
  for(const n of api.near(s,at.x,at.y,2))if(n.hp>0&&gap(n,at)<=2&&api.sameSpace(s,at,n)&&api.golemRuntime.hostile(s,p,n)&&!api.golemRuntime.cover(s,at,n))applyElementalStatus(s,n,{id:'root',duration:.8,magnitude:1},p,api.golemRuntime);
 }
 if(fire){
  if(!job)return false;
  const location=job.at,state=s.elementalEffects;
  for(const n of api.near(s,location.x,location.y,2))if(n.hp>0&&gap(n,location)<=2&&api.sameSpace(s,location,n)&&api.golemRuntime.hostile(s,p,n)&&!api.golemRuntime.cover(s,location,n))
   api.golemRuntime.damage(s,p,n,worldRoll(s,{dice:[2,6]}),{id:'ichor-ignition',name:'Ichor ignition',damageType:'fire',weights:{F:1}},location);
  state.jobs=state.jobs.filter(j=>j.cast!==job.cast);delete state.casts[job.cast];
  api.cue?.(s,{...location,mode:'impact',color:'#ff7850',radius:2,lifetime:.7,name:'Ichor ignition'});
 }
 ichorCasts.add(ctx.plan);return true;
}
const miasmaCasts=new WeakSet();
function canMiasma(ctx,at){
 if(miasmaCasts.has(ctx.plan))return true;
 const {s,p,api}=ctx,state=s.elementalEffects;return sameRealmLand(s,p,at)&&api.sameSpace(s,p,at)&&!api.golemRuntime.cover(s,p,at)&&Object.keys(state?.casts??{}).length<ELEMENTAL_EFFECT_LIMITS.casts&&(state?.jobs?.length??0)<ELEMENTAL_EFFECT_LIMITS.jobs-2;
}
function applyMiasma(ctx,at){
 if(miasmaCasts.has(ctx.plan))return true;if(!canMiasma(ctx,at))return false;
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='miasma'),has=k=>ops.some(o=>o.upgrade===k),moving=has('mobility');
 const phase={mode:'field',trigger:'release',anchor:'caster',radius:3,duration:12,interval:1,speed:moving?1:0,range:moving?3:0,veil:0,veilKind:'gas',
  status:moving?[{id:'poison',duration:1.5,magnitude:1}]:[],miasma:{disadvantage:has('disadvantage'),damage:has('damage'),immune:has('immune')}};
 const runtime={...api.golemRuntime,prepareMaterials:()=>null,materials:()=>false};
 const ok=releaseElementalEffect(s,{sourceId:p.id,actor:p,origin:at,dir:ctx.v,power:1,fundedSeconds:0},
  {kind:'spell',name:ctx.plan.ability.name,recipe:'A',elements:['A'],profile:{id:ctx.plan.ability.id,color:'#748d52',weights:{}},effect:{phases:[phase]}},runtime);
 if(ok)miasmaCasts.add(ctx.plan);return ok;
}
const rigorCasts=new WeakSet();
function rigorThralls(ctx){
 const {s,p,api}=ctx;return elementalGolemActors(s).filter(n=>n.golemId==='class-thrall'&&elementalGolemOwner(s,n)===p&&gap(n,p)<=6&&api.sameSpace(s,p,n)&&!api.golemRuntime.cover(s,p,n));
}
function applyRigor(ctx){
 if(rigorCasts.has(ctx.plan))return true;
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='rigor'),thralls=rigorThralls(ctx);
 if(ops.some(o=>o.upgrade!=='armor')&&!thralls.length)return false;
 const until=s.time+6*(api.wallRate??.3),buff=(n,key,amount)=>{const b=n.subclassBuffs??={},old=b[key];if(!old||old.until<=s.time||old.amount<=amount)b[key]={amount,until};};
 for(const o of ops){
  if(o.upgrade==='armor')for(const n of [p,...thralls])buff(n,'physicalDR',3);
  if(o.upgrade==='terrain')for(const n of thralls){buff(n,'ignoreDifficult',1);if(n.elementalStatuses?.slow?.terrainSlow)delete n.elementalStatuses.slow;}
  if(o.upgrade==='bite')for(const n of thralls){n.subclassRigorBiteUntil=until;n.subclassRigorBiteAt=s.time;}
  if(o.upgrade==='survive')for(const n of thralls){n.subclassProtection=(n.subclassProtection??[]).filter(q=>q.source!=='rigor');n.subclassProtection.push({source:'rigor',kind:'survive',once:true,until});}
 }
 rigorCasts.add(ctx.plan);return true;
}
const overclockCasts=new WeakSet();
function overclockTargets(ctx,at){
 const {s,p,api}=ctx,ops=ctx.plan.ops.filter(o=>o.action==='overclock');
 const speed=ops.some(o=>o.upgrade==='pace');
 const construct=elementalGolemActors(s).filter(n=>elementalGolemOwner(s,n)===p&&['class-bone-golem','class-graft','class-turret','class-bone-chassis'].includes(n.golemId)&&(!speed||n.movement>0)&&
  gap(n,at)<=3&&gap(n,p)<=(ctx.plan.range??2.5)+3&&api.sameSpace(s,p,n)&&!api.golemRuntime.cover(s,p,n)).sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id))[0];
 const ally=(api.near?.(s,at.x,at.y,3)??[]).filter(n=>n.hp>0&&!n.golemId&&!n.ghost&&!n.dead&&gap(n,at)<=3&&api.sameSpace(s,p,n)&&api.allied?.(s,p,n)&&!api.golemRuntime.cover(s,p,n)).sort((a,b)=>gap(a,at)-gap(b,at)||a.id.localeCompare(b.id))[0]??(gap(p,at)<=3?p:null);
 return {construct,ally,ops};
}
function canOverclock(ctx,at){
 if(overclockCasts.has(ctx.plan))return true;
 const {construct,ally,ops}=overclockTargets(ctx,at);
 return !!construct&&(!ops.some(o=>o.upgrade==='pace'||o.upgrade==='damage')||!!ally)&&coreSoulCharges(ctx.p,ctx.s.time)>=1;
}
function applyOverclock(ctx,at){
 if(overclockCasts.has(ctx.plan))return true;
 if(!canOverclock(ctx,at))return false;
 const {construct,ally,ops}=overclockTargets(ctx,at),{s,p,api}=ctx;
 if(!coreSpendSoul(p,1,s.time))return false;
 const until=s.time+6*(api.wallRate??.3),buff=(n,key,amount)=>{const bank=n.subclassBuffs??={};bank[key]={amount,until};};
 if(ops.some(o=>o.upgrade==='immune')){
  for(const k of ['slow','stun']){buff(construct,'immune:'+k,1);delete construct.elementalStatuses?.[k];}
  construct.stunnedUntil=Math.min(construct.stunnedUntil??0,s.time);
 }
 if(ops.some(o=>o.upgrade==='pace')){buff(construct,'moveFlat',15/9);buff(ally,'moveFlat',15/9);}
 if(ops.some(o=>o.upgrade==='damage')){construct.subclassOverclockUntil=until;ally.subclassOverclockUntil=until;}
 overclockCasts.add(ctx.plan);return true;
}
const necroTurretCasts=new WeakSet();
const necroTarget=(ctx,at)=>minions(ctx,at,{subtype:'turret'}).find(n=>gap(n,at)<=1&&gap(n,ctx.p)<=(ctx.plan.range??2.5)+1);
function canNecroTurret(ctx,at){
 if(necroTurretCasts.has(ctx.plan))return true;
 return coreSoulCharges(ctx.p,ctx.s.time)>=1&&(!!necroTarget(ctx,at)||!!summonSpot(ctx,at,'turret'));
}
function applyNecroTurret(ctx,at){
 if(necroTurretCasts.has(ctx.plan))return true;
 if(!canNecroTurret(ctx,at))return false;
 const {s,p,api}=ctx,prior=necroTarget(ctx,at),spot=prior?null:summonSpot(ctx,at,'turret');
 if(!prior&&!spot)return false;
 const n=prior??summonSubclassMinion(s,p,'turret',spot,api.golemRuntime);
 if(!n)return false;
 if(!coreSpendSoul(p,1,s.time)){if(!prior)delete s.elementalGolems[n.id];return false;}
 const upgrades=ctx.plan.ops.filter(o=>o.action==='necroTurret').map(o=>o.upgrade);
 installNecroTurret(s,n,upgrades);necroTurretCasts.add(ctx.plan);return true;
}
function rigTargets(ctx,at){return minions(ctx,at,{subtype:'bone-golem'}).filter(n=>gap(n,ctx.p)<=(ctx.plan.range??2.5)+1.5&&gap(n,at)<=1.7);}
const plansRigSummon=ctx=>ctx.plan.ops?.some(q=>q.op==='world'&&q.action==='summon'&&q.subtype==='bone-golem');
const groupSummoned=new WeakSet();
function graveSummonPlan(ctx){
 if(ctx.plan.ability?.id!=='cls-the-grave-robber-gambler-01')return null;
 const ops=ctx.plan.ops.filter(q=>q.op==='world'&&q.action==='summon');
 if(ops.length<2)return null;
 const {s,p}=ctx,all=elementalGolemCountActors(s),owned=all.filter(n=>elementalGolemOwner(s,n)===p);
 if(owned.reduce((v,n)=>v+(n.chassisCount??1),0)+ops.length>4||all.reduce((v,n)=>v+(n.chassisCount??1),0)+ops.length>48)return [];
 const rows=[];for(const o of ops){const q=summonSpot(ctx,point(ctx,o),o.subtype,rows.map(row=>row.q));if(!q)return [];rows.push({o,q});}
 return rows;
}
function chockTargets(ctx,at,o){
 const {s,p,api}=ctx,r=clamp(o.radius??1.25,.25,6),rows=[];
 for(const cart of Object.values(s.bodyCarts??{})){
  const driver=s.players?.[cart.driverRole]??api.actor?.(s,cart.nomadHitch??cart.runner??null);
  const owner=s.players?.[cart.ownerRole]??driver;
  const pt=driver&&cart.driverRole?{x:driver.bodyCartX??cart.x,y:driver.bodyCartY??cart.y}:cart;
  if(gap(at,pt)>r||gap(p,pt)>(ctx.plan.range??2.5)+r||cart.subclassLockedUntil>s.time||!sameRealmLand(s,p,pt))continue;
  if(!owner&&(cart.flag||cart.ownerPerson))continue; // no ambiguous civic ownership
  if(owner&&owner!==p&&!api.golemRuntime.hostile(s,p,owner)&&!api.allied(s,p,owner))continue;
  rows.push({obj:cart,controller:driver,pt});
 }
 for(const mount of Object.values(s.husbandry?.animals??{})){
  const rider=s.players?.[mount.rider];if(!rider||mount.animal!=='horse'||mount.dead||mount.subclassLockedUntil>s.time||gap(mount,at)>r||gap(p,mount)>(ctx.plan.range??2.5)+r||!sameRealmLand(s,p,mount))continue;
  if(rider!==p&&!api.golemRuntime.hostile(s,p,rider)&&!api.allied(s,p,rider))continue;
  rows.push({obj:mount,controller:rider,pt:mount});
 }
 return rows.filter(row=>!api.golemRuntime.cover(s,p,row.pt)).sort((a,b)=>gap(a.pt,at)-gap(b.pt,at));
}
function repairRows(p,o){
 const slots=o.slot==='armor'?['armor']:['weapon','auxWeapon'];
 return slots.map(k=>gearEquippedItem(p,k)).filter(g=>g?.durability>0&&g.durability<g.maxDurability).slice(0,o.all?2:1);
}
function glassTerrainRows(ctx,at,o){
 const {s}=ctx;if(at.inside||!s.fineEarth)return [];
 let available=VOXEL_EDIT_MAX-manualFineEarthCount(s);
 return local(ctx,at,clamp(o.radius??.65,.29,6)).filter(h=>{
  const row=s.fineEarth[hexKey(h.q,h.r)];
  if(row?.magicMaterial==='glass'||row?.opened||row?.graveDepth||row?.wardLift)return false;
  if(o.action==='glassVitrify'&&terrain(s,Math.floor(h.x),Math.floor(h.y))!=='sand'&&fineTerrainMaterial(s,h.q,h.r).type!=='sand')return false;
  return !!row||available-->0;
 });
}
function glassVitrifyTargets(ctx,at,o){
 const {s,p,api}=ctx;
 if(!o.damage||!api.near||!api.golemRuntime)return [];
 const radius=clamp(o.damageRadius??o.radius??.65,.25,6);
 return api.near(s,at.x,at.y,radius).filter(a=>a!==p&&a.hp>0&&!a.dead&&!a.ghost&&gap(a,at)<=radius&&api.sameSpace(s,p,a)&&api.golemRuntime.hostile(s,p,a)&&!api.golemRuntime.cover(s,p,a))
 .sort((a,b)=>gap(a,at)-gap(b,at)||String(a.id).localeCompare(String(b.id))).slice(0,o.all?12:1);
}
function earthWards(ctx,at,o){
 const {s,p,api}=ctx,r=clamp(o.radius??1.5,.25,8);
 return (s.elementalWorld?.wards??[]).filter(w=>{
  if(w.until<=s.time||!w.letters?.includes('E')||!w.cells?.length||!api.sameSpace(s,p,w)||!sameRealmLand(s,p,w))return false;
  const owner=api.actor?.(s,w.owner);
  return (w.owner===p.id||owner&&api.golemRuntime.hostile(s,p,owner))&&w.cells.some(h=>gap(h,at)<=r);
 }).sort((a,b)=>Math.min(...a.cells.map(h=>gap(h,at)))-Math.min(...b.cells.map(h=>gap(h,at))));
}
function ownThralls(ctx,at,o){
 const {s,p,api}=ctx,reach=Math.min(26,ctx.plan.range??2.5),radius=clamp(o.radius??1.5,.25,8);
 return elementalGolemActors(s).filter(g=>g.golemId==='class-thrall'&&elementalGolemOwner(s,g)===p&&api.sameSpace(s,p,g)&&gap(g,p)<=reach&&gap(g,at)<=radius&&!api.golemRuntime.cover(s,p,g)).sort((a,b)=>gap(a,at)-gap(b,at));
}
const thrallBurstPlans=new WeakSet();
function worldRoll(s,o){if(!o.dice)return o.amount??0;let n=0;for(let i=0;i<Math.min(12,o.dice[0]);i++)n+=1+Math.floor(hash(s.seed??0,(s.subclassWorldSerial=(s.subclassWorldSerial??0)+1),Math.floor(s.time*100)+i,8481)*Math.min(100,o.dice[1]));return n;}
export function canApplySubclassWorld(ctx,o){
 const at=point(ctx,o); if(!finite(at))return false;
 const {s,p,api}=ctx;
 if(o.action==='stonePillar')return canApplyPillar(ctx,at);
 if(o.action==='unearthCache')return canUnearthCache(ctx,at);
 if(o.action==='graveFlip')return !!api.canGraveFlip?.(s,p,ctx.n);
 if(o.action==='sovereignSpan')return canApplySpan(ctx,at);
 if(o.action==='pierPile')return canApplyPier(ctx,at);
 if(o.action==='verticalLeap')return canApplyVertical(ctx);
 if(o.action==='updraft')return canApplyUpdraft(ctx);
 if(o.action==='gutterRun')return canApplyGutter(ctx);
 if(o.action==='catapultToss')return canApplyCatapult(ctx);
 if(o.action==='axleVault')return canApplyAxle(ctx);
 if(o.action==='surfaceSurge')return canApplySurge(ctx);
 if(['slopeKnock','slopeHigh','slopeSlide','contourVault','contourPlunge','slopeSmooth'].includes(o.action))return canApplySlope(ctx,o,at);
 if(o.action==='foldSpace')return canApplyFold(ctx,at);
 if(o.action==='scaleDistortion')return canApplyScale(ctx,at);
 if(o.action==='redrawReality')return canApplyRedraw(ctx,at);
 if(o.action==='marginNote')return canApplyMargin(ctx,at);
 if(o.action==='faultRoof')return canApplyFaultRoof(ctx,at);
 if(o.action==='deadZone')return canApplyDeadZone(ctx);
 if(o.action==='emberWarn')return !p.subclassEmberWarning||p.subclassEmberWarning.until<=s.time;
 if(o.action==='crevicePeek')return !!api.creviceDoor(s,p);
 if(o.action==='coordMark')return api.coordinatePlan(s,p,ctx.n,o.mode);
 if(o.action==='gridFlank')return !!api.gridFlankPlan(s,p,ctx.n);
 if(o.action==='backdraftIgnite')return !!api.backdraftPlan(s,p,at,ctx.plan.range);
 if(o.action==='windTail')return api.windTailPath(s,p,ctx.v);
 if(o.action==='windFlame')return !!api.windFlamePlan(s,p,ctx.v);
 if(o.action==='chimneyCollapse'||o.action==='collapsePlan')return canApplyCollapse(ctx,at,o.action);
 if(o.action==='eraseLine')return canApplyErase(ctx,o,at);
 if(o.action==='lanternBeacon')return canApplyLanternBeacon(ctx);
 if(o.action==='lineZip')return canApplyLineZip(ctx);
 if(o.action==='eaveDrop')return canApplyEave(ctx);
 if(o.action==='marshPole')return canApplyMarshPole(ctx);
 if(o.action==='shallowWalk')return !p.inside&&!p.bodyCart&&!p.livestockMount&&!p.chassisRide;
 if(['fieldBurial','digCover','digEscape'].includes(o.action))return canApplyBurial(ctx,o,at);
 if(o.action==='fortress')return fortressCasts.has(ctx.plan)||!!fortressPlan(ctx,at);
 if(o.action==='phalanx')return canPhalanx(ctx,at,o);
 if(o.action==='marrow')return marrowCasts.has(ctx.plan)||!!marrowTarget(ctx,at);
 if(o.action==='charnelRam')return charnelCasts.has(ctx.plan)||!!ramPlan(ctx,at);
 if(o.action==='cartCharge')return canCartCharge(ctx,o);
 if(o.action==='wheelChock'||o.action==='cartLock'&&ctx.plan.ops.some(q=>q.action==='wheelChock'))return canWheelChock(ctx,at);
 if(o.action==='graftArmor')return canGraftArmor(ctx,at);
 if(o.action==='immortalEqualize')return immortalPool(ctx).length>0;
 if(o.action==='immortalNova')return true;
 if(o.action==='ichor')return canIchor(ctx,at);
 if(o.action==='miasma')return canMiasma(ctx,at);
 if(o.action==='leech')return canApplyLeech(ctx,o);
 if(o.action==='rigor')return rigorCasts.has(ctx.plan)||o.upgrade==='armor'||rigorThralls(ctx).length>0;
 if(o.action==='overclock')return canOverclock(ctx,at);
 if(o.action==='necroTurret')return canNecroTurret(ctx,at);
 if(o.action==='rigUpgrade')return ['pilot','slam'].includes(o.upgrade)&&(rigTargets(ctx,at).length>0||plansRigSummon(ctx)&&!!summonSpot(ctx,at,'bone-golem'));
 if(o.action==='chassisCharge'){
  const n=boneChassisFor(s,p);if(n?.golemId!=='class-bone-chassis'||n.ownerId!==p.id||n.chassisCharge||gap(n,at)<.5)return false;
  const d=gap(n,at),x=n.x+(at.x-n.x)/d*.18,y=n.y+(at.y-n.y)/d*.18;return boneChassisFits(s,n,x,y,api.golemRuntime);
 }
 if(o.action==='chassisUpgrade')return ['cover','fullSpeed','splitDamage'].includes(o.upgrade)&&((boneChassisFor(s,p)?.golemId==='class-bone-chassis'&&boneChassisFor(s,p)?.ownerId===p.id)||minions(ctx,at,{subtype:'bone-chassis'}).some(g=>gap(g,at)<=1.5));
 if(o.action==='wardDispel')return earthWards(ctx,at,o).length>0;
 if(o.action==='wardAbsorb')return (p.subclassDispelCredit?.until>s.time&&p.subclassDispelCredit.amount>0)||!!ctx.plan.ops?.some(q=>q.action==='wardDispel'&&earthWards(ctx,point(ctx,q),q).some(w=>Math.floor((w.mana??0)*Math.min(1,(w.until-s.time)/Math.max(.1,(2+(w.tier??1))*(api.wallRate??.3)))/w.letters.length)>0));
 if(o.action==='thrallBurst')return thrallBurstPlans.has(ctx.plan)||ownThralls(ctx,at,o).length>0;
 if(o.action==='glassTile'||o.action==='glassVitrify'){
  const rows=glassTerrainRows(ctx,at,o);
  return o.action==='glassVitrify'?(rows.length>0||glassVitrifyTargets(ctx,at,o).length>0):!!rows.length&&api.canPayTrap?.(p,{glass:Math.ceil(rows.length/4)})===true;
 }
 if(o.action.startsWith('glass'))return canApplySubclassGlass(ctx,o,at);
 if(o.action==='veilCreate'){
  const runtime=api.golemRuntime,state=s.elementalEffects;
  return !!runtime&&sameRealmLand(s,p,at)&&api.sameSpace(s,p,at)&&!runtime.cover(s,p,at)&&
   Object.keys(state?.casts??{}).length<ELEMENTAL_EFFECT_LIMITS.casts&&(state?.jobs?.length??0)<ELEMENTAL_EFFECT_LIMITS.jobs-2;
 }
 if(o.action==='veilDispel')return elementalVeilJobs(s,at,clamp(o.radius??3,.5,7),o.kinds??null).length>0;
 if(o.action.startsWith('trap'))return canApplySubclassTrap(ctx,o,at);
 if(['trailTrack','trailMask','ectoTrail'].includes(o.action))return canApplyTrail(ctx,o);
 if(['revealHidden','shareReveal','track','revealStats'].includes(o.action))return canApplySubclassScout(ctx,o);
 if(o.action==='terrainChasm')return chasmCasts.has(ctx.plan)||chasmRows(ctx,at,o).length>0;
 if(terrainActions.has(o.action)){const f=faultPlan(ctx,o);return f?(faultCasts.has(ctx.plan)||terrainRows(ctx,at,f).some(h=>api.chasmTerrainLegal(s,p,h))):terrainRows(ctx,at,o).length>0;}
 if(['structureDamage','structureCollapse','doorBreak','doorSeal','doorHardware'].includes(o.action))return (o.action!=='structureCollapse'||!!api.collapseChimney)&&structureRows(ctx,o,at).length>0;
 if(o.action==='repairGear')return repairRows(at,o).length>0;
 if(o.action==='cartLock')return chockTargets(ctx,at,o).length>0;
 if(o.action==='graftHarvest')return corpses(ctx,at,o).some(d=>canHarvestGraft(s,p,d,o.subtype,api,Math.max(o.radius??2.5,2.5)));
 if(o.action==='graftReaction')return p.subclassGrafting?.autoHarvest!==true;
 if(o.action==='graftExpand')return p.subclassGrafting?.capacity!==8;
 if(o.action==='graftBind')return o.rapid&&rapidGrafts.has(ctx.plan)||!!api.golemRuntime&&!!summonSpot(ctx,at,'graft')&&canBindGraft(s,p,summonSpot(ctx,at,'graft'),api,o.parts??2);
 if(o.action==='summon'){if(groupSummoned.has(ctx.plan))return true;const rows=graveSummonPlan(ctx);return !!api.golemRuntime&&(rows?rows.length>0:!!summonSpot(ctx,at,o.subtype));}
 if(o.action==='corpseRaise')return !!api.golemRuntime&&corpses(ctx,at,o).some(d=>!!summonSpot(ctx,d,'thrall'));
 if(o.action==='minionHeal')return !!api.golemRuntime&&(minions(ctx,at,o).some(g=>g.hp<g.maxHp)||o.subtype==='bone-golem'&&plansRigSummon(ctx));
 if(o.action==='soulHarvest')return coreSoulCharges(p)<coreSoulCapacity(p)&&corpses(ctx,at,o).length>0;
 if(o.action==='corpseLoot')return !!api.loot&&corpses(ctx,at,o).some(d=>api.canLootCorpse?.(s,p,d,ctx.plan.range)&&Object.values(d.pack??{}).some(n=>n>0));
 if(o.action==='waterDrain')return !at.inside&&s.fineWaterVersion===1&&local(ctx,at,clamp(o.radius??1,.5,6)).length>0;
 if(o.action==='waterFill')return !at.inside&&s.fineWaterVersion===1&&(waterPlacementRows(ctx,at,o).length>0||o.requiresChasm&&ctx.plan.ops?.some(q=>q.action==='terrainChasm'&&chasmRows(ctx,at,q).length>0));
 if(o.action==='extinguishArea')return true;
 return false;
}
export function applySubclassWorld(ctx,o){
 if(!canApplySubclassWorld(ctx,o))return false;
 const {s,p,api}=ctx,at=point(ctx,o),q=ctx.value??o.amount??0;
 let changed=false;
 if(o.action==='stonePillar')return applyPillar(ctx,at);
 if(o.action==='unearthCache')return unearthCache(ctx,at);
 if(o.action==='graveFlip')return !!api.graveFlip?.(s,p,ctx.n);
 if(o.action==='sovereignSpan')return applySpan(ctx,at);
 if(o.action==='pierPile')return applyPier(ctx,at);
 if(o.action==='verticalLeap')return applyVertical(ctx);
 if(o.action==='updraft')return applyUpdraft(ctx);
 if(o.action==='gutterRun')return applyGutter(ctx);
 if(o.action==='catapultToss')return applyCatapult(ctx);
 if(o.action==='axleVault')return applyAxle(ctx);
 if(o.action==='surfaceSurge')return applySurge(ctx);
 if(['slopeKnock','slopeHigh','slopeSlide','contourVault','contourPlunge','slopeSmooth'].includes(o.action))return applySlope(ctx,o,at);
 if(o.action==='foldSpace')return applyFold(ctx,at);
 if(o.action==='scaleDistortion')return applyScale(ctx,at);
 if(o.action==='redrawReality')return applyRedraw(ctx,at);
 if(o.action==='marginNote')return applyMargin(ctx,at);
 if(o.action==='faultRoof')return applyFaultRoof(ctx,at);
 if(o.action==='deadZone')return applyDeadZone(ctx);
 if(o.action==='emberWarn')return api.emberWarnArm(s,p);
 if(o.action==='coordMark')return api.coordinateArm(s,p,ctx.n,o.mode);
 if(o.action==='gridFlank')return api.gridFlankArm(s,p,ctx.n);
 if(o.action==='crevicePeek'){if(creviceCasts.has(ctx.plan))return true;const has=mode=>ctx.plan.ops.some(x=>x.action==='crevicePeek'&&x.mode===mode);const ok=api.creviceArm(s,p,api.creviceDoor(s,p),{cover:has('cover'),aim:has('aim'),precision:has('precision')});if(ok)creviceCasts.add(ctx.plan);return ok;}
 if(o.action==='backdraftIgnite')return api.backdraftLaunch(s,p,at,ctx.plan.range);
 if(o.action==='windTail')return api.windTailMove(s,p,ctx.v);
 if(o.action==='windFlame')return api.windFlame(s,p,ctx.v,api.windFlamePlan(s,p,ctx.v));
 if(o.action==='chimneyCollapse'||o.action==='collapsePlan')return applyCollapse(ctx,at,o.action);
 if(o.action==='eraseLine')return applyErase(ctx,o,at);
 if(o.action==='lanternBeacon')return applyLanternBeacon(ctx);
 if(o.action==='lineZip')return applyLineZip(ctx);
 if(o.action==='eaveDrop')return applyEave(ctx);
 if(o.action==='marshPole')return applyMarshPole(ctx);
 if(o.action==='shallowWalk'){p.subclassWaterWalkUntil=s.time+6*(api.wallRate??.3);return true;}
 if(['fieldBurial','digCover','digEscape'].includes(o.action))return applyBurial(ctx,o,at);
 if(o.action==='fortress')return applyFortress(ctx,at);
 if(o.action==='phalanx')return applyPhalanx(ctx,at);
 if(o.action==='marrow')return applyMarrow(ctx,at);
 if(o.action==='charnelRam')return applyCharnel(ctx,at);
 if(o.action==='cartCharge')return applyCartCharge(ctx,o);
 if(o.action==='wheelChock'||o.action==='cartLock'&&ctx.plan.ops.some(q=>q.action==='wheelChock'))return applyWheelChock(ctx,at);
 if(o.action==='graftArmor')return applyGraftArmor(ctx,at);
 if(o.action==='immortalEqualize')return immortalEqualize(ctx);
 if(o.action==='immortalNova')return immortalNova(ctx);
 if(o.action==='ichor')return applyIchor(ctx,at);
 if(o.action==='miasma')return applyMiasma(ctx,at);
 if(o.action==='leech')return applyLeech(ctx,o);
 if(o.action==='rigor')return applyRigor(ctx);
 if(o.action==='overclock')return applyOverclock(ctx,at);
 if(o.action==='necroTurret')return applyNecroTurret(ctx,at);
 if(o.action==='rigUpgrade'){
  const n=rigTargets(ctx,at)[0];if(!n)return false;
  if(o.upgrade==='pilot')return enableBoneRig(s,n);
  n.rigSlamArmed=true;return true;
 }
 if(o.action==='chassisCharge')return armBoneCharge(s,p,at,api.golemRuntime,{range:ctx.plan.range??2.5,dice:o.dice});
 if(o.action==='chassisUpgrade'){
  const ride=boneChassisFor(s,p),n=ride?.golemId==='class-bone-chassis'&&ride.ownerId===p.id?ride:minions(ctx,at,{subtype:'bone-chassis'}).find(g=>gap(g,at)<=1.5);if(!n)return false;
  (n.chassisUpgrades??={})[o.upgrade]=true;return true;
 }
 if(o.action==='wardDispel'){
  const w=earthWards(ctx,at,o)[0];if(!w||o.quick&&api.quickWardCheck?.(s,p,w)!==true)return false;
  const result=dispelMaterialEarthWall(s,w,api);if(!result)return false;
  if(result.energy>0)p.subclassDispelCredit={amount:result.energy,until:s.time+6*(api.wallRate??1)};
  api.cue?.(s,{...at,mode:'impact',color:'#c5b5df',name:'Earth ward shattered',radius:1,lifetime:.45});return true;
 }
 if(o.action==='wardAbsorb'){
  const credit=p.subclassDispelCredit,cap=api.maxMana?.(s,p)??p.mana;
  if(!credit||credit.until<=s.time||credit.amount<=0||cap<=p.mana)return false;
  p.mana=Math.min(cap,p.mana+credit.amount);delete p.subclassDispelCredit;return true;
 }
 if(o.action==='thrallBurst'){
  if(thrallBurstPlans.has(ctx.plan))return true;
  const g=ownThralls(ctx,at,o)[0];if(!g)return false;
  thrallBurstPlans.add(ctx.plan);
  const ops=ctx.plan.ops?.filter(x=>x.action==='thrallBurst')??[o],damage=ops.filter(x=>x.damage).reduce((n,x)=>n+worldRoll(s,x),0),push=Math.max(0,...ops.map(x=>x.push??0));
  const radius=clamp(Math.max(1.5,...ops.map(x=>x.burstRadius??1.5)),.5,6),origin={x:g.x,y:g.y,inside:g.inside??null,houseHeight:g.houseHeight??0};
  g.hp=0;handleElementalGolemDeath(s,g,api.golemRuntime);
  for(const n of api.near(s,origin.x,origin.y,radius)){
   if(n===p||n.hp<=0||gap(n,origin)>radius||!api.sameSpace(s,n,origin)||!api.golemRuntime.hostile(s,p,n)||api.golemRuntime.cover(s,origin,n))continue;
   if(damage){const acid=Math.ceil(damage/2),necrotic=damage-acid;
    api.golemRuntime.damage(s,p,n,acid,{id:'purge-boil',name:'Purge Boil acid',damageType:'acid'},origin);
    if(necrotic&&n.hp>0)api.golemRuntime.damage(s,p,n,necrotic,{id:'purge-boil',name:'Purge Boil necrotic',damageType:'necrotic'},origin);
   }
   if(push>0&&n.hp>0){const dx=n.x-origin.x,dy=n.y-origin.y,len=Math.hypot(dx,dy)||1;api.golemRuntime.displace(s,n,dx/len*push,dy/len*push);}
  }
  api.cue?.(s,{...origin,mode:'impact',name:'Purge Boil',color:'#91b868',radius,lifetime:.65});return true;
 }
 if(o.action==='glassTile'||o.action==='glassVitrify'){
  const rows=glassTerrainRows(ctx,at,o);
  if(o.action==='glassTile'&&(!rows.length||!api.payTrap(p,{glass:Math.ceil(rows.length/4)})))return false;
  for(const h of rows){const k=hexKey(h.q,h.r);s.fineEarth[k]={...s.fineEarth[k],magicMaterial:'glass'};}
  if(rows.length)api.terrainChanged(s,rows);
  const targets=o.action==='glassVitrify'?glassVitrifyTargets(ctx,at,o):[];
  for(const a of targets)api.golemRuntime.damage(s,p,a,Math.max(1,q),{id:ctx.plan.ability.id,name:ctx.plan.ability.name,weights:{F:1},damageType:'fire'},at);
  return rows.length>0||targets.length>0;
 }
 if(o.action.startsWith('glass'))return applySubclassGlass(ctx,o,at);
 if(o.action==='veilDispel')return dispelElementalVeils(s,at,clamp(o.radius??3,.5,7),o.kinds??null)>0;
 if(o.action==='veilCreate'){
  const kind=o.subtype??'smoke',ink={smoke:'#686460',steam:'#c8dddd',darkness:'#242035',spiritFog:'#8593b2',gas:'#748d52'}[kind];
  if(!ink)return false;
  // The parent subclass cast already paid the source/mana. Field jobs
  // must not draw those resources a second time or invoke material impacts
  // (e.g. a harmless smoke veil may not ignite real terrain).
  const runtime={...api.golemRuntime,prepareMaterials:()=>null,materials:()=>false};
  const phase={mode:'field',trigger:'release',anchor:'caster',radius:clamp(o.radius??3,.25,7),duration:clamp(o.duration??6,.3,24),
   interval:o.interval??1,speed:o.speed??0,range:o.travel??ctx.plan.range,veil:o.cover===false?0:clamp(o.veil??1,0,1),veilKind:kind,
   status:o.status??[],allyCleanseIds:o.cleanseIds??[],damage:o.damage===true?q:0,heal:o.heal===true?q:0,healBudget:o.heal===true?q*6:0};
  return releaseElementalEffect(s,{sourceId:p.id,actor:p,origin:at,dir:ctx.v,power:1,fundedSeconds:0},
   {kind:'spell',name:ctx.plan.ability.name,recipe:o.element??'A',elements:[o.element??'A'],profile:{id:ctx.plan.ability.id,color:ink,weights:o.damageType==='fire'?{F:1}:{}},effect:{phases:[phase]}},runtime);
 }
 if(o.action.startsWith('trap'))return applySubclassTrap(ctx,o,at);
 if(['trailTrack','trailMask','ectoTrail'].includes(o.action))return applyTrail(ctx,o);
 if(['revealHidden','shareReveal','track','revealStats'].includes(o.action))return applySubclassScout(ctx,o);
 if(terrainActions.has(o.action)){
  if(o.action==='terrainChasm'&&chasmCasts.has(ctx.plan))return true;
  const f=faultPlan(ctx,o);if(faultCasts.has(ctx.plan)&&f)return true;if(f)o=f;
  const cells=[],bank=s.fineEarth;
  let occupied=Object.keys(bank).length;
  for(const h of o.action==='terrainChasm'?chasmRows(ctx,at,o):terrainRows(ctx,at,o)){
   if(f&&!api.chasmTerrainLegal(s,p,h))continue;
   const key=hexKey(h.q,h.r),prior=bank[key];
   if(!prior&&occupied>=VOXEL_EDIT_MAX)continue;
   const row={...prior};
   if(o.action==='terrainClear'){
    row.magicGrade=(row.magicGrade??0)-(row.subclassRubble??0);
    // Only subtract the actual rubble deposit, preserving earlier authored
    // grade/material edits and never erasing a real excavation or foundation.
    if(Object.hasOwn(row,'subclassRubbleMaterialPrior')&&row.magicMaterial==='stone'){if(row.subclassRubbleMaterialPrior==null)delete row.magicMaterial;else row.magicMaterial=row.subclassRubbleMaterialPrior;}
    else if(row.magicMaterial==='stone'&&Math.abs(row.magicGrade)<.005&&!row.magicCut)delete row.magicMaterial;
    delete row.subclassRubble;delete row.subclassRubbleMaterialPrior;
   }else{
    const depth=clamp(f?.amount??(q||.25),.08,2);
    const delta=o.action==='terrainPit'?-depth: o.action==='terrainRubble'?depth*(.42+.58*Math.sin(h.q*5.23+h.r*7.74)**2):depth;
    if(o.action==='terrainRubble'){if(!(row.subclassRubble>0))row.subclassRubbleMaterialPrior=row.magicMaterial??null;row.subclassRubble=(row.subclassRubble??0)+delta;}
    row.magicGrade=(row.magicGrade??0)+delta;
    if(o.action==='terrainChasm'){
     if(!row.subclassChasm)s.subclassChasmCount=(s.subclassChasmCount??0)+1;
     const cut=clamp(q||1.4,1.2,2);
     row.magicGrade=Math.min(row.magicGrade??0,-cut);row.magicCut=Math.max(row.magicCut??0,cut);row.magicFault=true;row.subclassChasm=true;
    }else if(o.action==='terrainPit'){row.magicFault=true;row.magicCut=(row.magicCut??0)+depth;}
    else row.magicMaterial='stone';
   }
   if(!prior)occupied++;
   bank[key]=row;cells.push(h);
  }
  if(cells.length){if(f){if(f.sharp)markSharpChasm(s,p,cells,api,'fault');faultCasts.add(ctx.plan);}if(o.action==='terrainChasm'){if(mergedChasm(ctx,o).sharp)markSharpChasm(s,p,cells,api);chasmCasts.add(ctx.plan);}api.terrainChanged(s,cells);changed=true;}
 }else if(o.action==='structureDamage'||o.action==='structureCollapse'||o.action==='doorBreak'||o.action==='doorSeal'||o.action==='doorHardware'){
  for(const {obj,pt,kind} of structureRows(ctx,o,at)){
   if(kind==='wall')changed=api.damageWall(s,obj,o.action==='doorBreak'&&o.instant?(obj.hp??9999):Math.max(1,q))||changed;
   else if(o.action==='structureCollapse'){changed=api.collapseChimney?.(s,obj,pt,p)||changed;
   }else if(o.action==='structureDamage'){
    api.structureDamage(s,obj,Math.max(1,q),physicalCast(ctx),pt);changed=true;
   }else if(o.action==='doorHardware'){
    if(obj.door.locked&&!obj.door.lockBroken){obj.door.lockBroken=true;obj.door.locked=false;delete obj.door.unlockedUntil;}
    else{obj.door.hingeBroken=true;obj.door.open=true;obj.door.locked=false;delete obj.door.closeAt;}
    api.changed(s);changed=true;
   }else if(o.action==='doorBreak'){
    obj.door.hp=Math.max(0,obj.door.hp-(o.instant?obj.door.hp:Math.max(1,q)));
    if(obj.door.hp===0){obj.door.open=true;obj.door.locked=false;delete obj.door.closeAt;}
    api.changed?.(s);changed=true;
   }else if(o.action==='doorSeal'){
    // Seal via the same persistent locked/closed state used by ordinary doors.
    // No new obstruction around an unrelated actor.
    obj.door.open=false;obj.door.locked=true;delete obj.door.closeAt;delete obj.door.unlockedUntil;
    api.changed?.(s);changed=true;
   }
  }
 }else if(o.action==='cartLock'){
  const row=chockTargets(ctx,at,o)[0];
  if(row){const n=row.controller,save=n&&n!==p?1+Math.floor(hash(s.seed??0,s.serial??0,Math.floor(s.time*100),9371)*20)+Math.min(10,Math.max(0,Math.floor(((n.stats?.strength??1)-10)/2))):0;
   if(save<(o.dc??18)){row.obj.subclassLockedUntil=s.time+(o.duration??6)*(api.wallRate??1);changed=true;}
   else p.elementalNotice='The driver resisted the wheel chock.';
  }
 }else if(o.action==='repairGear'){
  for(const g of repairRows(at,o)){g.durability=Math.min(g.maxDurability,g.durability+Math.max(1,q||10));changed=true;}
 }else if(o.action==='waterDrain'){
  const take=drainFineWaterCells(s,local(ctx,at,clamp(o.radius??1,.5,6)),clamp(Math.floor(q||6),1,80));
  // Drained water returns to the realm ocean ledger rather than being destroyed.
  if(take.packets){if(!returnFineOceanWater(s,take.packets*FINE_WATER_BUCKET)){s.subclassRetainedWater=(s.subclassRetainedWater??0)+take.packets;}changed=true;}
 }else if(o.action==='waterFill'){
  // The elemental dispatcher paid real Water-source packets for this cast.
  // Use only the actual debited packets; never manufacture water.
  const stock=ctx.cast?.materials?.waterPackets??0;
  const count=Math.min(stock,clamp(Math.floor(q||6),1,80));
  let left=count;
  for(const h of waterPlacementRows(ctx,at,o)){
   if(left<=0)break;
   if(pourFineWater(s,h.x,h.y,1)){changed=true;left--;}
  }
  if(ctx.cast?.materials){
   const remain=stock-(count-left);
   if(remain>0&&!returnFineOceanWater(s,remain*FINE_WATER_BUCKET))s.subclassRetainedWater=(s.subclassRetainedWater??0)+remain;
   ctx.cast.materials.waterPackets=0;
  }
 }else if(o.action==='graftHarvest'){
  const d=corpses(ctx,at,o).find(d=>canHarvestGraft(s,p,d,o.subtype,api,Math.max(o.radius??2.5,2.5)));
  changed=!!d&&harvestGraft(s,p,d,o.subtype,api,Math.max(o.radius??2.5,2.5));
 }else if(o.action==='graftReaction'){
  changed=armGraftHarvest(p);
 }else if(o.action==='graftExpand'){
  changed=expandGraftSatchel(p);
 }else if(o.action==='graftBind'){
  if(o.rapid&&rapidGrafts.has(ctx.plan))return true;
  const spot=summonSpot(ctx,at,'graft'),g=spot&&bindGraft(s,p,spot,api,o.parts??2);changed=!!g;
  if(g&&o.rapid){
   const variants=ctx.plan.ops.filter(q=>q.action==='graftBind'&&q.rapid),has=m=>variants.some(q=>q.rapid===m);
   rapidGrafts.add(ctx.plan);
   if(has('shield'))applyElementalStatus(s,g,{id:'shield',duration:6,magnitude:Math.max(1,Math.min(6,ctx.value)),classStatus:true},p,api.golemRuntime);
   if(has('immediate'))activateRapidGraft(s,g,p,api.golemRuntime);
   else g.nextHit=s.time+1.5*(api.wallRate??.3);
  }
 }else if(o.action==='summon'){
  if(groupSummoned.has(ctx.plan))return true;
  const rows=graveSummonPlan(ctx);
  if(rows){const created=[];for(const {q,o:entry}of rows){const g=summonSubclassMinion(s,p,entry.subtype,q,api.golemRuntime,null,{duration:entry.duration});if(!g){for(const g of created)delete s.elementalGolems[g.id];return false;}created.push(g);}
   groupSummoned.add(ctx.plan);return true;}
  const spot=summonSpot(ctx,at,o.subtype);
  if(spot)changed=!!summonSubclassMinion(s,p,o.subtype,spot,api.golemRuntime,null,{duration:o.duration});
 }else if(o.action==='corpseRaise'){
  for(const d of corpses(ctx,at,o).slice(0,o.all?12:1)){
   const spot=summonSpot(ctx,d,'thrall');
   if(spot)changed=!!summonSubclassMinion(s,p,'thrall',spot,api.golemRuntime,d,{duration:o.duration})||changed;
  }
 }else if(o.action==='minionHeal'){
  const g=minions(ctx,at,o).find(g=>g.hp<g.maxHp);
  if(g){api.golemRuntime.heal?.(s,p,g,Math.max(1,q));changed=true;}
 }else if(o.action==='soulHarvest'){
  const d=corpses(ctx,at,o)[0];if(d&&coreCreditSoul(p)>0){d.corpse.soulHarvested=true;changed=true;}
 }else if(o.action==='corpseLoot'){
  const d=corpses(ctx,at,o).find(d=>api.canLootCorpse?.(s,p,d,ctx.plan.range)&&Object.values(d.pack??{}).some(n=>n>0));
  if(d)for(const [item,count] of Object.entries(d.pack??{}))if(count>0)
   changed=api.loot(s,p,d,{mode:'take',source:{item,qty:Math.min(999,Math.floor(count))},target:{container:'pack'}}).ok||changed;
 }else if(o.action==='extinguishArea'){
  const radius=clamp(o.radius??3,.5,6);
  api.light(s,p,at,o.nonMagicalOnly?'extinguishNonMagical':'extinguish',radius,1);
  if(!o.nonMagicalOnly)for(const [id,f] of Object.entries(s.elementalWorld?.fires??{}))
   if(api.sameSpace(s,at,f)&&gap(at,f)<=radius)delete s.elementalWorld.fires[id];
  changed=true;
 }
 if(changed)api.cue?.(s,{...at,mode:'impact',radius:clamp(o.radius??.8,.4,6),color:o.element==='W'?'#54bfd3':'#bca17c',lifetime:.5,name:ctx.plan.ability.name});
 return changed;
}
