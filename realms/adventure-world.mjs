// Authoritative notice and adventuring-company lifecycle. Notice copies travel
// physically; the source records are never sent directly to multiplayer clients.
import {distance,hash,cellKey} from './world.mjs';
import {planEvent,EVENT_PLANS,noteWorld} from './campaign.mjs';
import {commissionAdventureNotice} from './postal.mjs';

export const {adventureAction,adventureResidentTick,adventureTick,adventureAllies,adventureHit,adventureActionObserved,adventureView}=(()=>{
const values=o=>Object.values(o??{});
const live=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const ready=n=>live(n)&&!n.child&&!n.bed;
const key=n=>n?.role?'p:'+n.role+':'+(n.familyIdentity??n.id)+'@'+(n.life??0):'n:'+n?.id;
const person=(s,k)=>k?.startsWith('p:')?values(s.players).find(n=>key(n)===k):s.people?.[k?.slice(2)];
const data=s=>s.adventureWorld??={version:1,serial:0,notices:{},companies:{},nextSurvey:0};
const town=(s,id)=>s.director?.towns?.[id];
const counter=(s,b)=>b&&values(s.people).find(n=>ready(n)&&n.job===b.id&&n.inside===b.id&&n.civic?.tavernRole==='counter'&&!n.postalDuty&&!n.event&&!n.adventureNoticeDuty);
const taverns=(s,t)=>values(s.buildings).filter(b=>live(b)&&b.type==='tavern'&&b.flag===t.flag);
const board=(s,b,h)=>h.listFurniture(s,b,0).find(f=>f.kind==='noticeBoard');
const point=(h,b)=>h.atBuilding(b);
const safe=(s,n,b,h)=>ready(n)&&n.inside===b.id&&!!board(s,b,h)&&h.boardAccess(s,n,b,board(s,b,h));
const near=(s,a,b,h,r=2.2)=>ready(a)&&ready(b)&&distance(a,b)<=r&&h.inSameSpace(s,a,b)&&(!a.role||h.canSpeak(s,a,b));
const reply=(ok,message,more={})=>({ok,message,...more});
const copy=n=>({id:n.id,version:n.version,type:n.type,title:n.title,detail:n.detail,stage:n.stage,status:n.status,origin:n.origin,
 x:n.x,y:n.y,reward:n.reward,needs:n.needs?{...n.needs}:null,postedAt:n.updated});
const coin=(s,b,h)=>b&&h.buildingsOf(s,'store',b.flag)[0];
const cleanActor=n=>ready(n)&&n.settled&&!n.leader&&!n.advisor&&!n.unit&&!n.watch&&!n.party&&!n.event&&!n.messenger&&!n.royalDuty&&!n.royalRegiment&&!n.campDuty&&!n.civicBuild&&!n.civicSupply&&!n.postalDuty&&!n.nomadJourney;
const report=(s,type,fields)=>noteWorld(s,'adventure.'+type,fields);
const threatTypes=['hunt','scoutHold','raidDefense','warAid'];
const describeThreat=(stage,name)=>[
 ['hunt','Eliminate '+name+' near the roads','Find and defeat this hostile band before it establishes a claim.'],
 ['scoutHold','Scout or eliminate '+name+' settlement','A hostile banner has been raised. Survey the defenses or clear the camp and its banner.'],
 ['raidDefense','Break the raiding force of '+name,'Raiding parties are leaving its stronghold. Defeat the threat and clear its claim.'],
 ['warAid','Join the campaign against '+name,'The threat has grown into a regional war. Join the allied war effort or eliminate the hostile settlement.']
][stage-1];
function setNotice(s,n,fields){
 const changed=Object.entries(fields).some(([k,v])=>JSON.stringify(n[k])!==JSON.stringify(v));if(!changed)return;
 Object.assign(n,fields,{version:(n.version??0)+1,updated:s.time});
}
function addThreat(s,d,source,origin,fields){
 const n=d.notices[source]??=( {id:source,version:0,origin:origin.id,status:'open',created:s.time,updated:s.time,delivery:{},seen:{}});
 setNotice(s,n,fields);return n;
}
const shaman=n=>n?.chieftain&&(n.chieftainClass??'magic')==='magic'&&n.warKind==='Orc';
function observeThreats(s,d,h,towns){
 const allT=values(s.director?.towns),foes=s.foes??{},events=values(s.director?.events),wars=values(s.director?.wars),bands=values(s.hostileBands);
 const camps=allT.filter(t=>t.kind==='warcamp'&&t.warKind==='Orc'&&(shaman(foes[t.leader])||t.caveRefuge||t.roster?.some(id=>shaman(foes[id]))));
 const sources=new Map();
 for(const b of bands){
  const chief=foes[b.leader]??b.members?.map(id=>foes[id]).find(shaman);
  if(!shaman(chief)||b.mergedInto)continue;
  const t=camps.find(t=>t.foundingBand===b.id||t.id===b.settled);
  const ids=t?.roster??b.members??[],members=ids.filter(id=>live(foes[id]));
  const pos=t??chief;
  if(!members.length&&!t)continue;
  sources.set('threat:'+b.id,{chief,t,members,pos,name:t?.name??'Orc shaman tribe',faction:t?.faction});
 }
 for(const t of camps){
  const id='threat:'+(t.foundingBand??t.id);if(sources.has(id))continue;
  sources.set(id,{chief:foes[t.leader],t,members:(t.roster??[]).filter(id=>live(foes[id])),pos:t,name:t.name??'Orc shaman hold',faction:t.faction});
 }
 for(const [id,q] of sources){
  const prior=d.notices[id],origin=town(s,prior?.origin)??towns.filter(t=>distance(t,q.pos)<=92&&h.sameRealmLand(s,t,q.pos)).sort((a,b)=>distance(a,q.pos)-distance(b,q.pos))[0];
  if(!origin)continue;
  const owns=!!(q.t?.flag&&live(s.buildings[q.t.flag])&&q.t.stage!=='cleared'&&q.t.kind==='warcamp');
  if(prior?.status==='resolved'&&!owns&&!q.members.length)continue;
  if(!q.members.length&&!owns){if(prior)setNotice(s,prior,{status:'resolved'});continue;}
  const activeRaids=events.filter(e=>e.plan.origin===q.t?.id&&(['raid','war'].includes(e.plan.kind)||e.plan.kind==='warband'&&!!e.intercept)&&['outbound','resolve','occupy','return'].includes(e.stage));
  const activeWar=wars.some(w=>[w.origin,w.target].includes(q.t?.id)&&w.state==='active'&&(w.royal||w.declaredByPlayer||s.director.events?.[w.event]?.plan.kind==='war'||!w.event));
  const captured=q.faction&&allT.some(t=>t.kind!=='warcamp'&&t.faction===q.faction);
  const stage=Math.max(prior?.stage??1,captured||activeWar?4:activeRaids.length?3:owns?2:1);
  const [type,title,detail]=describeThreat(stage,q.name);
  const shift=!prior||stage!==prior.stage||distance(prior,q.pos)>24&&s.time-prior.updated>40;
  const n=addThreat(s,d,id,origin,{type,title,detail,stage,status:'open',x:shift?q.pos.x:prior.x,y:shift?q.pos.y:prior.y,targetTown:q.t?.id??null,reward:6+stage*5});
  n.targetFoe=q.chief?.id??q.members[0]??null;n.members=q.members;n.faction=q.faction??n.faction;
  // War escalation is a real king's strategic request; it can fail if
  // soldiers/supplies/standing are unsuitable. Never announce imaginary armies.
  if(stage>=3&&owns&&s.time-n.created>=45&&(n.nextWar??0)<=s.time){
   n.nextWar=s.time+30;
   const threatened=towns.filter(t=>distance(t,q.t)<150&&h.sameRealmLand(s,t,q.t)&&!h.alliedTowns(s,s.director,t,q.t)).sort((a,b)=>distance(a,q.t)-distance(b,q.t));
   for(const t of threatened.slice(0,2))if(h.startFactionWar(s,s.director,t,q.t)){report(s,'war_requested',{notice:id,town:t.id,target:q.t.id});break;}
  }
 }
 for(const n of values(d.notices))if(n.status==='open'&&n.id.startsWith('threat:')&&(!sources.has(n.id)||!live(s.buildings[town(s,n.targetTown)?.flag]))){
  const t=town(s,n.targetTown),remaining=n.members?.some(id=>live(foes[id]));
  const peer=n.faction&&allT.find(t=>t.faction===n.faction&&live(s.buildings[t.flag])&&t.stage!=='cleared');
  if(peer&&peer.id!==n.targetTown){const [type,title,detail]=describeThreat(4,peer.name);setNotice(s,n,{type,title,detail,stage:4,x:peer.x,y:peer.y,targetTown:peer.id,reward:26});n.members=h.defenders(s,peer,town(s,n.origin)).map(v=>v.id);continue;}
  // A wandering band can leave the area without dying. Do not declare
  // the threat defeated while tracked members remain alive.
  if(!remaining&&(!t||t.kind!=='warcamp'||t.stage==='cleared'||!live(s.buildings[t.flag])))setNotice(s,n,{status:'resolved'});
 }
}
function worldEventNotices(s,d,h,towns){
 const events=values(s.director.events),wars=values(s.director.wars);
 for(const t of towns){
  const dep=coin(s,t,h);if(!dep)continue;
  const active=events.filter(e=>!e.finished&&e.plan.destination.town===t.id&&['raid','war'].includes(e.plan.kind)&&['outbound','resolve','occupy'].includes(e.stage));
  for(const e of active.slice(0,2)){
   const foreign=town(s,e.plan.origin);if(!foreign||h.alliedTowns(s,s.director,t,foreign))continue;
   const id='raidNotice:'+e.plan.id,prior=d.notices[id];
   if(prior?.status==='resolved')continue;
   const stage=e.plan.kind==='war'||e.stage==='occupy'?4:3;
   const [x,y]=[e.plan.destination.x,e.plan.destination.y],n=addThreat(s,d,id,t,{type:'raidDefense',title:'Defend '+t.name+' against '+foreign.name,detail:'A hostile force is advancing. Defeat its actual raiders before reporting to the notice desk.',stage,status:'open',x,y,reward:11+stage*4,targetFoe:e.plan.participants.find(id=>live(s.foes[id]??s.people[id]))??null});
   n.members=e.plan.participants.slice();n.event=e.plan.id;
  }
  for(const n of values(d.notices).filter(n=>n.origin===t.id&&n.status==='open')){
   if(n.type==='supplies'&&s.time-n.updated>90&&n.stage<3){
    const item=Object.keys(n.needs??{})[0];if(item&&(dep.stock?.[item]??0)<4)setNotice(s,n,{stage:n.stage+1,title:'Urgent shortage: '+item+' for '+t.name,reward:n.reward+3});
   }
   if(['patrol','explore'].includes(n.type)&&s.time-n.created>65){
    const threat=values(s.foes).find(v=>live(v)&&distance(v,n)<9);
    if(threat){setNotice(s,n,{type:'hunt',stage:2,targetFoe:threat.id,title:'Investigate and repel the frontier hostiles',detail:'Scouts reported hostiles near the unattended route. Defeat the actual threat.',reward:n.reward+3});n.members=[threat.id];}
   }
   if(n.event&&n.id.startsWith('raidNotice:')){
    const e=s.director.events[n.event];
    if(!e||e.finished||(n.members??[]).every(id=>!live(s.foes[id]??s.people[id])))setNotice(s,n,{status:'resolved'});
   }
  }
 }
}
function localNotices(s,d,h,towns){
 for(const t of towns){
  if((t.adventureReview??0)>s.time)continue;t.adventureReview=s.time+50;
  const dep=coin(s,t,h);if(!dep)continue;
  const existing=values(d.notices).filter(n=>n.origin===t.id&&n.status==='open'&&!n.id.startsWith('threat:'));
  if(existing.length>=3)continue;
  const random=Math.floor(hash(s.seed,Math.floor(t.x),Math.floor(s.time/45),6101)*4);
  const supplies=['wood','stone','fiber','water'],short=supplies.sort((a,b)=>(dep.stock?.[a]??0)-(dep.stock?.[b]??0))[0];
  let fields;
  const foe=values(s.foes).filter(n=>live(n)&&!n.bandId&&!n.camp&&distance(t,n)<=30&&h.sameRealmLand(s,t,n)).sort((a,b)=>distance(t,a)-distance(t,b))[0];
  const activeWar=values(s.director?.wars).find(w=>w.origin===t.id&&w.state==='active'),rival=town(s,activeWar?.target);
  const q=h.frontierPoint(s,t,15,28,6102+random);
  if(rival&&live(s.buildings[rival.flag]))fields={type:'mercenary',title:'Mercenary call: '+rival.name,detail:'Join the campaign to weaken the hostile settlement. Return once its defenders are defeated or the banner changes hands.',targetTown:rival.id,x:rival.x,y:rival.y,stage:3,reward:15,originalFaction:rival.faction,defenders:h.defenders(s,rival,t).map(n=>n.id)};
  else if(random===0&&foe)fields={type:'hunt',title:'Eliminate '+(foe.creature??'hostiles')+' nearby',detail:'Defeat this hostile threatening travelers.',targetFoe:foe.id,members:[foe.id],x:foe.x,y:foe.y,stage:1,reward:8};
  else if(random===1||(dep.stock?.[short]??0)<4)fields={type:'supplies',title:'Deliver '+short+' for '+t.name,detail:'Bring the requested real resources to the tavern counter.',needs:{[short]:4+Math.floor(hash(s.seed,t.x,t.y,6201)*5)},x:t.x,y:t.y,stage:1,reward:5};
  else if(q)fields={type:random===2?'explore':'patrol',title:random===2?'Explore the frontier':'Patrol the outer territory',detail:random===2?'Visit the marked frontier point and report what you found.':'Verify three waypoints around this stretch of the territory.',x:q.x,y:q.y,stage:1,reward:6};
  if(!fields||existing.some(n=>n.type===fields.type))continue;
  const id='notice:'+(++d.serial);addThreat(s,d,id,t,fields);
 }
 for(const n of values(d.notices)){
  if(n.status!=='open'||n.id.startsWith('threat:'))continue;
  if(n.type==='hunt'&&n.targetFoe&&!live(s.foes[n.targetFoe]))setNotice(s,n,{status:'resolved'});
  if(n.type==='mercenary'&&(!live(s.buildings[town(s,n.targetTown)?.flag])||town(s,n.targetTown)?.faction!==n.originalFaction))setNotice(s,n,{status:'resolved'});
 }
}
function queueBoard(s,b,n){const rows=b.adventureBoard??={};if(Math.max(rows[n.id]?.version??0,b.adventureDesk?.[n.id]?.version??0)>=n.version)return false;(b.adventureDesk??={})[n.id]=copy(n);return true;}
function distribute(s,d,h,towns){
 for(const n of values(d.notices)){
  const origin=town(s,n.origin);if(!origin)continue;
  for(const b of taverns(s,origin))if(queueBoard(s,b,n))report(s,'notice_received_local',{notice:n.id,tavern:b.id,version:n.version});
  const previous=Object.keys(n.delivery??{});
  if(n.stage<2&&!previous.length)continue;
  // An advisor sends the updated notice via the ordinary Post Office line.
  const from=h.buildingsOf(s,'posthouse',origin.flag)[0],advisor=h.advisor(s,origin);
  if(!from||!ready(advisor))continue;
  const reach=n.stage===4?250:n.stage===3?135:90;
  const peers=towns.filter(t=>t.id!==origin.id&&(previous.includes(t.id)||distance(origin,t)<=reach&&h.sameRealmLand(s,origin,t))).sort((a,b)=>distance(a,origin)-distance(b,origin)).slice(0,8);
  for(const t of peers){
   const sent=n.delivery[t.id],letter=s.postal?.letters?.[sent?.letter];if((sent?.version??0)>=n.version&&(!letter||!['dead','undeliverable','cancelled'].includes(letter.phase)))continue;
   const to=h.buildingsOf(s,'posthouse',t.flag)[0];if(!to||!taverns(s,t).length)continue;
   const dispatch=commissionAdventureNotice(s,from,to,advisor,copy(n),h.postal);
   if(dispatch)n.delivery[t.id]={version:n.version,letter:dispatch.id};
  }
 }
}
const isCompanyMember=(c,n)=>c?.members?.includes(key(n));
function recordCompany(s,c,n){c.members.push(key(n));n.adventureCompany=c.id;c.memberState[key(n)]={strikes:0,joined:s.time};}
function removeMember(s,c,n,reason,h){
 c.members=c.members.filter(k=>k!==key(n));delete c.memberState[key(n)];delete n.adventureCompany;
 if(c.quest&&n.adventureQuest?.company===c.id)delete n.adventureQuest;
 if(reason&&live(s.people[c.leader]))h.say(s,s.people[c.leader],reason,'talk');
 report(s,'company_left',{company:c.id,member:n.id,reason});
}
function createCompany(s,d,b,leader,n){
 const id='company:'+(++d.serial),c=d.companies[id]={id,inn:b.id,leader:leader.id,members:[],memberState:{},notice:n.id,noticeVersion:n.version,phase:'recruiting',created:s.time,readyAt:s.time+16};
 recordCompany(s,c,leader);return c;
}
const noticeFor=(s,c)=>s.adventureWorld?.notices?.[c?.notice];
function eligibleRecruit(s,c,n,h){
 const leader=s.people[c.leader],notice=noticeFor(s,c);
 if(!ready(n)||!ready(leader)||n===leader||n.adventureCompany||n.adventureQuest||n.role&&n.party||!n.role&&!cleanActor(n)||!near(s,n,leader,h)||c.members.length>=5||c.phase!=='recruiting')return false;
 // Higher risks demand more capability and good standing, minor tasks accept newcomers.
 const stats=n.stats??n.special??{},score=(n.level??1)+((stats.charisma??1)*.5)+(n.weapon&&n.weapon!=='fist'?1:0);
 return score>=Math.max(1,(notice?.stage??1)-1)&&(!n.role||h.favor(n,leader)>=-10);
}
function issue(s,c,n,task,h){
 const m=c.memberState[key(n)];if(!m)return;
 if(m.order?.kind===task.kind&&m.order?.targetId===task.targetId&&distance(m.order,task)<.8)return;
 m.order={...task,issued:s.time};m.lastGap=distance(n,task);m.progressAt=s.time;
 if(n.role)h.say(s,s.people[c.leader],task.label+'!','talk');
}
function conduct(s,c,n,h){
 const m=c.memberState[key(n)];if(!m)return;
 const leader=s.people[c.leader];if(!live(leader))return;
 const gap=m.order?distance(n,m.order):0;
 if(m.order&&gap+.8<m.lastGap){m.progressAt=s.time;m.lastGap=gap;}
 if(m.order&&gap<2.5){m.progressAt=s.time;m.lastGap=gap;}
 if((m.initiativeUntil??0)>s.time)return;
 if(m.misconduct||m.order&&gap>8&&distance(n,leader)>8&&s.time-(m.progressAt??s.time)>25){
  // Scolding waits for safe contact, not an out-of-range remote message.
  if(!near(s,n,leader,h,4)||n.combat?.target||leader.combat?.target)return;
  m.strikes++;m.misconduct=null;m.progressAt=s.time;
  if(m.strikes>=2){removeMember(s,c,n,'You endangered the party twice. Leave the company.',h);return;}
  h.say(s,leader,'You put the company at risk. I am watching you. Follow orders or prove yourself.','talk');
 }
}
function questObjective(s,n,q,h){
 if(q.type==='supplies')return Object.entries(q.needs??{}).every(([k,v])=>(h.inventory(s,n)[k]??0)>=v);
 if(q.id.startsWith('threat:')){
  if(q.status==='resolved')return true;
  const t=town(s,q.targetTown),foes=q.members??[];
  if(q.type==='scoutHold'&&n.adventureQuest?.visited>=1)return true;
  return !foes.some(id=>live(s.foes[id]??s.people[id]))&&(!t||t.kind!=='warcamp'&&t.faction!==q.faction||!live(s.buildings[t.flag])||t.stage==='cleared');
 }
 if(q.type==='raidDefense'&&q.id.startsWith('raidNotice:'))return q.status==='resolved'||(q.members??[]).every(id=>!live(s.foes[id]??s.people[id]));
 if(q.type==='hunt')return !live(s.foes[q.targetFoe]??s.people[q.targetFoe]);
 if(q.type==='mercenary')return q.status==='resolved'||q.defenders?.length>0&&q.defenders.filter(id=>!live(s.people[id]??s.foes[id])).length>=Math.max(1,Math.ceil(q.defenders.length*.25));
 return (n.adventureQuest?.visited??0)>=(q.type==='patrol'?3:1);
}
function accept(s,n,b,q,c,h){
 if(q.status!=='open'||n.adventureQuest||n.adventureCompleted?.includes(q.id))return false;
 n.adventureQuest={id:q.id,version:q.version,inn:b.id,company:c?.id??null,started:s.time,visited:0};
 return true;
}
function settleQuest(s,n,b,q,h){
 if(!questObjective(s,n,q,h))return reply(false,'The objective is not complete yet.');
 const depot=coin(s,b,h);if(!depot||!h.payout(s,n,depot,q.reward,true))return reply(false,'The settlement needs enough coin and room in your inventory to pay.');
 if(q.type==='supplies'&&!h.takeSupplies(s,n,depot,q.needs))return reply(false,'Bring the requested supplies in your accessible inventory.');
 h.payout(s,n,depot,q.reward,false);const prior=n.adventureQuest;
 delete n.adventureQuest;
 if(!q.id.startsWith('threat:')||q.status==='resolved')setNotice(s,q,{status:'resolved'});
 n.adventureCompleted??=[];n.adventureCompleted.push(q.id);if(n.adventureCompleted.length>40)n.adventureCompleted.shift();
 h.say(s,counter(s,b)??n,'The notice has been answered. Well done.','talk');
 report(s,'quest_completed',{notice:q.id,person:n.id,company:prior.company??null});
 return reply(true,'Quest completed. Received '+q.reward+' gold.');
}
function adventureAction(s,p,a,h){
 if(!ready(p)||!p.role)return reply(false,'Only a living character can interact with notices.');
 const d=data(s),b=s.buildings[a.inn??p.inside],c=d.companies[p.adventureCompany],n=d.notices[a.id];
 if(a.op==='read'){
  if(!b||b.type!=='tavern'||!safe(s,p,b,h)||distance(p,board(s,b,h))>2.2||!b.adventureBoard?.[a.id]||b.adventureBoard[a.id].status!=='open')return reply(false,'Read an open notice at the board inside the tavern.');
  p.adventureSelection={id:a.id,inn:b.id};return reply(true,'Speak to the counter worker to accept this notice.');
 }
 if(a.op==='join'){
  const c=d.companies[a.id];if(!c||!eligibleRecruit(s,c,p,h))return reply(false,'This company is full, busy, or unwilling to accept you.');
  recordCompany(s,c,p);h.say(s,s.people[c.leader],'Welcome. Stay with us and follow the green orders.','talk');return reply(true,'Joined the adventuring company.');
 }
 if(a.op==='leave'){
  if(!c)return reply(false,'You are not in an adventuring company.');
  removeMember(s,c,p,'You left the adventuring party.',h);return reply(true,'Left the adventuring company.');
 }
 if(!b||b.type!=='tavern')return reply(false,'Go to the tavern where the notice was posted.');
 const worker=counter(s,b);if(!near(s,p,worker,h)||a.worker&&a.worker!==worker.id)return reply(false,'Speak face to face with the waiting counter worker.');
 if(a.op==='start'){
  if(!n||p.adventureCompany||p.adventureSelection?.id!==n.id||p.adventureSelection.inn!==b.id||b.adventureBoard?.[n.id]?.version!==n.version||p.adventureCompleted?.includes(n.id)||!accept(s,p,b,n,null,h))return reply(false,'Select a current open notice from the board. If it changed, wait for the worker to post the new report.');
  delete p.adventureSelection;h.say(s,worker,'The notice is yours. Return when it is done.','talk');return reply(true,'Quest accepted.');
 }
 if(a.op==='finish'){
  const active=p.adventureQuest,q=d.notices[active?.id];
  if(!q||active.inn!==b.id||a.id!==q.id)return reply(false,'You must return to the original tavern counter.');
  return settleQuest(s,p,b,q,h);
 }
 return reply(false,'Unknown adventuring action.');
}
function pointForQuest(s,q,h){
 if(q.type==='patrol')return q.route??=[{x:q.x,y:q.y},h.frontierPoint(s,q,4,9,6601)??{x:q.x,y:q.y},h.frontierPoint(s,q,5,10,6602)??{x:q.x,y:q.y}];
 return [{x:q.x,y:q.y}];
}
function trackQuest(s,n,q,h){
 if(!n.adventureQuest||n.adventureQuest.id!==q.id||n.inside)return;
 if(['patrol','explore','scoutHold'].includes(q.type)){
  const pts=pointForQuest(s,q,h),v=n.adventureQuest.visited??0;
  if(v<pts.length&&distance(n,pts[v])<=2.5)n.adventureQuest.visited=v+1;
  // Scout is an explicit scouting result, not a claim.
 }
}
function companyLoot(s,c,n,q,h){
 const member=c.memberState[key(n)];if(!member||!['hunt','raidDefense','warAid','mercenary'].includes(q.type))return null;
 const idx=c.members.indexOf(key(n)),permitted=idx%2===0||!n.weapon||n.weapon==='fist';
 if(!permitted)return null;
 const owners=c.lootAssigned??={};
 const known=new Set([...(q.members??[]),...(q.defenders??[]),q.targetFoe].map(id=>(s.foes[id]??s.people[id])?.corpseId).filter(Boolean));
 const allowed=values(s.drops).filter(d=>d.corpse&&!d.corpse.estatePending&&!d.reserved&&(known.has(d.id)||q.targetTown&&d.corpse.originCamp===q.targetTown&&d.corpse.hostileType)&&
  (!owners[d.id]||owners[d.id]===key(n))&&distance(n,d)<9&&h.inSameSpace(s,n,d)&&Object.values(d.pack??{}).some(v=>v>0));
 const body=allowed.sort((a,b)=>distance(n,a)-distance(n,b))[0];if(!body)return null;
 if(member.lootStarted==null)member.lootStarted=s.time;
 if(s.time-member.lootStarted>12)return null;
 owners[body.id]=key(n);return {kind:'loot',x:body.x,y:body.y,inside:body.inside??null,targetId:body.id,label:'Recover loot from '+(body.corpse.name??'this body')};
}
function playerOrder(s,c,p,h){
 const q=noticeFor(s,c),leader=s.people[c.leader],m=c.memberState[key(p)];if(!q||!live(leader)||!m)return;
 conduct(s,c,p,h);if(!isCompanyMember(c,p))return;
 if(c.phase==='recruiting'||c.phase==='accepting'){
  issue(s,c,p,{kind:'meet',x:leader.x,y:leader.y,inside:leader.inside,label:'Assemble with '+leader.name},h);return;
 }
 const permittedLoot=companyLoot(s,c,p,q,h);if(permittedLoot&&c.phase!=='recruiting'&&c.phase!=='accepting'&&c.phase!=='turnin'){issue(s,c,p,permittedLoot,h);return;}
 if(c.phase==='return'||c.phase==='turnin'||questObjective(s,p,q,h)){
  const inn=s.buildings[c.inn],worker=counter(s,inn);const at=worker??point(h,inn);
  issue(s,c,p,{kind:'return',x:at.x,y:at.y,inside:worker?.inside,label:'Return to the tavern counter'},h);return;
 }
 if((m.initiativeUntil??0)>s.time)return;
 const target=q.targetFoe&&(s.foes[q.targetFoe]??s.people[q.targetFoe]);
 if(q.type==='supplies'){
  const item=Object.keys(q.needs??{}).find(k=>(h.inventory(s,p)[k]??0)<q.needs[k]);
  if(item&&(m.nextNode??0)<=s.time){m.nextNode=s.time+6;const resource=h.resource(s,p,item);if(resource)issue(s,c,p,{kind:'gather',x:resource.x,y:resource.y,label:'Gather '+item},h);}
  return;
 }
 if(['explore','patrol','scoutHold'].includes(q.type)){
  const route=pointForQuest(s,q,h),at=route[Math.min(route.length-1,p.adventureQuest?.visited??0)];issue(s,c,p,{kind:'scout',...at,label:'Survey the marked area'},h);return;
 }
 const enemies=(q.type==='mercenary'?q.defenders??[]:q.members??[]).map(id=>s.foes[id]??s.people[id]).filter(live),foe=enemies.length?enemies.sort((a,b)=>distance(p,a)-distance(p,b))[0]:target;
 const at=live(foe)?foe:leader;
 
 if(live(foe)&&distance(p,foe)<=12)issue(s,c,p,{kind:'fight',x:foe.x,y:foe.y,label:'Engage the hostile'},h);

 else issue(s,c,p,{kind:'follow',x:at.x,y:at.y,label:'Advance with '+leader.name},h);
}
function finishCompany(s,c,h){
 for(const k of c.members.slice()){
  const n=person(s,k);if(!n)continue;
  delete n.adventureCompany;
  // Players retain their accepted notice until physically turned in.
  if(!n.role){if(n.adventureQuest?.company===c.id)delete n.adventureQuest;n.adventureRestAt=c.inn;}
 }
 c.phase='done';c.closed=s.time;report(s,'company_finished',{company:c.id,notice:c.notice});
}
function stepCompanies(s,d,h){
 for(const c of values(d.companies)){
  if(c.phase==='done')continue;
  const leader=s.people[c.leader],b=s.buildings[c.inn],q=noticeFor(s,c);
  if(!live(leader)||!live(b)||!q){finishCompany(s,c,h);continue;}
  for(const k of c.members.slice()){
   const n=person(s,k);if(!live(n)){if(n)removeMember(s,c,n,null,h);else{c.members=c.members.filter(x=>x!==k);delete c.memberState[k];}}
  }
  if(c.phase==='recruiting'){
   const recovering=c.members.map(k=>person(s,k)).some(n=>n&&!n.role&&h.tavernNeedsRest?.(s,n));
   if(c.members.length>=2&&s.time>=c.readyAt&&(!recovering||s.time-c.created>60))c.phase='accepting';
   else if(s.time-c.created>70){finishCompany(s,c,h);continue;}
  }
  if(c.phase==='active'&&c.event){
   const e=s.director.events[c.event];if(!e||e.finished)c.phase='return';
  }
  for(const k of c.members){const n=person(s,k);if(n?.role){if(n.adventureQuest)trackQuest(s,n,q,h);playerOrder(s,c,n,h);}}
 }
}
function stepNoticeCourier(s,n,b,h,dt){
 if(n.civic?.tavernRole!=='server'&&n.civic?.tavernRole!=='counter')return false;
 // The counter is left alone if any server is available.
 if(n.civic.tavernRole==='counter'&&values(s.people).some(p=>p!==n&&ready(p)&&p.job===b.id&&p.civic?.tavernRole==='server'))return false;
 const duty=n.adventureNoticeDuty;
 if(!duty&&(b.nextAdventureMail??0)>s.time)return false;
 if(!duty&&values(s.people).some(p=>p!==n&&live(p)&&p.adventureNoticeDuty?.inn===b.id))return false;
 const mail=h.buildingsOf(s,'posthouse',b.flag)[0],letters=values(s.postal?.letters).filter(l=>l.adventureNotice&&l.destination===mail?.id&&l.phase==='delivered'&&!l.noticeCollected?.includes(b.id));
 const pending=values(b.adventureDesk);
 if(!duty){
  b.nextAdventureMail=s.time+12;
  if(!letters.length&&!pending.length)return false;
  n.adventureNoticeDuty={inn:b.id,phase:letters.length?'post':'board',notices:[],letters:[]};
 }
 const t=n.adventureNoticeDuty;
 if(t.phase==='post'){
  if(!live(mail)){t.phase='board';return true;}
  if(!h.walk(s,n,mail,dt,2.6)||n.inside!==mail.id)return true;
  for(const l of letters){t.notices.push(l.adventureNotice);(t.letters??=[]).push(l.id);}
  t.phase='board';report(s,'mail_collected',{tavern:b.id,worker:n.id,office:mail.id,count:t.notices.length});return true;
 }
 const f=board(s,b,h);
 if(!f){delete n.adventureNoticeDuty;return false;}
 if(n.inside!==b.id){h.walk(s,n,b,dt,2.6);return true;}
 if(h.tavernBoardVisit){if(!h.tavernBoardVisit(s,n,b,dt,f))return true;}else if(distance(n,f)>1.35){h.walk(s,n,{...f,inside:b.id},dt,2.4);return true;}
 const rows=b.adventureBoard??={};for(const q of [...pending,...t.notices])if((rows[q.id]?.version??0)<q.version)rows[q.id]=q;
 for(const id of t.letters??[]){const l=s.postal?.letters?.[id];if(l&&!l.noticeCollected?.includes(b.id))(l.noticeCollected??=[]).push(b.id);}
 for(const [id,row] of Object.entries(rows))if(row.status==='resolved'&&s.time-row.postedAt>900&&!s.adventureWorld?.notices?.[id])delete rows[id];
 b.adventureDesk={};delete n.adventureNoticeDuty;report(s,'notice_board_updated',{tavern:b.id,worker:n.id,count:Object.keys(rows).length});return true;
}
function adventureResidentTick(s,n,h,dt){
 if(!s.adventureWorld||!ready(n)||n.royalDuty||n.party||n.messenger||n.watch||n.unit)return false;
 const d=s.adventureWorld,b=s.buildings[n.job];
 if(n.adventureNoticeDuty&&(!live(b)||b.type!=='tavern'||b.id!==n.adventureNoticeDuty.inn))delete n.adventureNoticeDuty;
 if(b?.type==='tavern'&&live(b)&&stepNoticeCourier(s,n,b,h,dt))return true;
 if(n.event)return false; // ordinary campaign engine owns traveling parties
 if(!n.adventurer&&!n.adventureCompany&&!n.adventureRestAt)return false;
 const inn=s.buildings[n.adventureRestAt??n.adventurer??d.companies[n.adventureCompany]?.inn];
 if(!live(inn)||!cleanActor(n))return false;
 if(h.localBattle(s,n,null,dt))return true;
 const f=board(s,inn,h);if(!f)return false;
 const c=d.companies[n.adventureCompany];
 if(!c){
  if(h.tavernRest&&(n.adventureRestAt===inn.id||h.tavernNeedsRest?.(s,n))){
   const rest=h.tavernRest(s,n,inn,dt,{force:true});
   if(rest==='resting'||rest==='seeking')return true;
   if(rest==='done'){delete n.adventureRestAt;if(!n.adventurer)return false;}
  }
  if((n.adventureRetry??0)>s.time){
   const rest=h.tavernRest?.(s,n,inn,dt,{force:true,hold:true});
   if(rest==='resting'||rest==='seeking')return true;
   if(h.tavernStanding){h.tavernStanding(s,n,inn,dt,'idle');return true;}
   return false;
  }
  if(n.inside!==inn.id){if(h.tavernStanding)h.tavernStanding(s,n,inn,dt,'board',f);else h.walk(s,n,inn,dt,2.5);return true;}
  if(h.tavernBoardVisit){if(!h.tavernBoardVisit(s,n,inn,dt,f))return true;}
  else if(distance(n,f)>1.8){h.walk(s,n,{...f,inside:inn.id},dt,2.5);return true;}
  const pending=values(d.companies).find(c=>c.inn===inn.id&&c.phase==='recruiting'&&eligibleRecruit(s,c,n,h));
  if(pending){recordCompany(s,pending,n);h.say(s,n,'I will join your company.','talk');return true;}
  const options=values(inn.adventureBoard).filter(q=>q.status==='open'&&!n.adventureCompleted?.includes(q.id)&&!values(d.companies).some(c=>c.notice===q.id&&c.phase!=='done'));
  options.sort((a,b)=>a.stage-b.stage||a.id.localeCompare(b.id));
  const q=options[0];if(q&&d.notices[q.id]?.status==='open'){
   createCompany(s,d,inn,n,q);h.say(s,n,'Looking for adventurers. Introduce yourself if you would join me.','talk');return true;
  }
  n.adventureRetry=s.time+12;
  if(h.tavernRest){const rest=h.tavernRest(s,n,inn,dt,{force:true});if(rest==='resting'||rest==='seeking'){n.adventureRestAt=inn.id;return true;}}
  if(h.tavernStanding){h.tavernStanding(s,n,inn,dt,'idle');return true;}return false;
 }
 const q=noticeFor(s,c),leader=s.people[c.leader];if(!q||!live(leader))return false;
 if(c.phase==='recruiting'){
  if(h.tavernRest){const rest=h.tavernRest(s,n,inn,dt,{force:true,hold:true});if(rest==='resting'||rest==='seeking')return true;}
  if(h.tavernStanding){h.tavernStanding(s,n,inn,dt,'idle',leader);return true;}
  if(n!==leader&&distance(n,leader)>1.5)h.walk(s,n,leader,dt,2.5);return true;
 }
 if(c.phase==='accepting'){
  const clerk=counter(s,inn);if(!clerk){
   const rest=h.tavernRest?.(s,n,inn,dt,{force:true,hold:true});if(rest!=='resting'&&rest!=='seeking')h.tavernStanding?.(s,n,inn,dt,'idle');return true;
  }
  if(n!==leader){const rest=h.tavernRest?.(s,n,inn,dt,{force:true,hold:true});if(rest==='resting'||rest==='seeking')return true;if(h.tavernStanding){h.tavernStanding(s,n,inn,dt,'idle',leader);return true;}if(distance(n,leader)>1.5)h.walk(s,n,leader,dt,2.5);return true;}
  if(!near(s,n,clerk,h)){if(h.tavernStanding)h.tavernStanding(s,n,inn,dt,'counter',clerk);else h.walk(s,n,clerk,dt,2.5);return true;}
  if(q.status!=='open'){finishCompany(s,c,h);return false;}
  const t=town(s,q.origin)??values(s.director?.towns).find(t=>t.flag===inn.flag);
  // Dispatch from the actual lodging town, not the distant notice author.
  const home=values(s.director?.towns).find(t=>t.flag===inn.flag);
  if(!home){finishCompany(s,c,h);return false;}
  const actors=c.members.map(k=>person(s,k)).filter(v=>v&&!v.role&&cleanActor(v));
  if(!actors.length){finishCompany(s,c,h);return false;}
  for(const k of c.members){const v=person(s,k);if(!v)continue;if(v.adventureQuest&&v.adventureQuest.id!==q.id)continue;accept(s,v,inn,q,c,h);}
  c.phase='active';h.say(s,clerk,'I have registered your company. Return here for payment.','talk');
  // Supply quests use real gathering below. Patrol/scout objectives use
  // individual waypoints. Combat uses the existing event march/duel/capture.
  if(['hunt','raidDefense','warAid','mercenary'].includes(q.type)&&actors.length>=EVENT_PLANS.adventure.minimum){
   const dest={x:q.x,y:q.y,...(q.targetTown?{town:q.targetTown}:q.targetFoe?{foe:q.targetFoe}:{})};
   const e=planEvent(s,home,'adventure',actors,dest);
   if(e){c.event=e.plan.id;e.adventureNotice=q.id;e.adventureCompany=c.id;return true;}
  }
  return true;
 }
 if(c.phase==='active'){
  if(n.adventureQuest?.id!==q.id)return true;
  if(s.time-n.adventureQuest.started>270){if(n===leader)c.phase='return';return true;}
  trackQuest(s,n,q,h);
  if(questObjective(s,n,q,h)){if(n===leader)c.phase='return';return true;}
  if(q.type==='supplies'){
   const item=Object.keys(q.needs).find(k=>(h.inventory(s,n)[k]??0)<q.needs[k]);
   if(item)h.gather(s,n,item,dt);
   return true;
  }
  if(['patrol','explore','scoutHold'].includes(q.type)){
   const pts=pointForQuest(s,q,h),at=pts[Math.min(pts.length-1,n.adventureQuest.visited??0)];
   h.walk(s,n,at,dt,2.9);return true;
  }
  const foe=(q.type==='mercenary'?q.defenders??[]:q.members??[]).map(id=>s.foes[id]??s.people[id]).filter(live).sort((a,b)=>distance(a,n)-distance(b,n))[0]??s.foes[q.targetFoe]??s.people[q.targetFoe];
  if(live(foe)){h.engage(s,[n],[foe],foe,dt);return true;}
  if(q.targetTown&&h.capture(s,n,town(s,q.targetTown),dt))return true;
  if(s.time-n.adventureQuest.started>240){c.phase='return';return true;}
  h.walk(s,n,q,dt,2.9);return true;
 }
 if(c.phase==='return'||c.phase==='turnin'){
  const clerk=counter(s,inn);
  if(!clerk){const rest=h.tavernRest?.(s,n,inn,dt,{force:true,hold:true});if(rest!=='resting'&&rest!=='seeking')h.tavernStanding?.(s,n,inn,dt,'idle');return true;}
  if(!near(s,n,clerk,h)){if(h.tavernStanding)h.tavernStanding(s,n,inn,dt,'counter',clerk);else h.walk(s,n,clerk,dt,2.6);return true;}
  c.phase='turnin';
  if(n.adventureQuest&&questObjective(s,n,q,h))settleQuest(s,n,inn,q,h);
  if(n===leader){
   if(n.adventureQuest&&questObjective(s,n,q,h))return true; // unpaid, wait
   finishCompany(s,c,h);
  }
  return true;
 }
 return false;
}
function adventureTick(s,h){
 if(!s.director||!s.localDialogue)return;
 const d=data(s);
 if((d.nextSurvey??0)<=s.time){
  d.nextSurvey=s.time+6;
  const towns=values(s.director.towns).filter(t=>t.kind!=='warcamp'&&t.stage!=='cleared'&&live(s.buildings[t.flag])&&taverns(s,t).length);
  if(towns.length){observeThreats(s,d,h,towns);localNotices(s,d,h,towns);worldEventNotices(s,d,h,towns);distribute(s,d,h,towns);}
  for(const [id,c] of Object.entries(d.companies))if(c.phase==='done'&&s.time-c.closed>180)delete d.companies[id];
  for(const [id,n] of Object.entries(d.notices))if(n.status==='resolved'&&s.time-n.updated>900&&!values(d.companies).some(c=>c.notice===id&&c.phase!=='done')&&!values(s.players).some(p=>p.adventureQuest?.id===id))delete d.notices[id];
 }
 if((d.nextCompany??0)>s.time)return;d.nextCompany=s.time+.9;
 stepCompanies(s,d,h);
 for(const p of values(s.players)){
  if(!live(p)||!p.adventureQuest)continue;
  const q=d.notices[p.adventureQuest.id];if(q)trackQuest(s,p,q,h);
 }
}
function adventureAllies(s,a,b){
 const c=a?.adventureCompany&&s.adventureWorld?.companies[a.adventureCompany];
 return !!(c&&c.phase!=='done'&&b?.adventureCompany===c.id&&isCompanyMember(c,a)&&isCompanyMember(c,b));
}
function adventureHit(s,a,b,amount){
 if(!s.adventureWorld||!a||!b||!(amount>0))return;
 const c=s.adventureWorld.companies[a.adventureCompany],m=c?.memberState[key(a)];if(!m)return;
 if(adventureAllies(s,a,b)&&a.role){m.misconduct='friendly hit';m.initiativeUntil=0;return;}
 const q=noticeFor(s,c);if(!adventureAllies(s,a,b)&&c.phase==='active'&&(q?.targetFoe===b.id||q?.members?.includes(b.id)||q?.defenders?.includes(b.id))){m.initiativeUntil=s.time+7;m.progressAt=s.time;}
}
function adventureActionObserved(s,p,a,result){
 const c=s.adventureWorld?.companies[p?.adventureCompany],m=c?.memberState[key(p??{})];if(!m||!result?.ok)return;
 if(!['active','return'].includes(c.phase))return;
 if(a.action==='gather'&&m.order?.kind==='gather'){m.initiativeUntil=s.time+5;m.progressAt=s.time;}
 const takingBody=(a.action==='corpseLoot'&&a.mode!=='store'||a.action==='harvestCorpse');
 const takingAssignedPile=(a.action==='pickup'||a.action==='bucketPile'&&a.mode==='take')&&m.order?.kind==='loot';
 if((takingBody||takingAssignedPile)&&(m.order?.kind!=='loot'||m.order.targetId!==a.id||c.lootAssigned?.[a.id]!==key(p))){m.misconduct='unassigned loot';m.initiativeUntil=0;}
 else if(takingBody&&m.order?.targetId===a.id){m.initiativeUntil=s.time+3;m.progressAt=s.time;}
}
function adventureView(s,p,h){
 const d=s.adventureWorld;if(!d||!ready(p))return null;
 const b=s.buildings[p.inside],c=d.companies[p.adventureCompany],q=d.notices[p.adventureQuest?.id],worker=b&&counter(s,b);
 const inInn=b?.type==='tavern'&&live(b);
 const boardRows=inInn?values(b.adventureBoard).filter(n=>n.status==='open'||p.adventureQuest?.id===n.id).sort((a,b)=>b.stage-a.stage||a.id.localeCompare(b.id)):[];
 const companies=inInn?values(d.companies).filter(c=>c.inn===b.id&&c.phase==='recruiting').map(c=>({id:c.id,leader:c.leader,name:s.people[c.leader]?.name??'Adventurer',count:c.members.length,title:noticeFor(s,c)?.title,eligible:eligibleRecruit(s,c,p,h)})):[];
 const own=c&&isCompanyMember(c,p)?{id:c.id,name:s.people[c.leader]?.name,leader:c.leader,count:c.members.length,phase:c.phase,
  strikes:c.memberState[key(p)]?.strikes??0,order:c.memberState[key(p)]?.order??null,initiative:(c.memberState[key(p)]?.initiativeUntil??0)>s.time}:null;
 const quest=q?{id:q.id,title:q.title,detail:q.detail,type:q.type,needs:q.needs,inn:p.adventureQuest.inn,stage:q.stage,ready:questObjective(s,p,q,h),visited:p.adventureQuest.visited??0,reward:q.reward,x:q.route?.[Math.min((q.route?.length??1)-1,p.adventureQuest.visited??0)]?.x??q.x,y:q.route?.[Math.min((q.route?.length??1)-1,p.adventureQuest.visited??0)]?.y??q.y}:null;
 return {inn:inInn?b.id:null,board:boardRows,worker:worker?.id??null,selected:p.adventureSelection??null,companies,own,quest,completed:(p.adventureCompleted??[]).slice(-40)};
}

return {adventureAction,adventureResidentTick,adventureTick,adventureAllies,adventureHit,adventureActionObserved,adventureView};
})();
