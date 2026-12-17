import {civicRegimentCap,civicCaptainBudget} from './settlement-military.mjs';
import {firstFoodItem,foodAmount,isEdibleFood} from './food-items.mjs';
import {territoryAt} from './territory.mjs';
import {distance,hash,realmDayLength,terrain,foundationFootprint,waterTile,surfaceAt,waterAt,resourceAt,roadAt,cellKey,chunkAt,DAY,realmCalendarTime} from './world.mjs';

const rrLive=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline;
const rrDead=n=>!!n&&(n.dead||n.hp===0);
const rrOk=message=>({ok:true,message});
const rrNo=message=>({ok:false,message});
const rrOwn=(m,id)=>typeof id==='string'&&m&&Object.hasOwn(m,id)?m[id]:null;
const rrRec=s=>s.director?.royalRegiments??{};
const rrTown=(s,f)=>f&&Object.values(s.director?.towns??{}).find(t=>t.flag===f.id);
const rrNext=(s,label)=>'royal:'+label+':'+(++s.director.serial);
const rrWindow=4;
export const MAX_REGIMENT_UNITS=20;
const rrSize=(x,min,max)=>Number.isFinite(x)?Math.max(min,Math.min(max,x)):min;
const rrKinds=new Set(['melee','ranged','magic','engineering']);
const rrRole=n=>rrKinds.has(n?.unit?.kind)?n.unit.kind:rrKinds.has(n?.watch?.kind)?n.watch.kind:'melee';
const rrOrder=(a,b)=>a.id.localeCompare(b.id);

// Commissioning uses actual service, not age. Changing banners starts a
// new service record; experience and existing skill still travel with the unit.
export function regimentService(s,n,faction){
 const now=realmCalendarTime(s);
 if(!Number.isFinite(now))return 0;
 if(n.regimentService?.faction!==faction||!Number.isFinite(n.regimentService?.since))n.regimentService={faction,since:now};
 return rrSize((now-n.regimentService.since)/DAY,0,45);
}
export function regimentCommandWeight({level,skill,days,standing,tours}){
 return 1+rrSize(level,1,10)*.14+rrSize(skill,0,12)*.32+rrSize(days,0,45)*.06+
   rrSize(standing,0,4)*.52+rrSize(tours,0,16)*.12;
}
export function allocateRegimentBudget(commanders,troops,{cap=MAX_REGIMENT_UNITS}={}){
 const max=Math.floor(rrSize(cap,1,MAX_REGIMENT_UNITS)),troopIds=new Set(),leaderIds=new Set(commanders.map(c=>c.unit.id));
 const seats=new Map(),rows=[];
 // Taking a recruit never promotes or removes a different captain.
 for(const t of troops){
  if(leaderIds.has(t.unit.id)||troopIds.has(t.unit.id))continue;
  troopIds.add(t.unit.id);
  let lane=seats.get(t.kind);if(!lane)seats.set(t.kind,lane=[]);lane.push(t.unit);
 }
 for(const c of commanders){
  if(rows.some(r=>r.captain===c.unit.id))continue;
  rows.push({captain:c.unit.id,leader:c.unit,kind:c.kind,weight:regimentCommandWeight(c),members:[c.unit],limit:1,max:Math.min(max,c.cap??max),retained:c.retained??[]});
 }
 rows.sort((a,b)=>b.weight-a.weight||rrOrder(a.leader,b.leader));
 // Give a field-ready pair to each commander when possible. Subsequent
 // slots go to the highest weighted quotient, not an even round-robin.
 for(const [kind,available] of seats){
  const lane=rows.filter(r=>r.kind===kind);
  if(!lane.length||max<2)continue;
  let i=0;
  for(const r of lane){if(i===available.length)break;r.limit++;i++;}
  while(i<available.length){
   let winner=null,score=-Infinity;
   for(const r of lane){
    if(r.limit>=r.max)continue;
    const vote=r.weight/(r.limit-1);
    if(vote>score){score=vote;winner=r;}
   }
   if(!winner)break;
   winner.limit++;i++;
  }
  const supplies=new Map(available.map(n=>[n.id,n]));
  // Keep a soldier in the same regiment unless the new budget needs
  // them elsewhere. Walking around town never reorders the entire levy.
  for(const r of lane)for(const id of r.retained){
   if(r.members.length>=r.limit)break;
   const n=supplies.get(id);
   if(n){r.members.push(n);supplies.delete(id);}
  }
  const remaining=supplies.values();
  for(const r of lane)while(r.members.length<r.limit)r.members.push(remaining.next().value);
 }
 return rows.map(({limit,retained,max,...row})=>row);
}
const rrCaptain=(h,s,n)=>rrLive(n)&&(h.isCaptain?.(s,n)??n.militaryRank==='captain');
const rrArm=n=>!!(n.unit&&n.weapon||n.watch&&(n.weapon||n.watch.issued));
const rrPotential=n=>rrLive(n)&&n.settled&&!n.child&&rrArm(n)&&!n.party&&!n.event&&!n.messenger&&!n.campDuty&&!n.construction&&!n.frontierNeed&&!n.prisoner&&!n.captured&&!n.royalTitle&&!n.royalCrown&&!n.royalDeputy;
const rrBusyOutside=(s,n)=>!!(s.formations?.[n.unit?.camp]||n.royalDuty||n.tradeEscort||n.questGuard||n.sheltering||n.familyDefense);
const rrReservedHere=s=>s.director?((s.director).royalRegiments??={}):null;
const rrCanKing=(s,p,f,h)=>{
 if(!p||!rrLive(p)||!f||f.type!=='flag'||!rrLive(f))return false;
 if(h.isMonarch)return !!h.isMonarch(s,p,f);
 const t=rrTown(s,f),c=t&&s.crowns?.[t.faction];
 return !!(c&&(c.king===p.id||c.king===p.role)&&!f.generated&&(f.owner??2)===p.role);
};
const rrSource=(s,f,h,items={})=>h.buildingsOf(s,'store',f.id).find(b=>
 Object.entries(items).every(([k,n])=>(h.freeAt?.(s,b,k)??b.stock[k]??0)>=n))??null;
const rrNote=(s,h,event,data)=>h.noteWorld?.(s,event,data);
const rrNotify=(s,h,r,line)=>{if(h.pushReport&&rrLive(s.people[r.captain]))
 h.pushReport(s,s.people[r.captain].name??'Captain',line,'counsel',{person:r.captain,town:r.flag,...(s.buildings[r.flag]?.owner?{privateTo:s.buildings[r.flag].owner}:{})});};
const rrSetStock=(o,k,n)=>{if(n>0)o[k]=n;else delete o[k];};
const rrSpend=(o,k,n)=>rrSetStock(o,k,(o[k]??0)-n);
const rrAdd=(o,k,n)=>rrSetStock(o,k,(o[k]??0)+n);
const rrHolds=(o,items)=>Object.entries(items).every(([k,n])=>(k==='food'?foodAmount(o):(o?.[k]??0))>=n);
const rrCount=o=>Object.values(o??{}).reduce((a,b)=>a+(Number.isFinite(b)?b:0),0);

export function royalRegimentCandidates(s,f,h,except=null){
 const local=Object.values(s.people).filter(n=>n.flag===f.id&&rrPotential(n)&&!rrBusyOutside(s,n)&&!n.royalDeployment&&(!n.royalRegiment||n.royalRegiment===except));
 return local.sort((a,b)=>Number(!!a.watch)-Number(!!b.watch)||distance(a,f)-distance(b,f)||a.id.localeCompare(b.id));
}
export function royalRegimentRoster(s,r){
 return r?.members?.map(id=>rrOwn(s.people,id)).filter(n=>rrLive(n)&&rrArm(n)&&n.flag===r.flag&&n.royalRegiment===r.id)??[];
}
export function royalRegimentMemberBusy(s,n){
 if(!n.royalDeployment)return false;
 const r=rrOwn(rrRec(s),n.royalRegiment);
 if(r?.mission?.id===n.royalDeployment&&r.mission.roster.includes(n.id))return true;
 delete n.royalDeployment;
 return false;
}
export function royalRegimentProtected(n){return !!(n.royalRegiment||n.royalDeployment||n.royalDuty);}
export function assignRoyalRegiment(s,p,flagId,captainId,memberIds,h){
 const f=rrOwn(s.buildings,flagId);
 if(!rrCanKing(s,p,f,h))return rrNo('Only this faction’s king can commission its regiments.');
 const cap=rrOwn(s.people,captainId);
 if(!rrCaptain(h,s,cap)||cap.flag!==f.id||!rrPotential(cap))return rrNo('Choose a living Captain from this settlement.');
 const old=rrOwn(rrRec(s),cap.royalRegiment);
 if(old?.captain!==cap.id&&old)return rrNo('That Captain already belongs to another regiment.');
 if(old?.mission)return rrNo('Recall this regiment and let it return before changing its roster.');
 const candidates=royalRegimentCandidates(s,f,h,old?.id),people=Object.values(s.people);
 if(!candidates.includes(cap))return rrNo('The Captain is already committed to another duty.');
 // Keep the home watch intact. Only surplus numbered watch posts can
 // join a regiment; this applies both at appointment and at departure.
 const otherReadyWatch=people.filter(n=>n.flag===f.id&&rrPotential(n)&&n.watch&&!n.royalRegiment&&!n.royalDeployment&&!rrBusyOutside(s,n));
 const localWatch=candidates.filter(n=>n.watch&&(n===cap||otherReadyWatch.includes(n)||old?.members.includes(n.id)));
 const spare=Math.max(0,localWatch.length-Math.min(2,localWatch.length));
 const permitted=new Set(candidates.map(n=>n.id));
 let members;
 if(memberIds!=null){
  if(!Array.isArray(memberIds)||memberIds.length>=MAX_REGIMENT_UNITS||memberIds.some(id=>!permitted.has(id)))
   return rrNo('Choose up to nineteen free soldiers from the Captain’s settlement.');
  members=[cap,...new Set(memberIds.filter(id=>id!==cap.id))].map(v=>typeof v==='object'?v:s.people[v]);
 }else{
  members=[cap];
  let watches=Number(!!cap.watch);
  for(const n of candidates){
   if(n===cap||rrCaptain(h,s,n)||n.watch&&watches>=spare)continue;
   members.push(n);if(n.watch)watches++;if(members.length>=MAX_REGIMENT_UNITS)break;
  }
 }
 const watchCount=members.filter(n=>n.watch).length;
 if(watchCount>spare)return rrNo('Leave at least two ordinary watch members at home. Appoint trained soldiers instead.');
 if(members.length<2)return rrNo('A regiment needs a Captain and at least one additional ready soldier.');
 const book=rrReservedHere(s);
 if(!old&&Object.values(book).filter(q=>q.flag===f.id).length>=8)return rrNo('This settlement already has eight commissioned regiments.');
 return rrCommission(s,p,f,cap,members,h,old);
}
function rrCommission(s,p,f,cap,members,h,old){
 const book=rrReservedHere(s);
 const r=old??{id:rrNext(s,'regiment'),flag:f.id,captain:cap.id,createdAt:s.time};
 if(old)for(const id of old.members){const n=s.people[id];if(n?.royalRegiment===old.id)delete n.royalRegiment;}
 Object.assign(r,{members:members.map(n=>n.id),nextAt:s.time+rrWindow,hold:false});
 book[r.id]=r;
 for(const n of members)n.royalRegiment=r.id;
 rrNote(s,h,'royal.regiment_assigned',{regiment:r.id,flag:f.id,captain:cap.id,members:r.members,king:p.id});
 return {...rrOk((cap.name??'The Captain')+' now commands a regiment of '+members.length+'.'),id:r.id};
}
// AI-only. Work out every idle regiment in town simultaneously so an
// earlier captain cannot monopolize the budget; field orders keep their
// original roster until they return.
export function budgetRoyalRegiments(s,t,f,king,residents,commissioned,h){
 if(!t.generated||t.kind==='warcamp'||typeof t.faction!=='string'||t.faction.startsWith('hero:')||king?.role>=2||
    !rrCanKing(s,king,f,h))return [];
 const civic=!!t.military?.advisor;
 const fixed=r=>!!(r.mission||r.hold||r.reserveUntil>s.time||h.reserved?.(s,r)||r.members.some(id=>{
  const n=s.people[id];return n&&(n.event||n.royalDuty||n.royalDeployment||n.warPlan||n.warDefense);
 }));
 const locked=commissioned.filter(fixed);
 const frozen=new Set(locked.map(r=>r.id));
 const rewritable=new Set(commissioned.filter(r=>!frozen.has(r.id)).map(r=>r.id));
 const byCaptain=new Map(commissioned.map(r=>[r.captain,r]));
 const local=residents.filter(n=>n.flag===f.id&&rrPotential(n)&&!rrBusyOutside(s,n)&&!n.royalDeployment);
 for(const n of local)regimentService(s,n,t.faction);
 const available=local.filter(n=>!n.royalRegiment||rewritable.has(n.royalRegiment));
 // Two guards stay on the home roll if there are two free watchmen, with
 // ordinary guards preferred over eligible commanders.
 const watch=available.filter(n=>n.watch).sort((a,b)=>Number(rrCaptain(h,s,a))-Number(rrCaptain(h,s,b))||
  (a.watch.post??1e4)-(b.watch.post??1e4)||rrOrder(a,b));
 const reserve=new Set(watch.slice(0,2));
 const soldiers=available.filter(n=>!reserve.has(n)&&!rrCaptain(h,s,n))
  .sort((a,b)=>Number(!!a.watch)-Number(!!b.watch)||rrOrder(a,b));
 const officers=available.filter(n=>!reserve.has(n)&&rrCaptain(h,s,n)).map(n=>{
  const kind=h.unitKind?.(s,n)??rrRole(n),special=n.civicRank?.special??{},r=byCaptain.get(n.id);
  return {unit:n,kind,level:n.civicRank?.level??10,
   skill:(special[kind==='ranged'?'perception':kind==='magic'?'intelligence':'strength']??0)+(special.endurance??0)*.65+(special.charisma??0)*1.3,
   days:regimentService(s,n,t.faction),standing:civic?Math.min(4,1+(n.warAdvisorFavor??0)*.3):1+Number(n.id===t.captain)+Number(n.captainFor===t.flag),
   tours:r?.tours??(r?.last?1:0),retained:r?.members,cap:civic?civicRegimentCap(n):undefined};
 }).sort((a,b)=>regimentCommandWeight(b)-regimentCommandWeight(a)||rrOrder(a.unit,b.unit))
  .slice(0,Math.max(0,(civic?civicCaptainBudget(local.length-reserve.size):8)-locked.length));
 const orders=allocateRegimentBudget(officers,soldiers.map(unit=>({unit,kind:h.unitKind?.(s,unit)??rrRole(unit)})));
 const liveOrders=orders.filter(r=>r.members.length>=2);
 const wanted=new Map(liveOrders.map(r=>[r.captain,r]));
 const changed=new Set(),book=rrReservedHere(s);
 for(const r of commissioned){
  if(!rewritable.has(r.id))continue;
  const req=wanted.get(r.captain),ids=req?.members.map(n=>n.id);
  if(!req||r.members.length!==ids.length||ids.some((id,i)=>r.members[i]!==id)){
   for(const id of r.members)if(s.people[id]?.royalRegiment===r.id)delete s.people[id].royalRegiment;
   changed.add(r.id);
   if(!req)delete book[r.id];
  }
 }
 for(const order of liveOrders){
  const prior=byCaptain.get(order.captain);
  if(prior&&!changed.has(prior.id))continue;
  const timer=prior?.nextAt;
  const made=rrCommission(s,king,f,order.leader,order.members,h,prior);
  book[made.id].kind=order.kind;
  if(timer!==undefined)book[made.id].nextAt=timer;
 }
 return liveOrders;
}
function rrFreed(s,r,m){
 for(const id of m.roster){
  const n=s.people[id];
  if(n?.royalDeployment===m.id)delete n.royalDeployment;
  if(n?.siegeDefense===m.id)delete n.siegeDefense;
  if(n?.siegeParley?.withdrawal===m.id)delete n.siegeParley;
  if(n?.royalDuty===m.id||n?.royalDuty?.id===m.id||n?.royalDuty?.campaign===m.id)delete n.royalDuty;
 }
}
function rrStage(s,m,stage){m.stage=stage;m.at=s.time;delete m.march;delete m.progress;}
const rrFallen=(s,r,m)=>m.roster.map(id=>s.people[id]).find(n=>n&&Number.isFinite(n.x+n.y))??m.last??s.buildings[r.flag];
function rrCargo(s,m,point,depot,h,r){
 const pack=m.supplies;if(!point||!rrCount(pack))return;
 if(depot&&rrLive(depot)){for(const [k,n] of Object.entries(pack))if(n>0)rrAdd(depot.stock,k,n);}
 else h.depositDrop?.(s,point,pack,r.flag);
 m.supplies={};
}
function rrCampRemove(s,m,h){
 const b=rrOwn(s.buildings,m.camp);
 if(!b)return;
 // The military shelter belongs to the field unit. Its own crew packs
 // the shelter before leaving; destroyed shelters produce no salvage.
 if(b.hp>0){delete s.buildings[b.id];h.campChanged?.(s);}
}
function rrTradeRecord(s,m){
 const q=m.trade;
 if(!q)return null;
 return q.type==='market'?rrOwn(s.markets,q.id):rrOwn(s.director?.events,q.id);
}
function rrClearEscort(s,m){
 const record=rrTradeRecord(s,m);
 if(record?.royalEscort===m.id){delete record.royalEscort;delete record.royalEscortUntil;}
}
function rrDisband(s,r,h,why){
 for(const id of r.members){
  const n=s.people[id];if(n?.royalRegiment===r.id)delete n.royalRegiment;
 }
 delete rrRec(s)[r.id];
 rrNote(s,h,'royal.regiment_disbanded',{regiment:r.id,flag:r.flag,captain:r.captain,why});
}
function rrComplete(s,r,m,h,outcome,roster=[],depot=null){
 const point=roster[0]??rrFallen(s,r,m);
 rrCargo(s,m,point,depot,h,r);rrClearEscort(s,m);rrFreed(s,r,m);
 const casualties=m.roster.filter(id=>s.people[id]?.hp===0||s.people[id]?.dead).length;
 if(m.served)r.tours=Math.min(16,(r.tours??0)+1);
 r.last={id:m.id,kind:m.kind,outcome,at:s.time,casualties,unaccounted:Math.max(0,m.roster.length-roster.length-casualties)};
 h.civicReturned?.(s,r,m,outcome,roster);
 rrNote(s,h,'royal.regiment_mission_finished',{regiment:r.id,captain:r.captain,flag:r.flag,...r.last});
 r.nextAt=s.time+Math.max(20,realmDayLength(s)*.14);
 delete r.mission;delete r.assembledAt;
 if(rrDead(s.people[r.captain]))rrDisband(s,r,h,'The Captain died; the commission ended after field duty closed.');
}
function rrAvailability(s,r){
 const live=royalRegimentRoster(s,r),sent=live.filter(n=>rrPotential(n)&&!rrBusyOutside(s,n)&&!n.royalDeployment);
 if(sent[0]?.id!==r.captain||sent.length<2)return [];
 const watch=Object.values(s.people).filter(n=>n.flag===r.flag&&n.watch&&rrPotential(n)&&!rrBusyOutside(s,n)&&!n.royalDeployment);
 const need=Math.min(2,watch.length);
 const keep=watch.filter(n=>!sent.includes(n)).length;
 let left=keep;
 const roster=sent.filter(n=>{
  if(!n.watch||left>=need)return true;
  left++;return false;
 });
 return roster[0]?.id===r.captain&&roster.length>=2?roster:[];
}
function rrRegister(s,r,kind,goal,h,request=null){
 const f=rrOwn(s.buildings,r.flag),captain=rrOwn(s.people,r.captain),roster=rrAvailability(s,r);
 if(!rrLive(f)||!rrCaptain(h,s,captain)||!roster.length)return rrNo('The Captain and a second free soldier must be ready while the home watch remains staffed.');
 const ration=Math.max(2,Math.ceil(roster.length/2)),needed=request||kind==='incursion'?{}:kind==='camp'?{food:ration+1,water:ration+1,wood:4,fiber:3}:{food:ration,water:ration};
 const depot=rrSource(s,f,h,needed)??(kind==='incursion'?f:null);
 if(!depot)return rrNo('The regiment needs enough unreserved food and water at its storehouse, plus wood and fiber for a field camp.');
 const mission={id:request?.id??rrNext(s,'mission'),...(request?{crown:request.crown,external:true}:{}),kind,stage:'assemble',at:s.time,
  roster:roster.map(n=>n.id),depot:depot.id,needed,supplies:{},goal:goal?.point??null,foe:goal?.foe??null,trade:goal?.trade??null,
  last:{x:captain.x,y:captain.y}};
 r.mission=mission;
 for(const n of roster){n.royalDeployment=mission.id;n.bed=false;}
 if(goal?.record){goal.record.royalEscort=mission.id;}
 rrNote(s,h,'royal.regiment_mission_started',{regiment:r.id,flag:r.flag,captain:r.captain,mission:mission.id,kind});
 return rrOk('The Captain has called the regiment to its storehouse.');
}
export function startCivicFieldMission(s,r,kind,goal,h){
 if(r.mission||(kind==='incursion'?(h.fieldReserved??h.reserved)?.(s,r):h.reserved?.(s,r)))return rrNo('The regiment is already on duty.');
 const made=rrRegister(s,r,kind,goal,h);
 if(made.ok){const m=r.mission;m.advisorOrder=kind==='civicConquest';m.backup=goal.backup??null;m.hostileCamp=goal.hostileCamp??null;m.alarmTown=goal.alarmTown??null;m.gate=goal.gate??null;
  if(kind==='incursion'){m.served=true;rrStage(s,m,'outbound');}}
 return made;
}
export function prepareRoyalRegiment(s,r,request,h){
 if(!r||!request||typeof request.id!=='string'||!request.id||rrRec(s)[r.id]!==r)return rrNo('There is no commissioned regiment to muster.');
 const m=r.mission;
 if(m?.id===request.id)return rrOk('The requested regiment is mustering.');
 if(m?.external&&!['return','breakCamp'].includes(m.stage))return rrNo('The regiment is already serving another royal campaign.');
 r.requestAt=s.time;r.reserveUntil=s.time+45;
 if(m){
  if(!['return','breakCamp'].includes(m.stage))recallRoyalRegiment(s,r,m.id,'Recalled to muster for a royal campaign.');
  return rrNo('The Captain is returning with the regiment before it can muster.');
 }
 return rrRegister(s,r,request.kind??'campaign',null,h,request);
}
export function royalRegimentReady(s,r,id){
 const m=r?.mission;
 if(m?.id!==id||m.stage!=='external'||!Number.isFinite(r.assembledAt))return false;
 const roster=royalRegimentRoster(s,r).filter(n=>m.roster.includes(n.id)),depot=rrOwn(s.buildings,m.depot);
 return !!(rrLive(depot)&&roster[0]?.id===r.captain&&roster.length>=2);
}
export function recallRoyalRegiment(s,r,id,outcome='The King recalled the regiment.'){
 const m=r?.mission;
 if(!m||m.id!==id||['return','breakCamp'].includes(m.stage))return false;
 for(const n of m.roster.map(id=>s.people[id])){
  if(n&&(n.royalDuty===id||n.royalDuty?.id===id||n.royalDuty?.campaign===id))delete n.royalDuty;
 }
 delete r.assembledAt;
 m.outcome=outcome;rrClearEscort(s,m);
 rrStage(s,m,m.camp&&s.buildings[m.camp]?.hp>0?'breakCamp':'return');
 return true;
}
function rrSiteOpen(s,f,h,x,y){
 if(!Number.isFinite(x+y)||distance(f,{x,y})<5||distance(f,{x,y})>21)return false;
 if(h.campSiteAllowed)return !!h.campSiteAllowed(s,f,x,y);
 if(h.sameRealmLand&&!h.sameRealmLand(s,f,{x,y}))return false;
 const tiles=foundationFootprint(s,x,y,.94);
 if(!tiles.flat)return false;
 for(const p of tiles.tiles){
  const a=p.x+.5,b=p.y+.5,claim=territoryAt(s,a,b),node=resourceAt(s,p.x,p.y);
  if((claim&&claim!==f.id)||terrain(s,p.x,p.y)==='peak'||waterTile(surfaceAt(s,p.x,p.y))||waterAt(s,p.x,p.y)>0||roadAt(s,p.x,p.y)||node&&node!=='clear'||h.blocked?.(s,a,b))return false;
 }
 return !Object.values(s.buildings??{}).some(b=>rrLive(b)&&distance(b,{x,y})<(b.radius??.9)+2) &&
  !Object.values(s.construction??{}).some(q=>distance(q,{x,y})<(q.radius??.9)+2);
}
function rrCampGoal(s,f,h){
 const a=hash(s.seed,Math.floor(f.x),Math.floor(f.y),1491)*Math.PI*2;
 for(let i=0;i<40;i++){
  const radius=7+(i%5)*2.8,angle=a+i*2.399963;
  const x=Math.floor(f.x+Math.cos(angle)*radius)+.5,y=Math.floor(f.y+Math.sin(angle)*radius)+.5;
  if(rrSiteOpen(s,f,h,x,y))return {point:{x,y}};
 }
 return null;
}
function rrEnemy(s,n,o,h){
 return rrLive(o)&&!o.bed&&n!==o&&(!h.sameRealmLand||h.sameRealmLand(s,n,o))&&(h.isEnemyOf?.(s,n,o)??!!o.creature);
}
function rrFoe(s,id){return rrOwn(s.foes,id)??rrOwn(s.people,id)??Object.values(s.players??{}).find(p=>p.id===id);}
function rrThreatGoal(s,f,cap,h){
 const t=Object.values(s.foes??{}).filter(o=>distance(o,f)<=29&&rrEnemy(s,cap,o,h))
  .sort((a,b)=>distance(a,f)-distance(b,f)||a.id.localeCompare(b.id))[0];
 return t?{foe:t.id,point:{x:t.x,y:t.y}}:null;
}
function rrTradeGoal(s,f,h){
 const t=rrTown(s,f);
 for(const [id,o] of Object.entries(s.markets??{})){
  if(o.flag!==f.id||o.approval||o.royalEscort||!['loading','outbound','returning'].includes(o.phase)||o.abort)continue;
  const b=rrOwn(s.buildings,id);
  if(rrLive(b))return {trade:{type:'market',id},point:h.atBuilding(b),record:o};
 }
 for(const e of Object.values(s.director?.events??{})){
  if(e.plan?.kind!=='trade'||e.royalEscort||e.finished||!['assemble','load','outbound','resolve','return'].includes(e.stage))continue;
  const origin=rrOwn(s.director?.towns,e.plan.origin),banner=rrOwn(s.buildings,origin?.flag);
  if(!origin||!rrLive(banner))continue;
  if(origin.flag!==f.id&&(!t||!h.friendlyTrade?.(s,t,origin)||distance(origin,f)>28))continue;
  return {trade:{type:'event',id:e.plan.id},point:{x:e.plan.destination.x,y:e.plan.destination.y},record:e};
 }
 return null;
}
const rrPeacetime=(s,f)=>{const t=rrTown(s,f),id=t?.id??f.id;
 return !Object.values(s.director?.wars??{}).some(w=>w.state==='active'&&[id,f.id].some(k=>w.origin===k||w.target===k));};
export function retaskRoyalRegiment(s,p,id,command,h){
 const r=rrOwn(rrRec(s),id),f=r&&rrOwn(s.buildings,r.flag);
 if(!r||!rrCanKing(s,p,f,h))return rrNo('Choose a regiment under your own royal banner.');
 if(command==='automatic'){r.hold=false;r.reserveUntil=0;r.nextAt=s.time;return rrOk('The Captain will choose peacetime patrols.');}
 if(command==='disband'){
  if(r.mission)return rrNo('Recall the regiment and wait for it to return before disbanding it.');
  rrDisband(s,r,h,'The King dismissed the commission.');
  return rrOk('The commissioned regiment has been disbanded. Its soldiers remain in service.');
 }
 if(command==='recall'){
  if(r.mission?.external)return rrNo('Recall an active royal campaign from the campaign orders.');
  r.hold=true;
  if(!r.mission)return rrOk('The regiment will remain at its home settlement.');
  recallRoyalRegiment(s,r,r.mission.id);return rrOk('The Captain is recalling the regiment.');
 }
 if(!['escort','hunt','camp'].includes(command))return rrNo('Choose escort, hunt, field camp, recall, disband, or automatic duty.');
 if(r.mission)return rrNo('The regiment is already deployed. Recall it first and wait for its return.');
 if(!rrPeacetime(s,f))return rrNo('The settlement is at war. Use the royal campaign orders.');
 const goal=command==='escort'?rrTradeGoal(s,f,h):command==='hunt'?rrThreatGoal(s,f,s.people[r.captain],h):rrCampGoal(s,f,h);
 if(!goal)return rrNo(command==='escort'?'No eligible caravan is on this settlement’s route.':command==='hunt'?'No living threat was found nearby.':'There is no suitable dry field campsite nearby.');
 return rrRegister(s,r,command,goal,h);
}
export function royalEscortDelaysTrade(s,o){
 return !!(o?.royalEscort&&o.royalEscortUntil>s.time);
}
function rrMarch(s,m,roster,point,dt,h,speed=3){
 if(!point)return false;
 if(h.marchTownCompany)return h.marchTownCompany(s,m,roster,point,dt,speed)>=roster.length;
 let ready=0;
 for(const [i,n] of roster.entries()){
  const q={x:point.x+((i%3)-1)*.44,y:point.y+Math.floor(i/3)*.61};
  if(distance(n,q)<.78||h.walk(s,n,q,dt,speed))ready++;
 }
 return ready===roster.length;
}
function rrContacts(s,roster,point,h){
 const first=roster[0];
 const search=h.nearCombat?.(s,first.x,first.y,13)??Object.values(s.foes??{});
 return search.filter(o=>distance(o,point)<12&&roster.some(n=>distance(n,o)<10&&rrEnemy(s,n,o,h)&&(!h.battleVisible||h.battleVisible(s,n,o,10)))).slice(0,12);
}
function rrEat(s,m,force=false){
 if(!rrHolds(m.supplies,{food:1,water:1}))return false;
 if(!force&&(m.mealAt??0)>s.time)return true;
 m.mealAt=s.time+Math.max(25,realmDayLength(s)*.11);
 rrSpend(m.supplies,firstFoodItem(m.supplies),1);rrSpend(m.supplies,'water',1);return true;
}
function rrEscort(s,r,m,roster,dt,h){
 const o=rrTradeRecord(s,m),track=m.trade;
 if(!o||o.royalEscort!==m.id){recallRoyalRegiment(s,r,m.id,'Caravan was withdrawn; regiment returned.');return;}
 const end=track.type==='market'?['done','cancelled'].includes(o.phase):o.finished;
 if(end){
  const intact=track.type==='market'?o.phase==='done':String(o.outcome??'').startsWith('goods exchanged');
  recallRoyalRegiment(s,r,m.id,!m.joined?'The regiment did not reach the caravan.':intact&&m.sawReturn?'Caravan was escorted through its return.':'Caravan did not complete its route.');return;
 }
 const runner=track.type==='market'?rrOwn(s.people,o.runner):o.plan.participants.map(k=>rrOwn(s.people,k)).find(rrLive);
 if(track.type==='market'&&o.runner&&!rrLive(runner)||track.type==='event'&&!rrLive(runner)){
  recallRoyalRegiment(s,r,m.id,'The caravan crew was lost.');return;
 }
 if(!runner){
  if(s.time-m.at>48)recallRoyalRegiment(s,r,m.id,'The caravan did not depart.');
  else rrMarch(s,m,roster,m.goal,dt,h);
  return;
 }
 if(o.phase==='returning'||['return','unload'].includes(o.stage))m.sawReturn=true;
 const contact=rrContacts(s,roster,runner,h);
 if(contact.length){
  const progress=m.fight??={};
  if(!h.campaignFightProgress||h.campaignFightProgress(s,progress,roster,contact)){
   o.royalEscortUntil=s.time+1;h.engage(s,roster,contact,runner,dt);return;
  }
  delete m.fight;o.royalEscortUntil=0;recallRoyalRegiment(s,r,m.id,'The escort could not reach the attackers.');return;
 }
 delete m.fight;
 if(!m.joined&&distance(roster[0],runner)<3.2){
  m.joined=true;
  rrNote(s,h,'royal.escort_joined',{regiment:r.id,caravan:track.id,mission:m.id});
 }
 if(!m.joined&&s.time-m.at>Math.max(72,distance(runner,m.goal??runner)/2+50)){
  recallRoyalRegiment(s,r,m.id,'The moving caravan could not be reached.');return;
 }
 if(distance(roster[0],runner)>4&&s.time-m.at<28&&distance(runner,s.buildings[r.flag]??runner)<23)o.royalEscortUntil=s.time+.7;
 if(!m.joined||distance(roster[0],runner)>2.1){
  const target={x:Math.floor(runner.x)+.5,y:Math.floor(runner.y)+.5};
  rrMarch(s,m,roster,target,dt,h,3.4);
 }
}
function rrHunt(s,r,m,roster,dt,h){
 let o=rrFoe(s,m.foe);
 if(m.advisorOrder&&!rrLive(o)&&m.hostileCamp){
  const q=(h.nearCombat?.(s,m.goal.x,m.goal.y,24)??[]).find(n=>n.camp===m.hostileCamp&&rrEnemy(s,roster[0],n,h));
  if(q){m.foe=q.id;o=q;}
 }
 if(!rrLive(o)||!rrEnemy(s,roster[0],o,h)){
  if(m.advisorOrder&&!rrLive(o)&&m.engaged)m.victory=true;
  let outcome=!rrLive(o)?m.engaged?'The regiment helped clear the threat.':'The threat was already gone.':'The hostile withdrew from the area.';
  recallRoyalRegiment(s,r,m.id,outcome);return;
 }
 const banner=s.buildings[r.flag];
 if(distance(o,banner)>(m.advisorOrder?72:42)||s.time-m.at>115){recallRoyalRegiment(s,r,m.id,'The hunt ended without reaching the hostile.');return;}
 if(m.advisorOrder&&m.backup){
  const partner=rrRec(s)[m.backup]?.mission;
  if(partner?.stage==='assemble'&&s.time-m.at<15)return;
 }
 if(roster.some(n=>distance(n,o)<11&&(!h.battleVisible||h.battleVisible(s,n,o,11)))){
  if(h.campaignFightProgress&&!h.campaignFightProgress(s,m.fight??={},roster,[o])){
   recallRoyalRegiment(s,r,m.id,'The hostile remained out of reach.');return;
  }
  if(!m.engaged){m.engaged=true;rrEat(s,m,true);rrNote(s,h,'royal.hunt_contact',{regiment:r.id,mission:m.id,foe:o.id});}
  h.engage(s,roster,[o],o,dt);return;
 }
 rrMarch(s,m,roster,{x:Math.floor(o.x)+.5,y:Math.floor(o.y)+.5},dt,h);
}
function rrCamp(s,r,m,roster,dt,h){
 const f=s.buildings[r.flag],p=m.goal,b=rrOwn(s.buildings,m.camp);
 if(m.camp&&!rrLive(b)){recallRoyalRegiment(s,r,m.id,'The protecting camp was destroyed.');return;}
 const threats=rrContacts(s,roster,p,h);
 if(threats.length){
  const battle=m.fight??={};
  if(!h.campaignFightProgress||h.campaignFightProgress(s,battle,roster,threats)){
   h.engage(s,roster,threats,p,dt);return;
  }
  delete m.fight;
 }
 if(!b){
  const approach={x:p.x+1.45,y:p.y};
  if(!rrMarch(s,m,roster,approach,dt,h)){
   if(s.time-m.at>50)recallRoyalRegiment(s,r,m.id,'The field camp site could not be reached.');
   return;
  }
  if(!rrSiteOpen(s,f,h,p.x,p.y)||!rrHolds(m.supplies,{wood:4,fiber:3})){
   recallRoyalRegiment(s,r,m.id,'The field camp site became unsuitable.');return;
  }
  m.work=(m.work??0)+dt*Math.min(3,roster.length);
  if(m.work<8)return;
  rrSpend(m.supplies,'wood',4);rrSpend(m.supplies,'fiber',3);rrEat(s,m,true);
  const id=rrNext(s,'camp');
  s.buildings[id]={id,x:p.x,y:p.y,type:'tent',flag:f.id,fieldCamp:true,regiment:r.id,generated:true,radius:.93,
   hp:65,stock:{},qualities:{},queue:[],facing:0,door:{hp:20,open:true,locked:false}};
  m.camp=id;m.guardedUntil=s.time+Math.max(32,realmDayLength(s)*.21);
  h.campChanged?.(s);
  rrNote(s,h,'royal.camp_established',{regiment:r.id,flag:r.flag,site:id,x:p.x,y:p.y});
  rrNotify(s,h,r,'The regiment has raised and posted a guard at the field camp.');
  return;
 }
 if(s.time>=m.guardedUntil){recallRoyalRegiment(s,r,m.id,'The guard term ended and the camp was packed.');return;}
 for(let i=0;i<roster.length;i++){
  const n=roster[i],a=i*2.399963,pin={x:b.x+Math.cos(a)*(1.5+i*.15),y:b.y+Math.sin(a)*(1.5+i*.15)};
  if(!h.blocked?.(s,pin.x,pin.y)&&distance(n,pin)>.46)h.walk(s,n,pin,dt,2.2);
 }
}

const rsdKinds=['melee','ranged','magic'];
const rsdPoint=(o,f,d,l=0)=>({x:o.x+f.x*d-f.y*l,y:o.y+f.y*d+f.x*l,inside:null});
const rsdDepth=(o,f,n)=>(n.x-o.x)*f.x+(n.y-o.y)*f.y;
const rsdLineCache=new WeakMap();

function rsdFront(s,t,m,h){
 const flag=s.buildings[t.flag],alert=t.military?.alert;
 if(!flag||!alert||!h.defenseGate)return null;
 const prior=t.military.defenseLine;
 if(prior?.gateFacing&&s.time-prior.last<12&&(prior.gate==null||s.walls[prior.gate]?.gate&&(s.walls[prior.gate].hp??45)>0)){prior.last=s.time;return prior;}
 const g=h.defenseGate(s,t,alert.position),bearing=(a,b,f)=>{const d=distance(a,b);return d>.25?{x:(b.x-a.x)/d,y:(b.y-a.y)/d}:f;};
 const toward=bearing(flag,alert.position,{x:1,y:0});
 let gateFacing=g?{x:g.dx,y:g.dy}:toward;
 if(g&&h.defenseOutside?.(s,t,rsdPoint(g,gateFacing,2))===false&&h.defenseOutside?.(s,t,rsdPoint(g,gateFacing,-2))===true)
  gateFacing={x:-gateFacing.x,y:-gateFacing.y};
 const points=g?[9,12,6,15].flatMap(d=>[0,3,-3,5,-5].map(v=>rsdPoint(g,gateFacing,d,v))):
  [10,13,7,16].flatMap(d=>[0,2,-2,5,-5].map(v=>rsdPoint(flag,toward,d,v)));
 const valid=p=>h.defenseGround(s,p)&&h.defenseOutside?.(s,t,p)!==false;
 let center=null,best=-Infinity;
 for(const [i,p] of points.entries()){
  if(!valid(p))continue;
  const aim=bearing(p,alert.position,toward);
  const space=[-7,-4,4,7].filter(d=>valid(rsdPoint(p,aim,0,d))).length;
  const score=space*10-i*.7;
  if(score>best){center=p;best=score;}
 }
 center??=rsdPoint(g??flag,gateFacing,g?8.5:5);
 const face=bearing(center,alert.position,toward);
 const line={id:t.id+':'+s.time,gate:g?.id??null,front:g?{x:g.x,y:g.y}:null,center,face,gateFacing,last:s.time,started:s.time,phase:'forming'};
 t.military.defenseLine=line;
 return line;
}
function rsdRoster(s,t){
 return Object.values(s.director?.royalRegiments??{}).filter(r=>r.mission?.kind==='incursion'&&r.mission?.alarmTown===t.id&&r.mission?.stage==='outbound')
 .sort((a,b)=>a.id.localeCompare(b.id));
}
function rsdBuildState(s,t,line,h){
 let state=rsdLineCache.get(line);
 if(!state)rsdLineCache.set(line,state={});
 if((state.refreshAt??-Infinity)>s.time)return state;
 state.refreshAt=s.time+.75;
 const pending=rsdRoster(s,t).filter(r=>r.flag===t.flag||r.mission.reinforcementFlag);
 const stamp=pending.map(r=>r.mission.id).join('|');
 if(stamp!==state.stamp){
  state.stamp=stamp;state.slots=new Map();
  const used=[];
  for(const [tier,kind] of rsdKinds.entries()){
   const orders=pending.filter(r=>(h.unitKind(s,s.people[r.captain])??'melee')===kind);
   const widths=orders.map(r=>Math.min(8,r.mission.roster.length)*.86+1.8);
   let cursor=-widths.reduce((a,b)=>a+b,0)/2;
   for(const [oi,r] of orders.entries()){
    const ids=r.mission.roster.slice(),count=ids.length,mid=cursor+widths[oi]*.5;cursor+=widths[oi];
    const lead=ids.indexOf(r.captain),front=Math.floor((Math.min(8,count)-1)/2);
    if(lead>=0&&front!==lead)[ids[front],ids[lead]]=[ids[lead],ids[front]];
    for(const [i,id] of ids.entries()){
     const col=i%8,row=Math.floor(i/8),wide=Math.min(8,count-row*8);
     const lateral=mid+(col-(wide-1)/2)*.86;
     const initial=(2-tier)*3.55-row*.92;
     let at=null;
     for(const dd of [0,-.75,.75,-1.5,1.5,-2.25,2.25,-3,3,-4.2,4.2]){
      for(const dl of [0,.52,-.52,1.02,-1.02,1.65,-1.65]){
       const p=rsdPoint(line.center,line.face,initial+dd,lateral+dl);
       if((!line.front||h.defenseOutside?.(s,t,p)!==false)&&h.defenseGround(s,p)&&!used.some(v=>distance(v,p)<.62)){at=p;break;}
      }
      if(at)break;
     }
     if(!at)continue;
     used.push(at);state.slots.set(id,at);
    }
   }
  }
 }
 const ref=s.people[t.military.advisor];
 const local=h.nearCombat(s,line.center.x,line.center.y,35);
 const sentries=[...new Map(pending.flatMap(r=>[r.captain,...r.mission.roster.filter(id=>r.mission.defenseCrossed?.[id]).slice(0,5)]).map(id=>[id,s.people[id]])).values()].filter(n=>rrLive(n)&&!n.inside&&distance(n,line.center)<20);
 state.foes=local.filter(n=>rrLive(n)&&!n.offline&&!n.inside&&!n.bed&&ref&&h.isEnemyOf(s,ref,n)&&
  distance(n,line.center)<35&&(n.role||n.rtsField||n.unit||n.watch||n.creature))
  .filter(n=>sentries.filter(a=>distance(a,n)<=29).sort((a,b)=>distance(a,n)-distance(b,n)).slice(0,4).some(a=>h.defenseVisible(s,a,n,29)));
 const previous=state.foeTrend??new Map(),next=new Map();
 let decided=null;
 for(const n of state.foes){
  const range=distance(n,line.center),towardTown=distance(n,s.buildings[t.flag]),prior=previous.get(n.id);
  const initial=[Math.max(range,prior?.[0]??range),Math.max(towardTown,prior?.[1]??towardTown)];
  next.set(n.id,initial);
  const advance=Math.max(initial[0]-range,initial[1]-towardTown);
  if(h.defenseOrder?.(s,n)&&range<27&&advance>=.65||range<7&&advance>=2.8)decided=n;
 }
 state.foeTrend=next;
 if(!line.counter&&decided&&line.phase==='holding')rsdCounter(s,t,line,state,decided,h);
 if(line.counter&&line.counter.move==='advance'){
  const lead=state.foes.slice().sort((a,b)=>distance(a,line.center)-distance(b,line.center))[0];
  const projected=lead?rsdDepth(line.center,line.counter.face??line.face,lead):line.counter.distance;
  line.counter.distance=Math.max(line.counter.progress??0,Math.min(14,projected-2.4));
 }
 return state;
}
function rsdCounter(s,t,line,state,foe,h){
 if(line.counter)return;
 const gap=distance(line.center,foe),strength=state.foes.length,ready=state.slots?.size??0;
 const move=gap<12||gap<18&&strength<ready*.67?'charge':'advance';
 const face=gap>.35?{x:(foe.x-line.center.x)/gap,y:(foe.y-line.center.y)/gap}:line.face;
 line.phase=move;line.counter={move,at:s.time,foe:foe.id,face,distance:Math.min(move==='charge'?18:14,Math.max(2.5,gap-1.25)),progress:0};
 const n=s.people[t.military.advisor];
 h.defenseCue(s,t,n,move==='charge'?'They have committed. Captains, charge!':'They are advancing. Captains, advance in formation!',move);
}

function rsdRallyLeg(s,line,m,cap,n,inside,h){
 if(distance(n,inside)<3.3)return inside;
 let route=m.defenseApproach;
 if(!route&&n===cap&&!n.inside){
  route=m.defenseApproach={next:s.time+8,nodes:h.defenseRoute?.(s,cap,inside),step:{}};
 }
 if(route&&!route.nodes&&route.next<=s.time&&n===cap&&!cap.inside){
  route.next=s.time+12;route.nodes=h.defenseRoute?.(s,cap,inside);
 }
 if(!route?.nodes?.length)return inside;
 const {nodes}=route;
 let i=route.step[n.id];
 if(i==null){
  let best=Infinity;i=0;
  for(let j=0;j<nodes.length;j++){const gap=distance(n,nodes[j]);if(gap<best){i=j;best=gap;}}
  // Too far laterally: approach the closest part of the traveled corridor.
  if(best<.45)i++;
 }
 while(i<nodes.length&&distance(n,nodes[i])<.35)i++;
 route.step[n.id]=i;
 return nodes[i]??inside;
}
function rsdIncursion(s,r,m,roster,dt,h){
 if(!h.siegeDefenseEnabled?.(s))return false;
 const t=s.director?.towns?.[m.alarmTown],alert=t?.military?.alert,flag=s.buildings[t?.flag];
 if(!flag||!t.military||!alert||alert.stage!=='settlement')return false;
 const line=rsdFront(s,t,m,h);
 if(!line)return false;
 if(!m.defenseRaised){
  m.defenseRaised=s.time;
  if(!t.military.defenseBellAt||s.time-t.military.defenseBellAt>12){t.military.defenseBellAt=s.time;h.defenseCue(s,t,s.people[t.military.advisor],'Regiments, form lines beyond the front gate! Hold until they make their move.','muster');}
 }
 const allied=r.flag!==t.flag,hits=(m.siegeHealth??={});
 for(const n of roster)n.siegeDefense=m.id;
 if(allied&&!m.reinforcementFlag){
  const reporter=roster[0],approach=h.defenseFlagPoint?.(s,flag)??flag;
  if(!reporter.inside&&distance(reporter,approach)<2.15){
   m.reinforcementFlag=s.time||.00001;
   h.defenseCue(s,t,reporter,'Reinforcements at the flag. Regiment, on to the front gate!',null);
  }else{
   if(line.gate&&roster.some(n=>distance(n,line.front)<5))h.defenseOpen(s,t,line.gate);
   rrMarch(s,m,roster,approach,dt,h,2.95);
   return true;
  }
 }
 const state=rsdBuildState(s,t,line,h);
 if(m.defenseLineKey!==line.id){m.defenseLineKey=line.id;delete m.defenseHold;delete m.defenseCrossed;delete m.defenseLane;delete m.defenseApproach;}
 const held=m.defenseHold??={},lanes=m.defenseCrossed??={},counter=line.counter,gf=line.gateFacing;
 const normalPace=h.defensePace,forward=counter?Math.min(counter.distance,Math.max(0,s.time-counter.at)*(counter.move==='charge'?normalPace*1.42:normalPace*.71)):0;
 if(counter){
  counter.progress=forward;
  if(m.defenseCommand!==counter.at){m.defenseCommand=counter.at;h.defenseRelay(s,s.people[r.captain],counter.move==='charge'?'Regiment, charge!':'Regiment, advance. Hold the line!');}
 }
 for(const n of roster){
  const impact=n.warLastHostileHit>=m.defenseRaised&&n.warLastHostileHit>(hits[n.id]?.hit??-1)||n.hp<(hits[n.id]?.hp??n.hp);
  hits[n.id]={hp:n.hp,hit:n.warLastHostileHit??-1};
  const attacker=impact&&h.defenseActor(s,n.warLastHostileActor);
  if(attacker&&h.isEnemyOf(s,n,attacker)){
   if(line.phase==='holding')rsdCounter(s,t,line,state,attacker,h);
   h.defenseStrike(s,n,attacker);
  }
  const slot=state.slots.get(n.id);
  // Enter via the same physical gate in a narrow column, then fan out;
  // choosing a point straight across the wall leaves distant slots blocked.
  if(line.front&&!lanes[n.id]&&!n.inside&&h.defenseOutside?.(s,t,n)!==false)lanes[n.id]=true;
  if(line.front&&!lanes[n.id]){
   const near=distance(n,line.front),inside=rsdPoint(line.front,gf,-2.1),outer=rsdPoint(line.front,gf,2.15);
   const inLane=(m.defenseLane??={});
   if(near<=3.3&&distance(n,inside)<1.5)inLane[n.id]=true;
   const goal=inLane[n.id]?outer:rsdRallyLeg(s,line,m,roster[0],n,inside,h);
   if(near<5)h.defenseOpen(s,t,line.gate);
   h.defenseWalk(s,n,goal,dt,normalPace);continue;
  }
  if(!slot)continue;
  let dest=slot;
  const face=counter?.face??line.face;
  if(counter&&forward>0){
   const ahead=rsdDepth(line.center,line.face,slot),side=(slot.y-line.center.y)*line.face.x-(slot.x-line.center.x)*line.face.y;
   for(const d of [forward,forward-.6,forward-1.4,forward-2.4].filter(d=>d>0)){
    const q=counter.move==='advance'?rsdPoint(line.center,face,ahead+d,side):rsdPoint(slot,face,d);
    if(h.defenseGround(s,q)){dest=q;break;}
   }
   let contact=null,d0=Infinity;
   const previous=Number.isFinite(n.warLastHostileHit)&&s.time-n.warLastHostileHit<2&&h.defenseActor(s,n.warLastHostileActor);
   for(const foe of previous?[previous,...state.foes]:state.foes){
    const d=distance(foe,n);if(d<d0&&d<14){d0=d;contact=foe;}
   }
   if(contact&&h.defenseVisible(s,n,contact,14))h.defenseStrike(s,n,contact);
  }
  const locking=!line.counter&&distance(n,slot)<=.62;
  if(locking){if(!h.defenseAttacking(s,n))h.defenseFace(n,line.face.x,line.face.y);held[n.id]=true;continue;}
  if(!line.counter)delete held[n.id];
  if(h.defenseAttacking(s,n))continue;
  if(distance(n,dest)>.34||n.inside)h.defenseWalk(s,n,dest,dt,normalPace,face,counter?.move==='charge'&&counter);
  else h.defenseFace(n,face.x,face.y);
 }
 if(!line.counter&&line.phase!=='holding'&&state.slots.size>0&&s.time>=(state.checkAt??0)){
  state.checkAt=s.time+.65;
  if(rsdRoster(s,t).filter(r=>r.flag===t.flag||r.mission.reinforcementFlag).every(r=>
   {const ids=r.mission.roster.filter(id=>rrLive(s.people[id]));return r.mission.defenseHold?.[r.captain]&&ids.filter(id=>r.mission.defenseHold?.[id]).length>=Math.ceil(ids.length*.70);}))line.phase='holding';
 }
 return true;
}

function rrTickMission(s,r,m,dt,h){
 const members=royalRegimentRoster(s,r).filter(n=>m.roster.includes(n.id)&&n.royalDeployment===m.id&&!n.prisoner&&!n.captured&&(!n.event||m.external)),
  depot=rrOwn(s.buildings,m.depot),f=rrOwn(s.buildings,r.flag),lead=members[0];
 if(!lead){
  // The campsite is real cover. If the company is lost, nobody
  // teleports over to pack it. It remains as a temporary abandoned tent.
  const camp=rrOwn(s.buildings,m.camp);if(camp)camp.abandoned=true;
  rrComplete(s,r,m,h,'The regiment was lost in the field.');return;
 }
 m.last={x:lead.x,y:lead.y};
 if((!rrLive(f)||!rrLive(s.people[r.captain]))&&!['return','breakCamp','external','civicReport'].includes(m.stage))recallRoyalRegiment(s,r,m.id,'The survivors withdrew after losing command.');
 if(m.stage==='external'){
  const operation=s.crowns?.[m.crown]?.campaign;
  if(!rrDead(s.people[r.captain])||operation?.id===m.id&&operation.phase!=='resolved')return;
  recallRoyalRegiment(s,r,m.id,'The regiment withdrew after losing its Captain.');
 }
 if(m.stage==='assemble'){
  if(!rrLive(depot)){recallRoyalRegiment(s,r,m.id,'The storehouse was lost before departure.');return;}
  if(!rrMarch(s,m,members,h.atBuilding(depot),dt,h,2.8)){
   if(s.time-m.at>55)recallRoyalRegiment(s,r,m.id,'The company could not gather at the storehouse.');
   return;
  }
  if(m.external){m.served=true;r.assembledAt=s.time;rrStage(s,m,'external');return;}
  if(!Object.entries(m.needed).every(([k,n])=>(h.freeAt?.(s,depot,k)??depot.stock[k]??0)>=n)){
   recallRoyalRegiment(s,r,m.id,'Reserved rations were unavailable when the company gathered.');return;
  }
  for(const [k,n] of Object.entries(m.needed)){
   if(k!=='food'){rrSpend(depot.stock,k,n);rrAdd(m.supplies,k,n);continue;}
   let left=n;
   for(const item of Object.keys(depot.stock))if(isEdibleFood(item)&&left>0){
    const take=Math.min(left,h.freeAt?.(s,depot,item)??depot.stock[item]);if(take<=0)continue;
    rrSpend(depot.stock,item,take);rrAdd(m.supplies,item,take);left-=take;
   }
  }
  m.served=true;rrStage(s,m,'outbound');m.mealAt=s.time+Math.max(25,realmDayLength(s)*.11);return;
 }
 if(m.stage==='breakCamp'){
  const b=rrOwn(s.buildings,m.camp);
  if(!rrLive(b)){rrStage(s,m,'return');return;}
  const at={x:b.x+1.44,y:b.y};
  if(!rrMarch(s,m,members,at,dt,h,2.65)){
   if(s.time-m.at>55){b.abandoned=true;rrStage(s,m,'return');}
   return;
  }
  m.unpack=(m.unpack??0)+dt*Math.min(3,members.length);
  if(m.unpack<5)return;
  const occupied=Object.values(s.players??{}).some(n=>rrLive(n)&&n.inside===b.id)||
   Object.values(s.people??{}).some(n=>!members.includes(n)&&rrLive(n)&&n.inside===b.id);
  if(occupied){
   if(s.time-m.at>55){b.abandoned=true;rrStage(s,m,'return');}
   return;
  }
  rrCampRemove(s,m,h);rrAdd(m.supplies,'wood',2);rrAdd(m.supplies,'fiber',1);
  rrStage(s,m,'return');return;
 }
 if(m.stage==='civicReport'){
  const advisor=s.people[rrTown(s,f)?.military?.advisor],cap=s.people[r.captain];
  if(rrLive(cap)&&rrLive(advisor)&&distance(cap,advisor)>2.1&&s.time-m.at<36){
   h.walk(s,cap,advisor,dt,2.75);return;
  }
  if(!rrLive(advisor)||!rrLive(cap)||distance(cap,advisor)>2.1){
   const outcome=rrLive(cap)?'The captain returned but could not find the War Advisor.':m.outcome;
   if(rrLive(cap))m.victory=false;
   rrComplete(s,r,m,h,outcome,rrLive(cap)?members:[],rrLive(depot)?depot:null);return;
  }
  rrComplete(s,r,m,h,m.outcome??'Reported to the War Advisor.',members,rrLive(depot)?depot:null);return;
 }
 if(m.stage==='return'){
  const home=rrLive(depot)?depot:rrLive(f)?f:null;
  if(!home){rrComplete(s,r,m,h,m.outcome??'No safe home remained.',members);return;}
  if(rrMarch(s,m,members,h.atBuilding(home),dt,h,3.05)){
   if(m.advisorOrder&&rrLive(s.people[r.captain])){rrStage(s,m,'civicReport');return;}
   rrComplete(s,r,m,h,m.outcome??'Returned to the settlement.',members,home===depot?depot:null);
  }else if(s.time-m.at>Math.max(95,Math.min(900,distance(lead,home)/1.4+65)))rrComplete(s,r,m,h,'The survivors could not reach home.',members);
  return;
 }
 if(m.kind==='incursion'){
  const t=s.director?.towns?.[m.alarmTown],alert=t?.military?.alert;
  if(!alert||alert.stage!=='settlement'&&(h.siegeDefenseEnabled?.(s)||m.flag===t.flag||r.flag===t.flag)){recallRoyalRegiment(s,r,m.id,'The hostile force has withdrawn.');return;}
  if(rsdIncursion(s,r,m,members,dt,h))return;
  const foes=rrContacts(s,members,m.goal,h);
  if(foes.length&&members.some(n=>distance(n,m.goal)<7)){h.engage(s,members,foes,m.goal,dt);return;}
  rrMarch(s,m,members,m.goal,dt,h);return;
 }
 if(!rrEat(s,m)&&m.mealAt<=s.time){recallRoyalRegiment(s,r,m.id,'The regiment returned when rations ran low.');return;}
 if(m.kind==='escort')rrEscort(s,r,m,members,dt,h);
 else if(m.kind==='hunt'||m.kind==='civicConquest')rrHunt(s,r,m,members,dt,h);
 else if(m.kind==='camp')rrCamp(s,r,m,members,dt,h);
}
export function advanceRoyalRegiments(s,dt,h){
 const rows=Object.values(rrRec(s));
 for(const r of rows){
  if(r.mission?.kind==='incursion'?(h.fieldReserved??h.reserved)?.(s,r):h.reserved?.(s,r))continue;
  if(h.regimentTorchWindow?.(s))h.regimentTorchDuty(s,royalRegimentRoster(s,r).filter(n=>n.id!==r.captain),dt,n=>!r.mission&&h.regimentCollect?.(s,n));
  if(r.mission){rrTickMission(s,r,r.mission,dt,h);continue;}
  if(rrDead(s.people[r.captain])){rrDisband(s,r,h,'Captain died; the soldiers returned to the settlement’s roster.');continue;}
  const flag=rrOwn(s.buildings,r.flag),town=flag&&rrTown(s,flag);
  if(town?.military?.advisor&&!town.faction?.startsWith('hero:'))continue;
  if(r.hold||s.time<(r.nextAt??0)||s.time<(r.reserveUntil??0)||h.isNight?.(s))continue;
  const f=rrOwn(s.buildings,r.flag),captain=rrOwn(s.people,r.captain);
  if(!rrLive(f)||!rrCaptain(h,s,captain)||!rrPeacetime(s,f))continue;
  const caravan=rrTradeGoal(s,f,h),foe=rrThreatGoal(s,f,captain,h),camp=!caravan&&!foe&&rrCampGoal(s,f,h);
  const kind=caravan?'escort':foe?'hunt':camp?'camp':null;
  const act=kind&&rrRegister(s,r,kind,caravan??foe??camp,h);
  if(!act?.ok)r.nextAt=s.time+14;
 }
}
