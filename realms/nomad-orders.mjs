import {nomadTribeMember,nomadTribeHeroes,nomadOrderMember} from './nomad-travel.mjs';
// Caravan commands are durable, tied to a character life, and private
// except for the captain's ordinary audible speech.
const noOwn=(map,key)=>key!=null&&map&&Object.hasOwn(map,key)?map[key]:null;
const noLive=n=>!!n&&n.hp>0&&!n.dead&&!n.ghost&&!n.soulForm;
const noBody=p=>String(p.familyIdentity??p.id)+':'+(p.life??0);
const noGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const NO_TRAVEL={travel:1,forage:1,camp:1,rest:1,breakCamp:1,found:1};
export const NOMAD_OFFICE_FAVOR=60;
const NO_START=16.5,NO_HANDOFF=28,NO_PAUSE=14,NO_WORK_PAUSE=7.5;
const noItems={wood:'wood',fiber:'fiber',water:'water',food:'food',stone:'stone'};
export const nomadSpeechForOrder=q=>q.kind==='clear'?'Clear the ground at the marked construction site.':
 q.kind==='haul'?'Carry the requested supplies from the handcart to the marked construction site.':q.kind==='rally'?'Move to the marked position and wait for my next order.':q.kind==='survey'?'Walk to the marked ground and scout it for us.':
 q.kind==='build'?'Help raise '+(q.site==='flag'?'the claim flag':'that tent')+'. Stand by the stakes once the materials are in.':
 'Gather '+q.qty+' '+(q.itemLabel??q.item)+(q.byHand?' by hand':'')+' from the marked spot, then '+(q.delivery==='king'?'bring it back to me.':'load it onto our handcart.');
export function nomadOrderRecord(s,p){
 const row=noOwn(s.nomadOrders,p?.role);
 return row&&p&&row.body===noBody(p)?row:null;
}
function noFind(s,p){
 const journeys=s.nomadJourneys;
 if(!p?.role||!journeys)return null;
 // Read once per phase/timed decision. Seats are a fixed small set.
 const registered=noOwn(journeys,p.nomadJourney);
 if(registered?.heroes)return nomadTribeMember(registered,p)?registered:null;
 return Object.values(journeys).find(j=>!j.heroes&&nomadOrderMember(j,p));
}
function registerNomadService(s,p,j){
 const rows=s.nomadOrders??={};
 if(Object.hasOwn(rows,p.role))return nomadOrderRecord(s,p);
 return rows[p.role]={journey:j.id,body:noBody(p),role:p.role,score:0,favor:0,next:s.time+2,active:null,home:null};
}
function noBannerTown(s,j){
 const towns=s.director?.towns;
 return noOwn(towns,j?.town??j?.home)??Object.values(towns??{}).find(t=>t.flag===j?.flag);
}
function noKing(s,row,j){
 const home=noBannerTown(s,j),crown=noOwn(s.crowns,home?.faction);
 const who=noOwn(s.people,(row?.home||j?.phase==='settled')?(crown&&!crown.ended?crown.king:home?.leader):j?.captain);
 return noLive(who)?who:null;
}
function noReleaseNode(j,row){
 if(j&&row.active?.target){
  if(j.heroes&&j.playerReservations?.[row.role]===row.active.target)delete j.playerReservations[row.role];
  if(!j.heroes&&j.playerReserved===row.active.target)delete j.playerReserved;
 }
}
function noStop(j,row,now,delay=NO_PAUSE){
 noReleaseNode(j,row);
 row.active=null;row.next=now+delay;
}
function noCredit(s,p,j,row,api){
 const q=row.active;
 row.score=(row.score??0)+1;row.favor=Math.min(100,(row.favor??0)+(row.home?14:9));
 api.record(s,'nomad.order_completed',{hero:p.id,journey:j.id,kind:q.kind,score:row.score,favor:row.favor});
 noStop(j,row,s.time,s.nomadCompanionOrdersVersion===1&&j.heroes&&!row.home?NO_WORK_PAUSE:NO_PAUSE);
 const king=noKing(s,row,j);
 if(king&&!api.orderBusy?.(s,king)&&api.canHear(s,king,p))api.say(s,king,'Good work. I’ll remember that.');
}
function noCompleteFoundation(s,p,row,j,api){
 const home=noBannerTown(s,j);
 if(j.phase!=='settled'||!j.flag||!home||row.home)return;
 row.home=home.id;p.originAllegiance=home.id;
 if(row.active)noStop(j,row,s.time,7);
 const scored=j.work??{};
 const contenders=j.members.filter(id=>id!==j.captain&&noLive(noOwn(s.people,id)))
  .map(id=>({id,score:Math.max(0,scored[id]??0)}));
 for(const companion of j.heroes?nomadTribeHeroes(s,j):[p]){
  contenders.push({id:companion.id,score:nomadOrderRecord(s,companion)?.score??0,player:true});
 }
 contenders.sort((a,b)=>b.score-a.score||Number(a.player)-Number(b.player)||a.id.localeCompare(b.id));
 const winner=contenders[0];
 if(winner?.player)row.officerCandidate=true;
 else if(winner){
  const n=noOwn(s.people,winner.id);
  if(n){n.nomadCommissioned=1;n.militaryRank='captain';j.officer=n.id;}
 }
 row.officer=winner?.id??null;row.next=s.time+7;
 const king=noKing(s,row,j);
 if(king&&!api.orderBusy?.(s,king)&&api.canHear(s,king,p)){
  api.say(s,king,winner?.player?'You served us best on the road. When a settlement needs a captain, come speak to me.':
   (noOwn(s.people,winner?.id)?.name??'Our best hand')+' earned a captain’s commission. Keep serving and you may govern a settlement of your own.');
 }
 api.record(s,'nomad.founded_service',{hero:p.id,town:home.id,officer:row.officer});
}
function noOffer(s,p,j,row,api){
 const target=api.choose(s,p,j,row);
 if(!target||!Number.isFinite(target.x+target.y))return false;
 row.lastOffered=s.time;
 const serial=(row.serial??0)+1;row.serial=serial;
 row.active={...target,serial,phase:j.phase,issued:s.time,by:s.time+NO_START,started:null,progress:0,last:s.time};
 if(target.kind==='gather'&&!row.home&&target.target){
  if(j.heroes)(j.playerReservations??={})[p.role]=target.target;
  else j.playerReserved=target.target;
 }
 return true;
}
export function tickNomadOrders(s,dt,active,api){
 if(!s.nomadJourneys)return;
 // At the end of the first world step after a seat becomes unavailable,
 // retire its collect order. The crew can already take the node this step.
 // A reconnect before the realm ever advanced can still resume it.
 for(const [role,row] of Object.entries(s.nomadOrders??{})){
  if(row.active?.kind!=='gather'||row.active.stage==='deliver')continue;
  const p=s.players[role],j=noOwn(s.nomadJourneys,row.journey);
  if(noLive(p)&&!p.offline&&!p.rescue&&row.body===noBody(p)&&nomadOrderMember(j,p))continue;
  row.role=Number(role);noStop(j,row,s.time);
 }
 const approaches=new Map(),speakers=new Set();
 // The longest-waiting person goes first. A captain can give at most one
 // audible order at once, even when four seats reach camp together.
 const ranks=[...active].sort((a,b)=>(s.nomadOrders?.[a]?.lastOffered??-Infinity)-
  (s.nomadOrders?.[b]?.lastOffered??-Infinity)||a-b);
 for(const role of ranks){
  const p=s.players[role],j=noFind(s,p);
  if(!j||!noLive(p)||p.offline||p.rescue)continue;
  let row=nomadOrderRecord(s,p);
  // Seats can inherit or change bodies. Do not reactivate a caravan's
  // recruitment or transfer its political privileges to a different body.
  if(!row){
   row=registerNomadService(s,p,j);
   if(!row)continue;
  }
  if(row.journey!==j.id)continue;
  row.role=role;
  noCompleteFoundation(s,p,row,j,api);
  const leader=noKing(s,row,j);
  if(!leader){
   if(row.active)noStop(j,row,s.time);
   continue;
  }
  const q=row.active;
  // The captain does not abandon the defensive line to hand out jobs.
  // Nor does defending the camp erase an already issued order.
  if(j.civicDefense||s.director?.towns?.[j.town]?.civicDefense){
   if(q){q.by+=dt;q.last+=dt;}
   row.next+=dt;
   continue;
  }
  if(q){
   if(q.kind==='gather'&&q.stage==='deliver'){
    const place=q.delivery==='king'?leader:api.cart(s,j);
    if(place){q.x=place.x;q.y=place.y;}
   }
   if(q.started==null&&(s.time>q.by||q.phase!==j.phase&&!row.home&&['survey','rally'].includes(q.kind))){
    noStop(j,row,s.time);continue;
   }
   const state=api.required(s,p,j,row,q);
   if(state==='complete'){noCredit(s,p,j,row,api);continue;}
   if(state==='fulfilled'){noStop(j,row,s.time);continue;}
   if(q.kind==='gather'&&q.stage==='deliver')noReleaseNode(j,row);
   if(q.kind==='rally'&&q.heard&&noGap(p,q)<=.9&&!p.inside){
    // A positioning order isn't supply work and can't be farmed for
    // favor. Reaching it early doesn't cause another order to fire.
    noStop(j,row,s.time);continue;
   }
   if(state==='gone'&&(q.started==null||s.time-q.last>NO_HANDOFF)){
    noStop(j,row,s.time);continue;
   }
   if(q.kind==='survey'&&q.heard&&noGap(p,q)<=.9&&!p.inside){
    noCredit(s,p,j,row,api);
   }
   continue;
  }
  if(!row.home&&!NO_TRAVEL[j.phase]||s.time<row.next||p.rest||p.combat||p.inside&&p.inside!==leader.inside||leader.combat||leader.bed||leader.rest)continue;
  if(!api.nearEnough(leader,p))continue;
  if(!api.canHear(s,leader,p)){
   if(!approaches.has(leader)&&api.shouldApproach(s,leader,p,j,row))approaches.set(leader,{p,j,row});
   continue;
  }
  if(speakers.has(leader)||api.orderBusy?.(s,leader))continue;
  if(!noOffer(s,p,j,row,api)){row.next=s.time+(j.heroes?2.1:4);continue;}
  row.active.heard=true;speakers.add(leader);
  if(j.heroes)j.lastDirectAudience='player';
  const name=j.heroes?(p.name?.trim().split(/\s+/)[0]||'Wayfarer')+', ':'';
  api.say(s,leader,name+nomadSpeechForOrder(row.active));
 }
 for(const [leader,{p,j,row}] of approaches)if(!speakers.has(leader)&&!api.orderBusy?.(s,leader))api.approach(s,leader,p,dt,j,row);
}
export function noteNomadAction(s,p,a,result,before,api){
 const row=nomadOrderRecord(s,p),q=row?.active;
 if(!result?.ok||!q||!a||!p||!q.heard)return;
 const j=noOwn(s.nomadJourneys,row.journey);
 if(!j||!noLive(p)||q.kind!=='gather')return;
 const prior=before??p.pack;
 if(a.action==='gather'&&String(a.target)===q.target&&q.stage!=='deliver'){
  const item=q.item,gain=Math.max(0,(p.pack?.[item]??0)-(prior?.[item]??0));
  if(!gain)return;
  q.started??=s.time;q.last=s.time;
  q.progress=Math.min(q.qty,q.progress+gain);
  if(q.progress>=q.qty){
   q.stage='deliver';noReleaseNode(j,row);
   const put=q.delivery==='king'?noKing(s,row,j):api.cart(s,j);
   if(put){q.x=put.x;q.y=put.y;}
   if(result.message)result.message+=' Now '+(q.delivery==='king'?'bring it to the king.':'load it onto our handcart.');
  }
 }
 if(a.action==='cartStore'&&a.id===j.cart&&a.item===q.item&&q.stage==='deliver'&&q.delivery==='cart'){
  const moved=Math.max(0,(prior?.[q.item]??0)-(p.pack?.[q.item]??0));
  if(moved){q.delivered=(q.delivered??0)+moved;q.last=s.time;if(q.delivered>=q.qty)noCredit(s,p,j,row,api);}
 }
}
export function nomadOrderPackSnapshot(s,p,a){
 const q=nomadOrderRecord(s,p)?.active;
 return q?.kind==='gather'&&['gather','cartStore'].includes(a?.action)?{[q.item]:p.pack?.[q.item]??0}:null;
}
export function nomadOrderAllegiance(s,p){
 const row=nomadOrderRecord(s,p),j=noOwn(s.nomadJourneys,row?.journey),home=noBannerTown(s,j);
 if(!j||!row?.home||row.home!==home?.id||p.originAllegiance!==home.id)return null;
 const king=noKing(s,row,j);
 return king?{home,king,row,j}:null;
}
function noMerit(row,incumbent){
 return NOMAD_OFFICE_FAVOR+(incumbent?Math.max(0,Math.min(90,(incumbent.civicRank?.level??1)*4+(incumbent.nomadCommissioned?15:0))-22):0);
}
function noKingReserve(t,home){
 return t.id===home.id||t.kingReserved===true||t.royalSeat===true;
}
function noCandidate(s,row,t,home){
 if(!t||t.faction!==home.faction||t.id===home.id||noKingReserve(t,home))return false;
 const flag=noOwn(s.buildings,t.flag);
 if(!noLive(flag)||flag.estateUnclaimed||t.stage==='cleared')return false;
 const appointed=flag.nomadSteward,erv=noOwn(s.players,appointed?.role);
 if(appointed&&noLive(erv)&&appointed.body===noBody(erv)&&appointed.faction===home.faction)return false;
 const incumbent=noOwn(s.people,t.regent);
 return row.favor>=noMerit(row,noLive(incumbent)?incumbent:null);
}
export function nomadOrderTarget(s,p){
 if(s.sneakServerView)return s.nomadOrder?.task??null;
 const q=nomadOrderRecord(s,p)?.active;
 if(s.captainTentsVersion===1&&noLive(p)){
  const j=noFind(s,p),key=j?.heroes?'hero:'+p.role:'hero';
  const lot=j&&['camp','rest'].includes(j.phase)&&j.campSites?.find(v=>v.playerOnly&&v.ids.includes(key));
  if(lot&&(!q?.heard||j.phase==='rest')){
   const room=noOwn(s.buildings,lot.room),site=room??noOwn(s.construction,lot.job);
   if(site)return {serial:lot.job,kind:'shelter',x:site.x,y:site.y,
    label:room?'Your assigned tent':'Your marked tent site'};
  }
 }
 return q?.heard&&Number.isFinite(q.x+q.y)?{serial:q.serial,kind:q.kind,item:q.item,x:q.x,y:q.y,stage:q.stage,qty:q.qty,
  progress:q.progress,started:q.started!=null,remaining:q.started==null?Math.max(0,q.by-s.time):null,
  label:q.kind==='rally'?'Move to the marked position':q.kind==='survey'?'Scout the marked ground':q.kind==='build'?q.site==='flag'?'Help raise the claim flag':'Help raise the tent':
   q.stage==='deliver'?(q.delivery==='king'?'Bring supplies to the king':'Load the caravan handcart'):'Gather '+q.qty+' '+(q.itemLabel??q.item)+(q.byHand?' by hand':'')}:null;
}
export function nomadOrderView(s,p){
 if(s.sneakServerView)return s.nomadOrder??null;
 if(!noLive(p))return null;
 const row=nomadOrderRecord(s,p),j=row?noOwn(s.nomadJourneys,row.journey):noFind(s,p);
 if(!j)return null;
 const king=noKing(s,row,j),covenant=nomadOrderAllegiance(s,p);
 if(!row)return j.heroes&&king?{captain:king.id,leaderName:king.name,settled:j.phase==='settled',score:0,favor:0,holdings:[],task:nomadOrderTarget(s,p),canLeave:true}:null;
 const q=row.active,task=nomadOrderTarget(s,p);
 const holdings=covenant?Object.values(s.director?.towns??{}).filter(t=>noCandidate(s,row,t,covenant.home))
  .sort((a,b)=>+(a.id!==row.lastCapture)-+(b.id!==row.lastCapture)||a.id.localeCompare(b.id))
  .slice(0,12).map(t=>({id:t.id,name:t.name,captured:t.id===row.lastCapture})):[]; 
 return {score:row.score,favor:row.favor,captain:king?.id??null,leaderName:king?.name??null,settled:!!covenant,
  deliver:q?.stage==='deliver'&&q.delivery==='king',office:row.office??null,officerCandidate:!!row.officerCandidate,
  holdings,canLeave:!!j?.heroes,...(covenant?{faction:covenant.home.faction}:null),task};
}
export function nomadOrdersAction(s,p,a,api){
 let row=nomadOrderRecord(s,p);
 const j=row?noOwn(s.nomadJourneys,row.journey):noFind(s,p);
 if(a.action==='nomadLeave'){
  const leader=noKing(s,row,j);
  if(!j?.heroes||!nomadTribeMember(j,p)||!noLive(p)||p.rescue||p.offline||p.rest)
   return {ok:false,message:'You are not traveling with a tribe that you can leave.'};
  if(!leader||a.id!==leader.id||!api.converse(s,p,leader))
   return {ok:false,message:'Speak to your captain or king face to face to leave the tribe.'};
  return api.leave(s,p,j);
 }
 if(!j||!noLive(p)||p.rescue||p.offline||!row&&a.action!=='nomadAsk')return {ok:false,message:'You are not serving this caravan.'};
 const king=noKing(s,row,j);
 if(a.action==='nomadCapture')return nomadCapture(s,p,a.id,api);
 if(a.id!==king?.id||!king||!api.converse(s,p,king))return {ok:false,message:'Speak to your captain or king face to face.'};
 // The menu is usable before the first scheduled player-order tick.
 if(!row)row=registerNomadService(s,p,j);
 if(!row||row.journey!==j.id)return {ok:false,message:'You are not serving this caravan.'};
 const done=message=>({ok:true,message}),fail=message=>({ok:false,message});
 if(a.action==='nomadAsk'){
  if(row.active)return done(nomadSpeechForOrder(row.active));
  if(s.captainTentsVersion===1&&s.time<row.next)return done('Hold your position. I’ll give the next order when it is time.');
  row.next=s.time;
  return done('I’ll give you a task as soon as there is reachable work.');
 }
 if(a.action==='nomadDeliver'){
  const q=row.active;
  if(!row.home||!q||q.kind!=='gather'||q.stage!=='deliver'||q.delivery!=='king')return fail('No supply delivery is expected.');
  if(!api.deliver(s,p,j,king,q.item,q.qty))return fail('Bring the requested supplies. The town also needs room for them.');
  noCredit(s,p,j,row,api);return done('Thank you. The settlement has received the supplies.');
 }
 const a1=nomadOrderAllegiance(s,p),home=a1?.home;
 if(a.action!=='nomadRequestSettlement'||!home)return fail('This caravan has not established a kingdom.');
 const town=noOwn(s.director?.towns,a.town??row.lastCapture),flag=noOwn(s.buildings,town?.flag);
 if(!town||town.faction!==home.faction)return fail('That settlement is not held by this crown.');
 if(noKingReserve(town,home))return fail('The king is keeping that settlement for himself.');
 const oldFlag=noOwn(s.buildings,row.office),oldTown=Object.values(s.director?.towns??{}).find(t=>t.flag===row.office);
 if(noLive(oldFlag)&&oldTown?.faction===home.faction&&oldFlag.nomadSteward?.body===noBody(p))return fail('You already govern a settlement for the king.');
 if(!noCandidate(s,row,town,home)||!flag)return fail('Earn more favor or wait for an available settlement. Its current captain may have a stronger claim.');
 const former=noOwn(s.people,town.regent);
 if(former){
  if(former.warGovernor===town.id)delete former.warGovernor;
  if(former.royalDeputy===town.id)delete former.royalDeputy;
  former.leader=false;
 }
 town.regent=null;town.playerSteward=p.role;
 if(former&&town.leader===former.id)town.leader=town.advisor??null;
 flag.nomadSteward={role:p.role,body:noBody(p),faction:home.faction};row.office=flag.id;p.nomadCommandFlag=flag.id;
 api.record(s,'nomad.settlement_reward',{town:town.id,hero:p.id,king:king.id});
 api.changed(s);
 return done('The king has appointed you Captain of '+town.name+'. It remains part of his kingdom.');
}
export function nomadCapture(s,p,id,api){
 const ctx=nomadOrderAllegiance(s,p);
 if(!ctx||!noLive(p)||p.rest||p.offline||p.rescue)return {ok:false,message:'You do not serve a nomad crown or cannot claim a banner right now.'};
 const {home,row}=ctx,t=Object.values(s.director?.towns??{}).find(t=>t.flag===id),flag=noOwn(s.buildings,id);
 const error=api.captureCheck(s,p,home,t,flag);
 if(error)return {ok:false,message:error};
 if(!api.capture(s,p,home,t,flag))return {ok:false,message:'That banner cannot be claimed.'};
 // A king can have a consistent preference for an especially useful
 // acquisition. Decide once per capture; repeatedly asking cannot reroll it.
 if(t.kingReserved==null){
  let k=(s.seed??0)|0;
  for(const char of t.id+'|'+home.faction)k=Math.imul(k^char.charCodeAt(0),0x45d9f3b);
  t.kingReserved=((k>>>0)%100)<18;
 }
 row.favor=Math.min(100,(row.favor??0)+35);row.lastCapture=t.id;
 api.record(s,'nomad.capture_reward',{town:t.id,hero:p.id,king:ctx.king.id,favor:row.favor});
 return {ok:true,message:t.name+' now follows the king’s banner. You earned favor and may ask him for the settlement.'};
}
