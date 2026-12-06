import {DAY,realmCalendarTime,realmDayLength,distance,hash} from './world.mjs';
import {BUILD,HOUSING,JOBS,MILITARY,WEAPONS,display} from './rules.mjs';
import {ARMORY_AMMO,ARMORY_ROLES} from './armory.mjs';

const adLive=n=>n&&n.hp>0&&!n.dead;
const adWorkers=n=>adLive(n)&&!n.child&&!n.sheltering&&!n.familyDefense&&!n.leader&&!n.royalDuty&&!n.royalDeployment&&!n.royalTitle&&!n.royalDeputy&&!n.event&&!n.party&&!n.messenger&&!n.campDuty&&!n.construction;
const adCountPack=n=>Object.values(n?.pack??{}).some(v=>v>0);
const adCarryingCargo=n=>Object.entries(n.pack??{}).some(([k,v])=>v>0&&!['hatchet','pick','shovel'].includes(k));
const adRoom=n=>n.inside??null;
const adOwner=f=>f.owner??2;
const adOwnsClaim=(p,f)=>f?.type==='flag'&&f.hp>0&&!f.generated&&adOwner(f)===p.role;
const adKingInReach=(s,f)=>{
 const p=s.players[adOwner(f)];
 return adLive(p)&&!p.offline&&!p.ghost&&distance(p,f)<=30?p:null;
};
const adActiveAdvisor=(s,f)=>{
 const n=s.people[f.advisor];
 return adLive(n)&&n.advisor&&n.flag===f.id&&!n.party&&!n.unit?n:null;
};
const adReservedWorker=(s,n)=>Object.values(s.markets??{}).some(o=>
 (o.runner===n.id&&!['done','cancelled'].includes(o.phase))||Object.hasOwn(o.errands??{},n.id));

export function revokeAdvisor(s,n){
 if(!n.advisor)return;
 const f=s.buildings[n.flag];
 if(f?.advisor===n.id)delete f.advisor;
 delete n.advisor;delete n.counsel;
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
 const civil=available.filter(a=>!a.unit&&!a.watch&&a.settled&&s.buildings[a.home]?.hp);
 const armory=s.armory===1?api.armoryStatus?.(s,f):null;
 const equipped=api.buildingsOf(s,null,f.id).filter(b=>Object.hasOwn(MILITARY,b.type)&&(!armory||armory.ready[MILITARY[b.type].line]>0));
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
function adDesiredWork(s,subject,f,api){
 const normal=api.chooseWork(s,subject),slots=f.marketZone?.slots?.length??0;
 if(!slots)return normal;
 const local=Object.values(s.people).filter(a=>a.flag===f.id&&adLive(a)),merchants=local.filter(a=>a.civicVocation==='merchant'||s.buildings[a.job]?.type==='market').length;
 const marker={id:f.id,type:'market',marketWork:true};
 // Staff the first stall once the basic services have a worker; additional
 // merchants are a fallback for residents who have no regular workplace.
 if(merchants<slots&&(!normal||!merchants&&local.some(a=>a.job&&s.buildings[a.job]?.type==='store')&&
  local.some(a=>a.job&&s.buildings[a.job]?.type==='bank')))return marker;
 return normal;
}
function adAssignWork(s,subject,place,api){
 if(subject.job===place.id||place.marketWork&&subject.civicVocation==='merchant')return false;
 if(adCountPack(subject))api.dropBag(s,subject);
 api.releaseDuty(s,subject);
 subject.job=place.marketWork?null:place.id;if(place.marketWork)subject.civicVocation='merchant';
 subject.watch=null;subject.goal=null;subject.bed=false;subject.askedJob=false;
 api.noteWorld(s,'job.assigned',{person:subject.id,town:subject.town??subject.flag,job:place.type,workplace:place.id,by:'advisor'});
 return true;
}
function adTasks(s,n,f,api){
 const q=adClassify(s,n,f,api);
 const unhoused=adSoonest(q.available.filter(a=>!a.watch&&!a.unit&&!s.buildings[a.home]?.hp&&a.mode!=='leaving'&&
  distance(a,f)<=32&&api.chooseHousing(s,a)),n);
 if(unhoused)return {kind:'housing',person:unhoused.id};
 const candidates=q.civil.filter(a=>!s.buildings[a.job]?.claimedBy&&!adReservedWorker(s,a)&&!a.civicStall&&a.civicVocation!=='merchant');
 // Recruit from the idle pool first. At war an established worker can
 // volunteer only if their workplace has a second living hand.
 if(q.equipped.length&&q.troop<q.target){
  const before=adSoonest(candidates.filter(a=>!a.job||((q.war||q.threat)&&
   q.civil.some(other=>other!==a&&a.job===other.job))),n);
  if(before)return {kind:'recruit',person:before.id};
 }
 if(!q.war&&!q.threat&&q.troop>q.target){
  const before=adSoonest(q.available.filter(a=>(a.unit||a.watch)&&!s.formations?.[a.unit?.camp]&&!a.combat&&a.settled&&
   distance(a,f)<20&&adDesiredWork(s,a,f,api)),n);
  if(before)return {kind:'release',person:before.id};
 }
 const idle=adSoonest(candidates.filter(a=>!s.buildings[a.job]?.hp&&adDesiredWork(s,a,f,api)),n);
 if(idle)return {kind:'work',person:idle.id};
 const spare=adSoonest(candidates.filter(a=>{
  if(!a.job||a.task||a.inside||adCountPack(a)||(a.civicReassignedAt??0)>s.time)return false;
  const vacant=adDesiredWork(s,a,f,api);
  return vacant&&vacant.id!==a.job&&q.civil.filter(o=>o.job===a.job).length>1&&
   !q.civil.some(o=>o.job===vacant.id);
 }),n);
 return spare?{kind:'reassign',person:spare.id}:null;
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
 if((f.crownArmReview??0)>cal)return;
 f.crownArmReview=cal+DAY*.42;
 const monarch=s.people[s.crowns?.[town.faction]?.king??town.leader];
 if(!adLive(monarch)||monarch.child||adOrderRead(s,f,api).active)return;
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
  if(!quote||!quote.ok||!quote.requirements||Object.entries(quote.requirements).some(([item,n])=>stores.reduce((v,b)=>v+(b.stock?.[item]??0),0)<n+1))continue;
  if(api.createNpcArmsOrder(s,f,items)?.ok)break;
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
   const hall=q.equipped.sort((a,b)=>distance(subject,a)-distance(subject,b))[0],prior=subject.job;
   if(!hall||api.recruit(s,p,hall,subject.id))return false;
   subject.watch=null;subject.goal=null;subject.bed=false;subject.formerCivicJob=prior??null;
   api.noteWorld(s,'advisor.recruited',{person:subject.id,advisor:n.id,town:q.townId,hall:hall.id});ok=true;
  }else if(task.kind==='release'&&!q.war&&!q.threat&&q.troop>q.target&&(subject.unit||subject.watch)&&!s.formations?.[subject.unit?.camp]){
   const old=s.buildings[subject.formerCivicJob],place=(old?.hp>0&&old.flag===f.id&&!old.claimedBy?old:null)??adDesiredWork(s,subject,f,api);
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
function adFavorTick(s,n,f,dt,api){
 if(!adWorkers(n)||!n.settled||!n.home||(!n.job&&n.civicVocation!=='merchant')||n.unit||n.watch||n.bed||n.task||n.leisure||
   adCarryingCargo(n)||n.civicStall||api.isNight(s))return false;
 const p=f.generated?null:adKingInReach(s,f);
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
 if(!adOwnsClaim(p,f)||!favor?.offered||favor.role!==p.role||favor.expiry<=s.time)
  return {ok:false,message:'There’s no current request from this resident.'};
 if(choice==='royalFavor')return {ok:true,message:favor.why+' I’m asking for '+favor.qty+' '+display(favor.item).toLowerCase()+'.'};
 const help=choice==='royalFavorHelp';
 if(!help&&choice!=='royalFavorDecline')return {ok:false,message:'Choose whether to help.'};
 if(help){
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
 if(!s.localDialogue||f.generated&&n.royalAdvisor!==f.id||f.hp<=0)return false;
 if(!n.advisor)return adFavorTick(s,n,f,dt,api);
 if(adActiveAdvisor(s,f)!==n||!adWorkers(n)||api.isNight(s))return false;
 if((n.mealUntil??0)<s.time&&(n.advisor.nextMeal??0)<=s.time){
  if(!api.civicEat?.(s,n))api.feed(s,n,f);
  n.advisor.nextMeal=s.time+4;
 }
 n.bed=false;
 const a=n.advisor,calendar=realmCalendarTime(s),day=Math.floor(calendar/DAY),hour=calendar-day*DAY,p=f.generated?null:adKingInReach(s,f);
 if(hour>=10&&hour<39&&p&&a.briefedDay!==day&&(a.retryBrief??0)<=s.time){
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
 if(a.target){
  const target=s.people[a.target.person];
  if(s.time>=a.target.until||!adWorkers(target)||target.flag!==f.id||target.bed){
   if(target)(a.unreachable??={})[target.id]=s.time+28;
   a.target=null;a.next=s.time+1.25;
  }else if(adFollowForTalk(s,n,target,dt,api)){
   adCompleteWork(s,n,f,a.target,target,api);
   api.talk?.(s,n,target);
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
