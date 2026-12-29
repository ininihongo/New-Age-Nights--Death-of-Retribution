// Physical Post Office routes. Entries stay authoritative; only the intended sender/recipient sees the note.
import {distance} from './world.mjs';
import {isSettlementAdvisor} from './advisor.mjs';
import {musterPosted,musterAccepts,musterAccepted} from './settlement-muster.mjs';

export const POST_REQUESTS=Object.freeze({
 meeting:'Meet to talk', trade:'Discuss trade', work:'Discuss work', help:'Ask for help', news:'Share news',
 warParty:'Gather up for a war party',reinforcements:'Reinforce a settlement under siege'
});
export const POST_REPLIES=Object.freeze({accept:'Accept',later:'Ask for more time',decline:'Decline'});
const own=(o,k)=>typeof k==='string'&&o&&Object.hasOwn(o,k)?o[k]:null;
const values=o=>Object.values(o??{});
const live=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.buried&&!n.runEnded;
const ready=n=>live(n)&&!n.offline&&!n.rescue&&!n.child;
const name=n=>n?.name??'Wayfarer';
const key=n=>n?.role>=2?'p:'+n.role+':'+(n.familyIdentity??n.id)+':'+(n.life??0):n?.id?'n:'+n.id:null;
const people=s=>[...values(s.people),...values(s.players).filter(n=>n.role>=2)];
const person=(s,k)=>k?.startsWith('n:')?own(s.people,k.slice(2)):k?.startsWith('p:')?values(s.players).find(n=>key(n)===k)??null:null;
const flag=(s,id)=>{const b=own(s.buildings,id);return live(b)&&b.type==='flag'?b:null;};
const office=(s,id)=>{const b=own(s.buildings,id);return live(b)&&b.type==='posthouse'&&flag(s,b.flag)?b:null;};
const actorOffice=(s,n)=>n&&!isSettlementAdvisor(s,n)?office(s,n.job):null;
const book=s=>s.postal??={known:{},letters:{},meetings:{},warPartyAccepted:{}};
const time=s=>s.time??0;
const result=(ok,message,more={})=>({ok,message,...more});
const final=o=>['delivered','dead','undeliverable','cancelled'].includes(o.phase);
const noteIds=n=>Array.isArray(n?.postalNotes)?n.postalNotes:[];
const same=(s,a,b,h)=>h.inSameSpace?.(s,a,b)??((a.inside??null)===(b.inside??null));
const near=(s,a,b,h,r)=>a&&b&&distance(a,b)<=r&&same(s,a,b,h);
const point=(h,b)=>h.atBuilding?.(b)??b;
const label=(s,b)=>b.postalName??values(s.director?.towns).find(t=>t.flag===b.flag)?.name??s.buildings?.[b.flag]?.name??'Settlement';
function known(s,p){
 const data=book(s),k=key(p);
 if(!own(data.known,k)){
  // The book belongs to this lifetime, not to a reusable player slot.
  const aliveKeys=new Set(values(s.players).filter(n=>n.role>=2).map(key));
  for(const k of Object.keys(data.known))if(!aliveKeys.has(k))delete data.known[k];
  data.known[k]={};
 }
 return data.known[k];
}
const contacts=(s,p)=>own(s.postal?.known,key(p))??{};
const npcsAt=(s,b)=>values(s.people).filter(n=>n.job===b.id&&n.flag===b.flag);
const busy=n=>!!(n.event||n.watch||n.messenger||n.royalDuty||n.royalDeployment||n.campDuty||n.patrolAlarm||
 n.battleRetreat||n.familyEscape||n.familyDefense||n.civicFight||n.combat?.target||n.construction||n.rescueAssignment);
const inTerritory=(s,n,b,h)=>!!b&&(n.inside===b.id||(n.inside&&s.buildings?.[n.inside]?.flag===b.flag)||
 (h.sector?h.sector(s,n.x,n.y)===b.flag:distance(n,b)<=8));
const portWorker=(s,n,b)=>{
 return ready(n)&&!isSettlementAdvisor(s,n)&&n.settled&&n.job===b.id&&n.flag===b.flag&&!n.unit&&!n.party&&!n.warCourier&&(!!n.musterPostalRole||!busy(n));
};
const atCounter=(s,n,b,h)=>portWorker(s,n,b)&&!n.postalDuty&&!n.bed&&
 (n.inside===b.id||!n.inside&&distance(n,point(h,b))<=2.55);
const atDesk=(s,p,b,h)=>ready(p)&&(p.inside===b.id&&distance(p,b)<(b.radius??2)+1||
 !p.inside&&distance(p,point(h,b))<=2.35);
const speakingClerk=(s,p,b,h,id=null)=>npcsAt(s,b).find(n=>(!id||n.id===id)&&atCounter(s,n,b,h)&&near(s,p,n,h,2.6));
const isCaptain=(s,n,h)=>!!(h.isCaptain?.(s,n)??(
 n?.militaryRank==='captain'||values(s.director?.royalRegiments).some(r=>r.captain===n?.id)));
const factions=(s,p,n,h)=>h.mayRequestWarParty?.(s,p,n)!==false;
function remember(map,k,clock){
 if(!k)return;map[k]=clock;
 const keys=Object.keys(map);if(keys.length>160)delete map[keys.sort((a,b)=>map[a]-map[b])[0]];
}
export function rememberPostalContact(s,p,n,h,options={}){
 if(!ready(p)||!ready(n)||p===n||(!options.validated&&!near(s,p,n,h,2.85)))return false;
 remember(known(s,p),key(n),time(s));return true;
}
function introduce(s,p,n,h){
 if(!ready(p)||!ready(n)||!(h.canSpeak?.(s,p,n)??near(s,p,n,h,2.6)))return result(false,'Speak to a nearby adult resident.');
 rememberPostalContact(s,p,n,h);
 const town=flag(s,n.flag),post=town&&values(s.buildings).filter(b=>b.flag===town.id&&office(s,b.id));
 const list=town?values(s.people).filter(c=>ready(c)&&c!==n&&c.flag===town.id&&
  (c.leader||c.advisor||isCaptain(s,c,h)||post.some(b=>b.id===c.job))).sort((a,b)=>name(a).localeCompare(name(b))).slice(0,32):[];
 const map=known(s,p);for(const c of list)remember(map,key(c),time(s));
 const said=list.length?'You can write to '+list.slice(0,4).map(name).join(', ')+(list.length>4?', and the others listed at the Post Office.':'.'):'The Post Office can take a letter addressed to me.';
 h.speakNpc?.(s,n,said,'talk');
 return result(true,said);
}
function availableOffices(s,n,all,h){return all.filter(b=>h.sameRealmLand?.(s,b,n)!==false);}
function preferredOffice(s,n,all,h){
 const options=availableOffices(s,n,all,h);
 return options.sort((a,b)=>Number(b.flag===n.flag)-Number(a.flag===n.flag)||distance(a,n)-distance(b,n))[0]??null;
}
function redact(s,o,incoming){
 const original=o.kind==='response'?(own(s.postal?.letters,o.parent)??o):o;
 const meetingOffice=office(s,original.meeting==='comeHere'?original.origin:original.destination);
 const destinationOffice=office(s,o.destination);
 return {id:o.id,office:o.origin,location:o.destination,postedAt:o.created,from:o.fromName,to:o.toName,kind:o.kind,destinationName:destinationOffice?label(s,destinationOffice):null,meetingPlace:meetingOffice?label(s,meetingOffice):null,
   direction:incoming?'in':'out',state:o.phase,reply:o.reply??null,request:o.request??[],meeting:o.meeting,fromPlayer:o.from.startsWith('p:'),
   resolution:o.resolution??null,text:o.text??'',respond:incoming&&o.kind==='request'&&!o.answeredBy};
}
function notes(s,n){
 return noteIds(n).map(id=>own(s.postal?.letters,id)).filter(o=>o&&o.to===key(n)&&o.phase==='delivered');
}
export function postalSnapshot(s,p,h){
 if(!ready(p))return {offices:[],ledger:[],notes:[],companies:[]};
 const o=values(s.buildings).filter(b=>office(s,b.id)),accessible=o.filter(b=>atDesk(s,p,b,h)).slice(0,4),
  addresses=accessible.length?Object.keys(contacts(s,p)).map(k=>person(s,k)).filter(n=>live(n)&&n!==p&&!n.child):[];
 const homes=new Map(addresses.map(n=>[n.id,preferredOffice(s,n,o,h)?.id??null]));
 const inbox=notes(s,p),k=key(p);
 return {
  offices:accessible.map(b=>{
   const clerk=speakingClerk(s,p,b,h);
   return {id:b.id,name:label(s,b),staff:clerk?1:0,worker:clerk?.id??null,
    places:o.filter(d=>h.sameRealmLand?.(s,b,d)!==false).filter(d=>d.id===b.id||addresses.some(n=>inTerritory(s,n,d,h)||n.flag===d.flag||
     homes.get(n.id)===d.id)).map(d=>({id:d.id,name:label(s,d)}))
      .sort((a,b)=>a.name.localeCompare(b.name)).slice(0,80),
    contacts:addresses.map(n=>({id:key(n),name:name(n),player:n.role>=2,captain:isCaptain(s,n,h)&&factions(s,p,n,h),
     place:homes.get(n.id)})).sort((a,b)=>a.name.localeCompare(b.name))};
  }),
  ledger:values(s.postal?.letters).filter(x=>x.from===k&&x.kind==='request').slice(-30).reverse().map(x=>redact(s,x,false)),
  notes:inbox.slice().reverse().map(x=>redact(s,x,true)),companies:[]
 };
}
function textFor(value,mandatory){
 if(typeof value!=='string')return mandatory?null:'';
 const clean=value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
 return Array.from(clean).length>360||mandatory&&!clean?null:clean;
}
function allocate(s,data,o){
 if(Object.keys(data.letters).length>=512){
  const held=new Set(people(s).flatMap(noteIds));
  const archived=values(data.letters).find(x=>final(x)&&!held.has(x.id)&&!x.meetId&&(!x.adventureNotice||x.phase!=='delivered'||x.noticeCollected?.length||time(s)-x.created>1200));
  if(!archived)return null;delete data.letters[archived.id];
 }
 const id='mail:'+(s.serial=(s.serial??0)+1);
 return data.letters[id]={id,created:time(s),phase:'queued',...o};
}
function reply(s,n,o,raw,body,origin=null){
 const data=book(s),b=office(s,origin??o.destination),target=office(s,o.origin);
 if(!b||!target)return null;
 const response=allocate(s,data,{kind:'response',origin:b.id,destination:target.id,from:o.to,fromName:o.toName,
  to:o.from,toName:o.fromName,request:o.request,meeting:o.meeting,text:body,reply:raw,parent:o.id});
 if(response)o.answeredBy=response.id;
 return response;
}
function request(s,p,a,h,commissioned=false){
 const b=office(s,a.office),target=office(s,a.location);
 if(!b||!commissioned&&(!atDesk(s,p,b,h)||!speakingClerk(s,p,b,h,a.worker)))return result(false,'Speak to a Post Office worker at their counter.');
 if(!target||h.sameRealmLand?.(s,b,target)===false)return result(false,'Choose a working Post Office reachable from here.');
 if(!['comeHere','comeThere'].includes(a.meeting))return result(false,'Choose who will travel to the meeting.');
 const n=person(s,a.to),list=Array.isArray(a.request)? [...new Set(a.request)]:[];
 if(!n||!live(n)||n.child||n===p||!Object.hasOwn(contacts(s,p),a.to))return result(false,'Choose someone you have met or been told about.');
 if(!list.length||list.length>Object.keys(POST_REQUESTS).length||!list.every(x=>own(POST_REQUESTS,x)))return result(false,'Check at least one reason for writing.');
 if(list.includes('reinforcements'))return result(false,'Emergency reinforcement orders come from the defending War Advisor.');
 if(list.includes('warParty')&&(!isCaptain(s,n,h)||!factions(s,p,n,h)))return result(false,'Choose a known eligible captain to gather a war party.');
 const scenario=s.settlementMuster;if(scenario?.leader===p.id&&list.includes('warParty')&&scenario.captains.some(c=>c.id===n.id)){
  if(scenario.phase!=='recruiting'||scenario.requests[n.id])return result(false,'That regiment has already been invited or muster is underway.');
  const roster=scenario.captains.find(c=>c.id===n.id);if(b.id!==scenario.office||target.id!==roster.office)return result(false,'Send from the home Post Office to that captain’s posted address.');
  a={...a,meeting:'comeHere'};
 }
 const text=textFor(a.text,n.role>=2);if(text===null)return result(false,'Write a custom message of 1 to 360 characters for another player.');
 const data=book(s),from=key(p);
 const pending=values(data.letters).filter(x=>x.from===from&&x.kind==='request'&&!final(x));
 if(pending.length>=12)return result(false,'Wait for a few outstanding letters to arrive.');
 if(pending.some(x=>x.to===a.to&&x.destination===target.id&&x.request.join(',')===list.join(',')))
  return result(false,'A matching request is already on its way.');
 const o=allocate(s,data,{kind:'request',origin:b.id,destination:target.id,from,fromName:name(p),to:a.to,toName:name(n),
  request:list,meeting:a.meeting,text:n.role>=2?text:''});
 if(!o)return result(false,'The Post Office ledger is full. Put completed notes aside before sending another.');
 musterPosted(s,p,n,o);
 h.noteWorld?.(s,'postal.queued',{id:o.id,origin:b.id,destination:target.id});
 return result(true,'The Post Office will carry your note to '+name(n)+'.',{id:o.id});
}
export function commissionMusterMail(s,p,c,q,h){
 const n=s.people[c.id];if(!ready(n))return result(false,'The captain is unavailable.');
 rememberPostalContact(s,p,n,h,{validated:true});
 return request(s,p,{office:q.office,location:c.office,meeting:'comeHere',request:['warParty'],to:key(n),text:''},h,true);
}
// NPC-only military dispatch: use the ordinary postal ledger and the actual
// origin clerk; one courier keeps the whole urgent bundle through delivery.
export function commissionReinforcementMail(s,from,to,advisor,captain,detail,h,dispatch=detail){
 const origin=office(s,from?.id),destination=office(s,to?.id);
 if(!origin||!destination||origin.flag===destination.flag||!ready(advisor)||!ready(captain)||
   captain.flag!==destination.flag||advisor.flag!==origin.flag||h.sameRealmLand?.(s,origin,destination)===false)return null;
 const data=book(s),old=values(data.letters).find(o=>!final(o)&&o.reinforcement?.dispatch===dispatch&&o.to===key(captain));
 if(old)return old;
 const note=allocate(s,data,{kind:'request',origin:origin.id,destination:destination.id,from:key(advisor),fromName:name(advisor),
  to:key(captain),toName:name(captain),request:['reinforcements'],meeting:'comeHere',text:'',
  reinforcement:{town:detail,dispatch,regiment:captain.royalRegiment}});
 if(note)h.noteWorld?.(s,'postal.reinforcements_queued',{id:note.id,origin:origin.id,destination:destination.id,captain:captain.id});
 return note;
}
// Regional public notices are real line-haul letters, collected at the destination
// office rather than delivered telepathically to the tavern.
export function commissionAdventureNotice(s,from,to,advisor,notice,h){
 const origin=office(s,from?.id),destination=office(s,to?.id);
 if(!origin||!destination||origin.id===destination.id||!ready(advisor)||advisor.flag!==origin.flag||
   h.sameRealmLand?.(s,origin,destination)===false||!notice?.id||!Number.isSafeInteger(notice.version))return null;
 const data=book(s),existing=values(data.letters).find(o=>o.adventureNotice?.id===notice.id&&o.adventureNotice.version===notice.version&&o.destination===destination.id&&!['dead','undeliverable','cancelled'].includes(o.phase));
 if(existing)return existing;
 return allocate(s,data,{kind:'notice',origin:origin.id,destination:destination.id,from:key(advisor),fromName:name(advisor),to:'office:'+destination.id,toName:label(s,destination),
  request:['news'],text:'',adventureNotice:{...notice}});
}
function beginMeeting(s,o,n,h){
 const p=person(s,o.from),b=office(s,o.meeting==='comeHere'?o.origin:o.destination);
 if(!ready(p)||!b||!ready(n)||n.role>=2)return false;
 const m={id:o.id,player:o.from,captain:o.to,meetAt:b.id,mode:o.meeting,war:o.request.includes('warParty'),phase:'travel'};
 o.meetId=o.id;
 book(s).meetings[o.id]=m;
 // The captain keeps their own identity and regiment. The RTS may take
 // the regiment only after a successful meeting, not just an NPC reply.
 return true;
}
function npcDecision(s,o,n,h){
 if(!office(s,o.destination)||o.answeredBy)return;
 const sender=person(s,o.from),war=o.request.includes('warParty');
 const unavailable=!sender||!live(sender)||war&&(!isCaptain(s,n,h)||!factions(s,sender,n,h));
 const prior=values(s.postal?.meetings).some(m=>m.captain===o.to&&!['ready','dead'].includes(m.phase));
 const r=values(s.director?.royalRegiments).find(r=>r.captain===n.id);
 const urgency=n.rescue||n.hp<(n.maxHp??100)*.35||n.battleRetreat||r?.mission&&r.mission.stage!=='home';
 const commitment=busy(n)||n.civicDefense||n.task?.kind==='rescue'||prior;
 const selected=o.request.map(x=>POST_REQUESTS[x]).join(', ').toLowerCase();
 const campaign=!unavailable&&musterAccepts(s,o,n);
 const answer=campaign?'accept':unavailable||urgency?'decline':commitment?'later':'accept';
 const text=campaign?'Yes. I accept the muster. My regiment is forming now and will report by your town flag.':unavailable?'I am unable to act on this request.':
  urgency?'I cannot leave my current duty or wounds. Please ask another time.':
  commitment?'I am still needed here. Send another request once my current duty is finished.':
  'I accept your request to '+selected+'. '+(o.meeting==='comeHere'?'I will come to your Post Office.':'I will meet you at the named Post Office.');
 if(reply(s,n,o,answer,text)&&answer==='accept'&&!musterAccepted(s,o,n))beginMeeting(s,o,n,h);
}
function answerNote(s,p,a,h){
 const old=notes(s,p).find(x=>x.id===a.id),b=office(s,a.office);
 if(!old||old.kind!=='request'||old.answeredBy)return result(false,'That request is not in your inventory or was already answered.');
 if(!b||!atDesk(s,p,b,h)||!speakingClerk(s,p,b,h,a.worker))return result(false,'Take that note to a Post Office worker.');
 if(!own(POST_REPLIES,a.reply))return result(false,'Choose Accept, Ask for more time, or Decline.');
 const n=person(s,old.from),message=textFor(a.text,n?.role>=2);
 if(!live(n)||message===null)return result(false,'Choose a living recipient and add a reply of 1 to 360 characters.');
 if(!reply(s,p,old,a.reply,message,b.id))return result(false,'The returning route is unavailable or the Post Office ledger is full.');
 return result(true,'Your response is ready to be carried back.');
}
export function postalAction(s,p,a,h){
 if(a.action==='warPostSend')return request(s,p,a,h);
 if(a.action==='warPostRespond')return answerNote(s,p,a,h);
 if(a.action==='warPostIntroduce')return introduce(s,p,own(s.people,a.id),h);
 if(a.action==='warPostNote'){
  const o=notes(s,p).find(x=>x.id===a.id);
  if(!o)return result(false,'This note is not in your inventory.');
  return result(true,'',{postalNote:redact(s,o,true)});
 }
 if(a.action==='warPostDiscard'){
  const o=notes(s,p).find(x=>x.id===a.id);
  if(!o)return result(false,'This note is not in your inventory.');
  p.postalNotes=noteIds(p).filter(id=>id!==o.id);return result(true,'Note set aside.');
 }
 return result(false,'Choose a Post Office action.');
}
function start(s,o,n,stage){
 o.phase=stage;o.worker=n.id;n.postalDuty=o.id;n.bed=false;
}
function release(s,o){
 const n=own(s.people,o.worker);
 if(n?.postalDuty===o.id)delete n.postalDuty;
 delete o.worker;
}
function arrive(s,n,b,h,dt){
 if(n.inside===b.id||!n.inside&&distance(n,point(h,b))<=.55)return true;
 return !!h.walk?.(s,n,point(h,b),dt,3.3)&&!n.inside;
}
function canMove(s,n,h){
 return ready(n)&&!n.bed&&!n.familyEscape&&!n.battleRetreat&&!(h.isTalking?.(s,n)??n.talking)&&!n.channel&&!n.rescue;
}
function letterTick(s,o,dt,h,byOffice){
 const from=office(s,o.origin),to=office(s,o.destination),n=own(s.people,o.worker),target=person(s,o.to);
 if(!o.adventureNotice&&!live(target)&&!(o.reinforcement&&o.bundle?.length>1&&o.worker)){
  release(s,o);o.phase='dead';o.resolution='The recipient is no longer available.';return;
 }
 if(!from||!to){
  release(s,o);o.phase='undeliverable';o.resolution='A Post Office on the route is no longer standing.';return;
 }
 if(o.worker&&(!ready(n)||n.postalDuty!==o.id||!actorOffice(s,n))){
  if(o.reinforcement)for(const id of o.bundle??[]){
   const other=own(s.postal.letters,id);
   if(other&&other!==o&&other.phase==='bundled'){other.phase='queued';delete other.carrier;}
  }
  if(o.phase==='transit'||o.phase==='reinforcementDelivery')o.phase='queued';else if(o.phase==='delivering')o.phase='sorting';
  release(s,o);return;
 }
 if(o.phase==='queued'){
  if(from.id===to.id){o.phase='sorting';return;}
  const staff=byOffice.get(from.id)??[];
  const readyAtCounter=v=>atCounter(s,v,from,h)&&canMove(s,v,h);
  let runner=staff.find(v=>v.musterPostalRole!=='local'&&readyAtCounter(v));
  // Offices used to lose their only line courier permanently if that NPC
  // was killed or reassigned. An actual remaining clerk can carry the batch;
  // local delivery waits for their return rather than skipping the trip.
  if(!runner&&time(s)-o.created>18&&!staff.some(v=>v.musterPostalRole!=='local'))runner=staff.find(readyAtCounter);
  if(o.reinforcement){
   if(!runner)runner=staff.find(v=>readyAtCounter(v));
   if(!runner){
    const urgent=staff.find(v=>!v.postalDuty&&!v.familyEscape&&!v.battleRetreat&&!v.channel);
    if(urgent){urgent.bed=false;if(canMove(s,urgent,h))arrive(s,urgent,from,h,dt);}
   }
   if(runner){
    const bundle=values(s.postal.letters).filter(q=>q.reinforcement?.dispatch===o.reinforcement.dispatch&&q.origin===o.origin&&q.destination===o.destination&&q.phase==='queued');
    o.bundle=bundle.map(q=>q.id);
    for(const q of bundle)if(q!==o){q.phase='bundled';q.carrier=o.id;q.linehaul=runner.id;}
    h.speakNpc?.(s,runner,'Reinforcement orders. I leave at once.','talk');
    h.noteWorld?.(s,'postal.reinforcements_dispatched',{origin:o.origin,destination:o.destination,worker:runner.id,count:bundle.length});
   }
  }
  if(runner){start(s,o,runner,'transit');o.trips=(o.trips??0)+1;}
  return;
 }
 if(o.phase==='bundled'){
  const leader=own(s.postal?.letters,o.carrier);
  if(!leader||final(leader)){o.phase='queued';delete o.carrier;}
  return;
 }
 if(o.phase==='reinforcementDelivery'){
  if(!canMove(s,n,h))return;
  const bundle=(o.bundle??[o.id]).map(id=>own(s.postal.letters,id)).filter(q=>q&&!final(q));
  const note=bundle.find(q=>!q.reinforcementHanded);
  if(note){
   const receiver=person(s,note.to);
   if(time(s)<=(o.deliveryUntil??Infinity)&&ready(receiver)&&inTerritory(s,receiver,to,h)&&!near(s,n,receiver,h,1.65)){
    h.walk?.(s,n,receiver,dt,3.3);return;
   }
   if(!live(receiver)){note.reinforcementHanded=true;note.resolution='Recipient no longer available';if(note!==o)note.phase='dead';return;}
   if(time(s)>(o.deliveryUntil??Infinity)){
    note.reinforcementHanded=true;note.resolution='The courier could not reach the captain';
    if(note!==o)note.phase='undeliverable';else o.reinforcementUndelivered=true;
    return;
   }
   if(!ready(receiver)||!inTerritory(s,receiver,to,h)){
    // Another captain may still receive the bundle while a missing recipient
    // is out on duty. Do not mark this letter delivered from a distance.
    o.bundle.push(o.bundle.splice(o.bundle.indexOf(note.id),1)[0]);return;
   }
   note.reinforcementHanded=true;note.reachedAt=time(s);
   const inventory=receiver.postalNotes??=[];
   if(!inventory.includes(note.id))inventory.push(note.id);
   if(inventory.length>24)inventory.splice(0,inventory.length-24);
   const accepted=h.receiveReinforcement?.(s,note,receiver)===true;
   note.resolution=accepted?'Committed to defend':'Unable to leave current duty';
   if(note!==o)note.phase='delivered';
   h.speakNpc?.(s,n,'Urgent orders from '+label(s,from)+'.','talk');
   h.noteWorld?.(s,'postal.reinforcements_delivered',{id:note.id,worker:n.id,captain:receiver.id,accepted});
   return;
  }
  n.postalDuty='return:'+from.id;delete o.worker;o.phase=o.reinforcementUndelivered?'undeliverable':'delivered';return;
 }
 if(o.phase==='transit'){
  if(!canMove(s,n,h)||!arrive(s,n,to,h,dt))return;
  if(o.adventureNotice){n.postalDuty='return:'+from.id;o.linehaul=n.id;delete o.worker;o.phase='delivered';o.reachedAt=time(s);h.noteWorld?.(s,'postal.notice_arrived',{id:o.id,office:to.id,worker:n.id});return;}
  if(o.reinforcement){o.phase='reinforcementDelivery';o.linehaul=n.id;o.deliveryUntil=time(s)+100;return;}
  n.postalDuty='return:'+from.id;
  o.linehaul=n.id;delete o.worker;o.phase='sorting';
  // One real crossing can carry all pending muster notes on this same route.
  if(s.settlementMuster&&o.request.includes('warParty'))for(const companion of values(s.postal.letters)){
   if(companion.phase!=='queued'||companion.origin!==o.origin||companion.destination!==o.destination||!companion.request.includes('warParty'))continue;
   companion.linehaul=n.id;companion.phase='sorting';companion.trips=(companion.trips??0)+1;
  }
  return;
 }
 if(o.phase==='sorting'){
  if(!ready(target)||!inTerritory(s,target,to,h))return;
  const local=byOffice.get(to.id)?.find(v=>v.id!==o.linehaul&&atCounter(s,v,to,h)&&canMove(s,v,h));
  if(local){start(s,o,local,'delivering');}
  return;
 }
 if(o.phase==='delivering'){
  if(!ready(target)||!inTerritory(s,target,to,h)){
   n.postalDuty='return:'+to.id;delete o.worker;o.phase='sorting';return;
  }
  if(!canMove(s,n,h)||target.bed)return;
  if(!near(s,n,target,h,1.55)){h.walk?.(s,n,target,dt,3.25);return;}
  if(target.role>=2&&noteIds(target).length>=48)return;
  const inventory=target.postalNotes??=[];
  if(!inventory.includes(o.id))inventory.push(o.id);
  if(!target.role&&inventory.length>24)inventory.splice(0,inventory.length-24);
  o.phase='delivered';o.reachedAt=time(s);
  if(o.kind==='response'){
   const original=own(s.postal?.letters,o.parent);
   if(original)original.resolution=POST_REPLIES[o.reply];
  }
  n.postalDuty='return:'+to.id;delete o.worker;
  h.speakNpc?.(s,n,"You've got mail",'talk');
  if(target.role>=2){
   remember(known(s,target),o.from,time(s));
   h.pushReport?.(s,'Post Office',"You've got mail from "+o.fromName+'. Use the note in your inventory.','message',{privateTo:target.role});
  }else if(o.kind==='request')npcDecision(s,o,target,h);
  h.noteWorld?.(s,'postal.delivered',{id:o.id,worker:n.id,location:to.id});
 }
}
function meetingTick(s,m,dt,h){
 const p=person(s,m.player),n=person(s,m.captain),b=office(s,m.meetAt),o=own(s.postal?.letters,m.id);
 if(!live(p)||!live(n)||!b||m.war&&(!isCaptain(s,n,h)||!factions(s,p,n,h))){
  m.phase='dead';if(n?.postalMeeting===m.id)delete n.postalMeeting;return;
 }
 if(!ready(n)||busy(n)&&!n.royalGuard||!canMove(s,n,h))return;
 n.postalMeeting=m.id;
 if(!arrive(s,n,b,h,dt))return;
 m.phase='atOffice';
 if(m.mode==='comeThere'&&(!ready(p)||!atDesk(s,p,b,h)||distance(p,n)>3.5))return;
 if(m.war){
  const k=p.id+':'+n.id;
  (book(s).warPartyAccepted??={})[k]={actorId:p.id,captainId:n.id,acceptedAt:time(s),fromKey:m.player,origin:o?.origin,location:b.id};
 }
 m.phase='ready';delete n.postalMeeting;
 h.speakNpc?.(s,n,m.war?'Reporting for the war party.':'I have arrived for our meeting.','talk');
 if(p.role>=2)h.pushReport?.(s,'Post Office',name(n)+' has arrived at '+label(s,b)+'.','message',{privateTo:p.role});
}
export const postalWorkerBusy=(s,n)=>!!n?.musterDuty||(!isSettlementAdvisor(s,n)&&(!!n?.musterPostalRole||!!n?.postalDuty))||!!(n?.postalMeeting&&['travel','atOffice'].includes(own(s.postal?.meetings,n.postalMeeting)?.phase));
export function advancePostal(s,dt,h){
 const data=s.postal;if(!data||!Object.keys(data.letters).length)return;
 const byOffice=new Map(),residents=values(s.people);
 for(const n of residents){
  const b=actorOffice(s,n);
  if(n.postalDuty?.startsWith('return:')){
   const returnOffice=office(s,n.postalDuty.slice(7));
   if(!b||!returnOffice||!ready(n)||arrive(s,n,returnOffice,h,dt))delete n.postalDuty;
  }
  if(b&&portWorker(s,n,b)){
   if(n.musterPostalRole&&!n.postalDuty&&!atCounter(s,n,b,h)&&canMove(s,n,h))arrive(s,n,b,h,dt);
   if(!byOffice.has(b.id))byOffice.set(b.id,[]);byOffice.get(b.id).push(n);
  }
 }
 for(const o of values(data.letters)){
  if(!final(o))letterTick(s,o,dt,h,byOffice);
  else if(o.phase==='delivered'&&o.kind==='request'&&!o.reinforcement&&!o.answeredBy&&o.to.startsWith('n:')&&(o.retryAt??0)<=time(s)){
   o.retryAt=time(s)+4;
   const n=person(s,o.to);if(ready(n))npcDecision(s,o,n,h);
  }
 }
 for(const m of values(data.meetings))if(!['ready','dead'].includes(m.phase))meetingTick(s,m,dt,h);
}
