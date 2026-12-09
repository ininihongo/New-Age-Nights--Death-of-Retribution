// A player takes a shift, not control of the town's inventory or mobile AI.
// Tasks are resolved from current authoritative targets; only the worker sees the card.
import {JOBS,MILITARY,display} from './rules.mjs';
import {realmCalendarDate} from './world.mjs';
const townOwn=(obj,k)=>obj&&Object.hasOwn(obj,k)?obj[k]:null;
export const TOWN_JOB_LABELS=Object.freeze({...JOBS,civicMerchant:'Market stall vendor',planter:'Planter',advisor:'Advisor',
 barracks:'Infantry',range:'Archer',university:'Battle mage',trapperYard:'Trapper'});
const townHours={school:[8,12],tavern:[11,22],bank:[9,17],market:[8,17],civicMerchant:[8,17],barracks:[6,18],range:[6,18],university:[6,18],trapperYard:[6,18]};
export const townJobLabel=job=>townOwn(TOWN_JOB_LABELS,job)??'Settlement worker';
export const townJobType=job=>job==='planter'?'store':job;
export function townShift(s,job){
 const civil=realmCalendarDate(s),[start,end]=townOwn(townHours,job)??[7,18];
 return {open:civil.hour>=start&&civil.hour<end,start,end,day:(civil.year-1)*365+civil.yearDay};
}
export const townWorkerBody=p=>JSON.stringify([p.life??0,p.familyIdentity??p.possessedBody??p.id]);
export function townEmployment(s,p){
 if(!s?.townShiftsVersion||!p||p.hp<=0||p.ghost||p.offline||p.rescue||p.soulForm)return null;
 const q=p.townEmployment,flag=townOwn(s.buildings,q?.flag),b=townOwn(s.buildings,q?.workplace);
 if(!q||q.body!==townWorkerBody(p)||!townOwn(TOWN_JOB_LABELS,q.job)||flag?.type!=='flag'||!(flag.hp>0)||
    q.ruler!==townRulerKey(s,flag))return null;
 if(q.job==='civicMerchant'?!flag.marketZone?.slots?.length:
    q.job==='advisor'?false:!(b?.hp>0)||b.flag!==flag.id||b.type!==townJobType(q.job)||q.proprietor!==(b.claimedBy??null))
  return null;
 return q;
}
export const townRulerKey=(s,f)=>JSON.stringify([f.owner??null,f.ownerPerson??null,f.faction??null,f.generated??false,f.estateUnclaimed??false]);
export const newTownEmployment=(s,p,f,job,b)=>({body:townWorkerBody(p),flag:f.id,job,workplace:b?.id??null,ruler:townRulerKey(s,f),
 proprietor:b?.claimedBy??null,cargo:{},task:null,next:-1});
const townCargoJobs=new Set(['store','bank','gatherer','lumber','mine']);
export function townWorkSnapshot(s,p,a){
 const e=townEmployment(s,p),t=e?.task;if(!t||!townShift(s,e.job).open)return null;
 if(a.action==='pickup'&&t.kind==='pickup'&&a.id===t.id||
    a.action==='gather'&&t.kind==='gather'&&String(a.target)===t.id||
    a.action==='drawWell'&&t.kind==='well'&&a.id===t.id||
    a.action==='industry'&&['start','claim'].includes(a.mode)&&a.id===e.workplace||
    a.action==='plant'&&e.job==='planter'||e.job==='builder'&&['work','deliverConstruction','clearConstruction'].includes(a.action))
  return {e,items:{...p.pack},task:t};
 return null;
}
const townDumpKinds={bank:['gold'],gatherer:['food','water','fiber','seed','grain','meat'],lumber:['wood','bark','seed','fiber'],mine:['stone','ore','crystal','coal','clay','sand']};
export function noteTownWork(s,p,a,result,before){
 if(!result?.ok||!before||townEmployment(s,p)!==before.e)return;
 const {e,items}=before;
 if(townCargoJobs.has(e.job)){
  for(const [k,n] of Object.entries(p.pack??{})){
   const moved=n-(items[k]??0);if(moved>0&&(e.job==='store'?k!=='gold':townDumpKinds[e.job]?.includes(k)))
    e.cargo[k]=(e.cargo[k]??0)+moved;
  }
 }else if(a.action==='plant'||a.action==='industry'&&a.mode==='claim')e.completed=(e.completed??0)+1;
 e.next=-1;
}
export function limitTownCargo(p,e,available){
 for(const k of Object.keys(e.cargo??={})){
  const n=Math.min(e.cargo[k],available(p,k));if(n>0)e.cargo[k]=n;
  else delete e.cargo[k];
 }
 return e.cargo;
}
const townWorkListings={
 market:['Trade counter','Review the settlement’s market orders. Use the trade counter to plan a shipment and load its goods.'],
 tavern:['Tavern counter','Prepare meals and see to the guests at the tavern counter.'],
 smith:['Forge workbench','Bring the order’s materials to the forge. Make or collect the commissioned work at your station.'],
 school:['Classroom','Attend the class while pupils are present and speak to them to teach today’s lesson.'],
 posthouse:['Posthouse','Check the Posthouse for dispatches and deliver any sealed message already in your care.'],
 advisor:['Claim banner','Speak to residents and review supply, staffing and defense needs near the claim banner.'],
 barracks:['Guard post','Keep watch near your barracks. Respond to nearby danger and protect residents.'],
 range:['Archery post','Keep watch near your archery range and support residents if an enemy approaches.'],
 university:['Ward post','Keep watch near your university, ready to heal allies or defend a ward.'],
 trapperYard:['Trapper yard','Check your equipment, help finish construction, and stand ready to support the war party.'],
 planter:['Seed store','Collect seeds from the storehouse, then plant on suitable claimed ground.'],
 builder:['Construction yard','Check the construction yard for materials and the next active site.'],
};
export function townStationGuide(job){
 if(townOwn(townWorkListings,job))return townWorkListings[job];
 return ['Production station','Bring recipe ingredients to your workstation. Use its normal crafting controls to start work and collect the finished batch.'];
}
export function townJobCandidate(b){
 return b?.hp>0&&b.type!=='flag'&&(Object.hasOwn(JOBS,b.type)||Object.hasOwn(MILITARY,b.type)||b.type==='trapperYard');
}
