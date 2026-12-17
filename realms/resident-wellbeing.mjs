import {FOOD_NUTRITION} from './food-items.mjs';
// Realm-time civilian schedules and a private rolling wellbeing history.
import {DAY,realmCalendarDate} from './world.mjs';
import {JOBS} from './rules.mjs';

const rwOwn=(obj,key)=>obj&&Object.hasOwn(obj,key)?obj[key]:null;
const rwClamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const rwWrap=h=>((h%24)+24)%24;
const rwStatic={school:[22,8,12],tavern:[0,11,22],bank:[22,9,18],market:[22,8,17],merchant:[22,8,17]};
const rwHash=id=>{let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const rwFood=Object.keys(FOOD_NUTRITION);
const rwDrink=['water','ale','cider','wine','tea','milk'];
const rwHours=DAY/24,rwSlot=rwHours/4,rwDaySlots=96,rwSurvey=DAY/6;
const rwCache=new WeakMap();

export function enableResidentWellbeing(s){
 if(s.residentWellbeingVersion===1)return false;
 s.residentWellbeingVersion=1;return true;
}
export function residentRoutineEligible(s,n){
 const f=rwOwn(s.buildings,n?.flag);
 return s.residentWellbeingVersion===1&&n?.hp>0&&!n.paused&&!n.child&&!n.role&&!n.unit&&!n.watch&&!n.leader&&!n.creature&&
  !n.royalTitle&&!n.royalDeputy&&!n.party&&!n.event&&!n.messenger&&!n.campDuty&&n.settled&&
  f?.type==='flag'&&f.hp>0;
}
export function residentRoutineJob(s,n){
 const place=rwOwn(s.buildings,n?.job);
 return n?.advisor?'advisor':n?.civicVocation==='merchant'?'merchant':n?.customJob?'planter':
  place?.hp>0&&!place.buried&&place.flag===n?.flag&&rwOwn(JOBS,place.type)?place.type:null;
}
export function validateResidentRoutine(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const {sleep,work,relax}=raw;
 if(![sleep,work,relax].every(h=>Number.isSafeInteger(h)&&h>=0&&h<24))return null;
 const asleep=rwWrap(work-sleep),onShift=rwWrap(relax-sleep);
 return asleep>0&&onShift>asleep?{sleep,work,relax}:null;
}
export function residentRoutine(s,n){
 const job=residentRoutineJob(s,n);
 if(!job){
  const h=rwHash(n.id);
  return {sleep:21+h%3,work:7+(h>>>4)%3,relax:16+(h>>>6)%4};
 }
 const saved=validateResidentRoutine(n.residentRoutine)??validateResidentRoutine(rwOwn(s.buildings,n.job)?.businessHours);
 if(saved)return saved;
 const [sleep,work,relax]=rwOwn(rwStatic,job)??[22,7,18];
 return {sleep,work,relax};
}
export function residentRoutinePhase(s,n){
 if(!residentRoutineEligible(s,n))return null;
 let c=rwCache.get(s);
 if(!c){c={};rwCache.set(s,c);}
 if(c.time!==s.time){c.time=s.time;const {hour,minute}=realmCalendarDate(s);c.hour=hour+minute/60;}
 const {sleep,work,relax}=residentRoutine(s,n),h=rwWrap(c.hour-sleep);
 return h<rwWrap(work-sleep)?'sleep':h<rwWrap(relax-sleep)?'work':'relax';
}
export function residentRoutineWorking(s,n,legacy=true){
 const phase=residentRoutinePhase(s,n);
 return phase?phase==='work':legacy;
}

// Sample elapsed in-world time in a bounded circular window. A tracked bed
// is required. Sleep is never inferred from an assigned schedule or scored
// negatively before a full 24 hours of actual observation.
function rwPop(v){
 v-=((v>>>1)&0x55555555);v=(v&0x33333333)+((v>>>2)&0x33333333);
 return (((v+(v>>>4))&0x0f0f0f0f)*0x01010101)>>>24;
}
export function recordResidentRest(n,clock,sleeping){
 const at=Math.floor(clock/rwSlot),last=n.residentRest;
 if(!Number.isSafeInteger(at))return;
 if(!last||!Array.isArray(last.bits)||last.bits.length!==3||!Number.isSafeInteger(last.at)||!Number.isSafeInteger(last.span)||
    at<last.at||at-last.at>4){
  n.residentRest={at,bits:[0,0,0],span:0,sleeping:!!sleeping};return;
 }
 if(at!==last.at){
  for(let i=last.at;i<at;i++){
   const k=((i%rwDaySlots)+rwDaySlots)%rwDaySlots,w=k>>>5,b=1<<(k&31);
   last.bits[w]=last.sleeping?last.bits[w]|b:last.bits[w]&~b;
  }
  last.span=Math.min(rwDaySlots,last.span+(at-last.at));last.at=at;
 }
 last.sleeping=!!sleeping;
}
export function residentRestHours(n){
 const a=n?.residentRest;
 return a?.span===rwDaySlots&&Array.isArray(a.bits)&&a.bits.length===3?a.bits.reduce((total,b)=>total+rwPop(b),0)/4:null;
}

// Reindex amenities only at coarse calendar intervals. Memoize results by
// residence so housemates do not rescan the same stores/seats. Raw values
// never leave the host. This is an availability estimate, never a stock debit.
function rwAmenitiesIndex(s,clock){
 let cache=rwCache.get(s);
 if(!cache){cache={};rwCache.set(s,cache);}
 const band=Math.floor(clock/rwSurvey);
 if(cache.band===band&&cache.amenities)return cache.amenities;
 cache.band=band;
 const towns=new Map(),byHome=new Map(),district=flag=>{
  if(!towns.has(flag))towns.set(flag,[]);
  return towns.get(flag);
 };
 for(const b of Object.values(s.buildings)){
  if(!b?.hp||b.hp<0||b.buried||!b.flag)continue;
  const stock=b.stock??{},available=b.type==='store'||b.type==='granary'||b.type==='tavern'||b.type==='market'||b.type==='gatherer';
  const food=available?rwFood.filter(k=>stock[k]>0):[],water=available?rwDrink.filter(k=>stock[k]>0):[];
  const job=rwOwn(JOBS,b.type)?b.type:null;
  const leisure=b.type==='tavern'?'tavern':b.type==='market'?'market':null;
  if(food.length||water.length||job||leisure||b.type==='well')district(b.flag).push({x:b.x,y:b.y,food,water,job,leisure,well:b.type==='well'});
 }
 for(const seat of Object.values(s.outdoorFurniture??{})){
  if(!seat||seat.hp===0||!Number.isFinite(seat.x+seat.y))continue;
  const className=String(seat.kind??seat.type??seat.item??seat.recipe??'');
  const tag=/bench|stool|chair|seat|table|campfire/i.exec(className)?.[0]?.toLowerCase();
  const flag=seat.flag??rwOwn(s.buildings,seat.building)?.flag;
  if(flag&&tag)district(flag).push({x:seat.x,y:seat.y,food:[],water:[],leisure:tag});
 }
 for(const f of Object.values(s.buildings)){
  if(f?.type!=='flag'||f.hp<=0||!f.marketZone)continue;
  const x=Number.isFinite(f.marketZone.x)?f.marketZone.x:f.x,y=Number.isFinite(f.marketZone.y)?f.marketZone.y:f.y;
  district(f.id).push({x,y,food:[],water:[],leisure:'market',job:'merchant'});
 }
 return cache.amenities={towns,byHome};
}
function rwAmenityScore(s,n,f,clock){
 const {towns,byHome}=rwAmenitiesIndex(s,clock),home=rwOwn(s.buildings,n.home),h=home?.hp>0&&!home?.buried?home:f;
 if(byHome.has(h.id))return byHome.get(h.id);
 const food=new Set(),drinks=new Set(),work=new Set(),leisure=new Set();
 for(const a of towns.get(f.id)??[]){
  if((h.x-a.x)**2+(h.y-a.y)**2>48**2)continue;
  for(const k of a.food)food.add(k);
  for(const k of a.water)drinks.add(k);
  if(a.well)drinks.add('water');
  if(a.job)work.add(a.job);
  if(a.leisure)leisure.add(a.leisure);
 }
 const value=(food.size?8+Math.min(4,food.size-1)*2:-11)+(drinks.size?8+Math.min(3,drinks.size-1)*2:-12)+
  (work.size?3+Math.min(4,work.size)*2:-8)+(leisure.size?5+Math.min(4,leisure.size-1)*2:-6);
 byHome.set(h.id,value);return value;
}
export function noteResidentTreatment(n,flag,source,delta){
 if(!n||n.flag!==flag||typeof source!=='string'||!Number.isFinite(delta))return;
 const previous=n.residentTreatment;
 n.residentTreatment={flag,source,value:rwClamp((previous?.flag===flag&&previous.source===source?previous.value:0)+delta,-26,26)};
}
export function reviewResidentWellbeing(s,n,clock,heldSleep,source,favor){
 if(!residentRoutineEligible(s,n))return;
 // First NPC ticks are distributed over the survey interval by stable ID.
 recordResidentRest(n,clock,heldSleep);
 const f=s.buildings[n.flag],slice=Math.floor(clock/rwSurvey+rwHash(n.id)%32/32);
 const old=n.residentWellbeing;
 if(old?.flag===f.id&&old.source===source&&old.slice===slice)return;
 const home=rwOwn(s.buildings,n.home),hasHome=home?.hp>0&&!home?.buried;
 const job=residentRoutineJob(s,n),routine=residentRoutine(s,n);
 const leisure=rwWrap(routine.sleep-routine.relax),work=rwWrap(routine.relax-routine.work);
 const rest=residentRestHours(n),agree=rwClamp(favor??0,0,100)/100;
 const treatment=n.residentTreatment?.flag===f.id&&n.residentTreatment.source===source?n.residentTreatment.value:0;
 const fatigue=rest==null?0:rest>=6?4+Math.min(4,rest-6):-(6-rest)*(4.6-2.1*agree);
 const needs=(Number.isFinite(n.food)&&n.food<25?-8:0)+(Number.isFinite(n.water)&&n.water<25?-8:0);
 const raw=57+(hasHome?7:-10)+(job?3:-3)+rwAmenityScore(s,n,f,clock)+
  (leisure>=3?5:-(3-leisure)*4)-Math.max(0,work-12)*2+fatigue+needs+treatment+agree*8;
 n.residentWellbeing={flag:f.id,source,slice,score:Math.round(rwClamp(raw,0,100))};
}
export function residentWellbeingLabel(score){
 return !Number.isFinite(score)?'Not assessed yet':score>=75?'Content':score>=50?'Settled':score>=30?'Uneasy':'Dissatisfied';
}
export function townWellbeingLabel(s,residents){
 if(s.residentWellbeingVersion!==1)return null;
 let score=0,seen=0;
 for(const n of residents){
  const memo=n.residentWellbeing;
  if(!residentRoutineEligible(s,n)||memo?.flag!==n.flag||!Number.isFinite(memo.score))continue;
  score+=memo.score;seen++;
 }
 return residentWellbeingLabel(seen?score/seen:null);
}
