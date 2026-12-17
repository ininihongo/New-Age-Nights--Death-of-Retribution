import {firstFoodItem,foodAmount,FOOD_NUTRITION} from './food-items.mjs';
import {REALM_FORAGE} from './industry.mjs';
import {realmCalendarDate,realmDayLength} from './world.mjs';
// A caravan is persisted as a small itinerary; bodies, the cart, resource
// nodes and construction banks remain in the regular realm collections.
const nomadGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const nomadLive=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.soulForm;
const nomadFruit=Object.keys(REALM_FORAGE);
const nomadCargo=['wood','fiber','stone','water','dirt',...Object.keys(FOOD_NUTRITION)];
const guestSlot=id=>id==='hero'||typeof id==='string'&&id.startsWith('hero:');
const pairNomads=ids=>Array.from({length:Math.ceil(ids.length/2)},(_,i)=>ids.slice(i*2,i*2+2));
const travelTentSlots=(s,j)=>nomadTribeHeroes(s,j).filter(nomadLive)
 .sort((a,b)=>a.role-b.role).map(p=>j.heroes?'hero:'+p.role:'hero');
const nomadTurns=Array.from({length:12},(_,i)=>i*Math.PI/6);
const nomadOffset=(p,r,a)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
const nomadStock=(stock,need)=>Object.keys(need).some(k=>(stock[k]??0)<need[k]);
const nomadSum=bag=>Object.values(bag??{}).reduce((n,v)=>n+v,0);
const nomadDistinct=(a,b,d)=>a.every(p=>nomadGap(p,b)>=d);
const tribeIdentity=p=>String(p.familyIdentity??p.id)+':'+(p.life??0);
export function nomadTribeMember(j,p){
 if(!j||!p?.role||p.nomadJourney!==j.id)return false;
 if(j.heroes){const slot=j.heroes[p.role];return !!slot&&slot.identity===tribeIdentity(p)&&slot.life===(p.livingId??null);}
 return j.heroRole===p.role&&(!j.heroBody||[tribeIdentity(p),p.familyIdentity,p.id].includes(j.heroBody))&&
  (!j.heroLife||j.heroLife===p.livingId);
}
export function nomadTribeHeroes(s,j){
 return (j.heroes?Object.keys(j.heroes):[j.heroRole]).map(role=>s.players[role])
  .filter(p=>nomadTribeMember(j,p));
}
// Old solo saves did not always persist the back-reference on the actor.
export function nomadOrderMember(j,p){
 if(!j||!p?.role)return false;
 if(j.heroes)return nomadTribeMember(j,p);
 return j.heroRole===p.role&&(!j.heroBody||[tribeIdentity(p),p.familyIdentity,p.id].includes(j.heroBody))&&
  (!j.heroLife||j.heroLife===p.livingId);
}
function nomadOrderSeat(s,j,role,row){
 const p=s.players[role];
 return nomadLive(p)&&!p.offline&&!p.rescue&&row?.journey===j.id&&row.body===tribeIdentity(p)&&nomadOrderMember(j,p)?p:null;
}
function nomadCollects(s,q){
 return (q.stage??'collect')==='collect'&&(q.started!=null||q.by==null||s.time<=q.by);
}
// A node is exclusive only while a live caravan member is collecting it.
export function nomadReservedNodes(s,j,omitRole=null){
 const nodes=new Set();
 for(const [role,row] of Object.entries(s.nomadOrders??{})){
  const q=row.active;
  if(Number(role)!==omitRole&&q?.kind==='gather'&&q.target&&nomadCollects(s,q)&&nomadOrderSeat(s,j,role,row))nodes.add(q.target);
 }
 for(const [id,row] of Object.entries(j.companionOrders??{})){
  const q=row.active;
  if(q?.kind==='gather'&&q.stage==='collect'&&q.node?.id&&nomadLive(s.people[id]))nodes.add(q.node.id);
 }
 return nodes;
}
export function nomadSupplyDemand(s,j,row,cart,store,cost,omitRole=null,withReservations=true,omitNpc=null){
 const out={},addNeed=(k,n)=>{if(n>0)out[k]=(out[k]??0)+n;},home=Boolean(row.home);
 if(home&&!store||!home&&!cart)return out;
 const stock=home?store.stock:cart.cargo;
 const relevant=home?Object.values(s.construction??{}).filter(q=>q.flag===store.flag):
  (j.campSites??[]).map(q=>s.construction?.[q.job]).filter(Boolean);
 for(const q of relevant)for(const [k,amount] of Object.entries(q.required??{}))
  addNeed(k,Math.max(0,amount-(q.materials?.[k]??0)-(q.haul?.bag?.[k]??0)));
 if(!home){
  const travelers=nomadTribeHeroes(s,j).filter(nomadLive).length;
  const crew=j.members.filter(id=>nomadLive(s.people[id])).length;
  addNeed('food',(crew+travelers)*2);addNeed('water',(crew+travelers)*3);
  if(['travel','forage'].includes(j.phase)){
   const tents=Math.ceil(Math.max(0,crew-1)/2)+1+Math.ceil(travelers/2);
   for(const [k,n] of Object.entries(cost(s,'tent')))addNeed(k,n*tents);
  }
 }else{
  const need=Math.max(4,(s.director?.towns?.[row.home]?.roster?.length??0)*2);
  addNeed('food',need);addNeed('water',need);
 }
 for(const k of Object.keys(out))out[k]=Math.max(0,Math.ceil(out[k]-(k==='food'?foodAmount(stock):(stock?.[k]??0))));
 if(withReservations)for(const [role,request] of Object.entries(s.nomadOrders??{})){
  const q=request.active;
  if(Number(role)===omitRole||(request.home??null)!==(row.home??null)||q?.kind!=='gather')continue;
  const p=nomadOrderSeat(s,j,role,request);
  if(!p)continue;
  const left=Math.max(0,q.qty-(q.delivered??0));
  // Real goods held for delivery still cover the outstanding request.
  // Empty or partially emptied packs cannot promise missing resources.
  const promised=q.stage==='deliver'?Math.min(left,p.pack?.[q.item]??0):nomadCollects(s,q)?left:0;
  const good=q.supply??q.item;out[good]=Math.max(0,(out[good]??0)-promised);
 }
 if(!home&&withReservations)for(const [id,r] of Object.entries(j.companionOrders??{})){
  const q=r.active;
  if(id===omitNpc||!nomadLive(s.people[id])||q?.kind!=='gather')continue;
  out[q.item]=Math.max(0,(out[q.item]??0)-(q.qty-(q.delivered??0)));
 }
 return out;
}
// Pick a welcoming space on the same walkable side of any barriers as
// the captain and cart, without revealing units through cover.
function nomadArrival(s,hero,cap,cart,crew,h){
 if(!cap||!cart||!h.arrivalSight)return null;
 let best=null,score=-Infinity;
 const bearing=Math.atan2(cart.y-cap.y,cart.x-cap.x);
 for(const radius of [1.12,1.45,1.70])for(const angle of nomadTurns){
  const q=nomadOffset(cap,radius,bearing+angle),gap=nomadGap(q,cart);
  if(gap<.59||gap>1.7||!nomadDistinct(crew,q,.60)||!h.arrive(s,q,cap)||!h.arrive(s,q,cart))continue;
  if(!h.arrivalSight(s,hero,q,cap)||!h.arrivalSight(s,hero,q,cart))continue;
  const seen=crew.reduce((count,n)=>count+Number(n===cap||h.arrivalSight(s,hero,q,n)),0);
  const value=seen-0.14*(radius+gap);
  if(value>score){best={q,seen};score=value;}
  if(seen===crew.length&&radius<=1.13&&gap<1.35)return best;
 }
 return best;
}
function nomadCrewJoinPoint(s,j,h,role){
 const town=j.town&&s.director?.towns?.[j.town],actor=s.people[j.captain];
 const cart=s.bodyCarts?.[j.cart],crew=[...j.members.map(id=>s.people[id]).filter(nomadLive),...nomadTribeHeroes(s,j).filter(nomadLive)];
 if(!town&&actor&&!actor.inside&&j.phase==='travel'){
  const welcome=nomadArrival(s,s.players[role],actor,cart,crew,h);
  if(welcome)return welcome.q;
 }
 const anchors=town?[s.buildings[town.flag],actor]:[actor,cart];
 for(const anchor of anchors){
  if(!anchor||!Number.isFinite(anchor.x+anchor.y))continue;
  const occupied=[...j.members.map(id=>s.people[id]).filter(nomadLive),...nomadTribeHeroes(s,j).filter(nomadLive)];
  for(const gap of [1,1.75,2.55,3.6,4.8,6.2]){
   for(const angle of nomadTurns){
    const point=nomadOffset(anchor,gap,angle+role*.41);
    if(h.arrive(s,point,anchor)&&nomadDistinct(occupied,point,.60))return point;
   }
  }
 }
 return null;
}
export function migrateNomadTribes(s){
 let changed=false;
 for(const j of Object.values(s.nomadJourneys??{})){
  if(j.heroes||j.phase==='lost')continue;
  const original=s.players[j.heroRole],bound=nomadTribeMember(j,original);
  j.heroes={};changed=true;
  if(bound){
   j.heroes[original.role]={identity:tribeIdentity(original),life:original.livingId??null};
   const order=s.nomadOrders?.[original.role];
   if(order?.journey===j.id)order.role=original.role;
   if(j.playerReserved)(j.playerReservations??={})[original.role]=j.playerReserved;
  }
  delete j.playerReserved;
 }
 return changed;
}
function nomadAddHero(s,j,p){
 if(!j.heroes)migrateNomadTribes(s);
 const old=s.nomadOrders?.[p.role];
 if(old&&(old.journey!==j.id||old.body!==tribeIdentity(p))){
  const last=s.nomadJourneys[old.journey];
  if(last?.playerReservations)delete last.playerReservations[p.role];
  delete s.nomadOrders[p.role];
 }
 j.heroes[p.role]={identity:tribeIdentity(p),life:p.livingId??null};
 p.nomadJourney=j.id;
}
// A captain's invitation joins this particular company. Unlike choosing
// the nomad origin, this keeps the existing hero and their exact position.
export function acceptNomadTribeInvite(s,j,p,h){
 if(!j||j.phase==='lost'||!nomadLive(p)||!nomadLive(s.people[j.captain])||nomadTribeMember(j,p))return false;
 nomadAddHero(s,j,p);
 if(s.captainTentsVersion===1&&['camp','rest'].includes(j.phase))j.campRetry=s.time;
 h.note(s,'nomad.enrolled',{journey:j.id,hero:p.id,captain:j.captain});
 return true;
}
export function joinNomadTribe(s,p,h){
 // Prioritize companies that still travel. A formerly founded town is
 // a valid fallback, not a reason to skip the living caravan in this realm.
 const candidates=Object.values(s.nomadJourneys??{}).sort((a,b)=>Number(a.phase==='settled')-Number(b.phase==='settled'));
 for(const j of candidates){
  const town=j.town&&s.director?.towns?.[j.town];
  const leader=j.phase==='settled'?(s.crowns?.[town?.faction]?.king??town?.leader):j.captain;
  if(j.colony||j.phase==='lost'||!nomadLive(s.people[leader])||
    !s.bodyCarts?.[j.cart]&&j.phase!=='settled')continue;
  const point=nomadCrewJoinPoint(s,j,h,p.role);
  if(!point)continue;
  nomadAddHero(s,j,p);
  if(s.captainTentsVersion===1&&['camp','rest'].includes(j.phase))j.campRetry=s.time;
  h.note(s,'nomad.enrolled',{journey:j.id,hero:p.id,captain:j.captain});
  return {j,point,joined:true};
 }
 const result=startNomadJourney(s,p,h,true);
 if(!result)return null;
 nomadAddHero(s,result.j,p);
 return result;
}
function nomadChange(s,j,phase,h){
 if(j.phase===phase)return;
 j.phase=phase;j.since=s.time;
 if(phase!=='camp'&&phase!=='rest')delete j.tentSurvey;
 if(s.nomadCompanionOrdersVersion===1)for(const row of Object.values(j.companionOrders??{})){
  const order=row.active;
  // A planned location belongs to the old phase; carried supplies do
  // not evaporate. Clear their reservation and let the next work recover it.
  if(order){row.active=null;row.next=Math.max(row.next??0,s.time+4);}
 }
 h.note(s,'nomad.'+phase,{journey:j.id});
}
function nomadLine(s,a,b,h){
 const n=Math.ceil(nomadGap(a,b)/2);
 for(let i=1;i<=n;i++){
  const f=i/n,at={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
  if(!h.travel(s,at,true))return false;
 }
 return true;
}
function nomadChooseSite(s,j,from,h){
 const towns=h.places(s,from),orientation=h.roll(s,j.seed,(j.turn??0)+27)*Math.PI*2;
 for(const gap of [37,48,61,75,93,28,112,135]){
  const candidates=[];
  for(let i=0;i<12;i++){
   const q=nomadOffset(from,gap,orientation+nomadTurns[i]);
   if(towns.some(t=>nomadGap(t,q)<34)||!h.claimable(s,q))continue;
   const direct=nomadLine(s,from,q,h);
   const score=(direct?30:0)+Math.min(80,...towns.map(t=>nomadGap(t,q)))*.16-h.nodes(s,q,1.8).length*2;
   candidates.push({q,score});
  }
  if(candidates.length)return candidates.sort((a,b)=>b.score-a.score)[0].q;
 }
 return null;
}
function nomadAssembly(s,from,count,h,salt){
 const turn=h.roll(s,salt,3)*Math.PI*2, spots=[];
 for(let ring=1;ring<=3&&spots.length<count;ring++)for(const spin of nomadTurns){
  const p=nomadOffset(from,.7+ring*.74,turn+spin);
  if(h.travel(s,p)&&nomadDistinct(spots,p,.52))spots.push(p);
  if(spots.length===count)break;
 }
 return spots.length===count?spots:null;
}
export function startNomadJourney(s,hero,h,newTribe=false){
 const expeditions=s.nomadJourneys??={};
 if(Object.values(expeditions).some(j=>nomadTribeMember(j,hero)&&j.phase!=='settled'&&j.phase!=='lost'))return null;
 const salt=h.serial(s),doubled=s.nomadLifecycleVersion===1,friends=doubled?6+Math.floor(h.roll(s,salt,1)*11):3+Math.floor(h.roll(s,salt,1)*6);
 let home=null,spots=null,cartSpot=null,point=null,fallback=null,attempts=0;
 outer:for(const radius of [17,29,39,52,73,108,160,215,303,390,0]){
  for(const spin of nomadTurns){
   const p=nomadOffset(hero,radius,spin+h.roll(s,salt,2)*Math.PI*2);
   if(!h.travel(s,p)||h.nearTown(s,p,19))continue;
   const found=nomadAssembly(s,p,friends+1,h,salt);
   if(!found)continue;
   const hit=nomadTurns.map(a=>nomadOffset(found[0],1.02,a)).find(q=>h.travel(s,q,true)&&nomadDistinct(found,q,.55));
   if(!hit)continue;
   if(!newTribe||!h.arrivalSight){home=p;spots=found;cartSpot=hit;point=found.at(-1);break outer;}
   fallback??={home:p,spots:found,cartSpot:hit,point:found.at(-1),seen:-1};
   const welcome=nomadArrival(s,hero,found[0],hit,found.slice(0,-1),h);
   if(welcome&&welcome.seen>fallback.seen)fallback={home:p,spots:found,cartSpot:hit,point:welcome.q,seen:welcome.seen};
   if(welcome?.seen>=Math.ceil(friends*.85)||++attempts>=6)break outer;
  }
 }
 if(!spots&&fallback)({home,spots,cartSpot,point}=fallback);
 if(!spots||!cartSpot)return null;
 const j={id:'nomad:'+salt,seed:salt,heroRole:hero.role,heroLife:null,phase:'travel',since:s.time,started:s.time,
  start:home,cart:null,captain:null,members:[],work:{},foraging:{},campSites:[],nights:0,turn:0,lastForage:s.time-9,nextSurvey:s.time,flag:null};
 const members=(newTribe?spots.slice(0,-1):spots).map((p,i)=>h.actor(s,j,p,i));
 j.members=members.map(n=>n.id);j.captain=j.members[0];j.hauler=j.members[1];
 const resident=members[2+Math.floor(h.roll(s,salt,4)*(members.length-2))];
 // Provision the new caravan for its NPC crew and the first two wayfarers.
 // Invitations never create goods or add stock to a pre-existing caravan.
 const occupants=members.length+(newTribe?2:0);
 const tents=s.captainTentsVersion===1&&newTribe?Math.ceil((members.length-1)/2)+2:Math.ceil((occupants-1)/2)+1;
 j.cart=h.cart(s,j,cartSpot,tents,doubled?occupants:null).id;
 if(!nomadHasItinerary(s,j))j.site=nomadChooseSite(s,j,home,h);
 expeditions[j.id]=j;
 h.note(s,'nomad.departed',{journey:j.id,companions:friends,captain:j.captain});
 return newTribe?{j,point,joined:false}:resident;
}
export function connectNomadHero(s,n,p){
 const j=s.nomadJourneys?.[n.nomadJourney];
 if(!j||!p?.role)return false;
 j.members=j.members.filter(id=>id!==n.id);
 j.heroRole=p.role;j.heroLife=p.livingId??null;j.heroBody=p.familyIdentity??p.id;
 p.nomadJourney=j.id;
 return true;
}
function nomadCredit(j,n,slot){
 if(slot&&slot.credited)return;
 j.work[n.id]=(j.work[n.id]??0)+1;if(slot)slot.credited=true;
}
function nomadWalk(s,n,at,dt,h,pace=2.8,wagon=false){
 n.bed=false;
 return h.walk(s,n,at,dt,pace,wagon);
}
function nomadRally(s,j,n,cap,dt,h,i,r=1.1){
 const p=nomadOffset(cap,r+(i%3)*.34,(j.heading??0)+Math.PI+(i%2?1:-1)*(.5+.29*(i%4)));
 const goal=h.travel(s,p)?p:cap;
 if(nomadGap(n,goal)>1.06)nomadWalk(s,n,goal,dt,h);
}
function nomadDriverStep(s,j,cart,driver,cap,dt,h){
 if(!driver)return;
 const desired=nomadOffset(cap,1.12,(j.heading??0)+Math.PI);
 if(cart.nomadHitch!==driver.id){
  if(nomadGap(driver,cart)>1.30){nomadWalk(s,driver,cart,dt,h,2.9,true);return;}
  cart.nomadHitch=driver.id;return;
 }
 const goal=nomadGap(driver,cart)>2.12?cart:h.travel(s,desired,true)?desired:cap;
 const pace=h.cartWalkPace?.(s),x=driver.x,y=driver.y;
 if(nomadGap(driver,goal)>.24)nomadWalk(s,driver,goal,dt,h,pace||2.5,true);
 const dx=driver.x-cart.x,dy=driver.y-cart.y,gap=Math.hypot(dx,dy);
 if(gap<1.04)return;
 const length=Math.min(gap-1.04,pace?Math.max(pace*dt*h.option(s,'npcSpeed'),Math.hypot(driver.x-x,driver.y-y)*1.6):dt*3.9);
 const walkable=q=>h.travel(s,q,true)&&(pace&&h.cartWheelPath?h.cartWheelPath(s,cart,q):h.grade(s,cart,q));
 const at={x:cart.x+dx*length/gap,y:cart.y+dy*length/gap};
 if(walkable(at)){
  cart.x=at.x;cart.y=at.y;cart.angle=Math.atan2(dy,dx);
 }else if(gap>1.7){
  // A cart may need a wider arc than its handler. Try lateral approaches
  // a fraction of one walking step; never drag it through a trunk or river.
  for(const delta of [-.61,.61,-1.08,1.08]){
   const around=nomadOffset(cart,length,Math.atan2(dy,dx)+delta);
   if(walkable(around)){
    cart.x=around.x;cart.y=around.y;cart.angle=Math.atan2(dy,dx)+delta;break;
   }
  }
 }
}
function nomadNeeds(s,n,cart,h,dt){
 n.food=Math.max(0,(n.food??100)-.039*dt*h.option(s,'hunger'));
 n.water=Math.max(0,(n.water??100)-.056*dt*h.option(s,'thirst'));
 if(nomadGap(n,cart)>1.55)return;
 for(const k of ['food','water'])if(n[k]<67){
  const stock=k==='food'?firstFoodItem(cart.cargo):cart.cargo[k]>0?k:null;
  if(stock){h.take(cart.cargo,stock,1);n[k]=Math.min(h.vital(s,n,k),n[k]+22);}
 }
}
function nomadLoad(s,j,n,cart,dt,h,accept=nomadCargo){
 const items=accept.filter(k=>(n.pack?.[k]??0)>0);
 if(!items.length)return false;
 if(nomadGap(n,cart)>1.37){h.cargo(s,n,n.pack,null,s.defensiveHandsVersion===1?Object.fromEntries(items.map(k=>[k,n.pack[k]])):null);nomadWalk(s,n,cart,dt,h);return true;}
 let delivered=0;
 for(const key of items)delivered+=h.load(s,n.pack,cart.cargo,key,n.pack[key]);
 if(delivered){nomadCredit(j,n);h.pose(s,n,'drop',.28,cart,items[0]);}
 h.cargo(s,n,null);
 return delivered>0;
}
// A paid tent freight has its own real haul bank. This is only the loose
// material already visibly in a nomad's hands on a trip to the tribe cart.
function nomadResumeCartLoad(s,j,n,cart,dt,h,resuming){
 const item=n.workCargo;
 let trip=j.resumeCartLoads?.[n.id];
 if(n.workCargoJob||!nomadCargo.includes(item)||!resuming&&!trip)return false;
 const finish=()=>{
  if(j.resumeCartLoads){delete j.resumeCartLoads[n.id];if(!Object.keys(j.resumeCartLoads).length)delete j.resumeCartLoads;}
  h.cargo(s,n,null);
 };
 const matching=()=>{
  const q=j.companionOrders?.[n.id]?.active;
  return q?.kind==='gather'&&q.stage==='deliver'&&q.delivery==='cart'&&q.item===item?q:null;
 };
 const have=n.pack?.[item]??0;
 if(!(have>0)){finish();return false;}
 if(!trip||trip.item!==item){
  const q=matching(),remainder=q?Math.min(q.qty-(q.delivered??0),(q.collected??q.qty)-(q.delivered??0)):have;
  if(!(remainder>0)){finish();return false;}
  trip=(j.resumeCartLoads??={})[n.id]={item,qty:Math.min(have,remainder),until:s.time+8};
 }
 // Unsafe or full carts don't claim anyone else's packs, discard resources,
 // or pin a porter in place. Keep any excess in the original pack.
 if(trip.until<=s.time||!(h.cargoRoom(s,cart,item)>=1)||!h.travel(s,cart,true)){finish();return false;}
 if(nomadGap(n,cart)>1.37||!h.cartReach(s,n,cart)){
  nomadWalk(s,n,cart,dt,h);return true;
 }
 const moved=h.load(s,n.pack,cart.cargo,item,Math.min(have,trip.qty));
 if(moved){
  const q=matching();
  if(q){
   q.delivered=(q.delivered??0)+moved;
   if(q.delivered>=q.qty)nomadCompanionStop(s,j,n,h,true);
  }else nomadCredit(j,n);
  h.pose(s,n,'drop',.28,cart,item);
 }
 finish();return moved>0;
}
const NOMAD_COMPANION_PAUSE=14,NOMAD_COMPANION_WORK_PAUSE=7.5;
function rememberNomadCompanion(s,j,n,q,status){
 const log=j.companionOrderHistory??=[];
 log.push({at:s.time,captain:j.captain,person:n.id,status,kind:q.kind,item:q.item,qty:q.qty??null,
  target:q.target??q.node?.id??null,serial:q.serial});
 if(log.length>64)log.splice(0,log.length-64);
}
const nomadCompanionRow=(j,n)=>(j.companionOrders??={})[n.id]??={serial:0,next:0,active:null};
function nomadCompanionStop(s,j,n,h,completed=false){
 const row=nomadCompanionRow(j,n),q=row.active;
 if(!q)return;
 if(completed){
  if(q.kind==='gather')nomadCredit(j,n);
  rememberNomadCompanion(s,j,n,q,'complete');
 }
 row.active=null;row.next=s.time+(completed&&q.kind!=='rally'?NOMAD_COMPANION_WORK_PAUSE:NOMAD_COMPANION_PAUSE);
}
function nomadCompanionOrder(s,j,n,cap,h,details){
 const row=nomadCompanionRow(j,n);
 if(row.active?.kind===details.kind&&row.active.target===details.target)return row.active;
 const q=row.active={...details,serial:++row.serial,issued:s.time,heard:false};
 rememberNomadCompanion(s,j,n,q,'issued');
 return q;
}
function nomadHearCompanion(s,j,n,cap,h,q){
 if(!q.heard&&h.speak?.(s,cap,n,q,j)){
  q.heard=true;
  // No task details are added to a remote player's private marker stream.
  rememberNomadCompanion(s,j,n,q,'spoken');
 }
 return q.heard;
}
// A job is a continuing responsibility, not another spoken command.
// Keep the captain's Task cooldown intact while assigning useful work
// between orders. This stays in the private caravan record, not on actors.
function nomadDuty(j,n,kind,target=null){
 if(!n)return null;
 const row=nomadCompanionRow(j,n);
 if(row.duty?.phase!==j.phase||row.duty.kind!==kind||row.duty.target!==target)
  row.duty={phase:j.phase,kind,target};
 return row.duty;
}
function nomadWatch(s,j,n,post,h,dt,index,travel=false,kind=travel?'escort':'watch'){
 const duty=nomadDuty(j,n,kind,post.id??null);
 if(!duty)return;
 if(!duty.point||nomadGap(duty.anchor,post)>(travel?1.45:2.8)||(duty.until??0)<=s.time){
  const ring=travel?2.1+(index%3)*.47:2.45+(Math.floor(index/4)%2)*.60;
  const base=(j.heading??0)+(travel?Math.PI+[-.66,.66,-1.28,1.28][index%4]:index*Math.PI*.50+(j.seed%23)*.028);
  const swing=travel?0:Math.sin((duty.turn??0)*1.37)*.33;
  duty.point=null;duty.anchor={x:post.x,y:post.y};duty.until=s.time+(travel?3.1:4.3);
  for(const a of [0,.55,-.55,1.05,-1.05]){
   const q=nomadOffset(post,ring,base+swing+a);
   if(!h.travel(s,q)||!(h.arrive?h.arrive(s,q,post):h.grade(s,post,q)))continue;
   duty.point=q;break;
  }
  duty.turn=(duty.turn??0)+1;
 }
 const target=duty.point??post;
 if(nomadGap(n,target)>(travel?.78:.58))nomadWalk(s,n,target,dt,h,travel?2.9:2.6);
 else n.bed=false;
}
const nomadToolCargo=['wood','fiber','stone','grain','berries','dirt'];
function nomadTendCart(s,j,driver,cart,h,dt,area){
 if(!driver)return;
 nomadDuty(j,driver,'tendCart',cart.id);
 if(nomadGap(driver,cart)>1.42)nomadWalk(s,driver,cart,dt,h,2.6);
 else if(area!=='rest')nomadLoad(s,j,driver,cart,dt,h,nomadToolCargo);
}
function nomadCompanionPosition(s,j,n,cap,h,dt,i,post=cap){
 const row=nomadCompanionRow(j,n);
 if(row.active&&row.active.kind!=='rally')return false;
 let q=row.active;
 if(!q&&row.next<=s.time){
  const turn=(j.heading??0)+Math.PI;
  const angles=[-.55,.55,-1,1,-1.55,1.55];
  for(let step=0;step<angles.length;step++){
   const angle=angles[(step+row.serial+i)%angles.length];
   const p=nomadOffset(cap,2.5+(i%3)*.59,turn+angle);
   if(nomadGap(n,p)<.90||!h.travel(s,p)||!nomadLine(s,cap,p,h))continue;
   q=nomadCompanionOrder(s,j,n,cap,h,{kind:'rally',...p});break;
  }
  if(!q)row.next=s.time+2;
 }
 if(q){
  if(!nomadHearCompanion(s,j,n,cap,h,q)){
   if(s.time-q.issued>9){nomadCompanionStop(s,j,n,h);return false;}
   nomadWatch(s,j,n,post,h,dt,i,j.phase==='travel');
   return true;
  }
  nomadDuty(j,n,'rally');
  if(nomadGap(n,q)<.72)nomadCompanionStop(s,j,n,h,true);
  else if(nomadGap(n,cap)>8||s.time-q.issued>14||!h.travel(s,q))nomadCompanionStop(s,j,n,h);
  else nomadWalk(s,n,q,dt,h);
  return true;
 }
 // Maintaining a formation or a lookout during the wait is not another order.
 nomadWatch(s,j,n,post,h,dt,i,j.phase==='travel');
 return true;
}
function nomadNpcForage(s,j,cart,cap,driver,crew,dt,h){
 if(crew.includes(cap))nomadDuty(j,cap,'directForage',cart.id);
 if(crew.includes(driver))nomadTendCart(s,j,driver,cart,h,dt,'forage');
 const workers=crew.filter(n=>n!==cap&&n!==driver),jars=j.foraging??={};
 const dispatch=s.time<j.forageUntil,cutoff=s.time>j.forageUntil+10;
 let away=false;
 for(const [i,n] of workers.entries()){
  if(h.fight(s,n,dt)){nomadDuty(j,n,'defend');away=true;continue;}
  const row=nomadCompanionRow(j,n);
  let q=row.active?.kind==='gather'?row.active:null;
  if(!q&&dispatch&&nomadCargo.some(k=>(n.pack?.[k]??0)>0)&&nomadLoad(s,j,n,cart,dt,h)){
   nomadDuty(j,n,'deliver',cart.id);
   if(nomadGap(n,cart)>1.37)away=true;
   continue;
  }
  if(!q&&row.next<=s.time&&dispatch){
   const debt=nomadSupplyDemand(s,j,{},cart,null,h.cost,null,true,n.id);
   const need=Object.keys(debt).filter(k=>debt[k]>0&&h.cargoRoom(s,cart,k)>=1)
    .sort((a,b)=>debt[b]-debt[a]||a.localeCompare(b));
   const reserved=nomadReservedNodes(s,j);
   const node=need.length?h.forage(s,n,cap,need,reserved):null;
   if(node){
    const qty=Math.min(6,debt[node.item],node.amount??1,Math.floor(h.cargoRoom(s,cart,node.item)));
    if(qty>=1){
     q=nomadCompanionOrder(s,j,n,cap,h,{kind:'gather',item:node.item,qty,collected:0,delivered:0,
      stage:'collect',node,target:node.id,delivery:'cart',byHand:node.byHand===true,needAt:s.time+1});
     if(q.stage==='collect')jars[n.id]=node;
    }
   }
   if(!q&&need.length)row.next=s.time+2;
  }
  if(!q){
   if(!dispatch&&nomadCargo.some(k=>(n.pack?.[k]??0)>0)&&nomadLoad(s,j,n,cart,dt,h)){
    nomadDuty(j,n,'deliver',cart.id);
    if(nomadGap(n,cart)>1.37)away=true;
   }else nomadCompanionPosition(s,j,n,cap,h,dt,i,cart);
   continue;
  }
  away=true;
  nomadDuty(j,n,q.stage==='deliver'?'deliver':'gather',q.stage==='deliver'?cart.id:q.node?.id);
  if(!nomadHearCompanion(s,j,n,cap,h,q)){
   if(cutoff||s.time-q.issued>9){delete jars[n.id];nomadCompanionStop(s,j,n,h);}
   else if(nomadGap(n,cap)>3.3)nomadRally(s,j,n,cap,dt,h,i,1.05);
   continue;
  }
  if(q.stage==='collect'){
   if(s.time>=q.needAt){
    const need=nomadSupplyDemand(s,j,{},cart,null,h.cost,null,false)[q.item]??0;
    q.needAt=s.time+1.1;
    if(need<=0){delete jars[n.id];nomadCompanionStop(s,j,n,h);continue;}
    if(need<q.qty)q.qty=need;
   }
   if((n.pack?.[q.item]??0)<q.qty&&!cutoff&&h.gatherAmount(s,q.node)>0){
    h.gather(s,n,q.node,dt);q.collected=Math.min(q.qty,n.pack?.[q.item]??0);
    if(q.collected<q.qty)continue;
   }
   if(q.collected<q.qty&&!cutoff){
    const used=nomadReservedNodes(s,j);used.add(q.node.id);
    const more=h.forage(s,n,cap,[q.item],used);
    if(more){q.node=more;jars[n.id]=more;continue;}
   }
   delete jars[n.id];
   if(!q.collected){nomadCompanionStop(s,j,n,h);continue;}
   // If an earlier harvest failed or the departure window elapsed,
   // deliver what was actually gathered, not phantom replacements.
   q.stage='deliver';
  }
  if(nomadGap(n,cart)>1.36){h.cargo(s,n,q.item,null,s.defensiveHandsVersion===1?{[q.item]:Math.min(n.pack[q.item]??0,q.qty-q.delivered)}:null);nomadWalk(s,n,cart,dt,h);continue;}
  q.delivered+=h.load(s,n.pack,cart.cargo,q.item,Math.max(0,q.qty-q.delivered));
  h.cargo(s,n,null);h.pose(s,n,'drop',.28,cart,q.item);
  nomadCompanionStop(s,j,n,h,q.delivered>=q.qty);
 }
 if(!dispatch&&(!away||cutoff)){
  j.foraging={};j.lastForage=s.time;nomadChange(s,j,'travel',h);
 }
}
function nomadForage(s,j,cart,cap,driver,crew,dt,h){
 if(s.nomadCompanionOrdersVersion===1)return nomadNpcForage(s,j,cart,cap,driver,crew,dt,h);
 const working=crew.filter(n=>n!==cap&&n!==driver),dispatch=s.time<(j.forageUntil??0);
 const targets=j.foraging??={};
 if(dispatch&&(j.forageSurvey??0)<=s.time){
  j.forageSurvey=s.time+1.5;
  const used=new Set([...nomadReservedNodes(s,j),...Object.values(targets).map(q=>q.id)]);
  const costs=h.cost(s,'tent'), needed=['wood','fiber','food','water'].sort((a,b)=>
   ((a==='food'?foodAmount(cart.cargo):cart.cargo[a]??0)/(costs[a]??10))-((b==='food'?foodAmount(cart.cargo):cart.cargo[b]??0)/(costs[b]??10)));
  for(const [i,n] of working.entries()){
   if(targets[n.id]||nomadCargo.some(k=>(n.pack?.[k]??0)>1))continue;
   const pick=needed.slice(i%needed.length).concat(needed.slice(0,i%needed.length));
   const q=h.forage(s,n,cap,pick,used);if(q){targets[n.id]=q;used.add(q.id);}
  }
  // Expose a real unassigned node to the captain's order code.
  const reserve=h.forage(s,cap,cap,needed,used);
  if(reserve)targets.hero=reserve;else delete targets.hero;
 }
 let away=false;
 for(const n of working){
  if(h.fight(s,n,dt))continue;
  const q=dispatch&&targets[n.id],held=nomadCargo.reduce((v,k)=>v+(n.pack?.[k]??0),0);
  if(held>=2||!q&&held){
   if(nomadLoad(s,j,n,cart,dt,h)&&nomadGap(n,cart)>1.4)away=true;
   if(held>=2)delete targets[n.id];
   continue;
  }
  if(!q){if(nomadGap(n,cap)>4){nomadRally(s,j,n,cap,dt,h,working.indexOf(n));away=true;}continue;}
  if(nomadReservedNodes(s,j).has(q.id)){delete targets[n.id];continue;}
  const result=h.gather(s,n,q,dt);
  if(result===false)delete targets[n.id];
 }
 if(!dispatch&&(!away||s.time>(j.forageUntil??0)+5)){
  j.foraging={};j.lastForage=s.time;nomadChange(s,j,'travel',h);
 }
}
const NOMAD_TENT_RINGS=[3.7,5.9,8.3,11,14],NOMAD_TENT_CANDIDATES=NOMAD_TENT_RINGS.length*nomadTurns.length;
const NOMAD_TENT_LOT_BUDGET=6,NOMAD_TENT_LOT_STEP=.042;
function nomadTentCandidate(s,h,i,cap,cart,r,angles,keep){
 const a=angles+nomadTurns[i%nomadTurns.length],distance=NOMAD_TENT_RINGS[Math.floor(i/nomadTurns.length)];
 const at=nomadOffset(cap,distance,a);
 if(nomadGap(at,cart)<r+1.75||!nomadDistinct(keep,at,r*2.18+.46)||!h.lot(s,at,r))return null;
 const nodes=h.nodes(s,at,r*1.09+.50);
 return {...at,angle:a+Math.PI,radius:r,keys:nodes.map(q=>q.id),rank:nodes.reduce((n,q)=>n+(q.kind==='tree'?2:1),0)*100+distance};
}
function nomadLots(s,j,cap,cart,slots,h,keep=[]){
 const r=h.radius(s,'tent'),angles=h.roll(s,j.seed,j.nights+20)*Math.PI*2;
 let all=[],survey=null;
 if(s.nomadCompanionOrdersVersion===1&&s.captainTentsVersion===1){
  // Walk the same ordered rings, with a saved cursor and a frozen
  // survey origin. A frame or reload can't restart the 60-lot scan.
  survey=j.tentSurvey??={cursor:0,next:s.time,r,angles,cap:{x:cap.x,y:cap.y},cart:{x:cart.x,y:cart.y},
   revision:s.mapRevision??0,serial:s.serial??0,options:[]};
  if(s.time+1e-7<survey.next)return null;
  const stop=Math.min(NOMAD_TENT_CANDIDATES,survey.cursor+NOMAD_TENT_LOT_BUDGET);
  while(survey.cursor<stop){
   const at=nomadTentCandidate(s,h,survey.cursor++,survey.cap,survey.cart,survey.r,survey.angles,keep);
   if(at)survey.options.push(at);
  }
  if(stop<NOMAD_TENT_CANDIDATES){survey.next=s.time+NOMAD_TENT_LOT_STEP;return null;}
  all=survey.options.filter(q=>nomadDistinct(keep,q,r*2.18+.46));delete j.tentSurvey;
 }else for(let i=0;i<NOMAD_TENT_CANDIDATES;i++){
  const at=nomadTentCandidate(s,h,i,cap,cart,r,angles,keep);
  if(at)all.push(at);
 }
 const lots=[];
 all.sort((a,b)=>a.rank-b.rank);
 const spacing=r*2.18+.46;
 if(s.captainTentsVersion!==1){
  for(const q of all)if(nomadDistinct(lots,q,spacing)){lots.push(q);if(lots.length>=slots.length)break;}
  return lots.map((q,i)=>({...q,ids:slots[i],job:h.stake(s,j,q,'tent').id}));
 }
 const number=slots.filter(ids=>ids.every(guestSlot)).length;
 const players=keep.filter(q=>q.playerOnly&&!q.packed);
 const rankCluster=spots=>spots.reduce((total,q)=>total+q.rank,0);
 // Favor connected layouts before individual "best" clearings. In tight
 // terrain this checks alternate anchors instead of scattering pairs.
 if(number){
  let best=null;
  for(const anchor of players.length?[null]:all){
   const group=anchor?[anchor]:[];
   while(group.length<number){
    const options=all.filter(q=>nomadDistinct([...keep,...group],q,spacing));
    const joined=[...players,...group];
    const gap=q=>Math.min(...joined.map(at=>nomadGap(q,at)));
    const v=options.filter(q=>gap(q)<=Math.max(5.2,spacing*1.55))
     .sort((a,b)=>a.rank*.022+gap(a)-b.rank*.022-gap(b))[0];
    if(!v)break;
    group.push(v);
   }
   if(!best||group.length>best.length||group.length===best.length&&rankCluster(group)<rankCluster(best))best=group;
  }
  if(best)lots.push(...best.map(q=>({...q,playerOnly:true})));
 }
 const crew=slots.filter(ids=>!ids.every(guestSlot));
 for(const spot of all){
  if(lots.length-lots.filter(q=>q.playerOnly).length>=crew.length)break;
  if(nomadDistinct([...keep,...lots],spot,spacing))lots.push(spot);
 }
 let traveler=0,npc=0;
 const visitor=slots.filter(ids=>ids.every(guestSlot));
 const changed=survey&&(survey.revision!==(s.mapRevision??0)||survey.serial!==(s.serial??0)||survey.r!==r||
  nomadGap(survey.cart,cart)>1e-6);
 const legal=q=>!changed||nomadGap(q,cart)>=r+1.75&&h.lot(s,q,r);
 // If space changed under a pending cluster, retry its player sites
 // together; never leave a broken or scattered player grouping.
 const playerLegal=!changed||lots.filter(q=>q.playerOnly).every(legal);
 return lots.filter(q=>q.playerOnly?playerLegal:legal(q)).map(q=>({...q,playerOnly:q.playerOnly===true,
  ids:q.playerOnly?visitor[traveler++]:crew[npc++],job:h.stake(s,j,q,'tent').id}));

}
// Old saves can have mixed groups; convert their existing shelters in
// place and rehouse displaced NPCs without duplicating cart materials.
export function reconcileNomadTents(s,j,h){
 if(!['camp','rest'].includes(j.phase)||s.captainTentsVersion!==1)return false;
 const heroIds=travelTentSlots(s,j),crew=j.members.filter(id=>nomadLive(s.people[id]));
 const valid=new Set([...heroIds,...crew]);
 const assigned=new Set();
 let changed=false;
 const update=lot=>{
  const room=s.buildings[lot.room];
  if(room)h.fitTent(s,j,room,lot);
  changed=true;
 };
 for(const lot of j.campSites??[]){
  const was=lot.ids,group=was.map(id=>id==='hero'&&j.heroes?'hero:'+j.heroRole:id).filter(id=>valid.has(id)&&!assigned.has(id));
  const playerOnly=lot.playerOnly===true||group.some(guestSlot);
  lot.ids=group.filter(id=>guestSlot(id)===playerOnly);
  for(const id of lot.ids)assigned.add(id);
  for(const id of was){
   if(lot.ids.includes(id)||guestSlot(id))continue;
   const npc=s.people[id];
   if(npc?.home===lot.room){npc.home=null;npc.bed=false;}
  }
  if(lot.playerOnly!==playerOnly||lot.ids.length!==was.length||lot.ids.some((id,i)=>id!==was[i])){
   lot.playerOnly=playerOnly;update(lot);
  }
 }
 for(const id of [...heroIds,...crew]){
  if(assigned.has(id))continue;
  const visitor=guestSlot(id);
  const lot=(j.campSites??[]).find(q=>!q.packed&&q.playerOnly===visitor&&q.ids.length<2&&
   (visitor||!q.ids.includes(j.captain))&&id!==j.captain);
  if(!lot)continue;
  lot.ids.push(id);assigned.add(id);
  if(!visitor&&lot.room)s.people[id].home=lot.room;
  update(lot);
 }
 const people=crew.filter(id=>!assigned.has(id)&&id!==j.captain),players=heroIds.filter(id=>!assigned.has(id));
 j.pendingTents=[...(crew.includes(j.captain)&&!assigned.has(j.captain)?[[j.captain]]:[]),...pairNomads(people),...pairNomads(players)];
 if(!j.pendingTents.length)delete j.tentSurvey;
 if(j.pendingTents.length&&s.time>=(j.campRetry??0)){
  const cart=s.bodyCarts[j.cart],cap=s.people[j.captain];
  if(cart&&nomadLive(cap)){
   const add=nomadLots(s,j,cap,cart,j.pendingTents,h,j.campSites);
   if(add===null){j.campRetry=j.tentSurvey.next;}
   else if(add.length){
    if(j.phase==='rest')nomadChange(s,j,'camp',h);
    j.campSites.push(...add);
    const fresh=new Set(add.flatMap(q=>q.ids));
    j.pendingTents=j.pendingTents.map(ids=>ids.filter(id=>!fresh.has(id))).filter(ids=>ids.length);
    changed=true;
   }
   if(add!==null)j.campRetry=s.time+5;
  }
 }
 j.sleepSlots=[...j.campSites.map(q=>q.ids),...j.pendingTents];
 return changed;
}
function nomadFinishCamp(s,j,lot,cart,lead,dt,h,heroes,recovering,assistants=[]){
 const job=s.construction?.[lot.job];
 if(lot.room||!job)return;
 const ordered=s.nomadCompanionOrdersVersion===1,cap=s.people[j.captain];
 const tell=(kind,target=null)=>{
  if(!ordered||!lead||!cap)return;
  nomadDuty(j,lead,kind,target??job.id);
  if(lead!==cap){
   const q=nomadCompanionOrder(s,j,lead,cap,h,{kind,site:job.type,target:target??job.id,x:job.x,y:job.y});
   nomadHearCompanion(s,j,lead,cap,h,q);
  }
 };
 const hauler=job.haul&&s.people[job.haul.courier];
 if(job.haul&&!nomadLive(hauler)){for(const key of Object.keys(job.haul.bag))h.load(s,job.haul.bag,cart.cargo,key,job.haul.bag[key]);delete job.haul;}
 if(job.haul){
  if(recovering?.has(hauler)||hauler.defensiveHandsCargo===job.id)return;
  if(ordered)nomadDuty(j,hauler,'haul',job.id);
  if(nomadGap(hauler,job)>job.radius+.60){h.walk(s,hauler,job,dt,2.8);return;}
  for(const [key,amount] of Object.entries(job.haul.bag)){
   h.move(job.haul.bag,job.materials,key,Math.min(amount,Math.max(0,(job.required[key]??0)-(job.materials[key]??0))));
   if(job.haul.bag[key])h.load(s,job.haul.bag,cart.cargo,key,job.haul.bag[key]);
  }
  // Someone may have filled part of the gap while the courier was walking.
  // Return or put down the surplus instead of consuming it with the building.
  if(nomadSum(job.haul.bag)&&!h.drop?.(s,hauler,job.haul.bag))return;
  h.cargo(s,hauler,null);h.pose(s,hauler,'drop',.28,job);delete job.haul;
 }
 // Delivery and clearance are independent; only the labor branch requires
 // a clear lot and the full amount physically in this site's material bank.
 const work=nomadReservedNodes(s,j);
 const clear=h.clearance?.(s,job)??h.nodes(s,job,job.radius*1.09+.50);
 lot.keys=clear.map(q=>q.id);
 if(clear.length){
  const available=clear.filter(q=>(!h.clearance||q.key)&&(h.canClear?.(s,job,q)??true)&&!work.has(q.id)&&!(q.grassSlot==null&&work.has(q.key)));
  const clearTarget=available[0],blocker=clearTarget??clear[0];
  job.state=h.clearanceState?.(blocker)??'Clearing the campsite';
  if(j.colony&&j.phase==='hamlet'&&available.length){
   const hands=[...(lead?[lead]:[]),...assistants];
   for(const n of hands)nomadDuty(j,n,'clear',job.id);
   h.colonyClear(s,j,hands,available,dt);
  }else if(clearTarget){
   tell('clear',job.id);
   if(lead&&!h.fight(s,lead,dt)){const ok=h.gather(s,lead,clearTarget,dt,true);if(ok===true)nomadCredit(j,lead);}
  }else if(ordered&&lead){
   if(j.companionOrders?.[lead.id]?.active?.kind==='build')nomadCompanionStop(s,j,lead,h,false);
   nomadWatch(s,j,lead,job,h,dt,0);
  }
  return;
 }
 if(nomadStock(job.materials,job.required)){
  job.state='Hauling camp materials from the cart';tell('haul');
  if(!lead)return;
  if(s.captainTentsVersion===1&&job.type==='tent'){
   const need=Object.keys(job.required).filter(k=>(job.materials[k]??0)+(cart.cargo[k]??0)<job.required[k]);
   if(need.length){
    job.state='Gathering supplies for this tent';
    if(ordered)nomadDuty(j,lead,'gather',lot.supply?.id??job.id);
    const gather=lot.supply;
    const onboard=need.some(k=>(lead.pack?.[k]??0)>0);
    if(onboard){nomadLoad(s,j,lead,cart,dt,h);delete lot.supply;return;}
    if(gather&&!need.includes(gather.item))delete lot.supply;
    if(!lot.supply&&s.time>=(lot.supplyAt??0)){
     lot.supplyAt=s.time+1.5;
     const taken=new Set([...work,...j.campSites.filter(q=>q!==lot).map(q=>q.supply?.id).filter(Boolean)]);
     lot.supply=h.forage(s,lead,cart,need,taken);
    }
    if(lot.supply&&h.gather(s,lead,lot.supply,dt)===false)delete lot.supply;
    return;
   }
  }
  if(nomadGap(lead,cart)>1.36){nomadWalk(s,lead,cart,dt,h);return;}
  const bag={};
  for(const [k,n] of Object.entries(job.required))h.move(cart.cargo,bag,k,Math.max(0,n-(job.materials[k]??0)));
  if(nomadSum(bag)){
   job.haul={courier:lead.id,bag};h.cargo(s,lead,bag,job.id);h.pose(s,lead,'pickup',.3,cart);
  }else job.state='More supplies needed';
  return;
 }
 if(h.waterPause?.(s,job))return;
 let ready=false,help=0;
 if(lead&&!h.fight(s,lead,dt)){
  tell('build');
  if(nomadGap(lead,job)>job.radius+.55)nomadWalk(s,lead,job,dt,h,2.9);
  else {h.work(s,lead,job);ready=true;}
 }
 const present=[];
 for(const n of assistants){
  if(h.fight(s,n,dt)){nomadDuty(j,n,'defend');continue;}
  nomadDuty(j,n,'build',job.id);
  if(n!==cap){
   const q=nomadCompanionOrder(s,j,n,cap,h,{kind:'build',site:job.type,target:job.id,x:job.x,y:job.y});
   nomadHearCompanion(s,j,n,cap,h,q);
  }
  if(nomadGap(n,job)>job.radius+.55)nomadWalk(s,n,job,dt,h,2.8);
  else {h.work(s,n,job);help++;present.push(n);}
 }
 for(const hero of heroes)if(h.heroWorks(s,hero,job)){h.work(s,hero,job);help++;}
 job.state=job.type==='flag'?'Raising the claim banner':j.phase==='hamlet'?'Building the new hamlet':'Assembling the tent';
 if(ready||help)job.work=Math.min(job.labor,job.work+dt*h.option(s,'workSpeed')*(Number(ready)+Number(help)));
 if(job.work<job.labor)return;
 const room=h.tent(s,j,job,lot);
 if(!room)return;
 lot.room=room.id;delete s.construction[job.id];
 if(lead){
  nomadCredit(j,lead,lot);
  if(ordered&&j.companionOrders?.[lead.id]?.active?.kind==='build')nomadCompanionStop(s,j,lead,h,true);
 }
 for(const hand of assistants){
  if(present.includes(hand))nomadCredit(j,hand);
  if(j.companionOrders?.[hand.id]?.active?.target===job.id)nomadCompanionStop(s,j,hand,h,present.includes(hand));
 }
}
function nomadCooldown(s,j,cart,cap,driver,crew,heroes,dt,h,day,recovering){
 delete cart.nomadHitch;
 if(s.captainTentsVersion===1&&['camp','rest'].includes(j.phase)){
  const roster=[j.captain,...j.members.filter(id=>nomadLive(s.people[id])),...travelTentSlots(s,j)].join('|');
  if(j.tentRoster!==roster||j.pendingTents?.length&&s.time>=j.campRetry){
   if(j.tentRoster!==roster)j.campRetry=s.time;
   j.tentRoster=roster;
   reconcileNomadTents(s,j,h);
  }
 }
 if(j.phase==='camp'){
  let made=0;
  const lots=j.campSites,assigned=new Set(),plan=[];
  const ordered=s.nomadCompanionOrdersVersion===1;
  crew=crew.filter(n=>!recovering.has(n));
  const couriers=new Set(s.captainTentsVersion===1?lots.map(lot=>s.construction?.[lot.job]?.haul?.courier).filter(Boolean):[]);
  for(const lot of lots){
   if(lot.room){made++;continue;}
   const job=s.construction?.[lot.job];
   const runner=crew.find(n=>n.id===job?.haul?.courier&&!assigned.has(n.id))??
    (ordered?crew.find(n=>n.id===lot.runner&&!assigned.has(n.id)&&!couriers.has(n.id)):null)??
    crew.filter(n=>n!==driver&&!assigned.has(n.id)&&!couriers.has(n.id)).sort((a,b)=>Number(ordered&&a===cap)-Number(ordered&&b===cap)||nomadGap(a,lot)-nomadGap(b,lot))[0];
   if(runner){assigned.add(runner.id);if(ordered)lot.runner=runner.id;}
   if(ordered)plan.push({lot,job,runner,assistants:[]});
   else {nomadFinishCamp(s,j,lot,cart,runner,dt,h,heroes,recovering);if(lot.room)made++;}
  }
  if(ordered){
   // Give each ready site a second pair of hands only after reserving
   // its primary courier and every other site's lead. A helper never
   // draws from the cart; both contribute to the same real labor bank.
   const playerBuilds=new Set(heroes.map(p=>s.nomadOrders?.[p.role]?.active).filter(q=>q?.kind==='build').map(q=>q.target));
   for(const q of plan)if(q.runner&&q.job&&!playerBuilds.has(q.job.id)&&!q.job.haul&&!q.lot.keys?.length&&!nomadStock(q.job.materials,q.job.required)){
    const n=crew.filter(w=>w!==cap&&w!==driver&&!assigned.has(w.id)).sort((a,b)=>nomadGap(a,q.lot)-nomadGap(b,q.lot))[0];
    if(n){q.assistants.push(n);assigned.add(n.id);}
   }
   for(const q of plan){
    nomadFinishCamp(s,j,q.lot,cart,q.runner,dt,h,heroes,recovering,q.assistants);
    if(q.lot.room)made++;
   }
   for(const [i,n] of crew.entries()){
    if(assigned.has(n.id))continue;
    if(h.fight(s,n,dt)){nomadDuty(j,n,'defend');continue;}
    if(n===driver)nomadTendCart(s,j,n,cart,h,dt,'camp');
    else nomadWatch(s,j,n,cart,h,dt,i,false,n===cap?'directCamp':'watch');
   }
  }
  if(s.captainTentsVersion!==1&&!lots.length&&s.time>=j.campRetry){j.campRetry=s.time+6;j.campSites=nomadLots(s,j,cap,cart,j.sleepSlots,h);}
  if(made>=j.sleepSlots.length||s.captainTentsVersion!==1&&lots.length&&made===lots.length||s.time-j.since>55){
   nomadChange(s,j,'rest',h);
  }else if(day&&j.wasNight&&s.time>=j.nightGrace){
   nomadChange(s,j,'breakCamp',h);
  }
  return;
 }
 if(j.phase==='rest'){
  if(!day)j.wasNight=true;
  if(day&&j.wasNight&&s.time>=j.nightGrace){nomadChange(s,j,'breakCamp',h);return;}
  for(const n of crew){
   if(recovering.has(n))continue;
   const lot=j.campSites.find(o=>o.room&&o.ids.includes(n.id));
   const b=lot&&s.buildings[lot.room];
   if(b?.hp>0){if(s.nomadCompanionOrdersVersion===1)nomadDuty(j,n,'rest',b.id);h.bed(s,n,b,dt);continue;}
   if(s.nomadCompanionOrdersVersion===1)nomadWatch(s,j,n,cart,h,dt,crew.indexOf(n));
   else if(nomadGap(n,cart)>3.2)nomadWalk(s,n,cart,dt,h,2.6);
  }
  return;
 }
 const liveIds=new Set(crew.map(n=>n.id)),assigned=new Set();
 // Keep one runner per tent until its materials reach the cart. A tent
 // assigned only to the player must wait its turn rather than repeatedly
 // stealing the captain's path from a different tent.
 for(const lot of j.campSites){
  if(lot.packed||!liveIds.has(lot.packer)||assigned.has(lot.packer))delete lot.packer;
  else assigned.add(lot.packer);
 }
 for(const lot of j.campSites){
  if(lot.packed)continue;
  const job=s.construction?.[lot.job],room=s.buildings[lot.room],target=room??job;
  if(!target&&!lot.fold){lot.packed=true;continue;}
  const n=crew.find(v=>v.id===lot.packer)??crew.find(v=>lot.ids.includes(v.id)&&!assigned.has(v.id))??crew.find(v=>!assigned.has(v.id));
  if(!n)continue;lot.packer=n.id;assigned.add(n.id);
  if(recovering.has(n))continue;
  if(s.nomadCompanionOrdersVersion===1)nomadDuty(j,n,'packCamp',lot.room??lot.job);
  if(!lot.fold){
   if(nomadGap(n,target)>target.radius+.6){nomadWalk(s,n,h.entrance(target),dt,h);continue;}
   if(room)h.work(s,n,room); // Taking apart a built tent is not construction.
   lot.wait=(lot.wait??0)+dt;
   if(lot.wait<1.1)continue;
   lot.fold=room?h.untent(s,j,room,lot):{...job.materials};
   if(job?.haul)for(const key of Object.keys(job.haul.bag))h.move(job.haul.bag,lot.fold,key,job.haul.bag[key]);
   if(job)delete s.construction[job.id];
   h.cargo(s,n,lot.fold,s.defensiveHandsVersion===1?'defensive-folded-tent':null);
  }
  if(nomadGap(n,cart)>1.28){nomadWalk(s,n,cart,dt,h);continue;}
  for(const key of Object.keys(lot.fold))h.load(s,lot.fold,cart.cargo,key,lot.fold[key]);
  if(nomadSum(lot.fold))h.drop(s,cart,lot.fold);
  h.cargo(s,n,null);h.pose(s,n,'drop',.25,cart);nomadCredit(j,n);lot.packed=true;
 }
 if(s.nomadCompanionOrdersVersion===1)for(const [i,n] of crew.entries()){
  if(recovering.has(n)||assigned.has(n.id))continue;
  if(h.fight(s,n,dt)){nomadDuty(j,n,'defend');continue;}
  if(n===driver)nomadTendCart(s,j,n,cart,h,dt,'breakCamp');
  else nomadWatch(s,j,n,cart,h,dt,i);
 }
 // NPCs explicitly return the structures' materials to the physical cart.
 if(j.campSites.every(q=>q.packed)){
  j.campSites=[];j.sleepSlots=[];delete j.tentRoster;delete j.pendingTents;j.nights++;j.nextSurvey=s.time;j.lastForage=s.time;j.wasNight=false;
  nomadChange(s,j,'travel',h);
  if(nomadHasItinerary(s,j))j.itinerary.morningUntil=s.time+Math.min(12,realmDayLength(s)/96);
 }
}
function nomadBeginCamp(s,j,cap,cart,crew,heroes,h,day){
 const ids=crew.filter(n=>n!==cap).map(n=>n.id);
 j.wasNight=!day;j.campRetry=s.time+6;j.nightGrace=s.time+8;
 if(s.captainTentsVersion===1){
  j.campSites=[];j.campRetry=s.time;delete j.tentRoster;delete j.pendingTents;
  nomadChange(s,j,'camp',h);
  reconcileNomadTents(s,j,h);
 }else{
  for(const hero of heroes)ids.push(j.heroes?'hero:'+hero.role:'hero');
  j.sleepSlots=[[cap.id],...pairNomads(ids)];
  j.campSites=nomadLots(s,j,cap,cart,j.sleepSlots,h);
  nomadChange(s,j,'camp',h);
 }
}
function nomadFound(s,j,cap,cart,crew,heroes,dt,h,recovering){
 const job=j.foundJob&&s.construction?.[j.foundJob];
 if(!job){
  const legal=j.colony?h.colonyCanClaim(s,j,j.site):h.claimable(s,j.site);
  if(!legal){j.site=null;j.turn++;nomadChange(s,j,j.colony?'lost':'travel',h);return;}
  const site={...j.site,radius:h.radius(s,'flag'),angle:j.heading??0};
  const made=h.stake(s,j,site,'flag');j.foundJob=made.id;j.campSites=[{...site,job:made.id,keys:[]}];
  return;
 }
 // Founding uses the same clearing and labor as the rest of camp work.
 // The supply step is skipped when the claim flag has no material bill.
 const lot=j.campSites[0];
 const courier=crew.find(n=>n.id===job.haul?.courier)??(s.nomadCompanionOrdersVersion===1?
  crew.find(n=>n.id===lot.runner)??crew.filter(n=>n!==cap&&n.id!==j.hauler).sort((a,b)=>nomadGap(a,job)-nomadGap(b,job))[0]:null)??cap;
 if(s.nomadCompanionOrdersVersion===1)lot.runner=courier.id;
 const ordered=s.nomadCompanionOrdersVersion===1;
 const playerBuild=ordered&&heroes.some(p=>s.nomadOrders?.[p.role]?.active?.kind==='build'&&s.nomadOrders[p.role].active.target===job.id);
 const crewHands=ordered&&!playerBuild&&!recovering.has(courier)&&!job.haul&&!lot.keys?.length&&!nomadStock(job.materials,job.required)?
  crew.filter(n=>n!==cap&&n!==courier&&n.id!==j.hauler&&!recovering.has(n)).sort((a,b)=>nomadGap(a,job)-nomadGap(b,job)).slice(0,1):[];
 nomadFinishCamp(s,j,lot,cart,recovering.has(courier)?null:courier,dt,h,heroes,recovering,crewHands);
 if(ordered)for(const [i,n] of crew.entries()){
  if(!nomadLive(n)||n===courier||crewHands.includes(n)||recovering.has(n))continue;
  if(h.fight(s,n,dt)){nomadDuty(j,n,'defend');continue;}
  if(n.id===j.hauler)nomadTendCart(s,j,n,cart,h,dt,'found');
  else nomadWatch(s,j,n,job,h,dt,i);
 }
 const banner=lot.room&&s.buildings[lot.room];
 if(!banner){
  if(s.time-j.since>75){
   for(const k of Object.keys(job.materials))h.move(job.materials,cart.cargo,k,job.materials[k]);
   if(job.haul)for(const k of Object.keys(job.haul.bag))h.move(job.haul.bag,cart.cargo,k,job.haul.bag[k]);
   delete s.construction[job.id];j.site=null;j.foundJob=null;j.campSites=[];j.turn++;nomadChange(s,j,j.colony?'lost':'travel',h);
  }
  return;
 }
 j.flag=banner.id;j.campSites=[];delete cart.nomadHitch;
 nomadChange(s,j,j.colony?'hamlet':'settled',h);
}
function nomadColonyHamlet(s,j,cap,cart,crew,dt,h,recovering){
 const index=j.hamletIndex??0,plan=s.director?.events?.[j.colony]?.colony?.plots??[];
 delete cart.nomadHitch;
 if(index>=plan.length){
  if(h.colonyFinalize(s,j,cap,cart,crew,dt,recovering))nomadChange(s,j,'settled',h);
  return;
 }
 let lot=j.campSites[0];
 if(!lot){
  if((j.hamletRetry??0)>s.time)return;
  j.hamletRetry=s.time+4;
  const point=h.colonyBuildLot(s,j,index);
  if(!point)return;
  const made=h.stake(s,j,point,point.type);
  j.campSites=[{...point,job:made.id,keys:[]}];lot=j.campSites[0];
 }
 const job=s.construction?.[lot.job];
 if(!job){
  // Only a real finished lot earns a milestone.
  j.campSites=[];return;
 }
 const workers=crew.filter(n=>!recovering.has(n)),hauler=workers.find(n=>n.id===job.haul?.courier);
 const lead=hauler??workers.find(n=>n.id===lot.runner)??workers[(index+1)%workers.length];
 if(lead)lot.runner=lead.id;
 const spare=workers.filter(n=>n!==lead);
 const helpers=spare.slice(0,2);
 nomadFinishCamp(s,j,lot,cart,lead,dt,h,[],recovering,helpers);
 if(lot.room){j.campSites=[];j.hamletIndex=index+1;}
 else if(s.time-(lot.stakedAt??=s.time)>75){
  // Try another position without resetting paid cargo or burying an
  // uncleareable object; all retry coordinates stay near this storefront.
  for(const bag of [job.materials,job.haul?.bag])for(const k of Object.keys(bag??{})){
   h.load(s,bag,cart.cargo,k,bag[k]);if(bag[k])h.drop(s,job,{[k]:bag[k]});
  }
  const courier=s.people[job.haul?.courier];if(courier)h.cargo(s,courier,null);
  (j.hamletAvoid??={})[index]={x:job.x,y:job.y};
  delete s.construction[job.id];j.campSites=[];j.hamletRetry=s.time+2;
 }
 for(const [i,n] of spare.slice(2).entries())if(!h.fight(s,n,dt))nomadWatch(s,j,n,job,h,dt,i);
}
// Player-origin companies use civil hours, not the visual sunrise/sunset.
// Founding expeditions keep their authored destination and original routine.
const nomadHasItinerary=(s,j)=>s.nomadItineraryVersion===1&&!j.colony;
function nomadItineraryClock(s,clock){
 const d=realmCalendarDate(s,clock),minute=d.hour*60+d.minute,ordinal=(d.year-1)*365+d.yearDay;
 return {minute,ordinal,evening:minute>=1260&&minute<1380,night:minute>=1380||minute<360,
  campDay:minute<360?ordinal-1:ordinal};
}
function nomadItineraryState(s,j,cap,h,slot){
 if(j.itinerary?.version===1)return j.itinerary;
 // Existing companies keep the direction of their last survey rather than
 // restarting behind their own tracks. Old fixed targets are revalidated.
 const q=j.site;
 const angle=q&&nomadGap(cap,q)>2?Math.atan2(q.y-cap.y,q.x-cap.x):
  Number.isFinite(j.heading)?j.heading:h.roll(s,j.seed,27)*Math.PI*2;
 const x=Math.cos(angle),y=Math.sin(angle);
 delete j.rejoin;delete j.priorGoal;
 return j.itinerary={version:1,x,y,origin:{x:cap.x,y:cap.y},front:0,nextSurvey:s.time,
  side:h.roll(s,j.seed,73)<.5?-1:1,...(['camp','rest','breakCamp'].includes(j.phase)?{campedDay:slot.campDay}:{})};
}
const nomadProjection=(it,q)=>(q.x-it.origin.x)*it.x+(q.y-it.origin.y)*it.y;
function nomadWagonLine(s,a,b,h){
 const n=Math.max(1,Math.ceil(nomadGap(a,b)/1.65));
 let prev=a;
 for(let i=1;i<=n;i++){
  const t=i/n,q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  if(!h.travel(s,q,true)||!h.grade(s,prev,q))return false;
  prev=q;
 }
 return true;
}
function nomadFindForwardSite(s,j,it,cap,h){
 const towns=h.places(s,cap),bearing=Math.atan2(it.y,it.x),from=j.start??it.origin;
 // Look for a nearby legal clearing first. Do not repeatedly query distant
 // terrain for every NPC/frame: this runs only on the captain's survey clock.
 for(const gap of [9,17,27,40,55]){
  let best=null,score=-Infinity;
  for(const a of [0,-.26,.26,-.59,.59,-.99,.99]){
   const q=nomadOffset(cap,gap,bearing+a);
   if(nomadGap(from,q)<22||nomadProjection(it,q)<it.front+3||towns.some(t=>nomadGap(t,q)<34)||
      !h.travel(s,q,true)||!h.claimable(s,q))continue;
   const direct=nomadWagonLine(s,cap,q,h);
   const value=(direct?20:0)-Math.abs(a)*8-h.nodes(s,q,1.8).length*2;
   if(value>score){score=value;best=q;}
  }
  if(best)return best;
 }
 return null;
}
function nomadNextLeg(s,j,it,cap,h){
 const bearing=Math.atan2(it.y,it.x),target=j.site;
 const d=target?nomadGap(cap,target):24;
 const ahead=target&&nomadProjection(it,target)>nomadProjection(it,cap)+1?
  Math.atan2(target.y-cap.y,target.x-cap.x):bearing;
 if(!it.stall&&target&&d<=26&&nomadWagonLine(s,cap,target,h))return target;
 if(!it.stall&&!(it.skirtUntil>nomadProjection(it,cap))){
  const q=nomadOffset(cap,Math.min(21,d),ahead);
  if(nomadWagonLine(s,cap,q,h))return q;
 }
 // Prefer a broad traversable arc with room for the cart, rather than
 // ordering a new destination at a random angle when a ridge blocks it.
 let best=null,bestScore=-Infinity,bestSide=0;
 for(const sign of [it.side,-it.side]){
  for(const angle of [.49,.9,1.24,1.48]){
   for(const length of [24,13,6]){
    const q=nomadOffset(cap,length,bearing+sign*angle);
    if(nomadProjection(it,q)<it.front-2||!nomadWagonLine(s,cap,q,h))continue;
    const clear=nomadWagonLine(s,q,nomadOffset(q,9,bearing),h);
    const width=nomadWagonLine(s,q,nomadOffset(q,3,bearing-sign*Math.PI/2),h);
    const score=(clear?22:0)+(width?7:0)+length*.32+Math.cos(angle)*5+
      (sign===it.side?(it.skirtUntil>nomadProjection(it,cap)?12:3):0);
    if(score>bestScore){best=q;bestScore=score;bestSide=sign;}
    break;
   }
  }
 }
 if(best){
  it.side=bestSide;
  if(!(it.skirtUntil>nomadProjection(it,cap)))it.skirtUntil=nomadProjection(it,cap)+20;
 }
 return best;
}
function nomadHoldItinerary(s,j,cart,cap,driver,crew,dt,h,recovering){
 delete cart.nomadHitch;
 for(const [i,n] of crew.entries()){
  if(recovering.has(n))continue;
  if(n===driver)nomadTendCart(s,j,n,cart,h,dt,'rest');
  else if(n===cap){if(nomadGap(n,cart)>2.6)nomadWalk(s,n,cart,dt,h,2.3,true);}
  else nomadWatch(s,j,n,cart,h,dt,i);
 }
}
function nomadAdvanceItinerary(s,j,it,slot,cart,cap,driver,crew,heroes,dt,h,recovering){
 if(j.phase==='forage'&&!slot.evening){
  j.foraging={};delete j.forageUntil;
  nomadChange(s,j,'travel',h);
 }
 const together=nomadGap(cap,cart)<5;
 if(slot.night&&it.campedDay!==slot.campDay&&together&&h.travel(s,cap)&&h.travel(s,cart,true)&&
    !crew.some(n=>h.threat(s,n))){
  it.campedDay=slot.campDay;delete it.progress;
  nomadBeginCamp(s,j,cap,cart,crew,heroes,h,false);return;
 }
 if((it.regroupUntil??0)>s.time||(it.morningUntil??0)>s.time){
  delete it.progress;nomadHoldItinerary(s,j,cart,cap,driver,crew,dt,h,recovering);return;
 }
 if(slot.evening&&together&&it.campedDay!==slot.campDay){
  if(j.phase!=='forage'||it.forageDay!==slot.ordinal){
   it.forageDay=slot.ordinal;j.forageUntil=s.time+(1380-slot.minute)*realmDayLength(s)/1440;
   j.forageSurvey=s.time;nomadChange(s,j,'forage',h);delete it.progress;
  }
  nomadForage(s,j,cart,cap,driver,crew.filter(n=>!recovering.has(n)),dt,h);return;
 }
 it.front=Math.max(it.front,nomadProjection(it,cap));
 if(j.site&&nomadGap(cap,j.site)<2.3&&nomadGap(cart,j.site)<5.5){
  if(nomadGap(j.start??it.origin,j.site)>=22&&h.claimable(s,j.site)){
   nomadChange(s,j,'found',h);return;
  }
  j.site=null;it.nextSurvey=s.time;
 }
 if(s.time>=it.nextSurvey){
  if(j.site&&(nomadProjection(it,j.site)<it.front-4||!h.claimable(s,j.site)))j.site=null;
  if(!j.site)j.site=nomadFindForwardSite(s,j,it,cap,h);
  it.nextSurvey=s.time+10;
 }
 if(it.leg&&nomadGap(cap,it.leg)<1.6){delete it.leg;it.stall=0;}
 if((it.progress?.at??0)<=s.time){
  const prev=it.progress;
  if(it.leg&&prev&&nomadGap(cap,prev)<1.1)it.stall=(it.stall??0)+1;
  else it.stall=0;
  if(it.stall>=2){
   delete it.leg;
   if(it.stall===3){it.side=-it.side;delete it.skirtUntil;}
   if(it.stall>=4){j.site=null;it.nextSurvey=s.time;}
  }
  it.progress={x:cap.x,y:cap.y,at:s.time+5};
 }
 if(!it.leg&&s.time>=(it.legAt??0)){
  it.leg=nomadNextLeg(s,j,it,cap,h);it.legAt=s.time+1.2;
 }
 const leg=it.leg,cartGap=nomadGap(cap,cart);
 if(leg)j.heading=Math.atan2(leg.y-cap.y,leg.x-cap.x);
 // The captain never outruns the cart. For a delayed NPC, slow the head
 // of the column without letting a single stuck/injured body freeze it.
 const straggler=crew.some(n=>n!==cap&&n!==driver&&!recovering.has(n)&&nomadGap(n,cart)>9);
 if(!recovering.has(cap)&&!h.fight(s,cap,dt)){
  if(cartGap>5.8)nomadWalk(s,cap,cart,dt,h,2.2,true);
  else if(leg&&cartGap<4.7)nomadWalk(s,cap,leg,dt,h,straggler?1.65:2.2,true);
 }
 if(!recovering.has(driver))nomadDriverStep(s,j,cart,driver,cap,dt,h);
 for(const [i,n] of crew.entries()){
  if(n===cap||n===driver||recovering.has(n))continue;
  if(h.fight(s,n,dt)){if(s.nomadCompanionOrdersVersion===1)nomadDuty(j,n,'defend');continue;}
  if(s.nomadCompanionOrdersVersion===1)nomadWatch(s,j,n,cap,h,dt,i,true);
  else nomadRally(s,j,n,cap,dt,h,i,1.05);
 }
}
export function advanceNomadJourneys(s,dt,h){
 for(const j of Object.values(s.nomadJourneys??{})){
  if(j.phase==='settled'||j.phase==='lost')continue;
  const heroes=nomadTribeHeroes(s,j).filter(p=>nomadLive(p)&&!p.offline);
  const cap=s.people[j.captain],cart=s.bodyCarts?.[j.cart],crew=j.members.map(id=>s.people[id]).filter(nomadLive);
  if(!nomadLive(cap)){
   const next=crew.find(n=>n.id!==j.hauler)??crew[0];
   if(next){j.captain=next.id;next.nomadRank='Captain';}
   else {if(cart)delete cart.nomadHitch;nomadChange(s,j,'lost',h);}
   continue;
  }
  if(!cart){nomadChange(s,j,'lost',h);continue;}
  let driver=crew.find(n=>n.id===j.hauler&&n!==cap);
  if(!driver){driver=crew.find(n=>n!==cap);j.hauler=driver?.id??null;delete cart.nomadHitch;}
  const clock=h.clock(s),modern=nomadHasItinerary(s,j),slot=modern?nomadItineraryClock(s,clock):null;
  const it=modern?nomadItineraryState(s,j,cap,h,slot):null,day=modern?!slot.night:h.day(s,clock);
  for(const [i,n] of crew.entries()){nomadNeeds(s,n,cart,h,dt);h.crewKit?.(s,j,n,i,dt);}
  const alarmed=!!j.civicDefense;
  if(h.defend?.(s,j,cart,cap,crew,dt)){
   for(const n of crew)h.interruptRescue?.(n);
   delete cart.nomadHitch;
   if(it){it.recoverBattle=true;delete it.progress;}
   if(s.nomadCompanionOrdersVersion===1){
    for(const n of crew)nomadDuty(j,n,'defend');
    // New journeys pause this clock once when combat clears, not twice.
    if(j.phase==='forage'&&!modern&&s.nomadLifecycleVersion!==1)j.forageUntil+=dt;
    for(const row of Object.values(j.companionOrders??{})){
     if(row.next>s.time)row.next+=dt;
     if(row.active){row.active.issued+=dt;if(row.active.needAt!=null)row.active.needAt+=dt;}
    }
   }
   continue;
  }
  if(it&&(it.recoverBattle||alarmed)){
   delete it.recoverBattle;it.regroupUntil=s.time+3;it.salvageHoldUntil=s.time+6;
  }
  // Defense owns the whole company only while the alarm is active. A
  // single suspicious or injured nomad shouldn't block the rest of camp.
  const investigating=new Set(),unloading=new Set(),looting=new Set(),recovering=new Set(crew.filter(n=>{
   if(h.rescue?.(s,n,dt))return true;
   if(h.recoverHands?.(s,n,dt))return true;
   if(h.looting?.(s,n)){looting.add(n);return true;}
   if(h.investigate?.(s,n,dt)){investigating.add(n);return true;}
   if(h.care?.(s,j,n,cart,cap,dt))return true;
   if(nomadResumeCartLoad(s,j,n,cart,dt,h,alarmed||j.phase!=='forage'||modern&&!slot.evening)){unloading.add(n);return true;}
   return false;
  }));
  if(s.nomadCompanionOrdersVersion===1){
   for(const n of recovering)
    nomadDuty(j,n,investigating.has(n)?'investigate':unloading.has(n)||looting.has(n)?'deliver':'recover',unloading.has(n)||looting.has(n)?cart.id:null);
   if(j.phase==='travel'){
    if(!recovering.has(cap))nomadDuty(j,cap,'leadTravel');
    if(driver&&!recovering.has(driver))nomadDuty(j,driver,'driveCart',cart.id);
   }
  }
  if(recovering.has(driver))delete cart.nomadHitch;
  if(looting.size&&j.phase==='travel'&&(!modern||it.salvageHoldUntil>s.time)){
   if(it)delete it.progress;
   if(driver&&!recovering.has(driver))nomadTendCart(s,j,driver,cart,h,dt,'forage');
   for(const [i,n] of crew.entries())if(n!==driver&&n!==cap&&!recovering.has(n))nomadWatch(s,j,n,cart,h,dt,i);
   continue;
  }
  if(['camp','rest','breakCamp'].includes(j.phase)){
   nomadCooldown(s,j,cart,cap,driver,crew,heroes,dt,h,day,recovering);continue;
  }
  if(j.phase==='hamlet'&&j.colony){nomadColonyHamlet(s,j,cap,cart,crew,dt,h,recovering);continue;}
  if(j.phase==='found'){delete cart.nomadHitch;nomadFound(s,j,cap,cart,crew,heroes,dt,h,recovering);continue;}
  if(modern){nomadAdvanceItinerary(s,j,it,slot,cart,cap,driver,crew,heroes,dt,h,recovering);continue;}
  if((!day||!h.day(s,clock+4))&&nomadGap(cap,cart)<5&&!crew.some(n=>h.threat(s,n))){
   nomadBeginCamp(s,j,cap,cart,crew,heroes,h,day);continue;
  }
  if(j.phase==='forage'){
   nomadForage(s,j,cart,cap,driver,crew.filter(n=>!recovering.has(n)),dt,h);continue;
  }
  if((j.nextSurvey??0)<=s.time&&!j.site){
   if(j.colony){nomadChange(s,j,'lost',h);continue;}
   j.nextSurvey=s.time+10;j.site=nomadChooseSite(s,j,cap,h);j.turn++;
  }
  if(!j.site){
   if(!recovering.has(driver))nomadDriverStep(s,j,cart,driver,cap,dt,h);
   if(s.nomadCompanionOrdersVersion===1)for(const [i,n] of crew.entries()){
    if(n===cap||n===driver||recovering.has(n))continue;
    if(h.fight(s,n,dt)){nomadDuty(j,n,'defend');continue;}
    nomadCompanionPosition(s,j,n,cap,h,dt,i,cart);
   }
   continue;
  }
  if(nomadGap(cap,j.site)<3&&nomadGap(cart,j.site)<6){
   if(j.colony||j.nights>=1&&nomadGap(j.start,j.site)>22){
    nomadChange(s,j,'found',h);continue;
   }
   // A sunny day may bring the caravan to an attractive clearing before
   // nightfall. Keep scouting farther out until their first actual camp.
   j.site=null;j.turn++;j.nextSurvey=s.time+.5;continue;
  }
  if(day&&s.time-j.lastForage>=15&&nomadGap(cart,cap)<4.9){
   j.forageUntil=s.time+Math.min(14,8+crew.length);j.forageSurvey=s.time;
   nomadChange(s,j,'forage',h);continue;
  }
  j.heading=Math.atan2(j.site.y-cap.y,j.site.x-cap.x);
  if(!recovering.has(cap)&&nomadGap(cap,cart)<4.7&&!h.fight(s,cap,dt))nomadWalk(s,cap,j.site,dt,h,2.2,true);
  if(!recovering.has(driver))nomadDriverStep(s,j,cart,driver,cap,dt,h);
  let i=0;
  for(const n of crew)if(n!==cap&&n!==driver&&!recovering.has(n)){
   if(h.fight(s,n,dt)){if(s.nomadCompanionOrdersVersion===1)nomadDuty(j,n,'defend');continue;}
   if(s.nomadCompanionOrdersVersion===1)nomadCompanionPosition(s,j,n,cap,h,dt,i++);
   else nomadRally(s,j,n,cap,dt,h,i++,1.05);
  }
  if((j.progressAt??0)<=s.time){
   j.progressAt=s.time+6;
   const d=nomadGap(cap,j.site);
   if(j.priorGoal===j.site&&Math.abs((j.priorRange??d)-d)<.85)j.stall=(j.stall??0)+1;else j.stall=0;
   j.priorGoal=j.site;j.priorRange=d;
   if(j.stall>=4){
    if(j.colony){nomadChange(s,j,'lost',h);continue;}
    j.site=null;j.turn++;j.stall=0;j.nextSurvey=s.time+.4;
    if(nomadGap(cap,cart)>4.1){const a=Math.atan2(cart.y-cap.y,cart.x-cap.x);j.rejoin=nomadOffset(cart,1.8,a+Math.PI);}
   }
  }
  if(j.rejoin){
   if(nomadGap(cap,cart)<2.7)delete j.rejoin;
   else if(!recovering.has(cap)&&h.travel(s,j.rejoin,true))nomadWalk(s,cap,j.rejoin,dt,h,2.6,true);
  }
 }
}
