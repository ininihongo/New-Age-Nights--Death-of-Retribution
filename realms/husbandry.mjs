import {foodAmount,firstFoodItem} from './food-items.mjs';
import {DAY} from './world.mjs';
// Persistent husbandry lives in the same realm and clock as citizens. No render
// callbacks, wall clock, or second supply ledger can award food or products.
export const LIVESTOCK = Object.freeze({
 chicken:Object.freeze({name:'Chicken',walk:1.15,r:.25,size:.53,food:1.1,water:1.0,mature:12,old:480,gestate:2.2,egg:.85,color:'#d5b174'}),
 sheep:Object.freeze({name:'Sheep',walk:1.45,r:.44,size:.85,food:2.7,water:2.0,mature:28,old:1000,gestate:6,wool:.50,color:'#e0d7bc'}),
 cattle:Object.freeze({name:'Cattle',walk:1.23,r:.62,size:1.2,food:4.0,water:3.4,mature:46,old:1800,gestate:10,milk:1.1,color:'#a57045',cold:1,hot:29}),
 goat:Object.freeze({name:'Goat',walk:1.48,r:.39,size:.80,food:2.35,water:1.8,mature:25,old:1050,gestate:5,milk:.72,wool:.32,color:'#988777',cold:0,hot:31}),
 pig:Object.freeze({name:'Pig',walk:1.22,r:.46,size:.90,food:3.25,water:2.7,mature:24,old:790,gestate:4,color:'#c48a82',cold:6,hot:25,litter:4}),
 horse:Object.freeze({name:'Horse',walk:1.68,r:.59,size:1.27,food:4.7,water:3.9,mature:54,old:1600,gestate:13,color:'#704c3c',cold:-3,hot:31})
});
const favorites=Object.freeze({chicken:'grain',sheep:'serviceberry',cattle:'grain',goat:'blackberry',pig:'salmonberry',horse:'grain'});
export const livestockFavorite=animal=>typeof animal==='string'&&Object.hasOwn(favorites,animal)?favorites[animal]:null;
const feeds=new Set(['driedFruit','grain','bread','blackberry','salmonberry','huckleberry','serviceberry']);
export const livestockFeedItem=item=>feeds.has(item);
// Internal food capacity remains a count. Each replenishment and withdrawal
// records the actual feed and old aggregate-only feed becomes grain once.
export function livestockTroughFeedBag(q){
 const items=q.feedItems??={};
 const missing=Math.max(0,(q.food??0)-foodAmount(items,livestockFeedItem));
 if(missing)items.grain=(items.grain??0)+missing;
 return items;
}
export function addLivestockTroughFeed(q,item,qty){
 if(!livestockFeedItem(item)||!(qty>0))return 0;
 const items=livestockTroughFeedBag(q);
 items[item]=(items[item]??0)+qty;q.food=(q.food??0)+qty;return qty;
}
export function takeLivestockTroughFeed(q){
 if(!q?.food)return null;
 const items=livestockTroughFeedBag(q),key=firstFoodItem(items,livestockFeedItem);
 if(!key)return null;
 if(--items[key]<=0)delete items[key];q.food--;return key;
}
export function transferLivestockTroughFeed(q,cargo,limit){
 let delivered=0;
 if(!cargo)return delivered;
 for(const [item,count] of Object.entries(cargo)){
  if(!livestockFeedItem(item)||!(count>0))continue;
  const amount=Math.min(count,limit-delivered);if(!(amount>0))break;
  addLivestockTroughFeed(q,item,amount);cargo[item]-=amount;delivered+=amount;
 }
 return delivered;
}

export const livestockHandItem=item=>feeds.has(item)||['water','rag','furn_bowl','shears','compost'].includes(item);
export const heldAnimalStackSize=stack=>stack?.item?Math.max(0,Number.isSafeInteger(stack.qty)?stack.qty:1):0;
export function heldAnimalItems(p){
 return [p?.husbandryHand,p?.husbandryOtherHand].filter(o=>heldAnimalStackSize(o)>0&&['main','off'].includes(o.hand));
}
export function heldAnimalItem(p,side=null,item=null){
 return heldAnimalItems(p).find(o=>(!side||o.hand===side)&&(!item||o.item===item))??null;
}
export const HUSBANDRY_CAP=90, HUSBANDRY_SITES=24, HUSBANDRY_TROUGHS=16, HUSBANDRY_SHELTERS=16, TROUGH_CAP=20;
const own=(o,k)=>typeof k==='string'&&k.length<=100&&o&&Object.hasOwn(o,k)?o[k]:null;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
const ticks=10;

const NEAR_MOVE=64, FAR_MOVE=8, WAKE_RANGE=34, trailLimit=44;
const paceStep=(api,seconds)=>seconds/Math.max(1,api.pace());
function ownerTrails(h,active,api){
 if(!active.length)return;
 const paths=(h.trails??={});
 for(const p of active){
  const key=api.owner(p);if(!key)continue;
  const q=api.followPoint(p);
  if(!q)continue;
  const trail=(paths[key]??=[]),last=trail.at(-1);
  if(last&&gap(q,last)<.62&&q.shelter===last.shelter)continue;
  trail.push({x:q.x,y:q.y,shelter:q.shelter??null,i:(last?.i??0)+1});
  if(trail.length>trailLimit)trail.splice(0,trail.length-trailLimit);
 }
 // At most one compact trail per active/persisted owner, never a path per pet.
 for(const key of Object.keys(paths))if(!api.keeper(key)&&!Object.values(h.animals).some(n=>!n.dead&&n.follow&&n.owner===key))delete paths[key];
}
function followStride(s,h,n,p,cohort,now,dt,model,api){
 const trail=own(h.trails,n.owner)??[],head=api.followPoint(p)??trail.at(-1);
 if(!head){n.activity='Waiting for the wayfarer on dry ground';return true;}
 const d=gap(n,head);
 if(d<=1.55||!n.inPursuit&&d<=2.55){
  delete n.inPursuit;delete n.followTrail;
  n.activity=head.shelter?'Waiting outside':'With the wayfarer';
  return true;
 }
 n.inPursuit=true;
 const slot=cohort.indexOf(n),a=(api.hash(n.rng,31,1750)-.5)*2.3,angle=Math.atan2(p.aimY??0,p.aimX??1)+Math.PI+a;
 const radius=head.shelter?1.33:.90+Math.min(1.0,slot*.15)+((n.temper??.5)<.35?.18:0)-Math.min(.25,(n.familiarity??0)*.0025);
 const offset={x:head.x+Math.cos(angle)*radius,y:head.y+Math.sin(angle)*radius};
 if(now>=(n.followCheck??-Infinity)||!n.followGoal){
  n.followCheck=now+paceStep(api,.18);
  const direct=d<6.5&&api.followGround(offset)&&api.line(n,offset,false)?offset:
   d<6.0&&api.line(n,head,false)?head:null;
  if(direct){n.followGoal=direct;n.followLane=direct===offset?'offset':'head';delete n.followTrail;}
  else{
   delete n.followLane;
   let mark=trail.find(q=>q.i===n.followTrail);
   if(!mark&&trail.length>1){
    // Pick an earlier, reachable footstep if sight of the player is lost.
    // When behind the whole trail, the oldest point gives pathing a stable goal.
    mark=trail.reduce((best,q)=>{
     const dd=gap(n,q);
     return dd<9&&(!best||dd<gap(n,best))&&(dd<.8||api.line(n,q,false))?q:best;
    },null)??trail[0];
   }
   if(mark&&gap(n,mark)<.8)mark=trail.find(q=>q.i>mark.i)??head;
   n.followGoal=mark??head;n.followTrail=mark?.i;
  }
 }
 if(!n.followGoal){n.activity='Waiting for a route';return true;}
 const speed=Math.max(model.walk,(api.playerWalk??5.2)*(d>7?1.16:d>3.2?1.06:.55))*(n.stage==='juvenile'?.86:1)*livestockMobility(n);
 const before={x:n.x,y:n.y};
 const aim=n.followLane==='offset'?offset:n.followLane==='head'?head:n.followGoal;
 api.move(n,aim,dt,speed);
 if(gap(n,before)>.0005){
  n.followMoved=now;
  n.activity=head.shelter?'Following to the door':'Following';
 }else if(now-(n.followMoved??now)>paceStep(api,1.0)){
  n.activity='Waiting for a clear route';delete n.followTrail;
  if(now>=(n.followRetry??-Infinity)){n.followRetry=now+paceStep(api,.62);delete n.followGoal;}
 }else{n.followMoved??=now;n.activity='Following';}
 return true;
}

const valid=(o)=>!!o&&Number.isFinite(o.x+o.y);
const row=(s)=>s.husbandry?.version===1?s.husbandry:null;
const types=Object.keys(LIVESTOCK);
const title=s=>LIVESTOCK[s]?.name??'Livestock';
export const livestockAnimals=s=>Object.values(row(s)?.animals??{}).filter(n=>!n.dead&&!n.inCart);
export const livestockAnimal=(s,id)=>own(row(s)?.animals,id);
export const livestockShelter=(s,id)=>own(row(s)?.shelters,id);
export const livestockTrough=(s,id)=>own(row(s)?.troughs,id);
export const livestockSize=n=>(LIVESTOCK[n.animal]?.size??1)*(n.stage==='juvenile'?.63:1)*(.9+.2*(n.traits?.build??n.frameTrait??.5));
export function activateHusbandry(s){
 if(row(s))return false;
 s.husbandry={version:1,animals:{},sites:{},shelters:{},troughs:{},serial:0,cursor:0,surveyCursor:0};
 return true;
}
function newAnimal(s,h,id,group,animal,sex,q,now,bornAt,owner=null,parents=null,genes=null,pedigree=null){
 const traits=uniqueTraits(s.seed+'|'+id,genes);
 const z={id,group,animal,sex,owner,parents,traits,temper:traits.temperament,ancestors:pedigree??[],bornAt,last:now,homeX:q.x,homeY:q.y,x:q.x,y:q.y,
  aimX:1,aimY:0,face:1,hp:100,condition:78,food:80,water:78,energy:76,activity:'Roaming',products:{egg:0,wool:0,milk:0},nextPair:now+DAY*.12,
  stage:bornAt===now?'juvenile':'adult'};
 h.animals[id]=z;
 return z;
}

// The campaign host chooses the species and legal positions through the
// developer authority. Respect the organic herd and population limits.
export function devSpawnHerd(s,animal,spots,now){
 if(!Object.hasOwn(LIVESTOCK,animal)||!Array.isArray(spots)||!spots.length||spots.length>12||!spots.every(valid))return null;
 activateHusbandry(s);const h=row(s),model=LIVESTOCK[animal];
 if(Object.keys(h.animals).length+spots.length>HUSBANDRY_CAP||Object.keys(h.sites).length>=HUSBANDRY_SITES)return null;
 const group='dm-herd:'+(++h.serial);
 h.sites[group]={animal,born:now,homeX:spots[0].x,homeY:spots[0].y};
 return spots.map((q,i)=>newAnimal(s,h,group+':'+i,group,animal,i%3===0?'male':'female',q,now,now-model.mature*DAY-12).id);
}

const region=24;

// Familiar English stock-handling cues. Match a spoken clause, not a substring like
// 'don't go home', and keep ordinary phrases from interacting unless the
// owner is holding their crook and can actually reach the herd with speech.
const stockCues=Object.freeze({
 follow:["let's go","let us go","come on","come along","come here","follow me","walk with me","come with me","this way","come this way","come by me","up you come","right this way","come behind me","move with me","come on then","follow on","come over here","time to go","here we go","along with me","come on up"],
 away:["that way","off you go","go over there","move along","walk on","go on","get along","move out","out you go","away you go","move away","go ahead","go forward","forward you go","head on out","on you go","push on","keep moving","keep going","get on","go on ahead","move on out"],
 stay:["stay here","easy","easy now","steady","steady now","stand","stand still","hold","hold up","hold there","hold your ground","wait here","wait there","stay put","don't move","whoa","whoa there","settle down","settle here","stop there","stop right there","stand easy"],
 home:["go home","head home","back home","back to the barn","go to the barn","head for the barn","into the barn","in you go","back to the shed","back to the pen","go to your pen","home you go","back to your stall","into your stall","back to the yard","go to the yard","back to your shelter","back to the coop","in for the night","time for the barn","time to head home","take yourselves home"],
});
const stockPasture=["to pasture","go to pasture","go to the pasture","off to pasture","off to the pasture","head to pasture","head to the pasture","out to pasture","out to the pasture","back to pasture","back to the pasture","move to pasture","move over to pasture","walk to pasture","on to pasture","through to pasture","in to pasture","into pasture","into the pasture","over to pasture","graze in pasture","graze over in pasture","head for pasture","go graze in pasture"];
const stockWords=new Map(Object.entries(stockCues).flatMap(([order,lines])=>lines.map(line=>[line,order])));
for(const q of ['a','b'])for(const line of stockPasture){stockWords.set(line+' '+q,'pasture '+q.toUpperCase());}
for(const [line,order] of stockWords)if(order.startsWith('pasture '))stockWords.set(line.replace(/pasture ([ab])$/,'paddock $1'),order);
export function herdPhrase(raw){
 if(typeof raw!=='string')return null;
 for(const clause of raw.toLowerCase().replace(/[\u2018\u2019\x60]/g,"'").split(/[,.!?;:\n]+/)){
  const clean=clause.replace(/[^a-z'\s]/g,' ').trim().replace(/\s+/g,' ').replace(/^please /,'').replace(/ please$/,'');
  const exact=stockWords.get(clean);if(exact)return exact;
  // Keep the original familiar 'let\'s go, flock' cue and a courteous
  // preamble, but don't treat questions or negated instructions as commands.
  const prefix=clean.match(/^(?:all right |alright |okay |ok |right )?(let(?:'?s| us) go|come on)(?: (?:then|friends|flock|herd|you lot|you two|girls|boys|everyone|over here|over there|this way|now|up ahead|home))?$/);
  if(prefix)return 'follow';
 }
 return null;
}

function stopVoiceFollow(n){
 n.follow=false;delete n.followGoal;delete n.followTrail;delete n.followLane;delete n.inPursuit;
 delete n.followCheck;delete n.followMoved;
}

function steerAway(p,n,i,api){
 if(n.inside)return null;
 // Stand opposite the way the flock should go. Exact overlap uses where
 // the crook is pointed; no input coordinates override this intent.
 const away=gap(p,n)>.14?Math.atan2(n.y-p.y,n.x-p.x):Math.atan2(p.aimY??0,p.aimX??1);
 const groupTurn=(i%3-1)*.12;
 for(const spread of [0,.40,-.40,.75,-.75])
  for(const dist of [4.4,3.2,2,1.15]){
   const a=away+groupTurn+spread,q={x:n.x+Math.cos(a)*dist,y:n.y+Math.sin(a)*dist};
   if(gap(p,q)>gap(p,n)+.75&&api.herdGround(p,q)&&api.line(n,q,false))return q;
  }
 return null;
}

// Store only a finite destination and expiry, never the words or speaker
// text, and select responders from the authoritative live herd.
export function livestockVoiceCommand(s,p,text,voice,now,api){
 const h=row(s),order=herdPhrase(text);
 if(!h||!order||!api.crookHeld(p))return null;
 const owner=api.owner(p);if(!owner)return null;
 const herd=Object.values(h.animals).filter(n=>n.owner===owner&&!n.dead&&!n.inCart&&!n.sale&&n.rider==null&&api.hearsOrder(p,n,voice));
 let answered=0,blocked=0;
 for(const n of herd){
  if(n.isolation||n.followThreat||n.startledUntil>now||['Fleeing','Alert','Spooked'].includes(n.activity)||api.threat(n)){
   blocked++;continue;
  }
  let goal,kind=order;
  const shelter=own(h.shelters,n.shelter),home=shelter?.owner===owner&&api.shelter(shelter.id),farm=home&&own(h.farms,n.shelter);
  if(order==='away')goal=steerAway(p,n,answered,api);
  else if(order==='home'){
   goal=home?{x:home.x,y:home.y,inside:home.id}:{x:n.homeX,y:n.homeY};
   if(!valid(goal)||!home&&(!api.herdGround(p,goal)||gap(n,goal)>16))goal=null;
  }else if(order.startsWith('pasture ')){
   const q=farm?.owner===owner&&own(farm.pastures,order.slice(-1));
   goal=valid(q)&&gap(n,q)<24&&api.herdGround(p,q)?{x:q.x,y:q.y}:null;
   kind='pasture';
  }else if(order==='stay'){
   if(n.inside)goal={x:n.x,y:n.y,inside:n.inside};
   else if(api.herdGround(p,n))goal={x:n.x,y:n.y};
  }
  if(order!=='follow'&&!goal){blocked++;continue;}
  stopVoiceFollow(n);delete n.guide;delete n.herdCue;n.task=null;n.evaluateAt=now;
  if(order==='follow'){
   n.follow=true;delete n.pasture;n.inPursuit=true;n.activity='Following the crook';
  }else{
   n.herdCue={...goal,kind,owner,till:now+paceStep(api,kind==='stay'?12:35)};
   if(kind==='home')delete n.pasture;
   if(kind==='stay'&&!goal.inside)n.pasture={x:n.x,y:n.y};
   n.activity=kind==='stay'?'Staying here':kind==='home'?'Heading home':kind==='pasture'?'Walking to pasture':'Moving away';
  }
  answered++;
 }
 if(!answered)return result(false,blocked?'Your animals could not safely follow that cue.':'No animals of yours could hear your cue.');
 const subject=answered===1?'One animal':answered+' animals';
 return result(true,subject+(order==='follow'?(answered===1?' follows.':' follow.'):answered===1?' responds.':' respond.'));
}

function stepHerdCue(n,now,dt,model,api){
 const q=n.herdCue;if(!q)return false;
 if(q.owner!==n.owner||q.till<=now||!valid(q)||n.isolation||n.followThreat||n.food<20||n.water<22){
  delete n.herdCue;return false;
 }
 if(q.inside&&!api.shelter(q.inside)&&q.kind==='home'){delete n.herdCue;return false;}
 const arrived=gap(n,q)<.57&&(n.inside??null)===(q.inside??null);
 if(arrived){
  if(q.kind==='stay'){n.activity='Staying here';return true;}
  if(q.kind==='pasture'||q.kind==='away')n.pasture={x:n.x,y:n.y};
  n.activity=q.kind==='home'?'Home':'Settled';
  delete n.herdCue;n.task=null;n.evaluateAt=now+paceStep(api,2.8);return true;
 }
 n.activity=q.kind==='home'?'Heading home':q.kind==='pasture'?'Walking to pasture':q.kind==='stay'?'Returning to this spot':'Moving away';
 const x=n.x,y=n.y;api.move(n,q,dt,model.walk*livestockMobility(n));
 if(Math.hypot(x-n.x,y-n.y)>.012)delete q.blockedSince;
 else{
  q.blockedSince??=now;
  if(now-q.blockedSince>paceStep(api,4)){
   delete n.herdCue;n.reason='No clear route for the crook cue';n.task=null;n.evaluateAt=now+paceStep(api,2.5);
  }
 }
 return true;
}


const wildSizes={chicken:[3,6],sheep:[4,8],cattle:[3,6],goat:[3,7],pig:[3,6],horse:[3,5]};
const wildTurn=[0,.48,-.48,1.03,-1.03,1.72,-1.72,Math.PI];
const phaseAngle=2.399963;
function wildWalkable(api,a,b){
 return api.wildDry(b)&&api.wildLine(a,b);
}
function wildTarget(w,leader,api,seed,now){
 const dir=Number.isFinite(w.heading)?w.heading:api.hash(seed,0,3001)*Math.PI*2;
 const origin={x:w.homeX,y:w.homeY},far=gap(origin,leader)>21;
 const due=far?Math.atan2(origin.y-leader.y,origin.x-leader.x):dir+(api.hash(seed,w.sequence,3003)-.5)*.75;
 const sign=api.hash(seed,w.sequence,3011)<.5?-1:1;
 const max=4.8+api.hash(seed,w.sequence,3013)*2.6;
 for(const length of [max,3.6,1.6]){
  for(const offset of wildTurn){
   const angle=due+offset*sign,q={x:leader.x+Math.cos(angle)*length,y:leader.y+Math.sin(angle)*length};
   if(gap(q,origin)>27||!wildWalkable(api,leader,q))continue;
   w.heading=angle;
   return {...task('Roaming',q),until:now+21};
  }
 }
 return {...task('Resting',leader),until:now+4};
}
function wildPlan(w,cohort,now,api){
 const leader=cohort.find(n=>n.id===w.leader)??cohort.find(n=>n.stage==='adult')??cohort[0];
 if(!leader)return null;
 if(w.leader!==leader.id){
  w.leader=leader.id;delete w.plan;delete w.checkAt;w.generation=(w.generation??0)+1;
 }
 w.homeX??=leader.homeX;w.homeY??=leader.homeY;
 if(now<(w.checkAt??-Infinity))return leader;
 w.checkAt=now+1.1/Math.max(1,api.pace());
 const head=api.rng(leader.group),previous=w.plan;
 const change=(plan)=>{w.plan=plan;w.generation=(w.generation??0)+1;};
 const thirsty=cohort.filter(n=>n.water<69),hungry=cohort.filter(n=>n.food<68);
 const near=previous&&gap(leader,previous)<.6;
 const need=(group,threshold,key)=>group.length>=Math.max(1,Math.ceil(cohort.length/3))||group.some(n=>n[key]<threshold);
 const drinking=need(thirsty,34,'water'),eating=need(hungry,29,'food');
 const ready=previous?.until>now,meal=previous&&(previous.kind==='Drinking'||feedingKinds.includes(previous.kind));
 if(ready&&meal&&near)previous.arrived??=now;
 const lingering=ready&&meal&&previous.arrived!=null&&now-previous.arrived<paceStep(api,1.8);
 if(ready&&previous.kind==='Drinking'&&(thirsty.length||lingering))return leader;
 if(ready&&feedingKinds.includes(previous.kind)&&(hungry.length||lingering)&&!drinking)return leader;
 const opportunity=(!ready||near)&&now>=(w.breakAt??-Infinity);
 if((drinking||eating||opportunity)&&now>=(w.seekAt??-Infinity)){
  w.seekAt=now+paceStep(api,2.1);
  if(opportunity)w.breakAt=now+paceStep(api,6.2+api.hash(head,w.sequence??0,3059)*4.8);
  const opportunisticWater=opportunity&&cohort.some(n=>n.water<87),opportunisticFood=opportunity&&cohort.some(n=>n.food<88);
  for(const [kind,wanted,act] of [['water',drinking||opportunisticWater,'Drinking'],['food',eating||opportunisticFood,mealActivity(leader)]]){
   if(!wanted)continue;
   const priority=kind==='water'?drinking:eating;
   // Sources arrive in preference order; avoid testing routes after the first usable one.
   const q=api.sources(leader,kind).find(q=>gap(leader,q)<(priority?7.2:3.8)&&wildWalkable(api,leader,q));
   if(!q)continue;
   change({...task(act,q,q.key,q.source),wx:q.wx,wy:q.wy,until:now+paceStep(api,7.3)});return leader;
  }
 }
 const night=now%DAY>DAY*.84||now%DAY<DAY*.25;
 if(ready&&previous.kind==='Roaming'&&!near||ready&&previous.kind==='Resting')return leader;
 if(!drinking&&!eating&&(cohort.some(n=>n.energy<45)||night&&leader.energy<78)){
  change({...task('Resting',leader),until:now+7});return leader;
 }
 w.sequence=(w.sequence??0)+1;
 change(wildTarget(w,leader,api,head,now));return leader;
}
function wildAct(n,w,leader,cohort,now,dt,needs,model,api){
 const plan=w.plan;
 if(!plan||!leader)return;
 const isLead=n.id===leader.id,kind=plan.kind,d=gap(n,leader);
 const traveling=(kind==='Roaming'||kind==='Fleeing')&&gap(leader,plan)>.55;
 const water=kind==='Drinking',feeding=feedingKinds.includes(kind),urgent=water?n.water<84:feeding&&n.food<83;
 const reached=gap(leader,plan)<1.05;
 const birthMother=n.stage==='juvenile'&&n.parents&&cohort.find(o=>o.id===n.parents[0]&&o.id!==n.id);
 let target=null,doing=kind,speed=kind==='Fleeing'?livestockFlightSpeed(n,model):model.walk*(isLead?.78:d>2.4?1.14:1)*livestockMobility(n);
 const findMeal=()=>{
  const key=water?'water':'food';
  if(now<(n.wildSeekAt??-Infinity))return n.wildMeal??null;
  n.wildSeekAt=now+paceStep(api,.9);
  let q=null,fallback=null;
  for(const o of api.sources(n,key)){
   if(gap(leader,o)>=4.15||o.key===n.wildFailed||!wildWalkable(api,n,o))continue;
   fallback??=o;
   if(o.key!==plan.id&&!cohort.some(peer=>peer.id!==n.id&&peer.wildMeal?.id===o.key)){q=o;break;}
  }
  q??=fallback;
  if(q){
   // Approach the same bank from different spots where possible. A
   // visual spread never awards water from another hex or through a wall.
   const offset=(api.hash(n.rng,w.sequence??0,611)-.5)*.62,wet={x:q.wx,y:q.wy};
   const d=water?Math.max(.001,gap(q,wet)):1,
    a=water?{x:q.x-(q.y-wet.y)/d*offset,y:q.y+(q.x-wet.x)/d*offset}:q;
   const spot=water&&wildWalkable(api,n,a)?a:q;
   return n.wildMeal={...task(kind,spot,q.key,q.source),wx:q.wx,wy:q.wy};
  }
  return n.wildMeal=plan.id!==n.wildFailed&&wildWalkable(api,n,plan)?{...plan}:null;
 };
 if(n.wildGeneration!==w.generation){
  n.wildGeneration=w.generation;delete n.wildMeal;delete n.wildSeekAt;delete n.wildFailed;delete n.wildLeg;delete n.wildCheck;
 }
 if(kind==='Alert'){n.activity='Alert';return;}
 if((water||feeding)&&reached&&urgent){target=findMeal();}
 if(!target&&isLead&&(traveling||(water||feeding)&&!reached)){
  target=plan;
  if(traveling&&kind!=='Fleeing'&&now>=(w.cohesionCheck??0)){
   w.cohesionCheck=now+paceStep(api,.42);
   if(cohort.some(o=>!o.dead&&gap(leader,o)>5.7&&api.wildLine(leader,o)))w.cohesionUntil=w.cohesionCheck;
  }
  if(traveling&&kind!=='Fleeing'&&cohort.some(o=>!o.dead&&gap(leader,o)>5.7)&&now<(w.cohesionUntil??-Infinity)){
   n.activity='Waiting for the herd';return;
  }
 }else if(!target&&!isLead){
  const slot=cohort.indexOf(n),follow=birthMother&&gap(leader,birthMother)<2.6?birthMother:leader;
  const radius=Math.min(3.10,(.76+model.r*1.01)*Math.sqrt(slot)),angle=(w.heading??0)+slot*phaseAngle;
  const q={x:follow.x+Math.cos(angle)*radius,y:follow.y+Math.sin(angle)*radius};
  const moving=traveling||gap(leader,plan)>1.05&&(water||feeding);
  if(gap(n,q)<(moving?.095:.37)&&d<3){
   if(kind==='Resting'){n.energy=clamp(n.energy+needs*74);}
   n.activity=kind==='Resting'?'Resting':'With the herd';return;
  }
  if(now>=(n.wildCheck??-Infinity)){
   n.wildCheck=now+paceStep(api,.19);
   const towards={x:n.x+(follow.x-n.x)*.66,y:n.y+(follow.y-n.y)*.66};
   n.wildLeg=wildWalkable(api,n,q)?'slot':d>1.35&&wildWalkable(api,n,towards)?'toward':api.wildDetour?.(n,q,follow);
  }
  target=n.wildLeg==='slot'?q:n.wildLeg==='toward'?{x:n.x+(follow.x-n.x)*.66,y:n.y+(follow.y-n.y)*.66}:n.wildLeg;
  doing=kind==='Fleeing'?'Fleeing':d>2.65?'Regrouping':'Following the herd';
 }
 if(!target){
  if(kind==='Resting')n.energy=clamp(n.energy+needs*74);
  n.activity=kind==='Resting'?'Resting':'With the herd';return;
 }
 const dist=gap(n,target),meal=target.source&&(water||feeding)&&urgent&&reached;
 if(dist>(meal?.48:traveling&&!isLead?.085:.24)){
  n.activity=meal?'Walking to '+kind.toLowerCase():doing;
  if(!api.wildMove(n,target,dt*speed)&&isLead&&target===plan){
   plan.until=Math.min(plan.until,now+1);w.checkAt=Math.min(w.checkAt,now+.5);
  }
  return;
 }
 n.activity=meal?kind:doing;
 if(meal&&now>=(n.nextMeal??0)){
  if(api.consume(n,target,water?'water':'food')){
   if(water)n.water=clamp(n.water+42);else n.food=clamp(n.food+40*mealWear(n));
   if(!water)noteLivestockMeal(n,now);
   n.nextMeal=now+1.2;
  }else{
   n.wildFailed=target.id;delete n.wildMeal;delete n.wildSeekAt;
   if(target.id===plan.id){plan.until=now;w.checkAt=now;w.seekAt=Math.min(w.seekAt??now,now+1.2);}
  }
 }
}

const habitatOffsets=[[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
function survey(s,h,players,now,api){
 if(now<(h.surveyAt??-Infinity)||!players.length)return;
 h.surveyAt=now+2;
 const occupied=new Set(Object.values(h.animals).filter(n=>!n.dead&&!n.owner).map(n=>n.group));
 for(const [id,site] of Object.entries(h.sites)){
  if(occupied.has(id)){delete site.quietSince;continue;}
  site.quietSince??=now;
  if(now-site.quietSince>=DAY*3)delete h.sites[id];
 }
 if(Object.keys(h.sites).length>=HUSBANDRY_SITES||Object.keys(h.animals).length>HUSBANDRY_CAP-3)return;
 const p=players[h.surveyCursor%players.length];
 const [u,v]=habitatOffsets[Math.floor(h.surveyCursor/players.length)%habitatOffsets.length];
 h.surveyCursor=(h.surveyCursor+1)% (Math.max(1,players.length)*habitatOffsets.length);
 const rx=Math.floor(p.x/region)+u,ry=Math.floor(p.y/region)+v,group='wild:'+rx+','+ry;
 if(Object.hasOwn(h.sites,group)||(h.empty?.[group]??0)>now)return;
 for(let attempt=0;attempt<9;attempt++){
  const k=attempt*3,n={x:(rx+.15+.70*api.hash(rx,ry,1401+k))*region,y:(ry+.15+.70*api.hash(rx,ry,1402+k))*region};
  const biome=api.habitat(n);
  if(!biome)continue;
  const roster=biome==='woods'?['chicken','sheep','pig','goat']:biome==='dry'?['sheep','chicken','goat','horse']:types;
  const animal=roster[Math.floor(api.hash(rx,ry,1403+k)*roster.length)],model=LIVESTOCK[animal];
  const [min,max]=wildSizes[animal],room=HUSBANDRY_CAP-Object.keys(h.animals).length;
  if(room<min)continue;
  const wanted=Math.min(room,min+Math.floor(api.hash(rx,ry,1404+k)*(max-min+1)));
  const spots=[n],phase=api.hash(rx,ry,1405+k)*Math.PI*2;
  for(let i=1;i<=32&&spots.length<wanted;i++){
   const t=phase+i*phaseAngle,d=(model.r*2.25+.24)*Math.sqrt(i),q={x:n.x+Math.cos(t)*d,y:n.y+Math.sin(t)*d};
   if(api.habitat(q)&&spots.every(o=>gap(o,q)>model.r*1.9)&&api.wildLine(n,q))spots.push(q);
  }
  if(spots.length<min)continue;
  h.sites[group]={animal,born:now,homeX:n.x,homeY:n.y};
  const stamp=(h.wildSerial??0)+1;h.wildSerial=stamp;
  spots.forEach((q,i)=>newAnimal(s,h,group+':'+stamp+':'+i,group,animal,i===0?'male':'female',q,now,now-model.mature*DAY-12));
  return;
 }
 // Retry unsuitable terrain after a cooldown, without retaining infinite empty regions.
 h.empty={...Object.fromEntries(Object.entries(h.empty??{}).filter(([,at])=>at>now).slice(-35)),[group]:now+35};
}
function refreshStage(n,now,model){
 const age=(now-n.bornAt)/DAY;
 n.stage=age<model.mature*(1.10-traitsOf(n).growth*.20)?'juvenile':age>=model.old*.82?'elderly':'adult';
 return age;
}
function suitable(n,model){
 return n.stage==='adult'&&n.breeding!==false&&!n.isolation&&(n.illness??0)<26&&(n.exposure??0)<44&&n.hp>=60&&n.condition>=62&&n.food>=55&&n.water>=55;
}
const sourceLimit=5;
const traitKeys=['build','yield','growth','hardiness','temperament','fertility','coat'];
const neutralTraits=Object.freeze(Object.fromEntries(traitKeys.map(k=>[k,.5])));
const traitsOf=n=>n?.traits??neutralTraits;
function uniqueTraits(id,parents=null){
 const rand=(k,i)=>{
  let h=2166136261;
  for(const ch of id+'|'+k+'|'+i)h=Math.imul(h^ch.charCodeAt(0),16777619);
  h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;
  return (h>>>0)/4294967296;
 };
 return Object.fromEntries(traitKeys.map((k,i)=>{
  const val=parents?((parents[0]?.[k]??.5)+(parents[1]?.[k]??.5))*.5+(rand(k,i)-.5)*.22:.17+rand(k,i)*.66;
  return [k,Math.round(clamp(val,.1,.9)*1000)/1000];
 }));
}
const related=(a,b)=>{
 const ids=n=>new Set([n.id,...(n.parents??[]),...(n.ancestors??[])]);
 const first=ids(a);return [...ids(b)].some(id=>first.has(id));
};
function breedingChance(n,m,now,api){
 const f=(traitsOf(n).fertility+traitsOf(m).fertility)*.5;
 const winter=String(api.weather?.()?.season??'').toLowerCase()==='winter';
 if(winter&&!n.inside&&n.food<76)return false;
 return api.hash(api.rng(n.id+'|'+m.id),Math.floor(now/(DAY*.31)),546)<.82+f*.18-(winter?.10:0);
}
const feedingKinds=['Grazing','Pecking','Browsing','Rooting'];
const mealActivity=n=>({chicken:'Pecking',goat:'Browsing',pig:'Rooting'})[n.animal]??'Grazing';

// Welfare draws on the same calendar, terrain, water and movement as the herd.
// Health checks are sparse; exposures occur at a reachable animal or fixture.
const mealWear=n=>Math.max(.56,1-(n.illness??0)/150);
const livestockMobility=n=>Math.max(.48,1-(n.wounds??0)/135-(n.illness??0)/260);
// Ground speed per simulation second, independent of the calendar clock.
// Flight is a sprint,
// with a distinct species pace and the same injury/illness limits as walking.
const flightPace=Object.freeze({chicken:6.6,sheep:8.8,cattle:8,goat:9,pig:7.8,horse:12});
const livestockFlightSpeed=(n,model)=>(flightPace[n.animal]??model.walk*2.8)*livestockMobility(n);
function thermalLoad(n,api){
 const model=LIVESTOCK[n.animal],climate=api.weather?.()??{},c=climate.temperature??15;
 const cold=model.cold??(n.animal==='chicken'?4:n.animal==='sheep'?-5:0),
  hot=model.hot??(n.animal==='chicken'?29:30);
 const cover=n.inside&&api.shelter(n.inside), hardiness=1.17-(n.traits?.hardiness??.5)*.34;
 const wet=climate.kind==='blizzard'||climate.kind==='hail'?.32:Math.min(.22,(climate.rain??0)*.22);
 return {cover,cold:hardiness*Math.max(0,(cold-c)/16)*(cover?.12:1),heat:hardiness*Math.max(0,(c-hot)/12)*(cover?.48:1),wet:cover?0:wet};
}
function welfareTick(n,now,dt,api,{cover,cold,heat,wet}){
 const day=dt/DAY;
 const strain=cold+heat+wet,rest=cover||['Resting','Roosting'].includes(n.activity);
 n.exposure=clamp((n.exposure??0)+day*(strain>.12?Math.min(60,strain*30):-19));
 const cared=n.food>=38&&n.water>=43&&n.energy>=29;
 if(n.wounds>0&&cared){
  n.wounds=clamp(n.wounds-day*(rest?21:7));
  if(n.wounds<.01)delete n.wounds;
 }
 if(n.illness>0){
  const treatment=(n.treatedUntil??0)>now;
  n.illness=clamp(n.illness+day*(cared?(treatment?-47:rest?-16:-7):14));
  if(n.illness<.01){delete n.illness;delete n.diagnosed;}
 }else{
  if(now>=(n.nextHealthCheck??0)){
   n.nextHealthCheck=now+DAY*.09;
   const close=(m)=>(m.inside??null)===(n.inside??null)&&gap(m,n)<1.65&&api.line(m,n,false);
   const shared=m=>!!n.lastFeeder&&m.lastFeeder===n.lastFeeder&&now-(n.feederAt??-Infinity)<DAY*.4&&now-(m.feederAt??-Infinity)<DAY*.4;
   const contact=api.contacts?.(n)?.some(m=>m!==n&&!m.dead&&(m.illness??0)>=16&&(close(m)||shared(m)));
   // A harsh environment can cause a first case; dependable feed and cover
   // make that uncommon. Later herd spread needs physical contact.
   const lucky=api.hash(n.rng,Math.floor(now/(DAY*.09)),815);
   if(contact&&lucky<.26||n.exposure>=50&&!cared&&lucky<.035)n.illness=19;
  }
 }
 n.hp=clamp(n.hp-day*(Math.max(0,n.exposure-24)*.41+(n.illness??0)*.19+(n.wounds??0)*.18));
 return {cold,heat,cared:cared&&(n.illness??0)<35&&n.exposure<38};
}
export const livestockSymptoms=n=>[
 ...(n.wounds>7?['Limping']:[]),...(n.illness>8?['Listless','Poor appetite']:[]),
 ...(n.exposure>20?['Weather stressed']:[]),...(n.escaped?['Away from its assigned pasture']:[])
];
function validIsolation(h,n,api){
 const site=own(h.shelters,n.isolation);
 return site&&site.owner===n.owner&&api.shelter(site.id);
}
const livestockNeedsTreatment=n=>!!n&&!n.dead&&(n.wounds>=.5||n.illness>=.5);
function applyAnimalCare(n,now){
 n.wounds=clamp((n.wounds??0)-15);
 n.treatedUntil=now+DAY*.75;
}
function noteAnimalMeal(n,source,now){
 if(source){n.lastFeeder=source;n.feederAt=now;}
}
function task(kind,goal,id=null,source=null){return {kind,x:goal.x,y:goal.y,id,source,tries:0};}
function best(q,sources,line){
 let bestRow=null,bestGap=Infinity;
 for(const y of sources){
  const d=gap(q,y);if(d<bestGap&&line(q,y)){bestRow=y;bestGap=d;}
 }
 return bestRow;
}
function evaluate(s,h,n,now,api,cohort){
 const fall=n.reject??{},go=(o)=>!o.dead&&gap(n,o)<8&&!(fall[o.key??o.id]>now);
 const line=(a,b)=>(!api.campSpace||api.campSpace(n,b))&&api.line(a,b,false);
 const isolation=validIsolation(h,n,api),shelter=own(h.shelters,isolation?.id??n.shelter),space=shelter&&api.shelter(shelter.id);
 const threat=api.threat(n);
 if(threat){
  const d=Math.max(.01,gap(n,threat));
  for(let i=0;i<3;i++){
   const x=n.x+(n.x-threat.x)*2.3/d+(i-1)*.51,y=n.y+(n.y-threat.y)*2.3/d+(i-1)*.68;
   const t={x,y};
   if(api.dry(t)&&line(n,t))return task('Fleeing',t);
  }
  n.activity='Alert';return null;
 }
 if(isolation){
  if(n.inside!==isolation.id)return task('Resting',isolation,isolation.id,'shelter');
  if(n.water<27||n.food<24)n.reason='Give food and water by hand while in isolation';
  return task('Resting',n,isolation.id,'shelter');
 }
 const strain=thermalLoad(n,api);
 if(space&&n.water>29&&n.food>32&&(strain.cold>.33||strain.wet>.29||strain.heat>.34||n.exposure>21))
  return task(n.animal==='chicken'?'Roosting':'Resting',space,shelter.id,'shelter');
 const assigned=n.shelter&&own(h.farms,n.shelter);
 const stocked=(kind)=>Object.values(h.troughs).filter(o=>n.owner&&o.owner===n.owner&&o[kind]>0&&go(o)&&api.trough(o.id)&&
  (!assigned?.trough||assigned.trough===o.id));
 const find=(kind,which)=>{
  const q=best(n,stocked(kind),line);if(q)return task(which,q,q.id,'trough');
  for(const o of api.sources(n,kind).slice(0,sourceLimit))if(!(fall[o.key]>now)&&api.line(n,o,false))return {...task(which,o,o.key,o.source),wx:o.wx,wy:o.wy};
  return null;
 };
 if(n.water<68){const t=find('water','Drinking');if(t)return t;n.reason='No reachable water';}
 if(n.food<70){const t=find('food',mealActivity(n));if(t)return t;n.reason??='No reachable feed';}
 const night=now%DAY>DAY*.80||now%DAY<DAY*.26;
 if(n.energy<58||night){
  if(space&&gap(n,space)<11)return task(n.animal==='chicken'?'Roosting':'Resting',space,shelter.id,'shelter');
  if(n.energy<52&&(!night||!space))return task('Resting',n);
 }
 const mother=n.parents&&own(h.animals,n.parents[0]),closest=best(n,cohort.filter(q=>q.id!==n.id&&!q.dead),(a,b)=>line(a,b));
 const near=n.stage==='juvenile'&&mother&&!mother.dead?mother:closest;
 const anchor=valid(n.pasture)?n.pasture:space??{x:n.homeX,y:n.homeY};
 if(near&&gap(n,near)>(n.dependentUntil>now?1.45:2.6)&&gap(near,anchor)<7&&line(n,near))
  return task('Regrouping',{x:n.x+(near.x-n.x)*.77,y:n.y+(near.y-n.y)*.77});
 const key=Math.floor(now/3);
 for(let i=0;i<4;i++){
  const angle=api.hash(n.rng,key,450+i)*Math.PI*2,l=.65+api.hash(n.rng,key,476+i)*3.05;
  const q={x:anchor.x+Math.cos(angle)*l,y:anchor.y+Math.sin(angle)*l};
  if(api.dry(q)&&line(n,q)&&cohort.every(o=>o.id===n.id||gap(o,q)>LIVESTOCK[n.animal].r+.32))return task('Roaming',q);
 }
 return task(n.animal==='pig'&&(api.weather?.()?.rain>.02||api.weather?.()?.temperature>25)?'Wallowing':n.animal==='chicken'&&api.hash(n.rng,key,437)<.32?'Dust bathing':'Resting',n);
}
function produce(s,h,n,now,dt,model,api,cohort){
 const penned=api.campCapacity?.(n),housed=n.shelter&&n.inside===n.shelter,traits=traitsOf(n);
 const yieldRate=.82+traits.yield*.36, milkShare=(n.nursingUntil??0)>now?.75:1;
 if(n.stage!=='juvenile'&&n.hp>=52&&n.food>=45&&n.water>=48&&n.condition>=49&&(n.illness??0)<28&&(n.exposure??0)<45){
  if(model.egg&&n.sex==='female'&&(housed||penned||!n.owner)){
   n.products.egg=clamp(n.products.egg+dt/DAY*model.egg*yieldRate,0,3);
   const farm=housed&&own(h.farms,n.shelter);
   if(farm&&farm.owner===n.owner&&n.products.egg>=1&&farm.nest<nestLimit){n.products.egg--;farm.nest++;}
  }
  if(model.wool)n.products.wool=clamp(n.products.wool+dt/DAY*model.wool*yieldRate,0,4);
  if(model.milk&&n.sex==='female'&&n.lactatesUntil>now)n.products.milk=clamp(n.products.milk+dt/DAY*model.milk*yieldRate*milkShare,0,5);
 }
 if(n.sex!=='female')return;
 const shelter=own(h.shelters,n.shelter),capacity=penned?.capacity??shelter?.capacity??(n.owner?4:wildSizes[n.animal][1]+2);
 const occupancy=penned?.occupancy??(shelter?Object.values(h.animals).filter(q=>!q.dead&&q.shelter===shelter.id).length:cohort.length);
 if(n.birth&&now>=n.birth.at){
  if(n.birth.retry>now)return;
  // Once due, retry the same litter rather than rerolling it on load.
  const count=Math.min(model.litter??1,Math.max(1,n.birth.count??1));
  if(Object.keys(h.animals).length+count>HUSBANDRY_CAP||occupancy+count>capacity){
   n.birth.retry=now+DAY*.08;n.reason='No room for the young';return;
  }
  const spots=[],spacing=Math.max(.32,model.r*.9);
  for(let i=0;i<16&&spots.length<count;i++){
   const a=.73+i*phaseAngle, d=spacing*(1+.27*Math.sqrt(i));
   const pos=api.birthPoint(n,{x:n.x+Math.cos(a)*d,y:n.y+Math.sin(a)*d});
   if(pos&&(!api.campSpace||api.campSpace(n,pos))&&api.line(n,pos,false)&&spots.every(q=>gap(q,pos)>spacing*.76)&&cohort.every(q=>q===n||q.dead||gap(q,pos)>spacing*.62))spots.push(pos);
  }
  if(spots.length<count){n.birth.retry=now+DAY*.05;n.reason='No clear space for the birth';return;}
  const dad=own(h.animals,n.birth.sire),genePair=[traits,n.birth.sireTraits??traitsOf(dad)];
  const pedigree=[...new Set([...(n.parents??[]),...(n.birth.sireParents??dad?.parents??[])])].slice(0,4);
  for(const pos of spots){
   let serial=(h.serial??0)+1;while(own(h.animals,'young:'+serial))serial++;h.serial=serial;
   const baby=newAnimal(s,h,'young:'+serial,n.group,n.animal,api.hash(n.rng,serial,508)<.5?'male':'female',pos,now,now,n.owner,[n.id,n.birth.sire],genePair,pedigree);
   baby.shelter=n.shelter??null;baby.inside=pos.inside??null;baby.rng=api.rng(baby.id);
   if(n.campPen||n.civicPen){if(n.campPen)baby.campPen=n.campPen;else baby.civicPen=n.civicPen;baby.homeX=n.homeX;baby.homeY=n.homeY;}
   baby.dependentUntil=now+DAY*(n.animal==='chicken'?1.6:3);
  }
  n.birth=null;n.nextPair=now+DAY*2;n.nursingUntil=now+DAY*3;
  if(model.milk)n.lactatesUntil=now+DAY*6;
 }else if(!n.birth&&now>=n.nextPair&&(!n.campPen||api.campBreeder?.(n))&&suitable(n,model)&&occupancy<capacity&&(!n.owner||housed||penned||!model.egg)){
  n.nextPair=now+DAY*.55;
  const policy=n.shelter&&own(h.farms,n.shelter)?.breedingPolicy;
  if(n.owner&&policy==='closed')return;
  const sire=cohort.find(m=>m.sex==='male'&&m!==n&&(!m.campPen||api.campBreeder?.(m))&&gap(n,m)<2.8&&suitable(m,model)&&!related(n,m)&&
   (policy!=='paired'||n.breedingMate===m.id)&&(!n.breedingMate||n.breedingMate===m.id)&&(!m.breedingMate||m.breedingMate===n.id)&&api.line(n,m,false));
  if(!sire||!breedingChance(n,sire,now,api))return;
  const count=model.litter?Math.min(capacity-occupancy,Math.min(model.litter,2+Math.floor(api.hash(n.rng,Math.floor(now/DAY),654)*3))):1;
  n.birth={at:now+model.gestate*DAY,sire:sire.id,count,sireTraits:{...traitsOf(sire)},sireParents:(sire.parents??[]).slice(0,2)};
 }
}
function advanceNeeds(s,h,n,at,api,cohort){
 const model=LIVESTOCK[n.animal];
 if(!model||n.dead)return;
 const dt=Math.min(3,Math.max(0,at-n.last)),now=n.last+dt;
 if(dt<=1e-8)return;
 n.last=now;n.rng??=api.rng(n.id);n.traits??=uniqueTraits(s.seed+'|'+n.id);n.temper??=n.traits.temperament;
 const age=refreshStage(n,now,model),needs=dt/DAY,heat=api.hydration(n),baby=n.stage==='juvenile'?.56:1;
 const local=thermalLoad(n,api),energyCost=1+Math.min(.45,local.cold*.35)+(n.birth?.at? .06:0);
 n.food=clamp(n.food-needs*model.food*21*baby*energyCost*(.91+.18*traitsOf(n).build));
 n.water=clamp(n.water-needs*model.water*23*baby*heat*(1+Math.min(.22,local.heat*.21)));
 n.energy=clamp(n.energy-needs*23);
 if(n.dependentUntil>now&&n.parents&&n.animal!=='chicken'&&n.food<71){
  const dam=own(h.animals,n.parents[0]);
  if(dam&&!dam.dead&&dam.nursingUntil>now&&dam.food>40&&dam.water>39&&gap(n,dam)<1.15&&api.line(n,dam,false)){
   n.food=clamp(n.food+needs*39);dam.food=clamp(dam.food-needs*7);dam.water=clamp(dam.water-needs*5);
  }
 }
 const care=welfareTick(n,now,dt,api,local).cared;
 if(n.isolation&&!validIsolation(h,n,api)){delete n.isolation;n.task=null;}
 const anchor=valid(n.pasture)?n.pasture:{x:n.homeX,y:n.homeY};
 n.escaped=!!(n.owner&&n.shelter&&!n.follow&&!n.guide&&!n.isolation&&valid(anchor)&&gap(n,anchor)>(n.pasture?7.4:10.5));
 n.condition=clamp(n.condition+needs*(care?4:-23));
 n.hp=clamp(n.hp+needs*(n.food<=.1||n.water<=.1?-41:care&&n.energy>28?3:-3));
 if(n.hp<=0||age>=model.old){n.dead=true;n.deadAt=now;n.activity=n.hp<=0?(n.wounds>=8?'Died from injuries':n.illness>=8?'Died from illness':n.exposure>=20?'Died from exposure':'Died from deprivation'):'Died of age';delete n.task;return;}
 produce(s,h,n,now,dt,model,api,cohort);
}
function advanceStride(s,h,n,now,seconds,api,cohort,site,leader,active,offerings,clock){
 const model=LIVESTOCK[n.animal];if(!model||n.dead)return;
 const dt=Math.min(.36,Math.max(0,n.strideAt==null?seconds:(now-n.strideAt)*api.pace()));
 if(dt<=1e-8)return;
 n.strideAt=now;n.rng??=api.rng(n.id);
 if(api.ragdollLocked?.(n)){n.activity='Stunned';return;}
 if(n.subclassLockedUntil>s.time){n.activity='Chocked';return;}
 if(n.campLeash||n.civicLeash)return;
 const needs=dt/api.pace()/DAY;
 if(!n.owner){
  if(stepWildFright(n,now,dt,model,api,active))return;
  if(tameFromHeldStack(n,now,clock,dt,model,api,offerings))return;
 }
 if(site){wildAct(n,site,leader,cohort,now,dt,needs,model,api);return;}
 if(now>=(n.threatCheck??-Infinity)){const wasThreat=n.followThreat,calm=wasThreat?Math.min(.60,Math.max(0,api.calmFactor?.(n)??0)):0;n.threatCheck=now+paceStep(api,.33*(1-calm));n.followThreat=!!api.threat(n);if(wasThreat&&!n.followThreat&&calm&&n.task?.kind==='Fleeing'){n.task=null;n.evaluateAt=now;}if(n.followThreat&&(n.task?.kind!=='Fleeing'||gap(n,n.task)<.34)){n.task=null;n.evaluateAt=now;}}
 const handler=n.follow&&!n.isolation&&api.keeper(n.owner);
 const keeper=handler&&api.crookHeld(handler)?handler:null;
 if(n.follow&&!keeper)stopVoiceFollow(n);
 if(n.rider!=null){
  const r=api.keeper(n.owner);
  if(r?.role===n.rider&&r.livestockMount===n.id&&!r.inside&&!r.bodyCarry&&!r.bodyCart&&!r.rest&&n.hp>=24&&!n.isolation){
   n.x=r.x;n.y=r.y;n.activity='Carrying a rider';return;
  }
  if(r?.livestockMount===n.id)delete r.livestockMount;
  delete n.rider;
 }
 if(n.sale){
  if(n.sale.until<=now||!livestockFitForMarket(n)||n.followThreat||n.food<19||n.water<23||api.saleOpen?.(n,n.sale)===false){
   closeLivestockSale(n);
  }else{
   const spot=n.sale.at;
   if(spot&&gap(n,spot)>.25&&api.line(n,spot,false))api.move(n,spot,dt,model.walk*.65);
   n.activity='Waiting at the livestock market';
   return;
  }
 }
 if(!n.followThreat&&(n.socialUntil??0)>now)return;
 if(stepHerdCue(n,now,dt,model,api))return;
 if(keeper&&!n.followThreat&&n.water>23&&n.food>19){
  n.task=null;n.reason=null;followStride(s,h,n,keeper,cohort,now,dt,model,api);return;
 }
 if(!n.isolation&&n.guide?.until>now&&n.guide.id===n.shelter&&own(h.farms,n.guide.id)?.owner===n.owner&&!n.follow&&!n.followThreat){
  n.activity='Following the herder';n.task=null;
  api.move(n,n.guide,dt,model.walk);return;
 }
 // A committed task holds for several steps; a gate, emptied source or
 // obstacle invalidates it, then a short rejection lease permits alternatives.
 const t=n.task;let target=t;
 if((!t||t.until<=now||(n.water<26&&t.kind!=='Drinking')||(n.food<24&&t.kind==='Roaming'))&&(n.evaluateAt??0)<=now){
  n.evaluateAt=now+paceStep(api,.65);n.reason=null;target=evaluate(s,h,n,now,api,cohort);
  n.task=target;
  if(target)target.until=now+(target.source==='shelter'?9:5);
 }
 if(keeper&&!n.followThreat&&(!target||!(target.kind==='Drinking'||feedingKinds.includes(target.kind)))){
  n.task=null;followStride(s,h,n,keeper,cohort,now,dt,model,api);return;
 }
 if(target&&api.campSpace&&!api.campSpace(n,target)){delete n.task;return;}
 if(!target){n.activity=n.reason?'Searching':n.activity;return;}
 const d=gap(n,target),goal=target.kind==='Drinking'||feedingKinds.includes(target.kind)?.62:.28;
 n.activity=d<=goal?target.kind:target.kind==='Fleeing'?'Fleeing':target.kind==='Following'?'Following':'Walking to '+target.kind.toLowerCase();
 if(d>goal){
  if(target.source!=='shelter'&&now>=(target.checkAt??-Infinity)){
   target.checkAt=now+paceStep(api,.35);target.blocked=!api.line(n,target,false);
  }
  const old={x:n.x,y:n.y};
  if(!target.blocked)api.move(n,target,dt,target.kind==='Fleeing'?livestockFlightSpeed(n,model):model.walk*livestockMobility(n));
  target.tries=gap(n,old)<.001?(target.tries??0)+dt:0;
  if(target.tries>=1.1){
   if(target.id)n.reject={...Object.fromEntries(Object.entries(n.reject??{}).filter(([,v])=>v>now).slice(-4)),[target.id]:now+6};
   n.reason='Route blocked';delete n.task;
  }
  return;
 }
 if((target.kind==='Drinking'&&n.water<80||feedingKinds.includes(target.kind)&&n.food<81)&&now>=(n.nextMeal??0)){
  const water=target.kind==='Drinking',kind=water?'water':'food';
  const b=target.source==='trough'?own(h.troughs,target.id):null;
  let ate=false;
  if(target.source==='trough'){
   if(b&&b.owner===n.owner&&b[kind]>0&&api.trough(b.id)&&api.line(n,b,false)){if(water)b.water--;else takeLivestockTroughFeed(b);noteAnimalMeal(n,b.id,now);ate=true;}
  }else ate=api.consume(n,target,kind);
  if(ate){if(!water)noteLivestockMeal(n,now);if(water)n.water=clamp(n.water+42);else n.food=clamp(n.food+40*mealWear(n));n.nextMeal=now+1.2;}
  else{n.reason=water?'No reachable water':'No reachable feed';delete n.task;}
 }else if(['Resting','Roosting','Wallowing','Dust bathing'].includes(target.kind)){
  const sheltered=target.id&&n.inside===target.id;
  if(!target.id||sheltered)n.energy=clamp(n.energy+needs*(sheltered?108:72));
  else {n.reason='Shelter is blocked';delete n.task;}
 }
}
function startleLivestock(n,reason,now,api){
 if(!n.frightAt){
  if(n.taming?.count>0)n.taming.count--;
  n.task=null;n.wildSeekAt=now;delete n.wildMeal;delete n.offerVisit;delete n.frightGoal;
  n.frightRun=now+paceStep(api,1.25);
 }
 n.startledUntil=now+paceStep(api,2.3);
 n.frightAt={x:reason.x,y:reason.y};n.activity='Fleeing';
 return reason;
}
// An episode lasts until this animal personally gets clear. Overlapping
// sprinting, spells or predators extend it rather than spending extra bites.
export function livestockStartle(s,p,now,api,reach=5.35){
 const h=row(s);
 if(!h||!p||p.hp<=0||p.ghost||p.offline)return;
 for(const n of Object.values(h.animals)){
  if(n.dead||n.owner||n.inCart||n.campLeash||n.civicLeash||gap(n,p)>=reach||(n.inside??null)!==(p.inside??null)||!api.line(n,p,false))continue;
  startleLivestock(n,p,now,api);
 }
}
function stepWildFright(n,now,dt,model,api,players){
 if(now>=(n.wildThreatCheck??-Infinity)){
  n.wildThreatCheck=now+paceStep(api,.21);
  const source=api.threat(n)||api.noisyNear?.(n,players);
  if(source)startleLivestock(n,source,now,api);
 }
 const from=n.frightAt;if(!valid(from))return false;
 const nearDanger=n.startledUntil>now;
 if(n.frightGoal&&gap(n.frightGoal,from)<gap(n,from)){
  delete n.frightGoal;n.frightPlanAt=now;
 }
 if(n.frightGoal&&gap(n,n.frightGoal)<.4||!n.frightGoal&&now>=(n.frightPlanAt??-Infinity)){
  n.frightPlanAt=now+paceStep(api,.32);delete n.frightGoal;
  const distance=gap(n,from);
  if(distance<6.2||now<(n.frightRun??-Infinity)){
   const jitter=(api.hash(n.rng,0,3118)-.5)*.98;
   const direction=(distance>.08?Math.atan2(n.y-from.y,n.x-from.x):api.hash(n.rng,0,3119)*Math.PI*2)+jitter;
   for(const len of [3.4,1.7,.72]){
    for(const turn of wildTurn.slice(0,7)){
     const a=direction+turn,q={x:n.x+Math.cos(a)*len,y:n.y+Math.sin(a)*len};
     if(gap(q,from)>distance+.18&&(api.campSpace?.(n,q)??true)&&api.dry(q)&&api.wildLine(n,q)){n.frightGoal=q;break;}
    }
    if(n.frightGoal)break;
   }
  }
 }
 if(n.frightGoal&&gap(n,n.frightGoal)>=.4){
  const x=n.x,y=n.y;
  api.wildMove(n,n.frightGoal,dt*livestockFlightSpeed(n,model));
  if(Math.hypot(n.x-x,n.y-y)<.003)delete n.frightGoal;
  n.activity='Fleeing';return true;
 }
 if(nearDanger){n.activity='Alert';return true;}
 delete n.frightAt;delete n.frightGoal;delete n.frightRun;delete n.frightPlanAt;delete n.startledUntil;
 n.activity='Settling';n.task=null;return false;
}
const offerReach=5.1, contactReach=1.12, biteSpacing=2;
function offeringSeats(h,active,api,clock){
 if(!api.offering) return [];
 const samples=(h.offerSeats??={}),seats=[],seen=new Set();
 for(const p of active){
  const key=api.owner(p);if(!key)continue;seen.add(key);
  const prev=own(samples,key),moved=!prev||gap(p,prev)>.018||(p.inside??null)!==prev.inside;
  if(moved)samples[key]={x:p.x,y:p.y,inside:p.inside??null,since:clock};
  else if(clock-prev.since>=.35&&api.offering(p))seats.push(p);
 }
 for(const key of Object.keys(samples))if(!seen.has(key))delete samples[key];
 return seats;
}
function tameFromHeldStack(n,now,clock,dt,model,api,offerings){
 const visit=n.offerVisit;
 if(n.stage==='juvenile'||n.inside!=null||!offerings.length){delete n.offerVisit;return false;}
 const favorite=livestockFavorite(n.animal);
 let next=null;
 for(const p of offerings){
  if(p.inside!=null||Math.abs(p.x-n.x)>offerReach||Math.abs(p.y-n.y)>offerReach)continue;
  const key=api.owner(p),d=gap(p,n),prior=n.taming;
  if(d>offerReach||(prior?.owner&&prior.owner!==key&&prior.count>0&&now-(prior.fedAt??now)<DAY*.6))continue;
  const hands=api.offering(p)??[],stack=hands.find(o=>o.hand===visit?.hand&&o.item===visit.item&&visit.owner===key)??
   hands.find(o=>o.item===favorite)??hands[0];
  if(!stack||!api.line(n,p,false))continue;
  if(!next||key===visit?.owner||next.key!==visit?.owner&&(d<next.d-.001||Math.abs(d-next.d)<=.001&&key<next.key))next={p,key,stack,d};
 }
 if(!next){delete n.offerVisit;return false;}
 const {p,key,stack,d}=next;
 const current=visit&&visit.owner===key&&visit.hand===stack.hand&&visit.item===stack.item?visit:{owner:key,hand:stack.hand,item:stack.item};
 n.offerVisit=current;n.task=null;n.reason=null;
 if(d>contactReach){
  delete current.biteAt;
  n.activity='Approaching held food';
  const face=Math.atan2(n.y-p.y,n.x-p.x),slot=(api.hash(n.rng,0,3124)-.5)*.88;
  const angles=[face+slot,face,face+.55,face-.55];
  const q=angles.map(a=>({x:p.x+Math.cos(a)*.87,y:p.y+Math.sin(a)*.87})).find(q=>api.dry(q)&&api.wildLine(n,q));
  if(q)api.wildMove(n,q,model.walk*.61*dt*livestockMobility(n));
  else {delete n.offerVisit;return false;}
  return true;
 }
 n.activity='Sampling held food';
 if(d>.02){n.aimX=(p.x-n.x)/d;n.aimY=(p.y-n.y)/d;n.face=n.x>p.x?-1:1;}
 current.biteAt??=clock+biteSpacing;
 if(clock+1e-8<current.biteAt||!(api.canOfferAt??api.canReach)(p,n))return true;
 if(!api.takeHeld(p,stack.item,stack.hand)){delete n.offerVisit;return false;}
 const count=Math.min(4,(n.taming?.owner===key?n.taming.count:0)+1);n.food=clamp(n.food+15);
 if(count<4){n.taming={owner:key,count,fedAt:now};current.biteAt=clock+biteSpacing;return true;}
 n.owner=key;n.follow=false;n.familiarity=30;n.training??=0;n.group='herd:'+n.animal;n.task=null;
 n.homeX=n.x;n.homeY=n.y;n.activity='Tamed';
 for(const k of ['taming','offerVisit','followGoal','followTrail','wildMeal','reason'])delete n[k];
 return true;
}
export function tickHusbandry(s,now,players,api,seconds=.025){
 const h=row(s);if(!h||!Number.isFinite(now)||!(seconds>0))return;
 const active=players.filter(p=>valid(p)&&!p.offline&&p.hp>0),clock=api.offerClock?.()??now*api.pace();
 const offerings=offeringSeats(h,active,api,clock);
 const running=now>=(h.next??-Infinity),groups=new Map();
 if(running){
  h.next=now+paceStep(api,.24);
  survey(s,h,active,now,api);
 }
 const list=Object.values(h.animals),live=[],owners=new Map();
 for(const n of list){
  if(n.dead||!LIVESTOCK[n.animal])continue;
  live.push(n);
  if(n.inCart){
   const at=api.cartPosition?.(n.inCart,n.id);
   if(at&&valid(at)){n.x=at.x;n.y=at.y;n.activity='Travelling in a handcart';}
   else {delete n.inCart;n.homeX=n.x;n.homeY=n.y;n.activity='Unloaded';}
  }
  const key=n.owner?n.group+':'+n.owner:n.group;let g=groups.get(key);
  if(!g)groups.set(key,g=[]);g.push(n);
  if(n.owner&&n.follow&&!owners.has(n.owner)){const holder=api.keeper(n.owner);owners.set(n.owner,holder&&api.crookHeld(holder)?holder:null);}
 }
 ownerTrails(h,active.filter(p=>owners.get(api.owner(p))===p),api);
 if(running&&live.length){
  const count=Math.min(ticks,live.length),begin=(h.cursor??0)%live.length;
  for(let i=0;i<count;i++){
   const n=live[(begin+i)%live.length],key=n.owner?n.group+':'+n.owner:n.group;
   if(!n.dead&&n.owner)digestLivestockMeal(n,now);
   if(n.dead&&n.inCart){api.clearCartAnimal?.(n.inCart,n.id);delete n.inCart;}
   advanceNeeds(s,h,n,now,api,groups.get(key).filter(a=>!a.dead&&!a.inCart));
   if(n.dead&&n.inCart){api.clearCartAnimal?.(n.inCart,n.id);delete n.inCart;}
  }
  h.cursor=(begin+count)%live.length;
  for(const n of list)if(n.dead&&now-n.deadAt>DAY*.85)delete h.animals[n.id];
 }
 const near=[],far=[],picked=new Set();
 for(const n of live){
  if(n.dead||n.inCart)continue;
  let nearest=Infinity;
  for(const p of active){
   const dx=n.x-p.x,dy=n.y-p.y,d=dx*dx+dy*dy;if(d<nearest)nearest=d;
  }
  if(nearest<=WAKE_RANGE**2||owners.get(n.owner)&&n.follow)near.push({n,nearest,pet:!!owners.get(n.owner)&&n.follow});
  else far.push(n);
 }
 if(near.length>NEAR_MOVE)near.sort((a,b)=>Number(b.pet)-Number(a.pet)||a.nearest-b.nearest||a.n.id.localeCompare(b.n.id));
 for(const {n} of near.slice(0,NEAR_MOVE))picked.add(n);
 for(const {n} of near.slice(NEAR_MOVE))far.push(n);
 if(far.length){
  const at=(h.moveCursor??0)%far.length,n=Math.min(far.length,FAR_MOVE);
  for(let k=0;k<n;k++)picked.add(far[(at+k)%far.length]);
  h.moveCursor=(at+n)%far.length;
 }
 const leaders=new Map();
 // Lead actors move first so followers target their newest physical position.
 for(const [key,cohort] of groups){
  const site=!cohort[0].owner&&own(h.sites,cohort[0].group);
  if(!site||!cohort.some(n=>picked.has(n)))continue;
  const calm=cohort.filter(n=>!n.dead&&!n.frightAt&&!n.offerVisit&&!n.campLeash&&!n.civicLeash);
  const leader=wildPlan(site,calm,now,api);
  if(leader){leaders.set(key,leader);if(picked.delete(leader))advanceStride(s,h,leader,now,seconds,api,calm,site,leader,active,offerings,clock);}
 }
 for(const n of picked){
  const key=n.owner?n.group+':'+n.owner:n.group,site=!n.owner&&own(h.sites,n.group);
  advanceStride(s,h,n,now,seconds,api,groups.get(key),site,leaders.get(key),active,offerings,clock);
 }
}
const result=(ok,message)=>({ok,message});

// One live actor remains authoritative during sale, handling and cart travel.
// By-products are earned only from consumed meals, never from inspection.
export const livestockButchery=Object.freeze({chicken:[2,0,2],sheep:[4,2,0],cattle:[8,3,0],goat:[3,1,0],pig:[6,2,0],horse:[8,3,0]});
const husbandryEconomyOps=new Set(['collectManure','listLivestock','unlistLivestock','buyLivestock','processLivestock','loadLivestock','unloadLivestock','spreadCompost']);
function noteLivestockMeal(n,now){
 if(!n.owner||n.dead)return;
 n.manureCredit=clamp((n.manureCredit??0)+(n.animal==='cattle'||n.animal==='horse'?.50:n.animal==='pig'?.44:n.animal==='chicken'?.15:.30),0,5);
 n.digestsAt??=now+DAY*.055;
}
function digestLivestockMeal(n,now){
 if(!n.digestsAt||n.digestsAt>now)return;
 n.manure=clamp((n.manure??0)+(n.manureCredit??0),0,6);
 delete n.manureCredit;delete n.digestsAt;
}
function livestockLot(n,now){
 return {since:now,producer:n.id,grade:n.condition>=83&&n.hp>=90?3:n.condition>=62&&n.hp>=65?2:1};
}
function livestockQuote(n){
 const values={chicken:15,sheep:35,cattle:66,goat:28,pig:42,horse:105};
 const condition=(n.condition+n.hp)/2;
 return Math.max(4,Math.round((values[n.animal]??25)*(.54+condition*.007)*({juvenile:.61,adult:1,elderly:.63}[n.stage]??1)*
  (.91+clamp(n.training??0,0,100)*.0025+clamp(n.familiarity??0,0,100)*.0007)));
}
function resetLivestockHandling(n){
 n.follow=false;n.task=null;
 for(const k of ['guide','pasture','followGoal','followTrail','followLane','inPursuit','evaluateAt','herdCue'])delete n[k];
}
export function livestockFitForMarket(n){
 return !!n&&!n.dead&&!n.inside&&!n.inCart&&n.rider==null&&!n.riderRole&&n.stage!=='juvenile'&&
  !n.isolation&&!n.birth&&!(n.illness>=18)&&n.hp>=36&&!n.campLeash&&!n.campPen;
}
export function openLivestockSale(s,n,market,now,civic=false){
 if(!market||!n?.owner||n.sale?.until>now||!livestockFitForMarket(n))return null;
 if(n.sale)closeLivestockSale(n);
 const h=row(s),id='livestock-offer-'+(h.saleCount=(h.saleCount??0)+1);
 n.sale={id,market:market.id,price:livestockQuote(n),until:now+DAY,owner:n.owner,civic,
  at:{x:n.x,y:n.y},home:{x:n.homeX,y:n.homeY,shelter:n.shelter??null}};
 resetLivestockHandling(n);n.homeX=n.x;n.homeY=n.y;n.shelter=null;
 n.activity='Waiting at the livestock market';
 return n.sale;
}
export function closeLivestockSale(n){
 const offer=n.sale;if(!offer)return;
 if(offer.home&&n.owner===offer.owner){
  n.homeX=offer.home.x;n.homeY=offer.home.y;n.shelter=offer.home.shelter;
 }
 delete n.sale;n.evaluateAt=0;n.task=null;
}
export function finishLivestockSale(s,n,buyer,market,now,price,quote,pay,emit){
 const offer=n?.sale;
 if(!offer||offer.owner!==n.owner||buyer===n.owner||!buyer||market?.id!==offer.market||offer.until<=now||
  !Number.isSafeInteger(price)||price!==offer.price||((offer.civic||quote!=null)&&quote!==offer.id))
  return result(false,'There is no matching current sale. Inspect the animal at the market.');
 if(!livestockFitForMarket(n)||n.civicLeash||n.followThreat)return result(false,'This animal is unfit for sale.');
 if(!pay(offer))return result(false,'Trade not possible. Check available gold and the current seller.');
 const before=n.owner;
 const mate=own(row(s).animals,n.breedingMate);
 if(mate?.breedingMate===n.id)delete mate.breedingMate;
 n.owner=buyer;n.homeX=n.x;n.homeY=n.y;n.group='herd:'+n.animal;n.shelter=null;
 n.activity='New keeper';resetLivestockHandling(n);
 for(const k of ['sale','isolation','civicPen','civicLeash','recoverCivicAt','breedingMate','taming'])delete n[k];
 n.familiarity=0;
 emit?.('livestock.sold',{animal:n.id,market:market.id,price:offer.price,buyer,seller:before});
 return result(true,'Bought '+title(n.animal).toLowerCase()+' for '+offer.price+' gold.');
}
function tryLivestockEconomy(s,h,p,a,now,api,owner){
 if(a.op==='spreadCompost')return api.spreadCompost(p);
 if(a.op==='unloadLivestock'){
  const cart=api.ownedCart(p,a.id),n=cart&&own(h.animals,cart.livestockLoad);
  if(!n||n.dead||n.inCart!==cart.id)return result(false,'No live animal is loaded in this handcart.');
  const q=api.cartExit(p,cart);
  if(!q)return result(false,'No clear dry ground beside the cart. Move it before unloading.');
  n.x=q.x;n.y=q.y;n.homeX=q.x;n.homeY=q.y;n.activity='Unloaded from the handcart';delete n.inCart;delete cart.livestockLoad;
  return result(true,title(n.animal)+' unloaded beside the cart.');
 }
 const n=own(h.animals,a.id);
 if(!n||n.dead||n.inCart||!api.canReach(p,n))return result(false,'Stand within reach of the living animal.');
 if(n.rider||n.riderRole)return result(false,'Dismount before trading or working with this animal.');
 if(a.op==='buyLivestock')
  return finishLivestockSale(s,n,owner,api.animalMarket(p,n,n.sale?.market),now,a.qty,a.quote,
   offer=>api.payAnimal(p,offer,n),api.farmEvent);
 if(n.owner!==owner)return result(false,'Only the animal owner can do that.');
 if(a.op==='unlistLivestock'){closeLivestockSale(n);return result(true,'Animal withdrawn from sale.');}
 if(a.op==='listLivestock'){
  const offer=openLivestockSale(s,n,api.animalMarket(p,n),now);
  if(!offer)return result(false,'Bring a healthy mature unlisted animal beside an operating market.');
  return result(true,'Listed at the market for '+offer.price+' gold for one game day.');
 }
 if(a.op==='collectManure'){
  const job=own(h.farms,n.shelter)?.keeperJob;
  if(job?.phase==='pickup'&&job.animal===n.id&&job.product==='manure'&&n.manure<2)return result(false,'The remaining manure is reserved for the keeper.');
  if(!(n.manure>=1))return result(false,'No manure is ready to collect yet.');
  if(!api.receive(p,'manure',1,n.id,livestockLot(n,now)))return result(false,'Make room in your active inventory first.');
  n.manure--;
  return result(true,'Collected manure for composting at a Farmstead.');
 }
 if(a.op==='loadLivestock'){
  const cart=api.ownedCart(p,a.target);
  if(!cart||cart.livestockLoad||cart.bodyIds?.length||!api.nearCart(p,n,cart))return result(false,'Stand with the animal beside your unhitched handcart with a free livestock slot.');
  if(n.isolation||n.sale||n.birth||n.hp<45||n.animal!=='chicken'&&!(n.stage==='juvenile'&&['goat','sheep','pig'].includes(n.animal)))
   return result(false,'Only fit chickens or young goats, sheep and pigs can ride in the cart.');
  if(!api.cartRoom(cart))return result(false,'Leave cargo space free for the livestock crate.');
  cart.livestockLoad=n.id;n.inCart=cart.id;n.homeX=n.x;n.homeY=n.y;
  resetLivestockHandling(n);n.shelter=null;n.inside=null;n.activity='Travelling in a handcart';
  return result(true,'Animal loaded. Hitch the cart to travel. Use it with the crook held to unload.');
 }
 if(a.op==='processLivestock'){
  const lots=livestockButchery[n.animal],farm=own(h.farms,n.shelter);
  if(!lots||n.stage==='juvenile'||n.birth||n.sale||n.isolation||n.illness>=18||farm?.owner!==owner)
   return result(false,'Only a healthy mature, non-pregnant, unlisted animal assigned to your farm may be processed.');
  if(a.good!=='confirmed')return result(false,'Confirm at a fitted Farmstead work area.');
  const [meat,hide,feather]=lots,pack={meat:n.condition>=65?meat:Math.max(1,Math.floor(meat*.67)),
   ...(hide?{hide}:{}),...(feather?{feather}:{})};
  const output=api.processAnimal(p,n,farm,pack,livestockLot(n,now));
  if(!output)return result(false,'Bring the animal inside your fitted Farmstead and check that there is room by the work area.');
  n.dead=true;n.deadAt=now;n.activity='Processed';n.processedAt=now;n.productPile=output.id;
  resetLivestockHandling(n);
  api.farmEvent('livestock.processed',{animal:n.id,shelter:farm.id,goods:pack,pile:output.id});
  return result(true,'Processed '+title(n.animal).toLowerCase()+'. Collect the goods from the pile.');
 }
 return result(false,'Choose a farm economy action.');
}


/* Phase 2: a farm links existing property, a trough and a storehouse.
   A job has a reservation OR actual cargo, never a second stock ledger. */
const farmLimit=8,nestLimit=12,serviceBatch=5,STOCK_KINDS=['water','food'];
const productNames={egg:'farmEgg',wool:'rawWool',milk:'freshMilk',manure:'manure'};
const farmRoleNames={keeper:'Livestock keeper',herder:'Herder'};
function farmsIn(s){return Object.values(row(s)?.farms??{});}
const getFarm=(s,id)=>own(row(s)?.farms,id);
const farmMembers=(h,f)=>Object.values(h.animals).filter(n=>!n.dead&&n.owner===f.owner&&n.shelter===f.id);
function farmAmount(n,good,now){
 const model=LIVESTOCK[n?.animal];
 if(good==='manure')return n&&!n.dead&&!n.inCart&&!n.isolation?Math.floor(n.manure??0):0;
 return n&&!n.dead&&!n.inCart&&!n.isolation&&n.stage!=='juvenile'&&model?.[good]&&
  (good==='wool'||n.sex==='female'&&(good!=='milk'||n.lactatesUntil>now))?Math.floor(n.products[good]??0):0;
}
function farmReserve(s,store,good){
 let units=0;
 for(const f of farmsIn(s)){
  const j=f.keeperJob;
  if((j?.kind==='refill'||j?.kind==='care')&&j.phase==='pickup'&&j.store===store&&j.good===good)units+=j.qty;
 }
 return units;
}
function farmRoster(s,n){
 const f=getFarm(s,n?.husbandryWork?.id),job=n?.husbandryWork?.role;
 return f&&Object.hasOwn(farmRoleNames,job)&&f[job]===n.id?f:null;
}
function herdClear(h,f){
 for(const n of farmMembers(h,f))if(n.guide?.id===f.id){delete n.guide;delete n.task;delete n.evaluateAt;}
}
function farmCargoRoom(h,trough,good){
 let reserved=0;
 for(const f of Object.values(h.farms??{})){
  const j=f.keeperJob;
  if(j?.kind==='refill'&&j.trough===trough.id&&(j.binGood??(j.good==='water'?'water':'food'))===good)reserved+=j.phase==='pickup'?j.qty:(good==='food'?foodAmount(j.cargo,livestockFeedItem):j.cargo?.water??0);
 }
 return Math.max(0,TROUGH_CAP-(trough[good]??0)-reserved);
}
function farmEndJob(s,h,f,role,message,api){
 const key=role+'Job',j=f[key],n=api.worker(f[role]);
 if(j?.cargo&&Object.values(j.cargo).some(x=>x>0)){
  api.recover(f,n,j);
  j.cargo={};
 }
 if(n&&n.workCargoJob===j?.key)api.pose(n,null);
 if(role==='herder')herdClear(h,f);
 delete f[key];f[role+'Reason']=message;f[role+'Next']=api.time()+3.5;
}
function farmRelease(s,h,f,role,message,api){
 farmEndJob(s,h,f,role,message,api);
 const n=api.worker(f[role]);
 if(n?.husbandryWork?.id===f.id){
  delete n.husbandryWork;delete n.husbandryPassage;
  if(n.job===f.id){n.job=null;delete n.advisorEmployment;}
 }
 delete f[role];
}
function farmAudit(s,api){
 const h=row(s);if(!h?.farms||api.time()<(h.farmCheckAt??0))return;
 h.farmCheckAt=api.time()+.65;
 for(const f of farmsIn(s)){
  const principal=api.principal(f.owner),shelter=api.shelter(f.id);
  if(principal&&shelter&&api.unavailable(principal)){
   f.paused=true;
   for(const role of Object.keys(farmRoleNames))if(f[role+'Job'])farmEndJob(s,h,f,role,'Farm suspended while the proprietor is incapacitated.',api);
   continue;
  }
  delete f.paused;
  const valid=principal&&shelter&&api.authorization(principal,f);
  if(!valid){
   for(const role of Object.keys(farmRoleNames))farmRelease(s,h,f,role,'The farm lost its shelter or authority.',api);
   // Previously collected eggs remain physical even if the shelter is lost.
   if(f.nest>0){api.recover(f,null,{cargo:{farmEgg:f.nest}});f.nest=0;}
   for(const n of farmMembers(h,f)){delete n.pasture;delete n.guide;}
   delete h.farms[f.id];continue;
  }
  if(f.trough&&!api.fixture(f.trough)){
   if(f.keeperJob)farmEndJob(s,h,f,'keeper','The trough was removed.',api);
   const old=own(h.troughs,f.trough);
   if(old?.food>0||old?.water>0)api.recover(f,old,{cargo:{...livestockTroughFeedBag(old),...(old.water>0?{water:old.water}:{})}});
   delete h.troughs[f.trough];delete f.trough;
  }
  for(const role of Object.keys(farmRoleNames)){
   const n=api.worker(f[role]);if(!f[role])continue;
   if(!api.eligible(n,f,true)){
    farmRelease(s,h,f,role,'Worker is no longer available.',api);continue;
   }
   if(f[role+'Job']&&(api.busy(n)||!api.onShift(n))){
    // A queued pasture request stays queued on an ordinary shift change.
    farmEndJob(s,h,f,role,api.busy(n)?'Interrupted. Carried goods were left for recovery.':'Off shift. Carried goods were left for recovery.',api);
   }
  }
 }
}
function farmAction(s,p,a,api){
 const h=row(s),owner=api.owner(p),f=getFarm(s,a.id);
 if(!h||!owner||!api.acting(p))return result(false,'A living wayfarer with Animal husbandry enabled must manage the farm.');
 if(a.op==='farmRegister'){
  const site=api.shelter(a.id),shed=own(h.shelters,a.id);
  if(!site||site.type!=='farmstead'||shed?.owner!==owner)return result(false,'Fit and own a Farmstead before registering a farm.');
  if(f)return result(false,'This shelter is already registered as a farm.');
  if(farmsIn(s).length>=farmLimit)return result(false,'This realm has reached its farm limit.');
  const draft={id:site.id,owner,role:p.role,flag:api.flag(site),x:site.x,y:site.y,nest:0,request:null,pastures:{}};
  if(!api.authorization(p,draft)||!api.manage(p,draft))return result(false,'Stand by your fitted shelter in a settlement where you manage jobs.');
  (h.farms??={})[draft.id]=draft;
  return result(true,'Farm registered. Link a storehouse and trough, then assign workers.');
 }
 if(!f||f.owner!==owner||!api.authorization(p,f)||!api.manage(p,f))return result(false,'Stand near your own farm shelter with permission to manage this settlement.');
 if(a.op==='farmGranary'){
  if(typeof a.target!=='string'||!a.target)return result(false,'Choose a granary or No granary.');
  const target=a.target==='none'?null:a.target;
  if(target&&(!api.granary||!api.granary(f,target)))return result(false,'Choose an accessible granary belonging to this settlement.');
  if((f.granary??null)===target)return result(true,'Already linked.');
  if(f.keeperJob)farmEndJob(s,h,f,'keeper','Farm links changed; in-transit goods were left for recovery.',api);
  if(target)f.granary=target;else delete f.granary;
  f.keeperNext=0;return result(true,target?'Granary linked as a feed source. Keep a storehouse for water and other goods.':'Granary unlinked.');
 }
 if(a.op==='farmStore'||a.op==='farmTrough'){
  const store=a.op==='farmStore',key=store?'store':'trough',target=a.target;
  if(target===f[key])return result(true,'Already linked.');
  if(store&&!(api.mainStore??api.store)(f,target))return result(false,'Choose an accessible storehouse belonging to this settlement.');
  const t=store?null:api.trough(f,target);
  if(!store&&!t)return result(false,'Choose your own nearby outdoor livestock trough.');
  if(!store&&farmsIn(s).some(q=>q!==f&&q.trough===target))return result(false,'This trough already serves another farm.');
  if(!store&&!own(h.troughs,target)&&Object.keys(h.troughs).length>=HUSBANDRY_TROUGHS)return result(false,'The realm has reached its stocked-trough limit.');
  if(f.keeperJob)farmEndJob(s,h,f,'keeper','Farm links changed; in-transit goods were left for recovery.',api);
  f[key]=target;
  if(t&&!own(h.troughs,t.id))h.troughs[t.id]={id:t.id,owner,x:t.x,y:t.y,food:0,water:0};
  f.keeperNext=0;
  return result(true,store?'Storehouse linked.':'Trough linked.');
 }
 if(a.op==='farmAssign'||a.op==='farmRemoveWorker'||a.op==='farmCancel'){
  const role=a.good;
  if(!Object.hasOwn(farmRoleNames,role))return result(false,'Choose livestock keeper or herder.');
  if(a.op==='farmCancel'){
   if(role==='herder')f.request=null;
   if(!f[role+'Job'])return result(true,'No work is in progress.');
   farmEndJob(s,h,f,role,'Cancelled. Any carried goods were left for recovery.',api);f[role+'Next']=api.time()+12;
   return result(true,'Work cancelled. Carried goods, if any, are recoverable.');
  }
  if(a.op==='farmRemoveWorker'){
   farmRelease(s,h,f,role,'No worker assigned.',api);
   return result(true,'Worker released. Carried goods, if any, are recoverable.');
  }
  const n=api.worker(a.target);
  if(n&&f[role]===n.id)return result(true,'Worker already assigned.');
  if(!api.eligible(n,f,false))return result(false,'Choose a settled, unassigned adult resident, not a leader, guard or another worker.');
  if(f[role])farmRelease(s,h,f,role,'Worker reassigned.',api);
  api.hire(n,f,role);f[role]=n.id;f[role+'Next']=0;f[role+'Reason']='Ready for work.';
  return result(true,farmRoleNames[role]+' assigned: '+n.name+'.');
 }
 if(a.op==='farmSetPasture'||a.op==='farmDrive'){
  if(!['A','B'].includes(a.good))return result(false,'Choose pasture A or B.');
  if(a.op==='farmSetPasture'){
   if(!api.pasture(f,p))return result(false,'Stand on dry, open ground within the settlement and within 10 tiles of the shelter.');
   if(f.herderJob)farmEndJob(s,h,f,'herder','Pasture moved. The herder will try the new destination.',api);
   f.pastures[a.good]={x:p.x,y:p.y};return result(true,'Pasture '+a.good+' marked at your feet.');
  }
  if(!f.herder)return result(false,'Assign a herder first.');
  if(!f.pastures[a.good])return result(false,'Mark that pasture first.');
  if(f.herderJob)farmEndJob(s,h,f,'herder','Preparing the new pasture route.',api);
  f.request=a.good;f.herderNext=0;
  return result(true,'The herder will move assigned livestock to pasture '+a.good+' on shift.');
 }
 if(a.op==='farmBreeding'){
  if(!['open','paired','closed'].includes(a.good))return result(false,'Choose a breeding policy.');
  f.breedingPolicy=a.good;
  return result(true, a.good==='closed'?'New breeding paused. Existing pregnancies continue.':a.good==='paired'?'Only individually matched animals may breed.':'Eligible compatible animals may now pair.');
 }
 if(a.op==='farmEgg'){
  if(!api.atNest(p,f))return result(false,'Go inside the fitted shelter to collect from the nest.');
  if(f.nest<=0)return result(false,'No eggs in the nest yet.');
  if(f.nest<=Number(f.keeperJob?.kind==='nest'&&f.keeperJob.phase==='pickup'))return result(false,'The remaining egg is reserved for the keeper.');
  if(!api.receive(p,'farmEgg',1,f.id,{since:api.calendar(),producer:f.id,grade:2}))return result(false,'Make room for an egg first.');
  f.nest--;return result(true,'Collected one egg from the nest.');
 }
 return result(false,'Choose a farm action.');
}
function farmJob(s,h,f,role,n,now,api){
 const key=f.id+':'+role,base={key,phase:'pickup',start:api.time(),cargo:{},standX:n.x,standY:n.y,standAt:api.time()};
 const herd=farmMembers(h,f);
 if(role==='herder'){
  const name=f.request??f.activePasture,point=f.pastures[name];
  if(!point){f.herderReason='Mark a pasture and send the herd there.';return null;}
  if(!api.pasture(f,point)){f.herderReason='The marked pasture is blocked or flooded.';return null;}
  const candidates=herd.filter(q=>!q.follow&&!q.isolation&&(f.request||q.escaped||gap(q,point)>5.3&&!q.inside));
  if(!candidates.length){f.herderReason=herd.length?'The herd is settled; no strays to retrieve.':'Assign your animals to this shelter first.';return null;}
  const reference=candidates.sort((a,b)=>gap(a,n)-gap(b,n)||a.id.localeCompare(b.id))[0];
  return {...base,kind:'drive',phase:'gather',pasture:name,who:candidates.map(o=>o.id),reference:reference.id,tail:[]};
 }
 const store=api.store(f,f.store),t=api.trough(f,f.trough),bin=t&&own(h.troughs,t.id);
 if(!store){f.keeperReason='Link an accessible storehouse.';return null;}
 for(const good of STOCK_KINDS){
  if(!herd.length||!bin||bin[good]>6)continue;
  const sources=good==='food'?(api.feedStores?.(f)??[store]):[store];
  for(const source of sources){
   const key=good==='food'?Object.keys(source.stock??{}).find(k=>livestockFeedItem(k)&&api.free(source,k)>0):'water';
   if(!key)continue;
   const qty=Math.min(serviceBatch,farmCargoRoom(h,bin,good),api.free(source,key));
   if(qty>0)return {...base,kind:'refill',store:source.id,trough:t.id,good:key,binGood:good,qty};
  }
 }
 // The keeper notices symptoms, not a hidden clinical diagnosis.
 const patient=herd.find(q=>gap(n,q)<16&&(q.illness>8||q.wounds>7)&&!(q.treatedUntil>now));
 if(patient&&api.free(store,'rag')>=1)return {...base,kind:'care',store:store.id,animal:patient.id,good:'rag',qty:1};
 if(f.nest>0&&api.room(store,'farmEgg')>0)return {...base,kind:'nest',store:store.id,good:'farmEgg',qty:1};
 for(const animal of herd){
  for(const product of ['wool','milk','egg','manure']){
   if(farmAmount(animal,product,now)>0&&api.room(store,productNames[product])>0)
    return {...base,kind:'product',store:store.id,animal:animal.id,product,good:productNames[product],qty:1};
  }
 }
 f.keeperReason=!herd.length?'Assign livestock to this shelter first.':!bin?'Link an outdoor trough.':
  STOCK_KINDS.some(g=>bin[g]<=6)?'The storehouse is out of unreserved food or water.':
  patient?'An animal shows signs of ill health; add Rag bandages to the linked storehouse.':
  Object.keys(productNames).some(g=>api.room(store,productNames[g])<1)?'The storehouse is full.':'Supplies stocked; waiting for available products.';
 return null;
}
function farmStep(s,n,dt,now,api){
 const h=row(s),f=farmRoster(s,n);if(!h||!f)return false;
 const role=n.husbandryWork.role,jkey=role+'Job';
 if(f.paused||!api.eligible(n,f,true)||api.busy(n)||!api.onShift(n))return false;
 let j=f[jkey];
 if(!j&&api.time()>=(f[role+'Next']??0)){
  f[role+'Next']=api.time()+2.5;
  j=f[jkey]=farmJob(s,h,f,role,n,now,api)??undefined;
 }
 if(!j)return true;
 const why=role+'Reason',fail=message=>farmEndJob(s,h,f,role,message,api),
  moving=message=>{f[why]=message;return true;};
 const time=api.time();
 const reach=(target,kind)=>{
  const [id,d]=api.progress(n,target,kind);
  if(j.kind!=='drive'&&(j.progressKey!==id||d<(j.bestDist??Infinity)-.24)){
   j.progressKey=id;j.bestDist=d;j.standAt=time;
  }
  return api.walk(n,target,kind,dt);
 };
 if(j.kind==='drive'&&gap(n,{x:j.standX,y:j.standY})>.24){j.standX=n.x;j.standY=n.y;j.standAt=time;}
 if(time-j.start>82||time-j.standAt>11&&!(j.kind==='drive'&&j.waiting&&time-j.waiting<10)){
  fail('Route blocked or took too long. Check entrances, gates and access.');
  f[role+'Next']=time+16;return true;
 }
 if(j.kind==='drive'){
  const point=f.pastures[j.pasture],crew=j.who.map(id=>own(h.animals,id)).filter(q=>q&&!q.dead&&q.owner===f.owner&&q.shelter===f.id&&!q.follow&&!q.isolation);
  if(!point||!api.pasture(f,point)||!crew.length){fail('No reachable pasture or eligible animals.');return true;}
  if(j.phase==='gather'){
   const leader=crew.find(q=>q.id===j.reference)??crew[0];
   if(!reach(leader,'animal'))return moving('Walking to the herd.');
   j.phase='leading';j.standAt=time;
  }
  const tail=j.tail,last=tail.at(-1);
  if(!last||gap(n,last)>.75){tail.push({x:n.x,y:n.y,seq:(last?.seq??0)+1});if(tail.length>28)tail.shift();}
  const leadPoint=tail.at(-1);
  for(const [i,o] of crew.entries()){
   const offset=i*2.399963,radius=.42+.28*Math.sqrt(i),destination={x:point.x+radius*Math.cos(offset),y:point.y+radius*Math.sin(offset)};
   if(gap(o,point)<1.8&&gap(n,point)<1.4){
    o.pasture={...point};delete o.guide;continue;
   }
   const tag=o.guide?.id===f.id?o.guide:null;
   let trail=tag&&tail.find(q=>q.seq===tag.seq);
   if(!trail)trail=tail.reduce((a,b)=>gap(o,b)<gap(o,a)?b:a,leadPoint);
   if(gap(o,trail)<.55)trail=tail.find(q=>q.seq>trail.seq)??leadPoint;
   const q=gap(n,point)<.62&&trail===leadPoint&&gap(o,leadPoint)<1.6&&api.pasture(f,destination)?destination:trail;
   o.guide={id:f.id,x:q.x,y:q.y,seq:trail.seq,until:now+1.8};
  }
  if(crew.every(o=>gap(o,point)<1.8)&&reach(point,'open')){
   f.activePasture=j.pasture;f.request=null;
   fail('Herd delivered to pasture '+j.pasture+'.');return true;
  }
  if(crew.some(o=>gap(o,n)>3.9)||gap(n,point)<.65){
   j.waiting??=time;
   return moving('Waiting for the herd to catch up.');
  }
  delete j.waiting;reach(point,'open');return moving('Leading the herd to pasture '+j.pasture+'.');
 }
 const store=api.store(f,j.store);
 if(!store){fail('Linked storehouse is unavailable.');return true;}
 if(j.kind==='care'){
  const animal=own(h.animals,j.animal);
  if(!livestockNeedsTreatment(animal)||animal.owner!==f.owner||animal.shelter!==f.id||animal.treatedUntil>now){fail('Animal no longer needs this treatment. Recover any supplies left near the keeper.');return true;}
  if(j.phase==='pickup'){
   if(!reach(store,'store'))return moving('Walking to the storehouse for a Rag bandage.');
   if(!api.prepare(n,j,store))return moving('Picking up a Rag bandage.');
   if(!api.pickup(store,j,'rag',Math.min(1,api.available(store,'rag',j.qty)))){fail('The reserved Rag bandage is unavailable.');return true;}
   j.phase='deliver';j.standAt=time;api.pose(n,j.cargo,j.key);
   return moving('Carrying a Rag bandage to the animal.');
  }
  if(!reach(animal,'animal'))return moving('Carrying a Rag bandage to the animal.');
  if(j.cargo.rag!==1){fail('No Rag bandage reached the animal.');return true;}
  delete j.cargo.rag;applyAnimalCare(animal,now);
  fail('Applied a Rag bandage. The animal still needs food, water and rest.');return true;
 }
 if(j.kind==='refill'){
  const t=api.trough(f,j.trough),bin=own(h.troughs,j.trough);
  if(!t||!bin||bin.owner!==f.owner){fail('Linked trough is unavailable.');return true;}
  const binGood=j.binGood??(j.good==='water'?'water':'food');
  if(j.good==='food'){
   // An unfinished pre-update pickup can target a surviving concrete lot.
   const legacyKey=j.phase==='pickup'?Object.keys(store.stock??{}).find(k=>livestockFeedItem(k)&&api.free(store,k)>0):firstFoodItem(j.cargo,livestockFeedItem);
   if(!legacyKey){fail('No original feed remains in this delivery.');return true;}
   j.good=legacyKey;j.binGood=binGood;
  }
  if(j.phase==='pickup'){
   if(!reach(store,'store'))return moving('Walking to the storehouse for '+j.good+'.');
   const qty=Math.min(j.qty,api.available(store,j.good,j.qty));
   if(!api.prepare(n,j,store))return moving('Picking up '+j.good+' at the storehouse.');
   // The capacity and stock reservation becomes physical cargo here.
   const taken=api.pickup(store,j,j.good,qty);
   if(!taken){fail('Reserved supplies are no longer available.');return true;}
   j.phase='deliver';j.standAt=time;api.pose(n,j.cargo,j.key);
   return moving('Carrying '+taken+' '+j.good+' to the trough.');
  }
  if(!reach(t,'trough'))return moving('Carrying '+(j.cargo[j.good]??0)+' '+j.good+' to the trough.');
  const qty=binGood==='food'?transferLivestockTroughFeed(bin,j.cargo,TROUGH_CAP-bin.food):Math.min(j.cargo.water??0,TROUGH_CAP-bin.water);
  if(qty>0&&binGood==='water'){bin.water+=qty;j.cargo.water-=qty;}
  fail(qty>0?'Delivered '+qty+' '+j.good+'.':'Trough is full. Extra supplies were left for recovery.');return true;
 }
 if(j.phase==='pickup'){
  const nest=j.kind==='nest',source=nest?api.shelter(f.id):own(h.animals,j.animal);
  if(!source||!nest&&(source.owner!==f.owner||source.shelter!==f.id||farmAmount(source,j.product,now)<1)||nest&&f.nest<1){
   fail('The reserved product is no longer ready.');return true;
  }
  if(!reach(source,nest?'nest':'animal'))return moving(nest?'Walking to the nest.':'Walking to collect '+j.product+'.');
  if(api.room(store,j.good)<1){fail('Storehouse is full.');return true;}
  if(!api.prepare(n,j,source))return moving(nest?'Collecting an egg.':'Collecting '+j.product+'.');
  if(nest)f.nest--;else if(j.product==='manure')source.manure--;else source.products[j.product]--;
  j.cargo[j.good]=1;api.farmStamp(j,j.cargo,j.good,f.flag,{...(nest?{since:now,producer:f.id,grade:2}:livestockLot(source,now))});j.phase='deliver';j.standAt=time;api.pose(n,j.cargo,j.key);
  return moving('Carrying '+j.good+' to the storehouse.');
 }
 if(!reach(store,'store'))return moving('Carrying '+j.good+' to the storehouse.');
 const moved=api.deposit(store,j);
 fail(moved?'Product stored.':'The storehouse is full. Recover the product near the keeper.');
 return true;
}
function farmPanel(s,p,api){
 const h=row(s),owner=api.owner(p);
 if(!owner||!h)return null;
 const sites=Object.values(h.shelters).filter(q=>q.owner===owner&&gap(p,q)<=7).map(q=>{
  const f=getFarm(s,q.id),site=api.shelter(q.id);
  if(!site)return null;
  const scope=f??{id:q.id,owner,flag:api.flag(q),x:q.x,y:q.y};
  if(!api.authorization(p,scope)||!api.manage(p,scope))return null;
  if(!f)return {id:q.id,label:api.label(q.id),registered:false};
  const shift=part=>{const n=api.worker(f[part]);return n?{id:n.id,name:n.name,onDuty:api.onShift(n),reason:f[part+'Reason']??'',job:f[part+'Job']?.phase??null}:null;};
  const bin=own(h.troughs,f.trough),store=api.store(f,f.store),animals=farmMembers(h,f);
  return {id:f.id,label:api.label(q.id),registered:true,keeper:shift('keeper'),herder:shift('herder'),
   nest:f.nest,breedingPolicy:f.breedingPolicy??'open',activePasture:f.activePasture??null,queued:f.request??null,pastures:['A','B'].filter(k=>Boolean(f.pastures[k])),
   atNest:api.atNest(p,f),herd:animals.length,needs:animals.filter(n=>n.food<34||n.water<39).length,
   forage:Object.fromEntries(['A','B'].flatMap(k=>f.pastures[k]&&api.pastureReport?[[k,api.pastureReport(f.pastures[k])]]:[])),
   unwell:animals.filter(n=>n.illness>8||n.wounds>7||n.exposure>20).length,
   strays:animals.filter(n=>n.escaped).length,
   store:f.store??null,granary:f.granary??null,granaries:api.choices(f,'granary'),trough:f.trough??null,levels:bin?{food:bin.food,water:bin.water}:null,
   supply:store?{food:(api.feedStores?.(f)??[store]).reduce((sum,d)=>sum+Object.keys(d.stock??{}).reduce((n,k)=>n+(livestockFeedItem(k)?api.free(d,k):0),0),0),water:api.free(store,'water')}:null,
   stores:api.choices(f,'store'),troughs:api.choices(f,'trough'),workers:api.choices(f,'worker')};
 }).filter(Boolean);
 return {sites};
}
export const farmOps=Object.freeze({action:farmAction,audit:farmAudit,work:farmStep,reserved:farmReserve,panel:farmPanel,
 releaseWorker:(s,n,api)=>{const f=farmRoster(s,n);if(f)farmRelease(s,row(s),f,n.husbandryWork.role,'Worker reassigned. Recover any cargo they carried.',api);}});

export function livestockAction(s,p,a,now,api){
 const owner=api.owner(p);
 if(!owner||p.hp<=0||p.ghost||p.offline)return result(false,'A living wayfarer must handle livestock.');
 if(!row(s))activateHusbandry(s);
 const h=row(s);
 // Keep compatibility with older hosted clients; this is no longer a switch.
 if(a.op==='enable')return result(true,'Animal husbandry is always available.');
 if(husbandryEconomyOps.has(a.op))return tryLivestockEconomy(s,h,p,a,now,api,owner);
 if(a.op==='dropHand')return api.dropHeld?.(p,a.hand)?result(true,'Set the held item on the ground.'):result(false,'You are not holding an animal care item.');
 if(a.op==='shelter'){
  const b=api.shelter(a.id);if(!b||b.type!=='farmstead'||!api.canShelter(p,b))return result(false,'Only an owned Farmstead can be fitted for livestock.');
  if(own(h.shelters,b.id))return result(false,'This shelter is already fitted.');
  if(Object.keys(h.shelters).length>=HUSBANDRY_SHELTERS)return result(false,'This realm has reached its shelter limit.');
  if(!api.spend(p,{wood:2,fiber:2}))return result(false,'Fitting the shelter needs 2 Wood and 2 Fiber from your active inventory.');
  h.shelters[b.id]={id:b.id,owner,x:b.x,y:b.y,capacity:b.capacity};
  return result(true,'Livestock shelter ready. Lead animals here, then assign them to it.');
 }
 if(a.op==='stock'){
  const good=a.good==='water'?'water':'food';
  if(good==='food'&&!livestockFeedItem(a.good))return result(false,'Hold grain, berries, bread or other suitable feed for the trough.');
  const t=api.trough(a.id);
  if(!t||!api.canTrough(p,t))return result(false,'Stand next to your own livestock trough.');
  let q=own(h.troughs,t.id);
  if(!q&&Object.keys(h.troughs).length>=HUSBANDRY_TROUGHS)return result(false,'This realm has reached its stocked-trough limit.');
  if(q&&q.owner!==owner)return result(false,'This trough’s supplies belong to another wayfarer.');
  const wanted=Number.isSafeInteger(a.qty)&&a.qty>=1?Math.min(a.qty,5):1;
  const room=q?farmCargoRoom(h,q,good):TROUGH_CAP;
  if(!room&&q?.[good]<TROUGH_CAP)return result(false,'The remaining space is reserved for an incoming delivery.');
  // takeHeld is the authority for a matching item in either hand or the bucket.
  const amount=Math.min(wanted,1,room);
  if(amount<1||!api.takeHeld?.(p,a.good))return result(false,'The trough is full, or you lack supplies in your active inventory.');
  if(!q)h.troughs[t.id]=q={id:t.id,owner,x:t.x,y:t.y,food:0,water:0};
  if(good==='food')addLivestockTroughFeed(q,a.good,amount);else q.water+=amount;
  return result(true,'Stocked '+amount+' '+a.good+' in the trough.');
 }
 if(a.op==='empty'){
  const q=own(h.troughs,a.id),t=api.trough(a.id);if(!q||q.owner!==owner||!t||!api.canTrough(p,t))return result(false,'Stand beside your own stocked trough.');
  const good=a.good;if(!['food','water'].includes(good)||!q[good])return result(false,'There is none left in that trough.');
  const item=good==='food'?firstFoodItem(livestockTroughFeedBag(q),livestockFeedItem):good;
  if(!item||!api.receive(p,item,1,t.id))return result(false,'Make space in your inventory first.');
  if(good==='food')takeLivestockTroughFeed(q);else q.water--;
  if(!q.food&&!q.water&&!Object.values(h.farms??{}).some(f=>f.trough===q.id))delete h.troughs[q.id];
  return result(true,'Took one '+item+' from the trough.');
 }
 const n=own(h.animals,a.id);
 if(!n||n.dead||n.inCart||!api.canReach(p,n))return result(false,'Move within reach of a living animal.');
 if(n.campLeash||n.campPen)return result(false,'This animal is restrained by a hostile camp.');
 if(n.civicLeash||n.civicPen)return result(false,'A settlement herder is responsible for this animal.');
 if(a.op==='handFeed'||a.op==='tame'||a.op==='offer'){
  const item=(a.item?heldAnimalItem(p,null,a.item):heldAnimalItem(p))?.item??(p.earthHands==='bucket'?'water':null),feed=livestockFeedItem(item);
  if(n.rider!=null)return result(false,'Dismount before offering anything.');
  if(n.owner&&n.owner!==owner)return result(false,'Only the animal’s owner can feed it by hand.');
  if(!n.owner)return result(false,n.frightAt?'It is spooked. Back away and let it settle.':'Hold suitable raw feed, crouch, and stay still. The animal will come to you.');
  if(!feed&&item!=='water')return result(false,'Hold food or water in a hand first.');
  const good=feed?'food':'water';
  if(n[good]>88)return result(false,'It does not need that right now.');
  if(!api.takeHeld?.(p,item))return result(false,'Hold one unit in your hand first.');
  n[good]=clamp(n[good]+40);
  if(feed)noteLivestockMeal(n,now);
  n.task=null;n.familiarity=clamp((n.familiarity??0)+2);
  return result(true,feed?'The animal ate from your hand.':'The animal drank from your hand.');
 }
 if(n.owner!==owner)return result(false,'Only the animal’s owner can do that.');
 if(a.op==='dismount'){
  if(n.rider!==p.role||p.livestockMount!==n.id)return result(false,'You are not riding this horse.');
  delete n.rider;delete p.livestockMount;n.activity='Resting';n.task=null;
  return result(true,'Dismounted.');
 }
 if(a.op==='mount'){
  const previous=own(h.animals,p.livestockMount);
  if(p.livestockMount&&(!previous||previous.dead||previous.rider!==p.role||previous.owner!==owner))delete p.livestockMount;
  if(n.animal!=='horse'||n.stage!=='adult'||(n.training??0)<45)return result(false,'Riding requires a trained adult horse (45% Training).');
  if(n.rider!=null||p.livestockMount||n.isolation||n.sale||n.inCart||n.hp<62||n.food<27||n.water<32||n.energy<44||n.condition<52||
   p.bodyCarry||p.bodyCart||p.tradeCart||p.carryIce||p.inside||p.rest||p.rescue||p.ghost||!api.dry(n)||api.threat(n))
   return result(false,'The horse must be rested and healthy, outdoors and free of other duties. Put down any loads or carts.');
  n.rider=p.role;n.aimX=p.aimX??1;n.aimY=p.aimY??0;p.livestockMount=n.id;p.x=n.x;p.y=n.y;p.goal=null;p.task=null;
  n.task=null;n.follow=false;n.activity='Carrying a rider';
  return result(true,'Mounted. Ride outdoors; tired horses slow to a walk.');
 }
 if(n.rider!=null)return result(false,'Dismount before handling this animal.');
 if(a.op==='groom'||a.op==='train'){
  const training=a.op==='train',skill=training?'training':'familiarity';
  if(now<(n.nextSocial??0))return result(false,'Give the animal a little time before handling it again.');
  if(n.hp<50||n.water<26||n.food<26||n.isolation||['Fleeing','Alert'].includes(n.activity))return result(false,'A calm, cared-for animal is needed.');
  if(training&&(n.stage!=='adult'||(n.familiarity??0)<35||n.energy<30))return result(false,'Train an adult only after building trust and letting it rest.');
  if((n[skill]??0)>=100)return result(false,training?'Fully trained.':'Fully familiar with you.');
  n[skill]=clamp((n[skill]??0)+(training?8+(n.temper??.5)*4:11));
  if(training)n.energy=clamp(n.energy-8);else n.energy=clamp(n.energy+2);
  n.nextSocial=now+DAY*.08;n.socialUntil=now+.7;n.task=null;
  n.activity=training?'Handling practice':'Being groomed';
  return result(true,(training?'Training: ':'Trust: ')+Math.floor(n[skill])+'%.');
 }
 if(a.op==='breeding'){
  n.breeding=n.breeding===false;
  return result(true,n.breeding?'New breeding permitted.':'New breeding paused; existing pregnancy is not affected.');
 }
 if(a.op==='pair'){
  const old=own(h.animals,n.breedingMate);
  if(a.target==='none'){
   delete n.breedingMate;if(old?.breedingMate===n.id)delete old.breedingMate;
   return result(true,'Breeding match cleared.');
  }
  const other=own(h.animals,a.target);
  if(!other||other.dead||other.owner!==owner||other===n||other.animal!==n.animal||other.sex===n.sex||
   other.stage!=='adult'||n.stage!=='adult'||related(n,other)||gap(n,other)>9)
   return result(false,'Choose a nearby, unrelated adult of the same species and opposite sex.');
  const prior=own(h.animals,other.breedingMate);
  if(prior?.breedingMate===other.id)delete prior.breedingMate;
  if(old?.breedingMate===n.id)delete old.breedingMate;
  n.breedingMate=other.id;other.breedingMate=n.id;
  return result(true,'Breeding match set. The pair still needs suitable conditions.');
 }
 if(a.op==='inspect'){
  if(n.illness>8)n.diagnosed=true;
  const signs=livestockSymptoms(n);
  return result(true,signs.length?'Signs: '+signs.join(', ')+(n.diagnosed?' (herd sickness).':'.'):'No obvious health problems.');
 }
 if(a.op==='treat'){
  if(!livestockNeedsTreatment(n))return result(false,'No wounds or illness require treatment.');
  if((n.treatedUntil??0)>now)return result(false,'Care is already underway. Keep it fed, watered and sheltered.');
  if(!api.takeHeld?.(p,'rag'))return result(false,'Hold one Rag bandage in a free hand first.');
  applyAnimalCare(n,now);
  return result(true,'Applied care. Keep the animal fed, watered and rested.');
 }
 if(a.op==='quarantine'){
  if(n.isolation){delete n.isolation;n.task=null;return result(true,'Isolation ended.');}
  const occupied=new Set(Object.values(h.animals).filter(m=>m!==n&&!m.dead).flatMap(m=>[m.shelter,m.inside,m.isolation]));
  const q=best(n,Object.values(h.shelters).filter(o=>o.id===a.target&&o.owner===owner&&o.id!==n.shelter&&gap(o,n)<3.4&&!occupied.has(o.id)&&api.shelter(o.id)),()=>true);
  if(!q)return result(false,'Fit a separate empty shelter within nine tiles before isolating this animal.');
  n.isolation=q.id;n.follow=false;n.task=null;delete n.guide;delete n.followTrail;delete n.followGoal;
  n.evaluateAt=now;
  return result(true,'The animal will walk to isolation. Give it food and water by hand.');
 }
 if(n.isolation&&['stay','follow','assign'].includes(a.op))return result(false,'End isolation first.');
 if(a.op==='follow'||a.op==='stay')return result(false,'Hold a shepherd’s crook and give a nearby voice cue.');
 if(a.op==='assign'){
  const q=best(n,Object.values(h.shelters).filter(o=>o.id===a.target&&o.owner===owner&&gap(o,n)<=3.4&&api.shelter(o.id)&&
   !Object.values(h.animals).some(m=>m.id!==n.id&&!m.dead&&m.isolation===o.id)),()=>true);
  if(!q)return result(false,'Bring the animal near an owned livestock shelter.');
  if(Object.values(h.animals).filter(o=>!o.dead&&o.shelter===q.id&&o.id!==n.id).length>=q.capacity)return result(false,'That shelter is full.');
  n.shelter=q.id;n.homeX=q.x;n.homeY=q.y;n.follow=false;n.task=null;delete n.guide;delete n.pasture;
  return result(true,'Shelter assigned. The animal can seek it when tired.');
 }

 if(a.op==='collect'){
  const what=a.good,model=LIVESTOCK[n.animal];
  if(!['egg','wool','milk'].includes(what)||!model[what]||n.stage==='juvenile'||what==='milk'&&(!(n.lactatesUntil>now)||n.sex!=='female'))
   return result(false,'This animal cannot provide that product.');
  if(!(n.products[what]>=1))return result(false,'Nothing is ready to collect.');
  const job=own(h.farms,n.shelter)?.keeperJob;
  if(job?.phase==='pickup'&&job.animal===n.id&&job.product===what&&n.products[what]<2)return result(false,'That product is reserved for the keeper.');
  const item=what==='egg'?'farmEgg':what==='wool'?'rawWool':'freshMilk';
  if(!api.receive(p,item,1,n.id,livestockLot(n,now)))return result(false,'Make room in your active inventory first.');
  n.products[what]--;
  return result(true,'Collected '+what+'.');
 }
 return result(false,'Choose an animal care action.');
}
export function husbandryView(s,allow,owns,seeHandler=()=>false){
 const h=row(s);if(!h)return null;
 return {version:1,
  animals:Object.fromEntries(livestockAnimals(s).filter(allow).map(n=>[n.id,{
   id:n.id,animal:n.animal,sex:n.sex,nickname:n.nickname,favoriteFood:livestockFavorite(n.animal),tameProgress:n.owner?null:owns(n.taming?.owner)?n.taming.count:0,startled:!!(n.frightAt||n.startledUntil),x:n.x,y:n.y,aimX:n.aimX,aimY:n.aimY,face:n.face,inside:n.inside??null,stage:n.stage,bornAt:n.bornAt,
   owner:n.owner?(owns(n.owner)?n.owner:'other'):null,hp:n.hp,food:n.food,water:n.water,energy:n.energy,condition:n.condition,
   activity:n.activity,reason:n.reason,...(n.campLeash&&seeHandler(n.campLeash)?{campLeash:n.campLeash}:{}),...(n.campPen?{campCaptive:true}:{}),...(n.civicLeash&&seeHandler(n.civicLeash)?{civicLeash:n.civicLeash}:{}),...(n.civicPen?{civicCaptive:true}:{}),frameTrait:traitsOf(n).build,coatTrait:traitsOf(n).coat,
   ...(n.owner&&owns(n.owner)?{traits:traitsOf(n),familiarity:n.familiarity??0,training:n.training??0,breeding:n.breeding,
    breedingMate:n.breedingMate,parents:n.parents,ancestors:n.ancestors}:{}),rider:n.rider,symptoms:livestockSymptoms(n),diagnosed:owns(n.owner)&&!!n.diagnosed,
   isolation:owns(n.owner)?n.isolation:null,wounds:n.wounds??0,exposure:n.exposure??0,escaped:!!n.escaped,manure:owns(n.owner)?Math.floor(n.manure??0):0,sale:n.sale?{id:n.sale.id,market:n.sale.market,price:n.sale.price,until:n.sale.until,civic:!!n.sale.civic}:null,products:{...n.products},lactatesUntil:n.lactatesUntil,follow:n.follow,birth:n.birth?{at:n.birth.at}:null,shelter:n.shelter
  }])),
  shelters:Object.fromEntries(Object.entries(h.shelters).filter(([,o])=>owns(o.owner)||allow(o))
   .map(([id,o])=>[id,owns(o.owner)?o:{id,x:o.x,y:o.y,capacity:o.capacity}])),
  troughs:Object.fromEntries(Object.entries(h.troughs).filter(([,o])=>owns(o.owner)).map(([id,o])=>[id,{...o}]))};
}
