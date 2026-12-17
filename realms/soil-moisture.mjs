// Soil owns pore water; the free-water solver owns everything above it.
// One displayed 0.1 unit is 128 integral quanta, matching fine-water.
import {terrainHex,hexKey,hexCenter,neighbors,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';

export const SOIL_TENTH=128, SOIL_CAP=200*SOIL_TENTH;
export const WET_DIRT_TENTH=64;
export const SOIL_SATURATED=1000, SOIL_ROW_LIMIT=24576;
const SOIL_HEALTH_BASE=750, SOIL_SWEEP=2.8, SOIL_BUDGET=144, SOIL_PAINT_WIDTH=4;
const soilRuntime=new WeakMap();
const soilCoords=k=>k.split(',').map(Number);
const soilPoint=(q,r)=>hexCenter(q,r,TERRAIN_HEX_RADIUS);
const soilKeyAt=(x,y)=>hexKey(...terrainHex(x,y));
const soilBand=h=>Math.max(0,Math.min(4,Math.floor(h/200)));
const soilMoistTint=n=>n>=SOIL_CAP?5:n>=SOIL_TENTH*140?4:n>=SOIL_TENTH*70?3:n>=SOIL_TENTH*20?2:n>=SOIL_TENTH*2?1:0;
export const soilWaterQuanta=(s,q,r)=>s.fineSoilVersion===1?s.fineSoil?.[hexKey(q,r)]?.[0]??0:0;
export const soilMoisture=(s,q,r)=>soilWaterQuanta(s,q,r)/(10*SOIL_TENTH);
export const soilHealthAt=(s,x,y)=>(s.fineSoilVersion===1?s.fineSoil?.[soilKeyAt(x,y)]?.[1]??SOIL_HEALTH_BASE:SOIL_SATURATED)/1000;
export const soilShadeBand=(s,x,y)=>soilBand(soilHealthAt(s,x,y)*1000);
export const soilWetShadeBand=(s,q,r)=>soilMoistTint(soilWaterQuanta(s,q,r));
export const soilPaintRevision=(s,cx,cy)=>s.soilPaint?.[hexKey(cx,cy)]??0;
export const soilWaterlogged=(s,x,y)=>s.fineSoilVersion===1&&s.fineSoil?.[soilKeyAt(x,y)]?.[0]>=SOIL_CAP;
export const soilMoistureText=(s,q,r)=>(Math.floor(soilWaterQuanta(s,q,r)/SOIL_TENTH)/10).toFixed(1);
export function validSoilRow(v){
 return Array.isArray(v)&&v.length===3&&Number.isSafeInteger(v[0])&&v[0]>=0&&v[0]<=SOIL_CAP&&
  Number.isSafeInteger(v[1])&&v[1]>=0&&v[1]<=1000&&Number.isFinite(v[2])&&Math.abs(v[2])<=1e12;
}
export function enableSoilHydrology(s){
 if(s.fineSoilVersion===1)return false;
 s.fineSoilVersion=1;
 return true;
}
function soilState(s){
 let m=soilRuntime.get(s);
 if(!m||m.bank!==s.fineSoil){
  const bank=s.fineSoil??=Object.create(null),keys=Object.keys(bank);
  m={bank,count:keys.length,queue:new Set(keys),next:0};soilRuntime.set(s,m);
 }
 return m;
}
const soilMayPrune=s=>s.soilPaintVersion%1024===0&&Object.keys(s.soilPaint).length>8192;
function markSoilPaint(s,q,r){
 const {x,y}=soilPoint(q,r),key=hexKey(Math.floor(x/SOIL_PAINT_WIDTH),Math.floor(y/SOIL_PAINT_WIDTH));
 const map=s.soilPaint??=Object.create(null);
 s.soilPaintVersion=(s.soilPaintVersion??0)+1;
 map[key]=s.soilPaintVersion;
 if(soilMayPrune(s))for(const k of Object.keys(map).slice(0,1536))delete map[k];
}
function writeSoilRow(s,m,q,r,water,health,last){
 const key=hexKey(q,r),old=m.bank[key],oldBand=soilBand(old?.[1]??SOIL_HEALTH_BASE);
 if(!old&&m.count>=SOIL_ROW_LIMIT)return false;
 if(!water&&health===SOIL_HEALTH_BASE){
  if(old){m.count--;delete m.bank[key];m.queue.delete(key);}
 }else{
  if(!old)m.count++;
  m.bank[key]=[water,health,last];m.queue.add(key);
 }
 if(soilBand(health)!==oldBand||soilMoistTint(water)!==soilMoistTint(old?.[0]??0))markSoilPaint(s,q,r);
 return true;
}
// Compost changes the existing soil-health row without altering water volume.
export function amendFarmSoil(s,q,r){
 if(s.fineSoilVersion!==1||!Number.isSafeInteger(q)||!Number.isSafeInteger(r)||Math.abs(q)>2e6||Math.abs(r)>2e6)return false;
 const m=soilState(s),old=m.bank[hexKey(q,r)],water=old?.[0]??0,health=old?.[1]??SOIL_HEALTH_BASE;
 if(health>=930||water>=SOIL_CAP*.93)return false;
 const key=hexKey(q,r),now=s.time??0,bank=(s.husbandry.soilCompost??={});
 for(const id of Object.keys(bank))if(bank[id]<now)delete bank[id];
 if(bank[key]>now||Object.keys(bank).length>=64||!writeSoilRow(s,m,q,r,water,Math.min(1000,health+180),now))return false;
 bank[key]=now+220;
 return true;
}
// Accept water atomically. Free-water deposition can refuse its excess;
// in that case neither volume changes and the donor retains the whole amount.
export function depositSoilWater(s,q,r,quanta,overflow){
 if(s.fineSoilVersion!==1||!Number.isSafeInteger(q)||!Number.isSafeInteger(r)||
    Math.abs(q)>2e6||Math.abs(r)>2e6||!Number.isSafeInteger(quanta)||quanta<=0)return false;
 const m=soilState(s),key=hexKey(q,r),old=m.bank[key];
 if(!old&&m.count>=SOIL_ROW_LIMIT)return false;
 const water=old?.[0]??0,fill=Math.min(quanta,SOIL_CAP-water);
 if(quanta>fill&&(!overflow||!overflow(quanta-fill)))return false;
 return !fill||writeSoilRow(s,m,q,r,water+fill,old?.[1]??SOIL_HEALTH_BASE,old?.[2]??(s.time??0));
}
export function soilDigPlan(s,q,r,take,remaining,material){
 const water=soilWaterQuanta(s,q,r),removed=remaining>0?Math.floor(water*take/remaining):0;
 return {removed,wet:material==='dirt'&&removed>=take*WET_DIRT_TENTH};
}
export function excavateSoilWater(s,q,r,take,plan,dispose){
 if(s.fineSoilVersion!==1||!plan.removed)return false;
 const m=soilState(s),old=m.bank[hexKey(q,r)],spent=plan.wet?take*WET_DIRT_TENTH:0;
 if(!old||plan.removed>old[0]||plan.removed>spent&&!dispose?.(plan.removed-spent))return false;
 return writeSoilRow(s,m,q,r,old[0]-plan.removed,old[1],old[2]);
}
function workableWater(water){return water>=SOIL_TENTH*12&&water<SOIL_CAP*.84;}
function healthyTarget(water){
 return water===SOIL_CAP?0:workableWater(water)?1000:water>SOIL_CAP*.93?475:SOIL_HEALTH_BASE;
}
export function tickSoil(s,{sun=false,raining=false,eligible,canWick,recycle,onHealth,refill}={}){
 if(s.fineSoilVersion!==1||!s.fineSoil)return 0;
 const m=soilState(s);
 if((s.time??0)+1e-7<m.next||!m.queue.size)return 0;
 const now=s.time??0;
 m.next=now+SOIL_SWEEP;
 const work=[];for(const k of m.queue){work.push(k);if(work.length>=SOIL_BUDGET)break;}
 let count=0;
 for(const key of work){
  const old=m.bank[key];m.queue.delete(key);
  if(!old)continue;
  const [q,r]=soilCoords(key),a=soilPoint(q,r),elapsed=Math.min(180,Math.max(0,now-old[2]));
  // Preserve old plant health until the next real soil tick, not a client read.
  // Bound age catch-up after inactive regions re-enter a sweep.
  const compost=s.husbandry?.soilCompost?.[key]>now&&old[0]<SOIL_CAP*.84;
  const target=Math.max(healthyTarget(old[0]),compost?910:0),step=Math.max(0,Math.floor(elapsed*(target===0?5:target<old[1]?1.8:3.1)));
  const health=old[1]+Math.max(-step,Math.min(step,target-old[1]));
  let water=old[0];
  if(water&&sun&&!raining){
   const evaporated=Math.min(water,Math.floor(elapsed*7));
   if(evaporated&&recycle?.(evaporated))water-=evaporated;
  }
  // Shallow capillary transfer follows only an open land edge with a real
  // difference in pore pressure. Offset the preferred neighbour each sweep.
  const spin=((Math.floor(now/SOIL_SWEEP)+q*7+r*3)%6+6)%6;
  if(water&&elapsed>0)for(let i=0;i<6;i++){
   const [u,v]=neighbors[(spin+i)%6],b=soilPoint(q+u,r+v),there=m.bank[hexKey(q+u,r+v)],
    prior=there?.[0]??0,delta=water-prior;
   if(delta<SOIL_TENTH||!eligible?.(b,q+u,r+v)||canWick&&!canWick(a,b))continue;
   const n=Math.min(Math.floor(delta/6),Math.max(1,Math.floor(elapsed*6)),SOIL_CAP-prior);
   if(n>0&&writeSoilRow(s,m,q+u,r+v,prior+n,there?.[1]??SOIL_HEALTH_BASE,there?.[2]??now))water-=n;
   break;
  }
  writeSoilRow(s,m,q,r,water,health,now);
  if(water<SOIL_CAP)refill?.(q,r);
  if(health!==old[1])onHealth?.(q,r,health,old[1]);
  count++;
 }
 return count;
}
