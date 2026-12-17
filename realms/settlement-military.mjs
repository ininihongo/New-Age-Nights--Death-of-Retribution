import {distance} from './world.mjs';
import {buildingClaimRadius} from './territory.mjs';

const live=n=>n?.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const pos=n=>({x:n.x,y:n.y,inside:null});
const byId=(a,b)=>a.id.localeCompare(b.id);
const types=['melee','ranged','magic'];
export const settlementMilitaryTown=t=>!!(t?.flag&&!t.regionalBuild&&t.kind!=='warcamp');
export const civicRegimentCap=n=>10+Math.min(10,Math.max(0,Math.floor(n?.warAdvisorFavor??0)));
export const civicCaptainBudget=(soldiers)=>Math.max(1,Math.min(4,Math.floor(soldiers/10)));
const candidate=n=>live(n)&&n.settled&&!n.child&&!n.creature&&!n.royalTitle&&!n.royalCrown&&!n.royalDeputy&&!n.leader&&!n.advisor&&!n.royalAdvisor&&!n.party&&!n.event&&!n.messenger&&!n.campDuty&&!n.royalDuty&&!n.royalDeployment&&!n.watchRecruit&&!n.construction&&!n.adventurer&&!n.tradeRunner&&!n.tradeEscort&&!n.battleRetreat&&!n.prisoner&&!n.captured;
const military=n=>!!(n.unit||n.watch);
const freeCivilian=n=>candidate(n)&&!military(n)&&!n.job&&!n.warCivicAdvisor;
export const militaryWorkforceLimit=population=>Math.max(0,population-Math.max(3,Math.ceil(population*.55)));
export function militaryAssignmentTypes(pop,kindOf){
 const counts=Object.fromEntries(types.map(k=>[k,0]));
 for(const n of pop){const k=military(n)?kindOf(n):n.watchRecruit?.kind;if(types.includes(k))counts[k]++;}
 const lead=types.slice().sort((a,b)=>counts[b]-counts[a]||types.indexOf(a)-types.indexOf(b))[0];
 // Build a complete company of one type before opening another lane.
 if(counts.melee<2)return ['melee','ranged','magic'];
 const next=types.find(k=>counts[k]>1&&counts[k]%10!==0);
 return next?[next,...types.filter(k=>k!==next)]:counts[lead]<10?[lead,...types.filter(k=>k!==lead)]:types.slice().sort((a,b)=>counts[a]-counts[b]);
}
export function installMilitaryOffice(s,t,f,residents,h){
 if(!settlementMilitaryTown(t))return null;
 const civilian=s.people[f.advisor??t.advisor],m=t.military??=(Object.create(null));
 let advisor=s.people[m.advisor];
 if(live(advisor)&&advisor.flag===f.id&&!advisor.advisor&&!advisor.royalAdvisor){advisor.warCivicAdvisor=f.id;return advisor;}
 if(advisor?.warCivicAdvisor===f.id)delete advisor.warCivicAdvisor;
 delete m.advisor;
 if(!live(civilian)||!h.isCivicAdvisor(s,civilian))return null;
 const staffed=new Map();
 for(const n of residents)if(candidate(n)&&n.job)staffed.set(n.job,(staffed.get(n.job)??0)+1);
 advisor=residents.filter(n=>n!==civilian&&(freeCivilian(n)||candidate(n)&&(military(n)&&!n.royalRegiment&&!n.settlementDuty||(staffed.get(n.job)??0)>1)))
  .sort((a,b)=>Number(military(b))-Number(military(a))||(b.civicRank?.xp??0)-(a.civicRank?.xp??0)||byId(a,b))[0];
 if(!advisor)return null;
 h.release(s,advisor);
 advisor.warCivicAdvisor=f.id;advisor.job=null;advisor.goal=null;m.advisor=advisor.id;
 h.note(s,'town.war_advisor_appointed',{town:t.id,advisor:advisor.id,appointedBy:civilian.id});
 h.speak(s,civilian,advisor.name+' will serve as this settlement’s war advisor.','talk');
 return advisor;
}
export function commissionCivicOfficers(s,t,f,pop,regiments,h){
 const advisor=installMilitaryOffice(s,t,f,pop,h);
 if(!advisor)return false;
 const army=pop.filter(n=>n!==advisor&&military(n)&&h.kitted(n)),roles=army.filter(n=>candidate(n)&&!n.royalRegiment&&!n.settlementDuty&&!h.field(s,n));
 const desired=civicCaptainBudget(Math.max(0,army.length-2));
 const living=army.filter(h.captain).length;
 const byType=Object.fromEntries(types.map(k=>[k,roles.filter(n=>h.kind(n)===k)]));
 const vacancies=Object.values(byType).filter(a=>a.length>=2).sort((a,b)=>b.length-a.length);
 if(living<desired&&vacancies.length){
  const n=vacancies[0].slice().sort((a,b)=>(b.civicRank?.xp??0)-(a.civicRank?.xp??0)||byId(a,b)).find(n=>!h.captain(n));
  if(n&&(!t.military.search||!t.military.search.provisional)){
   n.militaryRank='captain';n.civicCommission=t.flag;n.warAdvisorFavor??=0;
   const searching=t.military.search;
   if(searching){searching.provisional=n.id;n.civicProvisional=searching.id;}
   h.note(s,'town.field_captain_assigned',{town:t.id,captain:n.id,advisor:advisor.id,temporary:!!searching});
  }
 }
 return true;
}
function threatPoint(m,list,stage,now,report){
 const prior=m.alert?.stage;
 if(!stage){
  if(m.alert&&now-m.alert.seenAt>4)delete m.alert;
  return;
 }
 const n=list[0];m.alert={stage,foe:n.id,position:pos(n),strength:list.length,seenAt:now};
 if(prior!==stage)report(n,stage,list.length);
}
function nearClaim(s,t,f,n,h){
 if(h.flagAt(s,n)?.faction===t.faction)return true;
 for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4],[3,3],[-3,3],[3,-3],[-3,-3]]){
  if(h.flagAt(s,{x:n.x+dx,y:n.y+dy})?.faction===t.faction)return true;
 }
 return !s.hexTerritory&&distance(f,n)<buildingClaimRadius(f)+4;
}
function callFor(s,t,m,advisor,kit,h){
 const target=m.alert;
 if(!target||target.stage!=='settlement')return;
 const gate=h.defenseGate?.(s,t,target.position)??h.gates(s,t).slice().sort((a,b)=>distance(a,target.position)-distance(b,target.position))[0];
 const rows=kit.filter(r=>!r.mission&&!(h.fieldReserved??h.reserved)(s,r)&&live(s.people[r.captain]));
 for(let i=0;i<rows.length;i++){
  const r=rows[i],side=(i-(rows.length-1)/2)*4;
  const x=gate?.x??t.x,y=gate?.y??t.y;const d=Math.max(1,Math.hypot(target.position.x-x,target.position.y-y));
  const fx=gate?.dx??(target.position.x-x)/d,fy=gate?.dy??(target.position.y-y)/d;
  const candidates=[side,side*.6,side*1.3,0].flatMap(v=>[7,9,5].map(k=>({x:x+fx*k-fy*v,y:y+fy*k+fx*v,inside:null})));
  // RTS defenders resolve one common rally line after dispatching. A
  // congested gate apron must not prevent the regiments from being called.
  const at=candidates.find(a=>h.clear(s,a))??(h.siegeDefenseEnabled?.(s)?pos(gate??s.buildings[t.flag]):null);if(!at)continue;
  h.speak(s,s.people[r.captain],'Company, form up beyond the gate!','shout');
  h.start(s,r,'incursion',{point:at,foe:target.foe,alarmTown:t.id,gate:gate?.id??null});
 }
}
function retireLost(s,t,m,scout,h){
 if(scout&&scout.royalDuty===m.search?.id)delete scout.royalDuty;
 const submitted=s.people[m.search?.provisional];
 if(submitted?.civicProvisional===m.search?.id)delete submitted.civicProvisional;
 delete m.search;
}
function searchMissing(s,t,m,advisor,residents,h,dt){
 const search=m.search;
 if(!search)return;
 const condemned=s.people[search.captain],body=s.drops?.[condemned?.corpseId];
 let scout=s.people[search.scout];
 if(!live(scout)&&search.scout){delete search.scout;search.retries=(search.retries??0)+1;search.next=s.time+8;search.deep=true;}
 if(search.retries>3){h.note(s,'town.captain_search_unresolved',{town:t.id,captain:search.captain});retireLost(s,t,m,scout,h);return;}
 if(!search.scout&&s.time>=(search.next??0)){
  const temporary=s.people[search.provisional];
  const squadBusy=Object.values(s.director?.royalRegiments??{}).some(r=>r.captain===temporary?.id&&r.mission);
  scout=search.deep&&candidate(temporary)&&!squadBusy&&!h.field(s,temporary)?temporary:
   residents.filter(n=>freeCivilian(n)||search.deep&&candidate(n)&&military(n)&&!n.royalRegiment&&!n.settlementDuty).sort((a,b)=>distance(a,advisor)-distance(b,advisor)||byId(a,b))[0];
  if(!scout)return;
  search.scout=scout.id;scout.bed=false;scout.royalDuty=search.id;search.started=s.time;
  h.speak(s,advisor,search.deep?'Scout farther and look for the missing regiment.':'Find the missing captain and report back.','talk');
 }
 if(!live(scout))return;
 if(search.returning){
  if(distance(scout,advisor)>2){h.walk(s,scout,advisor,dt,3.2);return;}
  if(search.deepNeeded){
   delete scout.royalDuty;delete search.scout;delete search.deepNeeded;delete search.returning;search.deep=true;search.next=s.time+8;search.step=0;return;
  }
  if(search.found||search.deep&&search.checked>0){
   m.lastSearch={captain:search.captain,scout:scout.id,at:s.time,outcome:search.found?'confirmed dead':'presumed dead'};
   h.speak(s,scout,search.found?'I found the captain’s body.':'I found no survivors. The captain is presumed dead.','talk');
   h.note(s,'town.captain_search_reported',{town:t.id,...m.lastSearch});
  }else h.speak(s,scout,'I searched the last known position, but found no sign of the regiment.','talk');
  retireLost(s,t,m,scout,h);return;
 }
 const p=search.position,i=search.step??0;
 if(body?.corpse&&(body.inside??null)===(scout.inside??null)&&distance(scout,body)<5){search.found=true;search.returning=true;return;}
 const hostiles=h.near(s,scout.x,scout.y,8).filter(x=>live(x)&&distance(x,scout)<=8&&h.enemy(s,scout,x));
 if(hostiles.length&&!search.deep){search.deepNeeded=true;search.returning=true;return;}
 if(hostiles.length&&search.deep){search.checked=(search.checked??0)+1;search.returning=true;return;}
 const radius=search.deep?4:0,a=i*2.399963;
 const goal={x:p.x+Math.cos(a)*radius,y:p.y+Math.sin(a)*radius,inside:null};
 if(distance(scout,goal)<2||h.walk(s,scout,goal,dt,3.2)){
  search.checked=(search.checked??0)+1;search.step=i+1;if(search.step>=(search.deep?5:1))search.returning=true;
 }
 if(s.time-search.started>115)search.returning=true;
}
export function recordCivicFieldReturn(s,r,m,h,outcome,arrived){
 const t=h.town(s,r.flag),o=t?.military,cap=s.people[r.captain];
 if(!o||!m.advisorOrder)return;
 if(live(cap)&&arrived?.some(n=>n===cap)){
  if(m.victory){cap.warAdvisorFavor=Math.min(10,(cap.warAdvisorFavor??0)+1);h.speak(s,cap,'We cleared the threat and have returned.','talk');}
  else h.speak(s,cap,'We have returned. The mission did not succeed.','talk');
  o.lastConquest={captain:cap.id,victory:!!m.victory,outcome,at:s.time};
 }else if(!o.search){
  o.search={id:'civic-scout:'+r.id+':'+s.time,captain:r.captain,position:m.goal??m.last,next:s.time+8};
 }
}
export function stepCivicMilitary(s,dt,h){
 const d=s.director;if(!d?.towns)return;
 const mem=d.civicMilitary??={};
 // Cache a census per world, rebuilding at a low cadence. Slow strategic
 // checks use the existing local combat grid, not a global unit pair loop.
 const censusDue=(mem.next??0)<=s.time;
 if(!censusDue&&!Object.values(d.towns).some(t=>t.military?.search))return;
 const towns=Object.values(d.towns).filter(t=>settlementMilitaryTown(t)&&live(s.buildings[t.flag]));
 const populations=new Map(towns.map(t=>[t.flag,[]])),field=new Map(towns.map(t=>[t.flag,[]]));
 for(const n of Object.values(s.people))populations.get(n.flag)?.push(n);
 for(const r of Object.values(d.royalRegiments??{}))field.get(r.flag)?.push(r);
 const players=Object.values(s.players??{}).filter(live);
 const inPlay=t=>players.some(p=>distance(p,t)<120)||t.military?.search||t.military?.alert;
 const remote=censusDue?towns.filter(t=>!inPlay(t)):[];
 const survey=new Set();
 if(censusDue){
  mem.next=s.time+1.8;
  for(let i=0;i<Math.min(2,remote.length);i++)survey.add(remote[((mem.cursor??0)+i)%remote.length].id);
  mem.cursor=((mem.cursor??0)+2)%Math.max(1,remote.length);
 }
 for(const t of towns){
  if(t.siegeOccupation?.phase==='surrendered')continue;
  const f=s.buildings[t.flag],residents=populations.get(t.flag),kit=field.get(t.flag);
  const office=censusDue?installMilitaryOffice(s,t,f,residents,h):s.people[t.military?.advisor],civilian=s.people[f.advisor??t.advisor];
  const governor=kit.map(r=>s.people[r.captain]).find(live);
  const reference=[office,civilian,governor,...residents].find(live);if(!reference)continue;
  if(!inPlay(t)&&!survey.has(t.id))continue;
  const m=t.military??={};
  if(censusDue){
   const zone=Math.max(13,Math.min(37,h.settlementReach(s,t)));
   const response=h.siegeDefenseEnabled?.(s)?h.musterReach?.(s,t):null;
   const rad=Math.max(zone+4,Math.min(64,buildingClaimRadius(f)+8),response??0);
   const foes=h.near(s,f.x,f.y,rad).filter(n=>live(n)&&distance(n,f)<=rad&&!n.inside&&!n.bed&&h.enemy(s,reference,n)).sort((a,b)=>distance(a,t)-distance(b,t)||byId(a,b));
   const atTown=foes.filter(n=>distance(n,t)<=zone||response&&h.formed?.(s,n)&&h.musterNear?.(s,t,n));
   const border=foes.filter(n=>nearClaim(s,t,f,n,h));
   const counts=new Map();
   const armedForce=group=>{
    if(group.some(n=>n.role&&(h.field(s,n)||h.formed?.(s,n))))return true;
    counts.clear();
    for(const n of group){
     if(!n.creature&&!n.unit&&!n.watch||n.creature&&!n.camp&&!n.warKind)continue;
     const banner=h.faction(s,n)??n.camp??n.warKind??n.id;
     const strength=(counts.get(banner)??0)+1;counts.set(banner,strength);
     if(strength>=(n.creature?3:2))return true;
    }
    return false;
   };
   const arriving=atTown.filter(n=>h.formed?.(s,n));
   const group=armedForce(arriving)?arriving:armedForce(atTown)?atTown:armedForce(border)?border:[];
   const atSettlement=group===atTown||group===arriving;
   threatPoint(m,group,atSettlement?'settlement':group===border?'border':null,s.time,(n,stage,count)=>{
    h.note(s,'town.hostile_force_detected',{town:t.id,flag:f.id,stage,count});
    h.speak(s,reference,stage==='border'?'A hostile force is nearing our border. Ready the regiments!':'Hostiles are nearing the settlement. Captains, defend the gates!','shout');
   });
   const controlled=t.faction?.startsWith('hero:')||f.owner>=2;
   if(!controlled&&live(office)){
    if(m.alert?.stage==='settlement')callFor(s,t,m,office,kit,h);
    else if(!m.alert&&!m.search&&(m.nextConquest??0)<=s.time&&!kit.some(r=>r.mission?.advisorOrder)){
     m.nextConquest=s.time+42;
     const campaignFoe=h.near(s,f.x,f.y,72).filter(n=>live(n)&&distance(n,f)<=72&&!n.inside&&n.creature&&h.enemy(s,reference,n));
     const goal=campaignFoe.sort((a,b)=>Number(!!b.camp)-Number(!!a.camp)||distance(a,t)-distance(b,t)||byId(a,b))[0];
     const ready=kit.filter(r=>!r.hold&&!r.mission&&!h.reserved(s,r)&&r.members.length>=2&&live(s.people[r.captain])&&!s.people[r.captain].civicProvisional).sort((a,b)=>b.members.length-a.members.length||byId(a,b));
     if(goal&&ready[0]){
      const lead=ready[0],pack=campaignFoe.filter(n=>distance(n,goal)<14).length;
      const assist=pack>Math.max(3,lead.members.length*.55)?ready[1]:null;
      if(h.start(s,lead,'civicConquest',{point:pos(goal),foe:goal.id,backup:assist?.id??null,hostileCamp:goal.camp??null})){
       h.speak(s,office,goal.camp?'Captain, clear the hostile camp near our lands.':'Captain, clear the hostiles spotted near our borders.','talk');
       if(assist){h.speak(s,s.people[lead.captain],'Captain, can your regiment assist us?','shout');if(h.start(s,assist,'civicConquest',{point:pos(goal),foe:goal.id,backup:lead.id,hostileCamp:goal.camp??null})?.ok)h.speak(s,s.people[assist.captain],'We’ll muster and march with you.','shout');}
      }
     }
    }
   }
  }
  if(live(office))searchMissing(s,t,m,office,residents,h,dt);
 }
}
