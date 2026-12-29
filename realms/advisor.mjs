import {isEdibleFood} from './food-items.mjs';
import {naturalTalents,naturalTalentSeed,validNaturalTalent} from './special-tree.mjs';
import {buildingHasVacancy,buildingWorkerLimit,buildingPlayerStaffCount} from './building-levels.mjs';
import {DAY,realmCalendarTime,realmDayLength,realmSunHours,distance,hash} from './world.mjs';
import {BUILD,GEAR,HOUSING,JOBS,MILITARY,WEAPONS,display} from './rules.mjs';
import {ARMORY_AMMO,ARMORY_ROLES} from './armory.mjs';

const adLive=n=>n&&n.hp>0&&!n.dead;
const adWorkers=n=>adLive(n)&&!n.child&&!n.sheltering&&!n.familyDefense&&!n.leader&&!n.warCivicAdvisor&&!n.royalDuty&&!n.royalDeployment&&!n.royalTitle&&!n.royalDeputy&&!n.event&&!n.party&&!n.messenger&&!n.campDuty&&!n.construction&&!n.civicBuild&&!n.civicSupply;
const adCountPack=n=>Object.values(n?.pack??{}).some(v=>v>0);
const adCarryingCargo=n=>Object.entries(n.pack??{}).some(([k,v])=>v>0&&!['hatchet','pick','shovel'].includes(k));
const adRoom=n=>n.inside??null;
const adOwner=f=>f.owner??2;
const adOwnsClaim=(p,f)=>f?.type==='flag'&&f.hp>0&&!f.generated&&adOwner(f)===p.role;
// A ruler's jurisdiction and their physical presence are separate. A visiting
// faction owner must not intercept a petition meant for an appointed governor.
export function settlementAudienceKing(s,f,api,town=null){
 if(f?.type!=='flag'||!adLive(f)||f.estateUnclaimed)return null;
 if(!s.settlementAudiences){
  const p=s.players[adOwner(f)];
  return !f.generated&&adLive(p)&&!p.offline&&!p.ghost&&distance(p,f)<=30?p:null;
 }
 const governor=!f.generated&&Object.values(s.players).find(p=>api.governs(s,p,f));
 const king=(!f.generated&&(governor||s.players[adOwner(f)]))||
  (f.generated&&town?s.people[town.regent??s.crowns?.[town.faction]?.king]:null);
 return adLive(king)&&!king.offline&&!king.ghost&&!king.soulForm&&!king.rest&&!king.rescue&&
  api.townAt(s,king)===f.id?king:null;
}
const adKingInReach=settlementAudienceKing;
export function enableSettlementAudiences(s){
 if(s.settlementAudiences===1)return false;
 s.settlementAudiences=1;
 // Pending requests survive conversion. Old approach timestamps weren't an
 // acceptance, and may have been issued outside the town boundary.
 for(const n of Object.values(s.people??{}))if(n.royalFavor){
  delete n.royalFavor.expiry;delete n.royalFavor.waitUntil;n.royalFavor.offered=false;
 }
 return true;
}
const adActiveAdvisor=(s,f)=>{
 const n=s.people[f.advisor];
 return adLive(n)&&n.advisor&&n.flag===f.id&&!n.party&&!n.unit?n:null;
};
export const isSettlementAdvisor=(s,n)=>!!(n&&(n.advisor||n.royalAdvisor||s.buildings?.[n.flag]?.advisor===n.id));
export const mayTakeCrownStaffOrder=(s,n,f)=>!!(n&&adWorkers(n)&&n.flag===f?.id&&n.settled&&(n.home||n.partySettler)&&
 !isSettlementAdvisor(s,n)&&!n.unit&&!n.watch&&!n.royalRegiment&&!n.musterDuty&&!n.musterPostalRole&&!n.postalDuty&&
 !n.civicStall&&!s.buildings?.[n.job]?.claimedBy);
const adReservedWorker=(s,n)=>Object.values(s.markets??{}).some(o=>
 (o.runner===n.id&&!['done','cancelled'].includes(o.phase))||Object.hasOwn(o.errands??{},n.id));

export function revokeAdvisor(s,n){
 if(!n.advisor)return;
 const f=s.buildings[n.flag];
 if(f?.advisor===n.id)delete f.advisor;
 delete n.advisor;delete n.counsel;delete n.royalAdvisor;
}

export function designateAdvisor(s,p,n,api){
 const f=s.buildings[n.flag];
 if(!(api.canManageFactionJobs?.(s,p,f)??adOwnsClaim(p,f))||!adWorkers(n)||!n.settled||!s.buildings[n.home]?.hp||n.unit||
  n.task?.kind==='road'||adReservedWorker(s,n)||n.civicStall)
  return {ok:false,message:'Choose a settled resident of your own town who is free to take office.'};
 const prior=adActiveAdvisor(s,f);
 if(prior===n)return {ok:false,message:'They are already your advisor.'};
 if(prior)return {ok:false,message:'Reassign your current advisor before appointing another.'};
 if(adCountPack(n)&&!api.dropBag(s,n))return {ok:false,message:'Their supplies need a dry place to unload first.'};
 api.releaseDuty(s,n);
 n.job=null;n.watch=null;n.goal=null;n.bed=false;n.askedJob=false;
 n.advisor={next:s.time,briefedDay:null};
 f.advisor=n.id;
 api.noteWorld(s,'advisor.appointed',{person:n.id,town:n.town??f.id,role:p.role});
 return {ok:true,message:'I’ll oversee housing, jobs, and recruitment, and report to you each morning.'};
}

// Visitors continue their inspection circuit while a living advisor tries to
// meet them. A missed appointment must not permanently block immigration.
export function advisorWelcomes(s,n,f){
 if(!s.localDialogue||f.generated&&!s.people[f.advisor]?.royalAdvisor||n.mode==='leaving')return false;
 const a=adActiveAdvisor(s,f);
 if(!a||distance(a,n)>35)return false;
 n.advisorWait??=s.time+Math.max(14,DAY*.22);
 return n.advisorWait>s.time;
}
function adClassify(s,n,f,api){
 const people=Object.values(s.people).filter(a=>a.flag===f.id&&a!==n&&adLive(a));
 const available=people.filter(a=>adWorkers(a)&&!a.advisor&&!a.bed&&a.task?.kind!=='road'&&(n.advisor?.unreachable?.[a.id]??0)<=s.time);
 const laws=s.director?.wars??{},town=Object.values(s.director?.towns??{}).find(t=>t.flag===f.id),townId=town?.id??f.id;
 const war=Object.values(laws).some(w=>w.state==='active'&&[f.id,townId].some(id=>id===w.origin||id===w.target));
 const threat=Object.values(s.foes??{}).some(e=>adLive(e)&&distance(e,f)<24);
 const population=people.filter(a=>a.settled).length;
 const troop=people.filter(a=>a.unit||a.watch).length;
 const civil=available.filter(a=>!a.unit&&!a.watch&&a.settled&&(s.buildings[a.home]?.hp||api.founderEmployment?.(s,a,f)));
 const armory=s.armory===1?api.armoryStatus?.(s,f):null;
 const equipped=api.buildingsOf(s,null,f.id).filter(b=>Object.hasOwn(MILITARY,b.type)&&buildingHasVacancy(s,b)&&(!armory||armory.ready[MILITARY[b.type].line]>0));
 // Leave at least three civilians to keep a small town supplied, and
 // never dismantle an army currently mustered or marching.
 const target=Math.min(8,Math.max(0,population-3),(war||threat?Math.ceil(population/3):Math.floor(population/5)));
 return {available,equipped,war,threat,troop,target,civil,townId};
}
function adSoonest(actors,n){return actors.sort((a,b)=>distance(a,n)-distance(b,n)||a.id.localeCompare(b.id))[0]??null;}
function adAssignResidence(s,n,h,f,api){
 if(!n.settled&&!api.feed(s,n,f))return false;
 const entrant=!n.settled;
 n.home=h.id;n.settled=true;n.mode='resident';n.workAt=0;n.bed=false;n.dest=null;n.askedJob=false;
 delete n.advisorWait;
 const town=Object.values(s.director?.towns??{}).find(t=>t.flag===f.id);
 if(town&&n.town){
  town.roster??=[];
  if(!town.roster.includes(n.id))town.roster.push(n.id);
 }
 api.noteWorld(s,entrant?'resident.welcomed':'resident.housed',{person:n.id,town:n.town??f.id,home:h.id});
 return true;
}
// Employment suitability follows the persisted natural SPECIAL profile,
// rather than proximity, slot order or a fresh random roll every morning.
const adAptitudes={
 gatherer:['perception','endurance'],lumber:['strength','endurance'],mine:['endurance','strength'],
 store:['strength','endurance'],builder:['strength','intelligence'],market:['charisma','perception'],
 bank:['intelligence','charisma'],tavern:['charisma','agility'],school:['intelligence','charisma'],
 posthouse:['agility','endurance'],smith:['strength','intelligence'],bloomery:['endurance','intelligence'],
 joinery:['agility','perception'],tannery:['endurance','strength'],loomhouse:['agility','perception'],
 dyehouse:['perception','intelligence'],pottery:['agility','intelligence'],glassworks:['perception','agility'],
 gristmill:['endurance','strength'],bakehouse:['intelligence','agility'],farmstead:['endurance','perception'],
 barracks:['strength','endurance'],range:['perception','agility'],university:['intelligence','perception']
};
export function advisorJobSuitability(s,n,type){
 const [primary,secondary]=adAptitudes[type]??[];
 if(!primary)return 0;
 const traits=naturalTalents(validNaturalTalent(n.talentSeed)?n:{...n,talentSeed:naturalTalentSeed(s.seed,n.familyIdentity??n.id)});
 return 3*(traits[primary]??0)+(traits[secondary]??0);
}
const adJobsAt=(s,f,api)=>api.buildingsOf(s,null,f.id).filter(b=>Object.hasOwn(JOBS,b.type)&&!b.claimedBy&&!b.fieldCamp&&!b.estateUnclaimed);
const adJobLimit=(s,b)=>Math.max(0,(s.buildingLevels?buildingWorkerLimit(b):b.type==='store'?4:b.type==='market'?3:b.type==='smith'?1:2)-buildingPlayerStaffCount(s,b));
const adIsStaff=(n,b)=>adLive(n)&&!n.party&&(n.job===b.id||n.unit?.base===b.id||n.watch?.post===b.id);
const adJobFixed=(s,n)=>s.buildings[n.job]?.hp>0&&n.advisorEmployment!==n.job;
const adWorkCargo=(s,n)=>{
 const founder=s.director?.towns?.[n.town]?.townFounding;
 return !!(founder&&n.workCargo)||Object.entries(n.pack??{}).some(([k,v])=>v>0&&!['hatchet','pick','shovel','gold','water'].includes(k)&&!isEdibleFood(k)&&
  !(founder&&(Object.hasOwn(GEAR,k)||Object.hasOwn(WEAPONS,k)||ARMORY_AMMO.includes(k))));
};
const adCanSwap=(s,n,advisor=null)=>!adJobFixed(s,n)&&(!n.talking||n.talking.person===advisor?.id)&&!n.rest&&!n.customJob&&!adWorkCargo(s,n)&&
 (!n.job||n.advisorEmployment!==n.job||(n.civicReassignedAt??0)<=s.time)&&
 !adReservedWorker(s,n)&&!n.civicStall&&!n.civicVocation;
function adMigrateEmployment(s,f){
 if(f.advisorEmploymentVersion===1)return;
 f.advisorEmploymentVersion=1;
 const managed=new Map();
 for(const j of s.director?.journal??[])if(j.town===f.id||s.director?.towns?.[j.town]?.flag===f.id){
  if(j.type==='job.assigned'&&j.person)managed.set(j.person,j.by==='advisor'?j.workplace:null);
  else if(j.type==='job.dismissed'&&j.person)managed.delete(j.person);
 }
 for(const [id,work] of managed){
  const n=s.people[id];
  if(work&&n?.flag===f.id&&n.job===work)n.advisorEmployment=work;
 }
}
function adDesiredWork(s,subject,f,api){
 const jobs=adJobsAt(s,f,api).filter(b=>buildingHasVacancy(s,b,subject)&&
  Object.values(s.people).filter(n=>n!==subject&&adIsStaff(n,b)).length<adJobLimit(s,b));
 const normal=jobs.sort((a,b)=>{
  const urgency=q=>f.generated&&f.civicEmploymentNeeds?.[q.type]>Object.values(s.people).filter(n=>adIsStaff(n,q)).length?16:0;
  const score=advisorJobSuitability(s,subject,b.type)-advisorJobSuitability(s,subject,a.type)+urgency(b)-urgency(a);
  return score||distance(subject,a)-distance(subject,b)||a.id.localeCompare(b.id);
 })[0];
 const slots=f.marketZone?.advisor?0:f.marketZone?.slots?.length??0;
 if(!slots)return normal;
 const local=Object.values(s.people).filter(a=>a.flag===f.id&&adLive(a)),merchants=local.filter(a=>a.civicVocation==='merchant'||s.buildings[a.job]?.type==='market').length;
 return merchants<slots&&(!normal||!merchants&&local.some(a=>s.buildings[a.job]?.type==='store')&&local.some(a=>s.buildings[a.job]?.type==='bank'))?
  {id:f.id,type:'market',marketWork:true}:normal;
}
// Rectangular min-cost assignment. Idle columns ensure it never creates
// phantom vacancies; continuity points make marginal changes stay put.
function adMatchEmployment(scores){
 const n=scores.length,m=scores[0]?.length??0,u=Array(n+1).fill(0),v=Array(m+1).fill(0);
 const pair=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  pair[0]=i;let j=0;
  const min=Array(m+1).fill(Infinity),seen=Array(m+1).fill(false);
  do{
   seen[j]=true;const row=pair[j];let delta=Infinity,next=0;
   for(let k=1;k<=m;k++)if(!seen[k]){
    const d=-scores[row-1][k-1]-u[row]-v[k];
    if(d<min[k]){min[k]=d;way[k]=j;}
    if(min[k]<delta){delta=min[k];next=k;}
   }
   for(let k=0;k<=m;k++)if(seen[k]){u[pair[k]]+=delta;v[k]-=delta;}else min[k]-=delta;
   j=next;
  }while(pair[j]);
  do{const prev=way[j];pair[j]=pair[prev];j=prev;}while(j);
 }
 const assigned=Array(n).fill(-1);
 for(let j=1;j<=m;j++)if(pair[j])assigned[pair[j]-1]=j-1;
 return assigned;
}
function adEmploymentPlan(s,n,f,candidates,api){
 adMigrateEmployment(s,f);
 const civil=candidates.filter(a=>adCanSwap(s,a,n)).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,64);
 if(!civil.length)return null;
 const movable=new Set(civil),all=Object.values(s.people),places=adJobsAt(s,f,api).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,80);
 const slots=[],byId=new Map();
 for(const b of places){
  const staff=all.filter(a=>adIsStaff(a,b)),fixed=staff.filter(a=>!movable.has(a)).length,limit=adJobLimit(s,b);
  byId.set(b.id,{b,staff,limit});
  for(let i=fixed;i<Math.max(limit,staff.length);i++)slots.push({b,i});
 }
 const market=f.marketZone?.advisor?0:f.marketZone?.slots?.length??0,marketTaken=all.filter(a=>a.flag===f.id&&adLive(a)&&(a.civicVocation==='merchant'||s.buildings[a.job]?.type==='market')).length;
 for(let i=marketTaken;i<market;i++)slots.push({b:{id:f.id,type:'market',marketWork:true},i});
 if(!slots.length)return null;
 const scores=civil.map(a=>slots.map(({b,i})=>{
  const core=(['gatherer','store','builder'].includes(b.type)?11:7)+(f.generated&&f.civicEmploymentNeeds?.[b.type]?16:0);
  const stability=a.job===b.id?12:0;
  return 220+advisorJobSuitability(s,a,b.type)+(i===0||b.type==='tavern'&&i<2&&f.civicEmploymentNeeds?.tavern>=2?core:0)+stability-Math.min(6,distance(a,b.marketWork?f:b)*.09);
 }).concat(Array(civil.length).fill(0)));
 const assigned=adMatchEmployment(scores),moves=new Map();
 for(let i=0;i<civil.length;i++){
  const a=civil[i],place=slots[assigned[i]]?.b;
  if(place&&place.id!==a.job)moves.set(a.id,{person:a.id,from:a.job??null,to:place.id,market:!!place.marketWork});
 }
 // Reach an available seat through a chain or a closed cycle. Every
 // affected resident must hear the reassignment before any job changes.
 for(const a of [...civil].sort((a,b)=>Number(!!s.buildings[a.job]?.hp)-Number(!!s.buildings[b.job]?.hp)||distance(n,a)-distance(n,b)||a.id.localeCompare(b.id))){
  let move=moves.get(a.id);const path=[],seen=new Set();
  while(move&&!seen.has(move.person)){
   seen.add(move.person);path.push(move);
   if(move.market)return path;
   const target=byId.get(move.to);
   if(target.staff.length<target.limit)return path;
   const next=target.staff.map(occupant=>moves.get(occupant.id)).find(q=>q&&!seen.has(q.person));
   if(next){move=next;continue;}
   if(path.some(q=>q.from===move.to))return path;
   break;
  }
 }
 return null;
}
function adTakeEmployment(s,n,f,task,api){
 const all=Object.values(s.people),change=task.moves,refs=[];
 for(const row of change){
  const a=s.people[row.person],b=row.market?{id:f.id,type:'market',marketWork:true}:s.buildings[row.to];
  if(!adWorkers(a)||a.flag!==f.id||a.advisor||a.unit||a.watch||!a.settled||!s.buildings[a.home]?.hp&&!api.founderEmployment?.(s,a,f)||
    (a.job??null)!==row.from||!adCanSwap(s,a,n)||!b||!row.market&&(!adLive(b)||b.claimedBy||b.flag!==f.id))return false;
  refs.push({a,b});
 }
 for(const {b} of refs)if(!b.marketWork){
  const staff=all.filter(a=>adIsStaff(a,b)&&!refs.some(row=>row.a===a)).length;
  if(staff+refs.filter(x=>x.b.id===b.id).length>adJobLimit(s,b))return false;
 }
 const oldMarket=all.filter(a=>a.flag===f.id&&adLive(a)&&(a.civicVocation==='merchant'||s.buildings[a.job]?.type==='market')&&!refs.some(row=>row.a===a)).length;
 if(refs.some(x=>x.b.marketWork)&&oldMarket+refs.filter(x=>x.b.marketWork||x.b.type==='market').length>(f.marketZone?.slots?.length??0))return false;
 for(const {a,b} of refs){
  const before=a.job??null;
  api.releaseDuty(s,a);
  a.job=b.marketWork?null:b.id;
  if(b.marketWork)a.civicVocation='merchant';
  else a.advisorEmployment=b.id;
  a.goal=null;a.bed=false;a.askedJob=false;
  a.civicReassignedAt=s.time+Math.max(DAY*.55,realmDayLength(s)*.25);
  if(a.royalFavor?.kind==='job')delete a.royalFavor;
  api.noteWorld(s,'job.assigned',{person:a.id,town:a.town??f.id,job:b.type,workplace:b.id,previous:before,by:'advisor'});
 }
 api.civicWork?.(s,n,refs.length);
 return true;
}
function adAssignWork(s,subject,place,api){
 if(subject.job===place.id||place.marketWork&&subject.civicVocation==='merchant'||!place.marketWork&&!buildingHasVacancy(s,place,subject))return false;
 if(adCountPack(subject))api.dropBag(s,subject);
 api.releaseDuty(s,subject);
 subject.job=place.marketWork?null:place.id;
 if(place.marketWork)subject.civicVocation='merchant';else subject.advisorEmployment=place.id;
 subject.watch=null;subject.goal=null;subject.bed=false;subject.askedJob=false;
 api.noteWorld(s,'job.assigned',{person:subject.id,town:subject.town??subject.flag,job:place.type,workplace:place.id,by:'advisor'});
 return true;
}
function adTasks(s,n,f,api){
 const q=adClassify(s,n,f,api);
 const frontier=api.founderEmployment?.(s,n,f);
 const unhoused=adSoonest(q.available.filter(a=>!a.watch&&!a.unit&&!s.buildings[a.home]?.hp&&a.mode!=='leaving'&&
  distance(a,f)<=32&&api.chooseHousing(s,a)),n);
 if(unhoused&&!frontier)return {kind:'housing',person:unhoused.id};
 const candidates=q.civil.filter(a=>!a.careerPending&&!s.buildings[a.job]?.claimedBy&&!adReservedWorker(s,a)&&!a.civicStall&&a.civicVocation!=='merchant');
 // Recruit from the idle pool first. At war an established worker can
 // volunteer only if their workplace has a second living hand.
 if(q.equipped.length&&q.troop<q.target){
  const before=adSoonest(candidates.filter(a=>!a.job||(!adJobFixed(s,a)&&(q.war||q.threat)&&
   q.civil.some(other=>other!==a&&a.job===other.job))),n);
  if(before)return {kind:'recruit',person:before.id};
 }
 if(!q.war&&!q.threat&&q.troop>q.target){
  const before=adSoonest(q.available.filter(a=>(a.unit||a.watch)&&!s.formations?.[a.unit?.camp]&&!a.combat&&a.settled&&
   distance(a,f)<20&&adDesiredWork(s,a,f,api)),n);
  if(before)return {kind:'release',person:before.id};
 }
 if((n.advisor.employmentAt??0)<=s.time){
  n.advisor.employmentAt=s.time+8;
  const moves=adEmploymentPlan(s,n,f,candidates,api);
  if(moves?.length)return {kind:'employment',person:moves[0].person,moves,index:0};
 }
 return unhoused?{kind:'housing',person:unhoused.id}:null;
}
const adTalkRange=(a,b,api,s)=>distance(a,b)<=1.65&&adRoom(a)===adRoom(b)&&(!api.matchingHouseFloor||api.matchingHouseFloor(a,b));
function adFollowForTalk(s,n,target,dt,api){
 if(adTalkRange(n,target,api,s))return true;
 n.bed=false;
 api.walk(s,n,target,dt,2.9);
 return adTalkRange(n,target,api,s);
}
const adArmLanes=['melee','ranged','magic'];
const adArmsCount=(bank,k)=>Math.max(0,Math.floor(bank?.[k]??0));
const adGoods=values=>Object.entries(values??{}).filter(([,n])=>n>0).map(([k,n])=>n+' '+display(k).toLowerCase()).join(', ');
const adLiveOrder=o=>o&&o.status!=='done'&&o.status!=='cancelled';
function adOrderRead(s,f,api){
 return api.commissionSummary?.(s,f)??{active:(f.requisitions??[]).find(adLiveOrder),latest:(f.requisitions??[]).at(-1)};
}
// Only record actually witnessed contacts. Keep a few recent local sightings
// across the night so the next morning's report is not merely a live radar.
export function advisorRecordThreat(s,f,witness,hostile,count=1){
 if(!f?.hp||!adLive(hostile)||!Number.isFinite(hostile.x+hostile.y)||distance(f,hostile)>36)return;
 const now=realmCalendarTime(s),id=String(hostile.id??'hostile');
 const entries=(f.advisorSight??[]).filter(q=>q.at>=now-DAY&&q.id!==id);
 const current=(f.advisorSight??[]).find(q=>q.id===id);
 if(current&&now-current.at<.80&&Math.hypot(hostile.x-current.x,hostile.y-current.y)<2&&current.count===count)return;
 const x=Math.floor(hostile.x),y=Math.floor(hostile.y);
 f.advisorSight=[{id,x,y,at:now,count:Math.max(1,Math.min(30,count)),kind:String(hostile.warKind??hostile.creature??'hostile').slice(0,38),by:String(witness?.id??'')},...entries.filter(o=>Math.hypot(x-o.x,y-o.y)>2)].slice(0,5);
}
export function townDefenseBrief(s,n,f,api){
 if(!n?.advisor||n.flag!==f?.id)return null;
 const houses=api.buildingsOf(s,null,f.id),have=new Set(houses.map(b=>b.type));
 const pending=new Set(Object.values(s.construction??{}).filter(q=>q.flag===f.id).map(q=>q.type));
 const missing=type=>!have.has(type)&&!pending.has(type);
 const residents=Object.values(s.people).filter(a=>a.flag===f.id&&adLive(a)&&a.settled);
 const beds=houses.filter(b=>HOUSING.includes(b.type)).reduce((sum,b)=>sum+(BUILD[b.type][3]??0),0);
 const stores=houses.filter(b=>b.type==='store'),sum=k=>stores.reduce((total,b)=>total+(b.stock?.[k]??0),0);
 const arms=api.armoryStatus?.(s,f),orders=adOrderRead(s,f,api),current=orders.active;
 const due=(f.requisitions??[]).filter(o=>o.status==='done'&&o.reportedDay==null);
 const fresh=realmCalendarTime(s)-DAY*.78,contacts=(f.advisorSight??[]).filter(o=>o.at>=fresh).slice(0,3);
 const section=[];
 const satisfaction=api.townWellbeingLabel?.(s,residents);
 if(satisfaction)section.push(['Satisfaction',satisfaction+'.']);
 section.push(['People and stores',residents.length+' residents, '+beds+' beds; '+sum('food')+' food, '+sum('water')+' water, '+sum('wood')+' wood, and '+sum('stone')+' stone in storage.']);
 if(arms){
  const byLane=values=>adArmLanes.map(k=>adArmsCount(values,k)+' '+k).join(', ');
  const towers=houses.filter(b=>b.type==='tower').length,barriers=Object.values(s.walls??{}).filter(w=>(w.flag??w.owner)===f.id&&w.hp!==0).length;
  section.push(['Defense',String(arms.rating??'Unrated')+' ('+(arms.defense??0)+' readiness points). Equipped troops: '+byLane(arms.deployed)+'. '+towers+' towers, '+barriers+' wall sections.']);
  const stocked=adGoods(Object.fromEntries(['quarterstaff','axe','sword','gauntlet','bow','crossbow','wand','spellstaff','book','armor','leathers','robes'].map(k=>[k,adArmsCount(arms.stock,k)])));
  section.push(['Reserve arms','Unissued complete kits: '+byLane(arms.ready)+'. '+(stocked?'Stores hold '+stocked+'.':'No loose weapons or armor in storage.')]);
  if(have.has('range')||adArmsCount(arms.deployed,'ranged')||adArmsCount(arms.ready,'ranged')){
   const needs=ARMORY_AMMO.filter(k=>adArmsCount(arms.rangedUsers,k)>0&&!adArmsCount(arms.stock,k));
   const descriptions=ARMORY_AMMO.map(k=>adArmsCount(arms.stock,k)+' '+k+' ('+adArmsCount(arms.rangedUsers,k)+' equipped)');
   section.push(['Ranged supplies','Available to issue: '+descriptions.join(', ')+'.'+(needs.length?' No spare '+needs.join(' or ')+' for resupply.':'')]);
  }
  const held=arms.holders&&Object.values(arms.holders).reduce((total,n)=>total+(Number(n)||0),0);
  section.push(['Worker tools','Unissued: '+adArmsCount(arms.tools,'hatchet')+' hatchets, '+adArmsCount(arms.tools,'pick')+' picks, '+adArmsCount(arms.tools,'shovel')+' shovels.'+(Number.isFinite(held)?' Tools issued to '+held+' workers.':'')]);
 }
 if(due.length)for(const o of due.slice(0,3))
  section.push(['Requisition finished',adGoods(o.goods??o.order)+' delivered to storage.']);
 if(current){
  const verb={delivering:'The requisition is on its way to the smith.',returning:'The advisor is bringing the quote back.',waiting:'The smith is waiting for materials.',collecting:'The smith is collecting materials.',working:'The smith is working on the order.',depositing:'The smith is delivering the finished order.'}[current.status]??'A requisition is underway.';
  const short=adGoods(current.missing);
  section.push(['Smith',verb+(short?' Still needed: '+short+'.':'')]);
 }else section.push(['Smith',have.has('smith')?'No open requisitions.':'No smithy in town.']);
 section.push(['Hostile sightings',contacts.length?contacts.map(o=>o.count+' '+o.kind+(o.count===1?'':' contacts')+' at '+o.x+', '+o.y).join('; ')+'.':'No recent sightings reported by our residents or guards.']);
 const shortArms=arms&&Object.entries(MILITARY).filter(([k,v])=>have.has(k)&&!adArmsCount(arms.ready,v.line)).map(([,v])=>v.line);
 const needs=[
  [sum('food')<Math.max(2,residents.length)&&!missing('gatherer'),'Build up a reserve of food in the storehouse.'],
  [beds<=residents.length&&!pending.has('tent')&&!pending.has('house'),'Put up more housing for new arrivals.'],
  [missing('store'),'Build a storehouse so our workers can stock materials.'],
  [missing('gatherer')&&(sum('food')<residents.length*2||sum('water')<residents.length*2),'Build a gatherer’s hut to bring in food and water.'],
  [missing('smith'),'Build and staff a blacksmith to make tools and arms.'],
  [shortArms?.length&&!current&&have.has('smith'),'Requisition '+(shortArms??[]).join(', ')+' kits before recruiting.'],
  [missing('lumber'),'A lumberyard would keep us in timber for work and hearths.'],
  [missing('bank'),'Build a bank so residents can collect their pay.'],
  [missing('market')&&!f.marketZone,'Set out a market zone for residents to buy supplies.'],
  [missing('barracks'),'Build a barracks to train our first melee troops.']
 ];
 const suggestions=needs.filter(([v])=>v).slice(0,3).map(([,text])=>text);
 section.push(['Recommendations',suggestions.join(' ')||'Stock the bank and storehouse before expanding again.']);
 return {sections:section.map(([label,text])=>({label,text})),reported:due.slice(0,3).map(o=>o.id),
  text:section.map(([label,text])=>label+': '+text).join(' ')};
}
export function royalCounsel(s,n,f,api){
 return townDefenseBrief(s,n,f,api)?.text??null;
}
// Crown-led settlements place small, funded supply orders on their own.
// Stagger review and cap volume; a remote city never teleports gear into stores.
export function reviewNpcArmOrders(s,d,api){
 if(s.armory!==1||!api.createNpcArmsOrder||!api.quoteRealmRequisition||!api.armoryStatus||(d.armOrderReviewAt??0)>s.time)return;
 d.armOrderReviewAt=s.time+3.6;
 const towns=Object.values(d.towns??{}).filter(t=>t.generated&&t.kind!=='warcamp'&&!t.lost&&s.buildings[t.flag]?.hp>0);
 if(!towns.length)return;
 const cursor=(d.armOrderCursor??0)%towns.length;d.armOrderCursor=(cursor+1)%towns.length;
 const town=towns[cursor],f=s.buildings[town.flag],cal=realmCalendarTime(s);
 if(api.civicTradeReady&&!api.civicTradeReady(s,town))return;
 if((f.crownArmReview??0)>cal)return;
 f.crownArmReview=cal+DAY*.42;
 const modern=api.civicTown?.(s,town,f)??false,advisor=modern?adActiveAdvisor(s,f):null;
 const monarch=s.people[s.crowns?.[town.faction]?.king??town.leader];
 if((modern?!advisor||advisor.event:!adLive(monarch)||monarch.child)||adOrderRead(s,f,api).active)return;
 const buildings=api.buildingsOf(s,null,f.id),byType=new Set(buildings.map(b=>b.type));
 const stores=buildings.filter(b=>b.type==='store'),smiths=buildings.filter(b=>b.type==='smith');
 const dwellers=Object.values(s.people).filter(n=>n.flag===f.id&&adLive(n)&&n.settled);
 if(!stores.length||!smiths.some(b=>dwellers.some(n=>n.job===b.id)))return;
 const kit=api.armoryStatus(s,f),drafts=[];
 const planned=new Set();
 const laneChoices={melee:['quarterstaff','armor'],ranged:['bow','leathers'],magic:['wand','robes']};
 for(const [hall,v] of Object.entries(MILITARY))if(byType.has(hall)&&(!kit.ready?.[v.line]||adArmsCount(kit.deployed,v.line)<Math.floor(dwellers.length/9))){
  const [weapon,armor]=laneChoices[v.line],items={};
  if(!v.arms.some(k=>adArmsCount(kit.stock,k)>0))items[weapon]=1;
  if(!adArmsCount(kit.stock,armor))items[armor]=1;
  if(v.line==='ranged'&&items[weapon])planned.add(weapon);
  if(Object.keys(items).length)drafts.push(items);
 }
 // Each ranged weapon has its own reserve. Check equipped units even
 // without vacancies, using spendable stock rather than caravan cargo.
 const reservedAmmo=new Set(ARMORY_ROLES.ranged.weapons.filter(k=>planned.has(k)||
  byType.has('range')&&adArmsCount(kit.stock,k)>0).map(k=>WEAPONS[k].ammo));
 const ammoDrafts=[];
 for(const ammo of ARMORY_AMMO){
  const users=adArmsCount(kit.rangedUsers,ammo);
  const target=Math.min(32,Math.max(users*8,reservedAmmo.has(ammo)?8:0));
  const deficit=target-adArmsCount(kit.stock,ammo);
  if(deficit<=0)continue;
  const batch=api.quoteRealmRequisition(s,{[ammo]:1})?.goods?.[ammo];
  if(batch>0)ammoDrafts.push({item:ammo,batches:Math.min(4,Math.ceil(deficit/batch)),priority:users>0?1:0});
 }
 ammoDrafts.sort((a,b)=>b.priority-a.priority);
 for(const {item,batches,priority} of ammoDrafts.filter(x=>x.priority).reverse())
  drafts.unshift(...Array.from({length:batches},(_,i)=>({[item]:batches-i})));
 for(const {item,batches} of ammoDrafts.filter(x=>!x.priority))
  drafts.push(...Array.from({length:batches},(_,i)=>({[item]:batches-i})));
 for(const [job,tool] of [['lumber','hatchet'],['mine','pick'],['farmstead','shovel']]){
  if(!adArmsCount(kit.tools,tool)&&!adArmsCount(kit.holders,tool)&&dwellers.some(n=>s.buildings[n.job]?.type===job))drafts.push({[tool]:1});
 }
 for(const items of drafts){
  const quote=api.quoteRealmRequisition(s,items);
  if(!quote?.ok||!quote.requirements)continue;
  const short=Object.entries(quote.requirements).some(([item,n])=>stores.reduce((v,b)=>v+(api.freeAt?.(s,b,item)??b.stock?.[item]??0),0)<n+(modern?0:1));
  if(short&&(!modern||!api.civicDemand))continue;
  if(short){
   const source=api.civicDemand(s,f,quote.requirements,stores,buildings);
   // An arms order may wait for a worker or a production batch, but never
   // choose one whose supply chain the town cannot build or gather.
   if(source.stations.length){f.civicForgeNeeds=source.stations;continue;}
   if(Object.keys(source.raw).some(k=>!['wood','fiber','water','stone','food','ore','crystal','hide','clay','sand'].includes(k)&&!isEdibleFood(k)))continue;
  }
  if(api.createNpcArmsOrder(s,f,items,advisor)?.ok){delete f.civicForgeNeeds;break;}
 }
}
function adCompleteWork(s,n,f,task,subject,api){
 if(!adWorkers(subject)||subject.flag!==f.id||subject.advisor)return false;
 let ok=false;
 if(task.kind==='housing'){
  const h=api.chooseHousing(s,subject);
  if(h&&!subject.unit&&!subject.watch&&(!subject.home||!s.buildings[subject.home]?.hp))adAssignResidence(s,subject,h,f,api);
  return false;
 }
 if(s.buildings[subject.job]?.claimedBy||adReservedWorker(s,subject)||subject.civicStall)return false;
 if(task.kind==='work'||task.kind==='reassign'){
  const place=adDesiredWork(s,subject,f,api);
  if(place&&!subject.unit&&!subject.watch&&s.buildings[subject.home]?.hp&&
   (task.kind==='reassign'||!s.buildings[subject.job]?.hp)){
   ok=adAssignWork(s,subject,place,api);
   if(ok)subject.civicReassignedAt=s.time+DAY*.55;
  }
 }else{
  const q=adClassify(s,n,f,api),p=s.players[adOwner(f)];
  if(task.kind==='recruit'&&q.troop<q.target&&!subject.unit){
   const hall=q.equipped.sort((a,b)=>advisorJobSuitability(s,subject,b.type)-advisorJobSuitability(s,subject,a.type)||distance(subject,a)-distance(subject,b))[0],prior=subject.job;
   if(!hall||api.recruit(s,p,hall,subject.id))return false;
   subject.watch=null;subject.goal=null;subject.bed=false;subject.formerCivicJob=prior??null;
   api.noteWorld(s,'advisor.recruited',{person:subject.id,advisor:n.id,town:q.townId,hall:hall.id});ok=true;
  }else if(task.kind==='release'&&!q.war&&!q.threat&&q.troop>q.target&&(subject.unit||subject.watch)&&!s.formations?.[subject.unit?.camp]){
   const old=s.buildings[subject.formerCivicJob],place=(old?.hp>0&&old.flag===f.id&&!old.claimedBy&&buildingHasVacancy(s,old,subject)?old:null)??adDesiredWork(s,subject,f,api);
   if(!place)return false;
   subject.unit=null;subject.watch=null;subject.combat=null;subject.weapon=null;subject.armor=null;
   delete subject.formerCivicJob;
   adAssignWork(s,subject,place,api);ok=true;
   if(ok)api.noteWorld(s,'advisor.demobilized',{person:subject.id,advisor:n.id,town:q.townId,workplace:place.id});
  }
 }
 if(ok)api.civicWork?.(s,n,1);
 return ok;
}

const adFavors=[
 {item:'wood',qty:2,why:'My hearth is nearly out of firewood.'},
 {item:'food',qty:2,why:'Could you spare a little food for my household?'},
 {item:'water',qty:2,why:'The water jar at home needs filling.'},
 {item:'fiber',qty:2,why:'I need to mend a blanket before tonight.'}
];
// Each banner has one active panel. A stale close cannot close a newer
// panel, nor can another seat close it on the ruler's behalf.
export function closeSettlementAudience(s,p,n,token,preempt=false){
 const f=s.buildings[n?.flag],active=f?.royalAudience;
 if(!n||!active||active.id!==token||active.role!==p.role||active.person!==n.id)return false;
 if(n.talking?.role===p.role)delete n.talking;
 if(n.royalFavor?.kind==='job'&&!preempt)delete n.royalFavor;
 else if(n.royalFavor)n.royalFavor.offered=false;
 if(!preempt&&active.kind==='favor')delete f.royalPetitioner;
 if(active.kind==='counsel'&&f.royalPetitioner)f.royalPetitioner.until=s.time+14;
 delete f.royalAudience;
 return true;
}
export function keepSettlementAudience(s,f,api,town=null){
 const active=f.royalAudience,petitioner=f.royalPetitioner;
 if(petitioner&&(!s.people[petitioner.person]?.royalFavor||!active&&petitioner.until<=s.time))delete f.royalPetitioner;
 if(!active)return;
 const n=s.people[active.person],king=adKingInReach(s,f,api,town);
 if(!adWorkers(n)||n.flag!==f.id||n.combat||!king||king.role!==active.role||
  king.id!==active.king||!api.canSpeak(s,king,n)||active.kind==='counsel'&&!n.advisor){
  if(active.kind==='counsel'&&n?.advisor&&Number.isInteger(n.counsel?.day)&&n.counsel.day===n.advisor.briefedDay&&n.counsel.report===active.id)
   n.advisor.pendingBrief??=n.counsel.day;
  if(n?.royalFavor)n.royalFavor.offered=false;
  if(n?.talking?.role===active.role)delete n.talking;
  delete f.royalAudience;
 }else{
  api.talk(s,n,king,1);
 }
}
function adReachCrown(s,n,king,dt,api,request){
 if(n.bed)n.bed=false;
 if((request.retry??0)>s.time)return false;
 if(!adFollowForTalk(s,n,king,dt,api)||!api.canSpeak(s,king,n)){
  request.started??=s.time;
  if(s.time-request.started>12){delete request.started;request.retry=s.time+6;return false;}
  return true;
 }
 delete request.started;delete request.retry;
 return 'ready';
}
function adOpenAudience(s,n,f,king,kind,text,api){
 const other=f.royalAudience;
 if(other){
  if(kind!=='counsel'||other.kind!=='favor')return null;
  // Only an advisor arriving face-to-face can interrupt the citizen.
  closeSettlementAudience(s,king,s.people[other.person],other.id,true);
 }
 api.talk(s,n,king,1);
 const r=api.pushReport(s,n.name,text,kind,{person:n.id,town:f.id,privateTo:king.role,audience:true});
 f.royalAudience={id:r.id,kind,person:n.id,role:king.role,king:king.id};
 return r;
}
export function approachRoyalRequisition(s,n,f,dt,api,text){
 const king=adKingInReach(s,f,api);
 if(!king||!king.role||f.royalAudience?.kind==='counsel')return false;
 const arrival=adReachCrown(s,n,king,dt,api,(n.advisor.quoteApproach??={}));
 if(arrival!=='ready')return arrival?'approaching':false;
 const report=adOpenAudience(s,n,f,king,'counsel',text,api);
 if(!report)return false;
 n.counsel={text,sections:[{label:'Blacksmith requisition',text}],report:report.id};
 delete n.advisor.quoteApproach;
 return 'delivered';
}
function royalGrantStock(s,f,n,favor,api){
 const stores=api.buildingsOf(s,'store',f.id);
 // Do not touch any stock until the complete request can be granted. Existing
 // export reservations (and even other stores owned by this faction) are exempt.
 let left=favor.qty;const transfers=[];
 for(const b of stores){
  const count=Math.min(left,api.freeAt(s,b,favor.item));
  if(count>0){transfers.push([b,count]);left-=count;}
  if(!left)break;
 }
 if(left)return false;
 for(const [b,count] of transfers)api.removeStock(b,favor.item,count);
 const pantry=(n.householdGoods??={});
 pantry[favor.item]=(pantry[favor.item]??0)+favor.qty;
 return true;
}
function queueRoyalFavor(s,n,f,api){
 if(n.royalFavor||n.unit||n.watch||n.bed||n.civicStall)return;
 const now=realmCalendarTime(s);
 if((f.nextRoyalFavor??0)>now||adReservedWorker(s,n)||api.isNight(s))return;
 const delay=DAY*(1.85+hash(s.seed,Math.floor(f.x),Math.floor(now/DAY),171)*1.25);
 if(f.nextRoyalFavor===undefined){f.nextRoyalFavor=now+delay*.45;return;}
 f.nextRoyalFavor=now+delay;
 const ask=adFavors[Math.floor(hash(s.seed,Math.floor(f.y),Math.floor(now),174)*adFavors.length)];
 n.royalFavor={...ask,queuedAt:s.time,offered:false};
}
function adFullStorageAudience(s,n,f,dt,api,town){
 if(!api.storageFull)return false;
 const a=(f.storageNotice??={nextCheck:0});
 if((a.nextCheck??0)<=s.time){
  a.nextCheck=s.time+.65;
  const stores=api.buildingsOf(s,'store',f.id),full=stores.length>0&&stores.every(b=>api.storageFull(s,b));
  if(!full){delete a.startedAt;delete a.deliveredAt;delete a.approach;return false;}
  a.startedAt??=s.time;
 }
 if(a.startedAt==null||a.deliveredAt!=null||f.royalAudience?.kind==='counsel')return false;
 const king=adKingInReach(s,f,api,town);
 // Do not send the advisor across the world after a missing king. Keep
 // the urgent message queued while the advisor resumes work in town.
 if(!king)return false;
 const arrival=adReachCrown(s,n,king,dt,api,(a.approach??={}));
 if(arrival!=='ready')return !!arrival;
 const line='Our settlement’s storehouses are full. Free space, upgrade a storehouse, or build another one.';
 const r=king.role?adOpenAudience(s,n,f,king,'counsel',line,api):null;
 if(king.role&&!r)return false;
 if(!king.role)api.talk(s,n,king,1);
 n.counsel={text:line,sections:[{label:'Urgent: Storage full',text:line}],...(r?{report:r.id}:{})};
 a.deliveredAt=s.time;delete a.approach;
 api.noteWorld(s,'advisor.storage_full',{person:n.id,town:f.id,king:king.id,since:a.startedAt});
 return true;
}
export function runSettlementAudience(s,n,f,dt,api,town=null){
 if(!s.settlementAudiences||!s.localDialogue||!adLive(f)||!n.settled||!adWorkers(n)||n.combat)return false;
 const advisor=adActiveAdvisor(s,f);
 if(n===advisor){
  // Older role records and imported fixtures can preserve just the office.
  if(n.advisor===true)n.advisor={next:s.time,briefedDay:null};
  if(adFullStorageAudience(s,n,f,dt,api,town))return true;
  const a=n.advisor,calendar=realmCalendarTime(s),day=Math.floor(calendar/DAY),hour=calendar-day*DAY;
  if(hour>=realmSunHours(s,calendar).sunrise&&a.briefedDay!==day)a.pendingBrief=day;
  if(a.pendingBrief==null||api.isNight(s)||f.royalAudience?.kind==='counsel')return false;
  const king=adKingInReach(s,f,api,town);
  if(!king||n.talking&&(king.role?n.talking.role!==king.role:n.talking.person!==king.id))return false;
  const arrival=adReachCrown(s,n,king,dt,api,(a.crownApproach??={}));
  if(arrival!=='ready')return !!arrival;
  const briefing=townDefenseBrief(s,n,f,api),dayOfReport=a.pendingBrief;
  const r=king.role?adOpenAudience(s,n,f,king,'counsel',briefing.text,api):null;
  if(king.role&&!r)return false;
  if(!king.role)api.talk(s,n,king,1);
  n.counsel={day:dayOfReport,text:briefing.text,sections:briefing.sections,...(r?{report:r.id}:{})};
  a.briefedDay=dayOfReport;delete a.pendingBrief;
  for(const o of f.requisitions??[])if(briefing.reported.includes(o.id))o.reportedDay=dayOfReport;
  api.noteWorld(s,'advisor.briefed',{person:n.id,town:f.id,...(king.role?{role:king.role}:{king:king.id}),day:dayOfReport});
  return true;
 }
 if(n.royalFavor?.kind==='job'&&(n.job||n.civicVocation==='merchant'||advisor&&!n.royalFavor.offered))delete n.royalFavor;
 if(!advisor&&!f.generated&&s.directed&&!n.job&&!n.askedJob&&!n.royalFavor&&!n.leader&&!n.unit&&!n.watch&&n.civicVocation!=='merchant')
  n.royalFavor={kind:'job',why:'I’m looking for work. What job should I take?',queuedAt:s.time,offered:false};
 if(!f.generated||town)queueRoyalFavor(s,n,f,api);
 const favor=n.royalFavor;
 if(favor&&f.royalAudience?.kind==='counsel'&&f.royalPetitioner?.person===n.id){
  const king=adKingInReach(s,f,api,town);
  if(king&&adTalkRange(n,king,api,s))return true;
 }
 if(!favor||n.task||n.bed||n.talking||n.civicStall||n.unit||n.watch||adCarryingCargo(n)||api.isNight(s)||f.royalAudience||
   f.royalPetitioner&&f.royalPetitioner.person!==n.id||
   advisor?.advisor.pendingBrief!=null&&adWorkers(advisor)&&!advisor.combat&&(advisor.advisor.crownApproach?.retry??0)<=s.time)return false;
 const king=adKingInReach(s,f,api,town);
 if(!king)return false;
 const arrival=adReachCrown(s,n,king,dt,api,favor);
 if(!arrival){delete f.royalPetitioner;return false;}
 f.royalPetitioner??={person:n.id,until:s.time+14};
 if(arrival!=='ready')return true;
 if(!king.role){
  api.talk(s,n,king,1);const help=royalGrantStock(s,f,n,favor,api);
  api.noteWorld(s,'royal.favor_resolved',{person:n.id,town:f.id,king:king.id,help,item:favor.item,qty:favor.qty});
  delete n.royalFavor;delete f.royalPetitioner;return true;
 }
 const asked=favor.kind==='job'?favor.why:favor.why+' Could you spare '+favor.qty+' '+display(favor.item).toLowerCase()+'?';
 if(!adOpenAudience(s,n,f,king,'favor',asked,api))return false;
 favor.offered=true;favor.role=king.role;
 if(favor.kind==='job')n.askedJob=true;
 api.noteWorld(s,'royal.favor_requested',{person:n.id,town:f.id,item:favor.item,qty:favor.qty});
 return true;
}
function adFavorTick(s,n,f,dt,api){
 if(!adWorkers(n)||!n.settled||!n.home||(!n.job&&n.civicVocation!=='merchant')||n.unit||n.watch||n.bed||n.task||n.leisure||
   adCarryingCargo(n)||n.civicStall||api.isNight(s))return false;
 if(s.settlementAudiences)return false;
 const p=adKingInReach(s,f,api);
 if(!p)return false;
 if(n.royalFavor?.expiry<=s.time)delete n.royalFavor;
 const old=n.royalFavor;
 if(old?.offered)return (old.waitUntil??0)>s.time&&adTalkRange(n,p,api,s);
 const calendar=realmCalendarTime(s);
 if(!old&&(f.nextRoyalFavor??0)>calendar)return false;
 if(!old){
  if(adReservedWorker(s,n))return false;
  const delay=DAY*(1.85+hash(s.seed,Math.floor(f.x),Math.floor(calendar/DAY),171)*1.25);
  if(f.nextRoyalFavor===undefined){f.nextRoyalFavor=calendar+delay*.45;return false;}
  f.nextRoyalFavor=calendar+delay;
  const ask=adFavors[Math.floor(hash(s.seed,Math.floor(f.y),Math.floor(calendar),174)*adFavors.length)];
  n.royalFavor={...ask,role:p.role,offered:false,expiry:s.time+realmDayLength(s)*.5};
 }
 if(!adFollowForTalk(s,n,p,dt,api))return true;
 api.talk?.(s,n,p,1);
 const favor=n.royalFavor;favor.offered=true;favor.waitUntil=s.time+6;
 api.pushReport(s,n.name,favor.why+' Could you spare '+favor.qty+' '+display(favor.item).toLowerCase()+'?','favor',
  {person:n.id,town:f.id,privateTo:p.role});
 api.noteWorld(s,'royal.favor_requested',{person:n.id,town:f.id,item:favor.item,qty:favor.qty});
 return true;
}
export function resolveRoyalFavor(s,p,n,choice,api){
 const favor=n?.royalFavor,f=s.buildings[n?.flag];
 const current=s.settlementAudiences?adKingInReach(s,f,api)===p&&f.royalAudience?.kind==='favor'&&f.royalAudience.person===n.id:
  adOwnsClaim(p,f)&&favor?.expiry>s.time;
 if(!current||!favor?.offered||favor.role!==p.role)
  return {ok:false,message:'There’s no current request from this resident.'};
 if(favor.kind==='job'){
  if(choice==='royalFavorDecline'){delete n.royalFavor;return {ok:true,message:'I’ll keep looking for work.'};}
  return {ok:choice==='royalFavor',message:choice==='royalFavor'?favor.why:'Use the job choices to assign a post.'};
 }
 if(choice==='royalFavor')return {ok:true,message:favor.why+' I’m asking for '+favor.qty+' '+display(favor.item).toLowerCase()+'.'};
 const help=choice==='royalFavorHelp';
 if(!help&&choice!=='royalFavorDecline')return {ok:false,message:'Choose whether to help.'};
 if(help&&s.settlementAudiences){
  if(!royalGrantStock(s,f,n,favor,api))return {ok:false,message:'The local storehouses don’t have '+favor.qty+' unreserved '+display(favor.item).toLowerCase()+'. Your pack was not charged.'};
 }else if(help){
  const nHave=p.pack?.[favor.item]??0;
  if(nHave<favor.qty)return {ok:false,message:'Bring '+favor.qty+' '+display(favor.item).toLowerCase()+'.'};
  if(nHave===favor.qty)delete p.pack[favor.item];else p.pack[favor.item]-=favor.qty;
  const pantry=(n.householdGoods??={});
  pantry[favor.item]=(pantry[favor.item]??0)+favor.qty;
 }
 api.noteWorld(s,'royal.favor_resolved',{person:n.id,town:f.id,help,item:favor.item,qty:favor.qty});
 delete n.royalFavor;
 return {ok:true,message:help?'Thank you. I’ll take it home.':'I understand. I’ll make do.'};
}
export function advisorTick(s,n,f,dt,api){
 if(!s.localDialogue||f.generated&&n.royalAdvisor!==f.id&&(!s.settlementAudiences||n.advisor)||f.hp<=0)return false;
 if(!n.advisor)return adFavorTick(s,n,f,dt,api);
 if(adActiveAdvisor(s,f)!==n||!adWorkers(n)||!(api.residentRoutineWorking?.(s,n,!api.isNight(s))??!api.isNight(s)))return false;
 if((n.mealUntil??0)<s.time&&(n.advisor.nextMeal??0)<=s.time){
  if(!api.civicEat?.(s,n))api.feed(s,n,f);
  n.advisor.nextMeal=s.time+4;
 }
 n.bed=false;
 const a=n.advisor,calendar=realmCalendarTime(s),day=Math.floor(calendar/DAY),hour=calendar-day*DAY,p=adKingInReach(s,f,api);
 const dawn=realmSunHours(s,calendar).sunrise;
 if(!s.settlementAudiences&&hour>=dawn&&hour<dawn+29&&p&&a.briefedDay!==day&&(a.retryBrief??0)<=s.time){
  a.endBrief??=s.time+10;
  if(s.time>a.endBrief){
   delete a.endBrief;a.retryBrief=s.time+5;
  }else if(adFollowForTalk(s,n,p,dt,api)){
   api.talk?.(s,n,p,1);
   const briefing=townDefenseBrief(s,n,f,api);
   n.counsel={day,text:briefing.text,sections:briefing.sections};a.briefedDay=day;
   for(const o of f.requisitions??[])if(briefing.reported.includes(o.id))o.reportedDay=day;
   api.pushReport(s,n.name,briefing.text,'counsel',{person:n.id,town:f.id,privateTo:p.role});
   api.noteWorld(s,'advisor.briefed',{person:n.id,town:f.id,role:p.role,day});
   delete a.endBrief;a.retryBrief=0;a.audienceUntil=s.time+6;return true;
  }else return true;
 }
 if((a.audienceUntil??0)>s.time&&p&&adTalkRange(n,p,api,s))return true;
 if(a.crownStaffing){
  const order=a.crownStaffing,worker=s.people[order.worker],place=s.buildings[order.workplace];
  const available=mayTakeCrownStaffOrder(s,worker,f)&&place?.hp>0&&place.flag===f.id&&!place.claimedBy&&
    Object.hasOwn(JOBS,place.type)&&buildingHasVacancy(s,place,worker);
  let result=null;
  if(!available)result='That resident or workplace is no longer available.';
  else if(s.time>=order.until)result='I could not reach '+worker.name+' to deliver the assignment.';
  else if(adFollowForTalk(s,n,worker,dt,api)){
   const reason=api.assignCrownJob(s,worker,place);
   const profession=JOBS[place.type].toLowerCase();
   api.talk?.(s,n,worker,1.2,{ask:'By order of the crown, report for work as '+(/^[aeiou]/i.test(profession)?'an ':'a ')+profession+'.',reply:reason?'I cannot take that post right now.':"Yes. I'll report for work."});
   result=reason??worker.name+' accepted the '+profession+' assignment.';
  }
  if(result!=null){
   delete a.crownStaffing;
   api.pushReport?.(s,n.name,result,'counsel',{person:n.id,town:f.id,privateTo:order.role});
  }
  return true;
 }
 // An apprentice's requested career takes priority over automatic aptitude
 // matching. Meet the graduate even if they cannot navigate out of school.
 const graduate=Object.values(s.people).find(v=>v!==n&&v.flag===f.id&&v.career&&v.careerPending&&!v.child&&
  adWorkers(v)&&v.settled&&(v.careerCheck??0)<=s.time&&distance(v,n)<=20);
 if(graduate&&!adTalkRange(n,graduate,api,s)&&(a.apprenticeRetry??0)<=s.time){
  if(a.apprenticeAid?.person!==graduate.id)a.apprenticeAid={person:graduate.id,until:s.time+9};
  if(s.time<a.apprenticeAid.until){api.walk(s,n,graduate,dt,2.75);return true;}
  delete a.apprenticeAid;a.apprenticeRetry=s.time+12;
 }else if(!graduate||adTalkRange(n,graduate,api,s))delete a.apprenticeAid;
 if(a.target){
  const target=s.people[a.target.person];
  if(s.time>=a.target.until||!adWorkers(target)||target.flag!==f.id||target.bed){
   if(target)(a.unreachable??={})[target.id]=s.time+28;
   a.target=null;a.next=s.time+1.25;
  }else if(adFollowForTalk(s,n,target,dt,api)){
   if(a.target.kind==='employment'){
    const current=a.target.moves[a.target.index],place=s.buildings[current?.to];
    const role=current?.market?'market stall vendor':(JOBS[place?.type]??display(place?.type??'workplace')).toLowerCase();
    const i=++a.target.index,next=a.target.moves[i];
    const ask='Would you work as '+(/^[aeiou]/i.test(role)?'an ':'a ')+role+'?';
    if(next){
     api.talk?.(s,n,target,1.2,{ask,reply:'I’m willing. Let me know when the post is ready.'});
     a.target.person=next.person;a.target.until=s.time+28;return true;
    }
    const hired=adTakeEmployment(s,n,f,a.target,api);
    api.talk?.(s,n,target,1.2,{ask,reply:hired?'Yes. I’ll report for work.':'Not yet. Let’s speak again when the post is ready.'});
   }else{
    api.talk?.(s,n,target);
    adCompleteWork(s,n,f,a.target,target,api);
   }
   a.target=null;a.next=s.time+2.5;
  }
  return true;
 }
 if((a.next??0)<=s.time){
  for(const [id,after] of Object.entries(a.unreachable??{}))if(after<=s.time)delete a.unreachable[id];
  const task=adTasks(s,n,f,api);
  a.next=s.time+(task?0:4);
  if(task)a.target={...task,until:s.time+28};
 }
 if(!a.target&&distance(n,f)>3)api.walk(s,n,api.atBuilding(f),dt,2.5);
 return true;
}
