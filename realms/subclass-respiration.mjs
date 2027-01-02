import {terrainHex} from './hex-grid.mjs';
import {fineWaterCell} from './fine-water.mjs';
import {soilWaterlogged} from './soil-moisture.mjs';
import {groundHeight,waterSurfaceLevel,terrain,waterCapacity,realmGroundSupport,roadSurfaceHeight} from './world.mjs';
import {actorBoat} from './boats.mjs';
export function naturalSwimDepth(s,n,x=n?.x,y=n?.y){
 if(!(n?.role>=2)||!(n.hp>0)||n.ghost||n.dead||n.offline||n.rescue||n.rest||n.inside||n.fortWall||n.bridgeUnder||n.livestockMount||n.chassisRide||n.bodyCart||n.tradeCart||n.bodyCarry||n.carryingPlayerRole||n.carryIce||n.boatCarry||actorBoat(s,n)||n.subclassRopeLift>0||n.subclassWingCarrier||!Number.isFinite(x+y))return 0;
 const [q,r]=terrainHex(x,y),u=Math.floor(x),v=Math.floor(y),kind=terrain(s,u,v);
 if(kind!=='ocean'&&kind!=='sand'&&kind!=='river'&&!s.fineWater?.[q+','+r]&&!s.voxelWater?.[u+','+v]&&!s.waterFeeds?.[u+','+v]&&(s.fineWaterVersion===1||waterCapacity(s,u,v)<=0))return 0;
 const c=s.fineWaterVersion===1?fineWaterCell(s,q,r):null,head=c?(c.ice?null:c.head):waterSurfaceLevel(s,u,v);
 return Number.isFinite(head)?Math.max(0,head-realmGroundSupport(s,x,y,n.bridgeUnder)):0;
}
// A swimmer floats horizontally at the actual free-water surface. This
// uses current physical depth, not a fixed cosmetic lift or teleport.
export function realmSwimLift(s,n,x=n?.x,y=n?.y){
 if(actorBoat(s,n))return 0;
 const natural=naturalSwimDepth(s,n,x,y);if(natural>.55&&!n.swimExhausted&&(n.stamina??100)>0)return Math.max(0,natural-.10);
 if(!(n?.subclassSwimUntil>s.time||n?.subclassFloatUntil>s.time)||!(n.hp>0)||n.ghost||n.dead||n.offline||n.rescue||n.rest||n.inside||n.fortWall||n.bridgeUnder||n.livestockMount||n.chassisRide||n.bodyCart||n.tradeCart||n.bodyCarry||n.carryingPlayerRole||n.carryIce||n.subclassRopeLift>0||n.subclassWingCarrier||!Number.isFinite(x+y))return 0;
 const bed=realmGroundSupport(s,x,y,n.bridgeUnder),cell=s.fineWaterVersion===1?fineWaterCell(s,...terrainHex(x,y)):null;
 const head=cell?(cell.ice?null:cell.head):waterSurfaceLevel(s,Math.floor(x),Math.floor(y));
 return Number.isFinite(head)&&head-bed>.55?Math.max(0,head-bed-.10):0;
}
// Real saturated mud permits a controlled crouched sink, not unrestricted
// invisibility or passage underground. Dry ground, deep water and standing
// immediately end the actual lowered silhouette.
export function realmSiltSite(s,n){
 if(!n?.hp||n.dead||n.ghost||n.offline||n.inside||n.fortWall||n.mount||n.livestockMount||n.chassisRide||n.bodyCart||n.tradeCart||n.rescue||n.rest||n.subclassRopeLift>0||n.subclassWingLift>0||!soilWaterlogged(s,n.x,n.y))return false;
 if(!n.bridgeUnder&&roadSurfaceHeight(s,n.x,n.y)!==null)return false;
 const w=s.fineWaterVersion===1?fineWaterCell(s,...terrainHex(n.x,n.y)):null;
 return !w?.ice&&!(w?.depth>.55);
}
export function realmSiltDepth(s,n){
 return n?.subclassSiltHideUntil>s.time&&n.sneaking&&realmSiltSite(s,n)? .26:0;
}
export function realmSwimCross(s,n,x,y){
 const near=naturalSwimDepth(s,n),far=naturalSwimDepth(s,n,x,y);
 if(near>.04||far>.04){const a=realmGroundSupport(s,n.x,n.y,n.bridgeUnder)+near,b=realmGroundSupport(s,x,y,n.bridgeUnder)+far;return Math.abs(a-b)<.45;}
 const a=realmSwimLift(s,n);if(!(a>0))return false;
 const b=realmSwimLift(s,n,x,y);
 return b>0&&Math.abs(realmGroundSupport(s,n.x,n.y,n.bridgeUnder)+a-realmGroundSupport(s,x,y,n.bridgeUnder)-b)<.45;
}
// Environmental respiratory simulation. Only living breathing actors in
// actual water or inhalable clouds consume breath; dry uninvolved actors
// acquire no record. Work is batched to one authority pass per wall second.
export function stepRealmRespiration(s,wallDt,api){
 if(!(wallDt>0)||!Number.isFinite(wallDt))return;
 s.subclassBreathAccum=(s.subclassBreathAccum??0)+wallDt;
 if(s.subclassBreathAccum<1-1e-7)return;
 const elapsed=Math.min(2,s.subclassBreathAccum);s.subclassBreathAccum=Math.max(0,s.subclassBreathAccum-elapsed);
 const context=api.context?.(s);
 for(const n of api.actors(s)){
  if(!api.breathes(n)){if(n.subclassBreath)delete n.subclassBreath;continue;}
  const capacity=12+Math.min(6,Math.max(0,api.endurance(n)-1)*.5);
  const prior=n.subclassBreath?.life===api.life(n)?n.subclassBreath:null;
  let remaining=prior?Math.min(capacity,Math.max(0,prior.remaining)):capacity;
  const exposure=api.exposure(s,n,context);
  const supplied=api.tank?.(s,n,elapsed,exposure)??0;
  const factor=api.buff(s,n,'breathCapacity')>0?3:1;
  if(!exposure){
   if(!prior)continue;
   remaining=Math.min(capacity,remaining+elapsed*4);
   if(remaining>=capacity-1e-6){delete n.subclassBreath;continue;}
   n.subclassBreath={life:api.life(n),remaining,capacity,factor,exposure:null};continue;
  }
  const rate=exposure==='smoke'?.65:1;
  const need=Math.max(0,elapsed-supplied)*rate/factor,unfunded=Math.max(0,need-remaining);
  remaining=Math.max(0,remaining-need);
  n.subclassBreath={life:api.life(n),remaining,capacity,factor,exposure};
  if(unfunded>0){
   const damage=unfunded*factor/rate*4*(1-Math.max(0,Math.min(1,api.buff(s,n,'suffocationResist'))));
   if(damage>0)api.damage(s,n,damage,exposure);
  }
 }
}
