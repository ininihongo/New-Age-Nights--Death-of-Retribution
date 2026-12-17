import {territoryAt} from './territory.mjs';
import {foundationCapacity} from './character-foundations.mjs';
// Seeded wilderness ecology. Coordinates are stable across chart annexes.
import {DAY,realmCalendarTime,SIDE,cellKey,chunkAt,terrain,hash,distance,sitesFor,wetPlacementTile,sameRealmLand,realmLocalCoordinates} from './world.mjs';

export const WILD_BEASTS=Object.freeze({
 wolf:{label:'Ash wolf',shape:'hound',color:'#77798c',accent:'#d2bc89',hp:35,damage:7,time:.96,range:1.12,sight:8.2,speed:3.35,loot:{hide:1,meat:1}},
 tusker:{label:'Thornback tusker',shape:'tusk',color:'#815c47',accent:'#e6d3a3',hp:58,damage:13,time:1.53,range:1.3,sight:6,speed:2.75,loot:{hide:1,meat:2}},
 spider:{label:'Mire silkspinner',shape:'spider',color:'#6a5881',accent:'#d6a9d9',hp:32,damage:8,time:.86,range:1.07,sight:6.7,speed:3.15,loot:{fiber:2}},
 crawler:{label:'Flint-shell crawler',shape:'shell',color:'#819398',accent:'#b9d6c2',hp:72,damage:12,time:1.65,range:1.22,sight:5.8,speed:2.35,loot:{stone:2}},
 slime:{label:'Dross ooze',shape:'ooze',color:'#668f5a',accent:'#c6d784',hp:39,damage:8,time:1.24,range:1.05,sight:5.8,speed:2.45,loot:{fiber:1}},
 manticore:{label:'Cinder manticore',shape:'stinger',color:'#a9624e',accent:'#e5a66f',hp:78,damage:16,time:1.47,range:1.4,sight:8.5,speed:3.0,loot:{hide:2,crystal:1}},
 raptor:{label:'Reed raptor',shape:'raptor',color:'#608284',accent:'#e3b76a',hp:22,damage:5,time:1.04,range:1.08,sight:7.2,speed:3.6,loot:{hide:1,meat:1}},
});
// Ooze colors are separate ecologies. A saved old dross ooze is green.
export const OOZE_PROFILES=Object.freeze({
 green:{label:'Green ooze',shape:'ooze',color:'#739b54',accent:'#c5de7f',hp:31,damage:7,time:1.32,speed:1.48,line:'melee',fire:1.55,melee:1,loot:{fiber:1}},
 orange:{label:'Orange ooze',shape:'ooze',color:'#bd6b31',accent:'#ffc36c',hp:40,damage:11,time:1.45,speed:1.54,line:'ranged',fire:1,melee:1,loot:{fiber:1}},
 red:{label:'Red ooze',shape:'ooze',color:'#a84942',accent:'#ffa185',hp:62,damage:23,time:.94,speed:2.25,line:'melee',fire:1.20,melee:1,loot:{fiber:2}},
 blue:{label:'Blue ooze',shape:'ooze',color:'#488fb4',accent:'#9de9f7',hp:23,damage:21,time:1.70,speed:1.72,line:'ranged',fire:0,melee:1.65,loot:{fiber:1}}
});
export const oozeType=n=>n?.wild==='slime'?(Object.hasOwn(OOZE_PROFILES,n.oozeColor)?OOZE_PROFILES[n.oozeColor]:OOZE_PROFILES.green):null;
export const oozeMass=n=>1+Math.min(8,Math.max(0,n?.oozeAbsorbed??0))*.055;
export const oozeStrength=n=>1+Math.min(8,Math.max(0,n?.oozeAbsorbed??0))*.075;
export function oozeTint(hex,n){
 const dark=Math.min(.35,(Number.isFinite(n?.oozeAbsorbed)?n.oozeAbsorbed:0)*.04);
 if(dark<=0)return hex;
 return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-dark)+21*dark).toString(16).padStart(2,'0')).join('');
}
export function configureOoze(s,n,color='green'){
 if(!Object.hasOwn(OOZE_PROFILES,color))color='green';
 const q=OOZE_PROFILES[color];
 return Object.assign(n,{wild:'slime',oozeColor:color,oozeAbsorbed:0,creature:q.label,hp:q.hp,maxHp:q.hp,
  food:100,water:100,stamina:100,nextHit:0});
}
const wildBiomes={forest:['wolf','tusker','spider','raptor','orc','goblin'],
 grass:['wolf','tusker','raptor','green','red','orc','goblin'],
 hill:['wolf','crawler','manticore','orc','orange','hobgoblin'],
 peak:['crawler','manticore','red'],sand:['crawler','green','orange','raptor','goblin'],
 river:['blue','blue','raptor']};
export const HOSTILE_GROUP_RANGES=Object.freeze({
 wolf:[2,5],tusker:[2,4],spider:[3,6],crawler:[2,5],manticore:[1,3],raptor:[2,9],
 green:[5,9],orange:[3,6],red:[1,3],blue:[3,6],
 orc:[3,5],goblin:[6,11],hobgoblin:[3,5],raid:[3,6],war:[4,10]
});
export const WAR_KIN=Object.freeze({
 Orc:{hp:64,speed:.86,melee:16,ranged:15,recovery:1.24,bowRecovery:1.52,formerHp:56},
 Goblin:{hp:33,speed:1.17,melee:6,ranged:8,recovery:.88,bowRecovery:1.24,formerHp:42}
});
export function smartHostileKin(n){
 if(n?.warKind==='Orc'||n?.warKind==='Goblin')return n.warKind;
 if(n?.warKind)return null;
 return /^Orc\b/.test(n?.creature??'')?'Orc':/^(?:Briar )?Goblin\b/i.test(n?.creature??'')?'Goblin':null;
}
const ORC_CHIEFTAIN_CLASSES=Object.freeze(['melee','ranged','magic']);
const ORC_CHIEFTAIN_TIER=Object.freeze({melee:1,ranged:2,magic:3});
export function orcChieftainClass(n){
 if(!n?.chieftain||smartHostileKin(n)!=='Orc')return null;
 return ORC_CHIEFTAIN_CLASSES.includes(n.chieftainClass)?n.chieftainClass:'magic';
}
// The office is separate from the actor's species and equipment. Fresh
// chiefs get a persistent world/actor roll. Already-crowned legacy chiefs
// keep their mage role and everything they genuinely own.
export function equipOrcChieftain(n,seed=null){
 if(!orcChieftainClass(n))return false;
 if(!ORC_CHIEFTAIN_CLASSES.includes(n.chieftainClass)){
  const key=wildNameSeed(String(n.id??'orc-chieftain'));
  n.chieftainClass=seed===null?'magic':ORC_CHIEFTAIN_CLASSES[Math.floor(hash(seed,key,0,8351)*ORC_CHIEFTAIN_CLASSES.length)];
 }
 n.tier=ORC_CHIEFTAIN_TIER[n.chieftainClass];n.militia=false;
 return true;
}
const packCount=224,wildPacksPerSurvey=2,wildSpawnAudits=new WeakMap(),bandCircles=new WeakMap();
const wildNameSeed=k=>[...k].reduce((n,a)=>Math.imul(n,31)+a.charCodeAt(0),41);
export function seededHostileSize(seed,x,y,kind,salt=0){
 const [min,max]=HOSTILE_GROUP_RANGES[kind]??[2,5];
 return min+Math.min(max-min,Math.floor(hash(seed,x,y,999+wildNameSeed(kind)+salt)*(max-min+1)));
}
export const wildType=n=>oozeType(n)??(n?.wild&&Object.hasOwn(WILD_BEASTS,n.wild)?WILD_BEASTS[n.wild]:null);
export const wildFoes=(a,b)=>a!==b&&(!!oozeType(a)||!!oozeType(b)||((!!wildType(a)||!!wildType(b))&&a.wild!==b.wild));
export const wildWeapon=beast=>({damage:beast.damage,time:beast.time,line:'melee',stat:'strength',range:beast.range});
export function wildHabitat(s,cx,cy){
 const ox=cx*SIDE,oy=cy*SIDE,h=realmLocalCoordinates(s,ox,oy),[a,b]=chunkAt(h.x,h.y);
 if(Math.abs(a)+Math.abs(b)<2||sitesFor(s,cx,cy,s.settlementGen)||hash(h.seed,a,b,995)<.65)return null;
 const x=ox+4.5+Math.floor(hash(h.seed,a,b,996)*7),y=oy+4.5+Math.floor(hash(h.seed,a,b,997)*7);
 const biome=terrain(s,x,y);
 const coast=biome==='sand'&&[[0,-3],[0,3],[-3,0],[3,0]].some(([u,v])=>terrain(s,x+u,y+v)==='ocean');
 const types=coast?[...wildBiomes.sand,'blue','blue']:wildBiomes[biome];
 if(!types)return null;
 const species=types[Math.floor(hash(h.seed,a,b,998)*types.length)];
 const primary=seededHostileSize(h.seed,a,b,species);
 const mixed=species==='orc'&&hash(h.seed,a,b,1002)<.46;
 const goblins=mixed?seededHostileSize(h.seed,a,b,'goblin',17):0;
 const [min,max]=HOSTILE_GROUP_RANGES[species], [gMin,gMax]=HOSTILE_GROUP_RANGES.goblin;
 return {x,y,cx,cy,species,size:primary+goblins,min:min+(mixed?gMin:0),max:max+(mixed?gMax:0),primary,goblins,
  phase:hash(h.seed,a,b,1000)*2*Math.PI,chief:species==='orc'&&hash(h.seed,a,b,1001)<.42};
}
export function scoutWildPacks(s,p,blocked,spawn,finalize){
 const [cx,cy]=chunkAt(p.x,p.y),at=cellKey(cx,cy),prev=wildSpawnAudits.get(p);
 if(prev?.pos===at&&s.time<prev.next)return;
 wildSpawnAudits.set(p,{pos:at,next:s.time+4});
 const fauna=Object.values(s.foes).filter(n=>wildType(n)||n.bandId);
 const bands=s.hostileBands??={},occupied=new Map();
 let live=0;
 for(const n of fauna){
  if(!n.dead&&n.hp>0)live++;
  if(!n.packSite)continue;
  let group=occupied.get(n.packSite);
  if(!group)occupied.set(n.packSite,group=[]);
  if(n.dead&&!Number.isFinite(n.wildFellDay))n.wildFellDay=realmCalendarTime(s)/DAY;
  group.push(n);
 }
 if(live>=packCount)return;
 const now=realmCalendarTime(s)/DAY;
 let found=0;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const h=wildHabitat(s,cx+dx,cy+dy);
  if(!h||distance(p,h)<11||distance(p,h)>29||territoryAt(s,h.x,h.y))continue;
  const site=cellKey(h.cx,h.cy),id='wild:'+site,prior=occupied.get(site);
  if(prior?.some(n=>!n.dead||now-(n.wildFellDay??now)<6)||bands[id]?.members.some(key=>s.foes[key]?.hp>0))continue;
  if(bands[id]?.settled||prior?.some(n=>n.camp))continue;
  if(prior?.length&&Object.values(s.players).some(a=>!a.offline&&distance(a,h)<11))continue;
  const spots=[];
  // Try a deterministic fan of nearby legal locations. Do not shrink the
  // seeded group just because some of its first positions fall in a river.
  for(let i=0;i<72&&spots.length<h.size;i++){
   const a=h.phase+i*2.399963229728653,r=1.10+Math.sqrt(i)*.72;
   const q={x:h.x+Math.cos(a)*r,y:h.y+Math.sin(a)*r};
   if(sameRealmLand(s,h,q)&&!wetPlacementTile(s,q.x,q.y)&&!blocked(s,q.x,q.y)&&
      !territoryAt(s,q.x,q.y)&&spots.every(t=>distance(t,q)>.78))spots.push(q);
  }
  if(spots.length!==h.size||live+spots.length>packCount)continue;
  if(prior)for(const old of prior)delete s.foes[old.id];
  const band=bands[id]={id,kind:h.species,min:h.min,max:h.max,seededSize:h.size,members:[],x:h.x,y:h.y,turn:0,moveAt:s.time+.6,...(h.goblins?{mixed:true}:{})};
  for(const [i,q] of spots.entries()){
   const key=id+':'+i,n=spawn(key,q);
   const kin=i>=h.primary&&h.goblins?'Goblin':{orc:'Orc',goblin:'Goblin',hobgoblin:'Hobgoblin'}[h.species],beast=WILD_BEASTS[h.species];
   Object.assign(n,{bandId:id,packSite:site,den:{x:h.x,y:h.y},wanderAt:s.time+1+i*.22});
   if(kin){
    const chief=kin==='Orc'&&h.chief&&i===0,job=chief?'chieftain':i%3===1?'forager':i%3===2?'scout':'warrior';
    Object.assign(n,{warKind:kin,creature:kin+' '+job,chieftain:chief,advisor:chief,bandJob:job,
     hp:WAR_KIN[kin]?.hp??49,maxHp:WAR_KIN[kin]?.hp??49,
     tier:job==='scout'?2:1,weapon:s.earnedRealmGearVersion===1?null:job==='scout'?'bow':kin==='Orc'?'greatclub':'axe'});
    if(chief){n.weapon=null;equipOrcChieftain(n,s.seed);}
   }else if(beast)Object.assign(n,{wild:h.species,creature:beast.label,hp:beast.hp,maxHp:beast.hp});
   else configureOoze(s,n,h.species);
   finalize?.(n);band.members.push(key);
  }
  live+=spots.length;if(++found>=wildPacksPerSurvey)return;
 }
}
// Only independent roaming parties can merge. Camp and campaign allegiance
// belongs to the diplomacy system; a neighboring rival is not a recruit.
export function mergeWildWarbands(s,orc,goblin){
 const table=s.hostileBands,lead=table?.[orc.bandId],tail=table?.[goblin.bandId];
 if(!lead||!tail||lead===tail||lead.kind!=='orc'||tail.kind!=='goblin'||lead.mixed||
    lead.settled||tail.settled||lead.mergedInto||tail.mergedInto||
    distance(orc,goblin)>6.5||!sameRealmLand(s,orc,goblin))return false;
 const units=band=>band.members.map(id=>s.foes[id]).filter(n=>n?.hp>0&&!n.dead);
 const a=units(lead),b=units(tail),free=n=>!n.camp&&!n.flag&&!n.event&&!n.frontierNeed&&!n.battleRally&&!n.combat;
 if(!a.length||!b.length||a.length+b.length>16||a.some(n=>!free(n))||b.some(n=>!free(n)||distance(n,orc)>14))return false;
 for(const n of b){n.bandId=lead.id;lead.members.push(n.id);}
 // Keep the old den and roster as the respawn anchor for the original pack.
 lead.mixed=true;lead.min=HOSTILE_GROUP_RANGES.orc[0]+HOSTILE_GROUP_RANGES.goblin[0];
 lead.max=HOSTILE_GROUP_RANGES.orc[1]+HOSTILE_GROUP_RANGES.goblin[1];
 tail.mergedInto=lead.id;
 return true;
}
const WAR_BAND_INFLUENCE=23,WAR_BAND_BOUNDS=33,WAR_BAND_PATIENCE=58,GOBLIN_MORALE_LOSSES=2;
const bandActor=n=>n?.hp>0&&!n.dead&&!n.camp&&!n.flag&&!n.event&&!!smartHostileKin(n);
function roamingBand(s,n){
 const band=n?.bandId&&s.hostileBands?.[n.bandId];
 return band&&!band.settled&&!band.mergedInto&&['orc','goblin'].includes(band.kind)?band:null;
}
function bandMembers(s,band){
 return [...new Set(band.members??[])].map(id=>s.foes[id])
  .filter(n=>bandActor(n)&&n.bandId===band.id);
}
export function goblinBandMembers(s,band){
 return band?.kind==='goblin'&&!band.settled&&!band.mergedInto?bandMembers(s,band):[];
}
function bandChief(s,band,members=bandMembers(s,band)){
 return members.find(n=>n.id===band.leader&&n.chieftain&&smartHostileKin(n)==='Orc')??
  members.find(n=>n.chieftain&&smartHostileKin(n)==='Orc')??null;
}
// This check is used by damage, targeting, and friendly fire, rather than
// running a separate combat model or deciding a result at range.
export function rivalWildWarbands(s,a,b){
 if(!a?.bandId||!b?.bandId||a.bandId===b.bandId||a.camp||b.camp||a.flag||b.flag||a.event||b.event)return false;
 const from=roamingBand(s,a),to=roamingBand(s,b);
 return !!(from&&to&&from.clash?.other===to.id&&to.clash?.other===from.id);
}
function endBandClash(s,band,pause=14){
 const other=s.hostileBands?.[band.clash?.other];
 if(other?.clash?.other===band.id){delete other.clash;other.parleyUntil=s.time+pause;}
 delete band.clash;band.parleyUntil=s.time+pause;
}
function crownBandOrc(s,band,n){
 const newlyCrowned=!n.chieftain;
 band.leader=n.id;band.kind='orc';
 Object.assign(n,{chieftain:true,advisor:true,bandJob:'chieftain',orcJob:'chieftain',creature:'Orc chieftain'});
 equipOrcChieftain(n,newlyCrowned?s.seed:null);
}
function takeBandSurvivors(s,winner,loser,chief){
 const incoming=bandMembers(s,loser),retinue=bandMembers(s,winner);
 endBandClash(s,loser);endBandClash(s,winner);
 loser.mergedInto=winner.id;delete loser.harass;delete winner.harass;
 // Keep each old den's original roster and each actor's packSite so save
 // reload and revisiting the old den can never respawn living members.
 for(const n of incoming){
  if(n!==chief&&n.chieftain){
   Object.assign(n,{chieftain:false,advisor:false,bandJob:'warrior',orcJob:'warrior',creature:'Orc warrior',tier:1,...(!n.earnedKit?{weapon:'greatclub'}:{})});
  }
  if(!(winner.members??=[]).includes(n.id))winner.members.push(n.id);
  n.bandId=winner.id;delete n.battleRally;delete n.battleRetreat;delete n.goblinFear;delete n.goblinDrift;
 }
 const kin=new Set([...retinue,...incoming].map(smartHostileKin));
 if(kin.size>1)winner.mixed=true;
 if(chief)crownBandOrc(s,winner,chief);
}
function bannerWords(s,n,message,log){
 if(Object.values(s.players??{}).some(p=>!p.offline&&!p.ghost&&p.hp>0&&distance(p,n)<21))log(message);
}
// Called only by real damage. For succession a grown/settled camp is
// deliberately excluded: those factions have their own established rules.
export function wildBandDamage(s,source,target,lethal,log=()=>{}){
 if(!target?.bandId||!source?.id)return;
 const attacker=s.foes[source.id];
 if(!bandActor(attacker))return;
 const losing=roamingBand(s,target);
 if(!losing)return;
 if(rivalWildWarbands(s,attacker,target)){
  losing.clash.lastHit=s.time;
  if(lethal&&losing.clash.dominance)losing.clash.losses=(losing.clash.losses??0)+1;
  s.hostileBands[attacker.bandId].clash.lastHit=s.time;
  // Count only real Goblin casualties inflicted by this rival in this clash.
  // Hunger, unrelated battles, and losses before issuing the challenge do not count.
  if(lethal&&losing.kind==='goblin'&&smartHostileKin(target)==='Goblin'){
   losing.clash.goblinLosses=Math.min(GOBLIN_MORALE_LOSSES,(losing.clash.goblinLosses??0)+1);
   // Give a beaten band time to yield before the next full attack cycle.
   // Schedule the ordinary parley check; its proximity and force rules still apply.
   if(losing.clash.goblinLosses>=GOBLIN_MORALE_LOSSES&&s.director)
    s.director.wildBandAuditAt=Math.min(s.director.wildBandAuditAt??Infinity,s.time+.12);
  }
 }
 if(!lethal||!target.chieftain||smartHostileKin(target)!=='Orc'||target.camp||target.flag||target.event)return;
 const winning=roamingBand(s,attacker);
 const kin=smartHostileKin(attacker);
 const members=bandMembers(s,losing);
 endBandClash(s,losing,24);
 if(kin==='Orc'){
  if(winning&&winning!==losing&&bandChief(s,winning)===attacker){
   takeBandSurvivors(s,winning,losing,attacker);
  }else{
   // A regular Orc is the chief of the party they won, not their old
   // party. No other chief is removed and no followers appear at a camp.
   if(winning&&winning!==losing)winning.members=winning.members.filter(id=>id!==attacker.id);
   if(!(losing.members??=[]).includes(attacker.id))losing.members.push(attacker.id);
   attacker.bandId=losing.id;
   if(new Set([...members,attacker].map(smartHostileKin)).size>1)losing.mixed=true;
   delete attacker.battleRally;delete attacker.battleRetreat;
   crownBandOrc(s,losing,attacker);
  }
  bannerWords(s,target,'An Orc took command after killing the chieftain.',log);
  return;
 }
 if(kin==='Goblin'){
  const candidates=members.filter(n=>smartHostileKin(n)==='Orc').sort((a,b)=>a.id.localeCompare(b.id));
  if(candidates.length){
   const local=realmLocalCoordinates(s,target.x,target.y);
   const pick=Math.floor(hash(local.seed,Math.floor(local.x),Math.floor(local.y),
    17411+wildNameSeed(target.id)+wildNameSeed(attacker.id))*candidates.length);
   crownBandOrc(s,losing,candidates[pick]);
   bannerWords(s,target,'A Goblin slew the chief. Another Orc took command.',log);
  }else{
   delete losing.leader;
   bannerWords(s,target,'The chieftain fell. No Orc remained to take command.',log);
  }
 }
}
function closestBandPair(s,a,b){
 // Use the actual member positions to detect separated columns. At most
 // the occupants of these two present bands are examined.
 let near=null,best=Infinity;
 for(const n of a)for(const o of b){
  if((n.inside??null)!==(o.inside??null))continue;
  const dx=n.x-o.x,dy=n.y-o.y,gap=dx*dx+dy*dy;
  if(gap<best&&sameRealmLand(s,n,o)){near=[n,o];best=gap;}
 }
 return near&&{a:near[0],b:near[1],gap:Math.sqrt(best)};
}
function bandVitality(units){
 return units.reduce((sum,n)=>sum+(smartHostileKin(n)==='Orc'?1.4:1)*
  Math.max(.25,Math.min(1,n.hp/Math.max(1,n.maxHp??n.hp))),0);
}
function viableSubmission(s,loserBand,loser,winner,chief){
 const state=loserBand.clash;
 if(!loser.length||!winner.length)return false;
 // Goblins can yield to a nearby living chief before losing a majority.
 // Orc-led rivals still use the older strength/attrition rules.
 if(loserBand.kind==='goblin'&&state.goblinLosses>=GOBLIN_MORALE_LOSSES&&
    loser.every(n=>smartHostileKin(n)==='Goblin')&&
    loser.some(n=>distance(n,chief)<=12&&sameRealmLand(s,chief,n)))return true;
 if(winner.length<=loser.length)return false;
 const losses=loser.length<=1||loser.length<=Math.floor(state.initial*.55);
 return losses&&bandVitality(loser)*1.28<=bandVitality(winner);
}
function dominanceSurrender(state,losing,winning){
 const count=state.initial;
 const enough=count<=3?1:Math.max(2,Math.ceil(count/3));
 return state.dominance&&(state.losses??0)>=enough&&losing.length&&winning.length>losing.length&&bandVitality(losing)<bandVitality(winning)*.86;
}
function impressedByWarband(s,chief,retinue,peer){
 // Only unled wilderness parties volunteer. A rival chief never abandons
 // command, and settlement/campaign membership isn't admitted to this system.
 if(peer.chief||peer.units.some(n=>n.combat||n.battleRally?.until>s.time))return false;
 const size=retinue.length,small=peer.units.length;
 if(size<6||size<2*small||size-small<4)return false;
 const advantage=bandVitality(retinue)/bandVitality(peer.units);
 if(advantage<1.6)return false;
 const kind=peer.band.kind;
 const chance=Math.min(.9,(kind==='goblin'?.55:.40)+(advantage-1.6)*.16);
 // Once per pairing, not a new roll each simulation tick or after a reload.
 const {seed}=realmLocalCoordinates(s,chief.x,chief.y);
 return hash(seed,wildNameSeed(chief.id),wildNameSeed(peer.band.id),17394)<chance;
}
export function advanceWildWarbands(s,nearby,log=()=>{}){
 const bands=s.hostileBands,d=s.director;
 if(!bands||!d||s.time<(d.wildBandAuditAt??0))return;
 d.wildBandAuditAt=s.time+.9;
 const views=new Map();
 for(const band of Object.values(bands)){
  if(band.settled||band.mergedInto||!['orc','goblin'].includes(band.kind))continue;
  const units=bandMembers(s,band);
  if(!units.length){if(band.clash)endBandClash(s,band);continue;}
  const chief=bandChief(s,band,units);
  if(chief){
   const eligible=units.filter(n=>smartHostileKin(n)==='Goblin');
   const ready=eligible.sort((a,b)=>Number(b.bandJob==='forager')-Number(a.bandJob==='forager')||a.id.localeCompare(b.id)).slice(0,2).map(n=>n.id);
   if(ready.join('|')!==band.foragers?.join('|'))band.foragers=ready;
  }else delete band.foragers;
  views.set(band.id,{band,units,chief});
 }
 for(const {band,units,chief} of views.values()){
  if(!band.clash||band.mergedInto)continue;
  const peer=views.get(band.clash.other);
  if(!peer||peer.band.clash?.other!==band.id||peer.band.mergedInto){endBandClash(s,band);continue;}
  if(band.id>peer.band.id)continue;
  const pair=closestBandPair(s,units,peer.units);
  if(!pair||pair.gap>WAR_BAND_BOUNDS||s.time-Math.max(band.clash.started,band.clash.lastHit??0)>WAR_BAND_PATIENCE){
   endBandClash(s,band,24);continue;
  }
  band.clash.x=pair.b.x;band.clash.y=pair.b.y;
  peer.band.clash.x=pair.a.x;peer.band.clash.y=pair.a.y;
  if(pair.gap>6)continue;
  if(s.goblinBands===1&&(dominanceSurrender(peer.band.clash,peer.units,units)||dominanceSurrender(band.clash,units,peer.units))){
   const lose=dominanceSurrender(peer.band.clash,peer.units,units)?peer.band:band;
   const win=lose===band?peer.band:band,leader=lose===band?pair.b:pair.a;
   takeBandSurvivors(s,win,lose,lose===band?peer.chief:chief);
   win.goal??={x:leader.x,y:leader.y};
   pushGoblinBandEvent(s,'goblin.band_yielded',{winner:win.id,loser:lose.id});
   bannerWords(s,leader,'A beaten band surrendered and joined its rivals.',log);
  }else if(chief&&viableSubmission(s,peer.band,peer.units,units,chief)){
   takeBandSurvivors(s,band,peer.band,chief);
   bannerWords(s,chief,'A weakened warband yielded and joined the Orc chief.',log);
  }else if(peer.chief&&viableSubmission(s,band,units,peer.units,peer.chief)){
   takeBandSurvivors(s,peer.band,band,peer.chief);
   bannerWords(s,peer.chief,'A weakened warband yielded and joined the Orc chief.',log);
  }
 }
 for(const {band,units,chief} of views.values()){
  if(!chief||chief.orcChallenge||chief.battleRally?.until>s.time||band.clash||band.mergedInto||(band.parleyUntil??0)>s.time)continue;
  const pick=nearby(chief).filter(n=>bandActor(n)&&n.bandId&&n.bandId!==band.id&&
   distance(chief,n)<=WAR_BAND_INFLUENCE&&sameRealmLand(s,chief,n)).sort((a,b)=>distance(chief,a)-distance(chief,b)||a.id.localeCompare(b.id))
   .find(n=>{const peer=views.get(n.bandId);return peer&&!peer.band.mergedInto&&!peer.band.clash&&(peer.band.parleyUntil??0)<=s.time;});
  if(!pick)continue;
  const peer=views.get(pick.bandId);
  if(impressedByWarband(s,chief,units,peer)){
   takeBandSurvivors(s,band,peer.band,chief);
   // Even a resting party has a meeting point; the recruits walk there.
   band.goal??={x:chief.x,y:chief.y};
   bannerWords(s,chief,`A roaming ${peer.band.kind==='goblin'?'Goblin':'Orc'} band joined the chieftain without a fight.`,log);
   continue;
  }
  band.clash={other:peer.band.id,started:s.time,initial:units.length,x:pick.x,y:pick.y};
  peer.band.clash={other:band.id,started:s.time,initial:peer.units.length,x:chief.x,y:chief.y};
  if(s.goblinBands===1){delete band.harass;delete peer.band.harass;}
  bannerWords(s,chief,'Rival warbands were drawn to the Orc chieftain.',log);
 }
 if(s.goblinBands!==1)return;
 for(const {band,units,chief} of views.values()){
  if(chief||band.kind!=='goblin'||band.mixed||band.clash||band.founding||band.mergedInto||band.harass||
    (band.parleyUntil??0)>s.time||(band.nextDominance??0)>s.time||units.length<2||
    units.some(n=>n.goblinFear||smartHostileKin(n)!=='Goblin'))continue;
  const lead=units[0];band.nextDominance=s.time+4;
  const strength=bandVitality(units),candidates=new Map();
  for(const n of nearby(lead)){
   const v=views.get(n.bandId);
   if(!v||v.band===band||v.chief||v.band.harass||v.band.clash||v.band.founding||v.band.mergedInto||
     (v.band.parleyUntil??0)>s.time||v.units.length>units.length+1||v.units.length+units.length>26||
     bandVitality(v.units)>strength*1.18)continue;
   if(distance(lead,n)<=15&&sameRealmLand(s,lead,n))candidates.set(v.band.id,v);
  }
  const pick=[...candidates.values()].map(v=>({...v,pair:closestBandPair(s,units,v.units)}))
   .filter(v=>v.pair&&v.pair.gap<=10.5).sort((a,b)=>a.pair.gap-b.pair.gap||a.band.id.localeCompare(b.band.id))[0];
  if(!pick)continue;
  const a=pick.pair.a,b=pick.pair.b;
  band.clash={dominance:true,other:pick.band.id,started:s.time,initial:units.length,x:b.x,y:b.y};
  pick.band.clash={dominance:true,other:band.id,started:s.time,initial:pick.units.length,x:a.x,y:a.y};
  pushGoblinBandEvent(s,'goblin.band_challenged',{band:band.id,rival:pick.band.id});
  bannerWords(s,a,'Two roaming bands challenged each other for dominance.',log);
 }
}
// Assigned by the authoritative simulation, not by the renderer. Keeps this
// optional event adapter from introducing a module cycle with campaign.
const goblinBandLogs=new WeakMap();
export function registerGoblinBandEvents(s,send){goblinBandLogs.set(s,send);}
function pushGoblinBandEvent(s,key,value){goblinBandLogs.get(s)?.(key,value);}
const bandRejoin=new WeakMap();
export function hostileBandWalk(s,n,dt,blocked,walk){
 const band=s.hostileBands?.[n.bandId];if(!band||n.event||n.campDuty||n.camp)return false;
 let memo=bandCircles.get(band);
 if(memo?.time!==s.time){
  const units=band.members.map(id=>s.foes[id]).filter(o=>o?.hp>0&&!o.dead&&!o.camp&&!o.event&&(s.goblinBands!==1||o.bandId===band.id));
  const lead=units.find(o=>o.id===band.alpha&&hostileVeteran(o))??units.find(o=>o.id===band.leader&&o.chieftain)??units.find(o=>o.chieftain)??units[0];
  memo={time:s.time,units,lead};bandCircles.set(band,memo);
 }
 const {units,lead}=memo;if(!lead)return false;
 const loose=s.goblinBands===1&&smartHostileKin(n)==='Goblin';
 const roving=band.kind==='orc',restless=s.goblinBands===1&&band.kind==='goblin',period=roving?24:restless?6.8:10;
 if(!band.clash&&!band.founding&&!band.harass&&!(band.alphaClash?.until>s.time)&&s.time>=(band.moveAt??0)){
  band.turn=(band.turn??0)+1;band.moveAt=s.time+period;band.goal=null;
  const cell=realmLocalCoordinates(s,lead.x,lead.y);
  for(let i=0;i<15;i++){
   const a=hash(cell.seed,Math.floor(band.x)+i,Math.floor(band.y)+band.turn,1123)*Math.PI*2;
   const r=(roving?10:restless?6:3)+hash(cell.seed,i,band.turn+Math.floor(band.x),1124)*(roving?20:restless?10:7);
   const spot={x:lead.x+Math.cos(a)*r,y:lead.y+Math.sin(a)*r};
   if(distance(spot,band)>(roving?80:restless?65:28)||wetPlacementTile(s,spot.x,spot.y)||blocked(s,spot.x,spot.y)||
     !sameRealmLand(s,lead,spot)||territoryAt(s,spot.x,spot.y))continue;
   band.goal=spot;break;
  }
 }
 const alphaFight=band.alphaClash?.until>s.time?band.alphaClash:null;
 const scout=band.eliteScout,scoutChief=s.foes[scout?.chief],scoutLead=s.foes[scout?.leader];
 const dispatch=!band.clash&&!band.founding&&scout?.until>s.time&&scoutChief?.hp>0&&scoutLead?.hp>0&&
  scoutChief.bandId===band.id&&scoutLead.bandId===band.id&&scout.members.includes(n.id)?scout:null;
 const captain=dispatch?scoutLead:lead;
 if(dispatch){
  const target=s.foes[dispatch.target]??s.people[dispatch.target]??Object.values(s.players).find(p=>p.id===dispatch.target);
  if(!(target?.hp>0)||target.offline||target.ghost||distance(target,scoutChief)>22){dispatch.x=scoutChief.x;dispatch.y=scoutChief.y;}
  else{dispatch.x=target.x;dispatch.y=target.y;}
 }
 const goal=band.clash??band.founding??alphaFight??dispatch??band.harass?.point??band.goal;
 if(loose&&!alphaFight){
  // Goblins meander on individual seeded bearings while their rally point
  // moves. The lead Goblin does this too, except while setting the pace for an Orc.
  const gap=distance(n,captain),core=goal&&distance(captain,goal)<8?goal:captain;
  const center=n===captain?(goal??captain):gap>8?captain:core;
  const drift=n.goblinDrift,changed=!drift||Math.hypot(drift.cx-center.x,drift.cy-center.y)>2.8||
   drift.until<=s.time||distance(n,drift)<.32&&s.time>=drift.ready;
  if(changed){
   const turn=(drift?.turn??0)+1,code=wildNameSeed(n.id),seed=realmLocalCoordinates(s,n.x,n.y).seed;
   let point=null;
   for(let k=0;k<7;k++){
    const a=hash(seed,code,k,11810+turn)*Math.PI*2;
    const r=.75+hash(seed,code,k,11811+turn)*(band.mixed||roving?2.15:3.45);
    const q={x:center.x+Math.cos(a)*r,y:center.y+Math.sin(a)*r};
    if(!blocked(s,q.x,q.y)&&!wetPlacementTile(s,q.x,q.y)&&sameRealmLand(s,n,q)){point=q;break;}
   }
   const next=point??(goal&&distance(n,center)>.6?center:n);
   n.goblinDrift={x:next.x,y:next.y,cx:center.x,cy:center.y,turn,ready:s.time+.4+hash(seed,code,turn,11816)*1.8,
    until:s.time+2.5+hash(seed,code,turn,11818)*2.8};
  }
  if(distance(n,n.goblinDrift)>.28)walk(s,n,n.goblinDrift,dt,2.62);
  return true;
 }
 if(!goal)return false;
 const slot=dispatch?dispatch.members.indexOf(n):units.indexOf(n),i=n===captain||alphaFight&&oozeType(n)?0:Math.max(1,slot),angle=i*2.399963229728653,r=i?1.1+Math.sqrt(i)*.64:0;
 const prior=bandRejoin.get(n),gap=distance(n,captain);
 const catchUp=n!==captain&&gap>(prior?.leader===captain&&prior.catching?4.4:8.4);
 bandRejoin.set(n,{leader:captain,catching:catchUp});
 const center=catchUp?captain:goal;
 const local={x:center.x+Math.cos(angle)*r,y:center.y+Math.sin(angle)*r};
 const at=wetPlacementTile(s,local.x,local.y)||blocked(s,local.x,local.y)?center:local;
 if(distance(n,at)>.24){
  const pace=roving?2.45:band.kind==='goblin'?2.65:1.65;
  // Faster Goblins match their Orc leader when marching in place, but
  // can still run at their own speed while catching up or in combat.
  const escort=band.mixed&&n.warKind==='Goblin'&&lead.warKind==='Orc'&&!catchUp;
  walk(s,n,at,dt,pace*(escort?WAR_KIN.Orc.speed/WAR_KIN.Goblin.speed:1));
 }
 return true;
}
export function wildIdle(s,e,dt,blocked,walk){
 if(e.wanderGoal&&s.time<(e.wanderLimit??0)){
  if(!wetPlacementTile(s,e.wanderGoal.x,e.wanderGoal.y)&&distance(e,e.wanderGoal)>.21&&!walk(s,e,e.wanderGoal,dt,1.26))return;
  delete e.wanderGoal;
 }
 if(s.time<(e.wanderAt??0))return;
 const origin=e.den??{x:e.x0,y:e.y0};
 if(!Number.isFinite(origin.x+origin.y))return;
 const period=Math.floor(s.time/6),cell=realmLocalCoordinates(s,origin.x,origin.y);
 e.wanderAt=s.time+5+hash(cell.seed,Math.floor(e.x0),Math.floor(e.y0),1010)*5;
 for(let i=0;i<4;i++){
  const a=hash(cell.seed,Math.floor(e.x0)+i,Math.floor(e.y0),period+1009)*Math.PI*2,r=2+i*.54;
  const q={x:origin.x+Math.cos(a)*r,y:origin.y+Math.sin(a)*r};
  if(wetPlacementTile(s,q.x,q.y)||blocked(s,q.x,q.y)||!sameRealmLand(s,origin,q))continue;
  e.wanderGoal=q;e.wanderLimit=s.time+7;break;
 }
}

// Combat and age are independent requirements. Save the date of first life
// observed and the actual credited kills, not time spent near a player.
export const HOSTILE_VETERAN_LEVEL=10, HOSTILE_MAX_LEVEL=200, HOSTILE_KILLS_PER_LEVEL=2, HOSTILE_AGE_PER_LEVEL=DAY*.16;
// The early veteran ranks retain their original costs; above veteran, each
// further credited defeat can earn one level. Only evolutionary lineages can
// rank beyond Veteran. Time lived remains a separate requirement at each level.
const veteranWins=(HOSTILE_VETERAN_LEVEL-1)*HOSTILE_KILLS_PER_LEVEL;
export const hostileWinsForLevel=level=>Math.min(level-1,HOSTILE_VETERAN_LEVEL-1)*HOSTILE_KILLS_PER_LEVEL+Math.max(0,level-HOSTILE_VETERAN_LEVEL);
// Biological form is not citizenship, military office, or allegiance. The
// same actor keeps their role, gear, inventory and camp/party memberships.
const hostileRoutes=Object.freeze({
 Goblin:{to:'Orc',level:80,days:13,health:.60,food:.55,water:.50},
 Orc:{to:'Ogre',level:150,days:25,health:.72,food:.70,water:.65},
 Ogre:{to:'Stone Giant',level:200,days:32,health:.83,food:.80,water:.75,rocky:true},
 Hobgoblin:{to:'Bugbear',level:120,days:20,health:.65,food:.62,water:.58}
});
const evolutionLineage=n=>{
 if(!n||n.role||n.wild||n.golemId)return null;
 if(n.warKind==='Hobgoblin'||!n.warKind&&/^Hobgoblin\b/i.test(n.creature??''))return 'Hobgoblin';
 return smartHostileKin(n);
};
const hostileForms=Object.freeze({
 Goblin:['Goblin','Orc','Ogre','Stone Giant'],
 Orc:['Orc','Ogre','Stone Giant'],Hobgoblin:['Hobgoblin','Bugbear']
});
export function hostileEvolutionForm(n){
 const line=evolutionLineage(n),forms=line&&hostileForms[line];
 return forms?.includes(n.hostileForm)?n.hostileForm:line;
}
const evolutionTraining=Object.freeze({
 Goblin:['agility','perception'],Orc:['strength','endurance'],
 Ogre:['strength','endurance'],'Stone Giant':['strength','endurance'],
 Hobgoblin:['perception','intelligence'],Bugbear:['strength','agility']
});
const shapeFactor=Object.freeze({Goblin:1,Orc:1.11,Ogre:1.27,'Stone Giant':1.46,Hobgoblin:1,Bugbear:1.17});
export function hostileEvolutionPace(n){
 // Larger forms are stronger but not proportionately faster.
 if(!n?.hostileForm)return 1;
 switch(hostileEvolutionForm(n)){
 case 'Ogre':return .83;
 case 'Stone Giant':return .70;
 case 'Bugbear':return .94;
 default:return 1;
 }
}
export function hostileLevel(n){
 const level=Number.isFinite(n?.hostileLevel)?Math.max(1,Math.floor(n.hostileLevel)):1;
 return level<=HOSTILE_VETERAN_LEVEL?level:Math.min(evolutionLineage(n)?HOSTILE_MAX_LEVEL:HOSTILE_VETERAN_LEVEL,level);
}
// The long evolutionary ladder adds real health and combat power on every
// earned rank, but does not make a 200-level actor a 12x damage outlier.
const rankPowerGain=level=>(Math.min(level,HOSTILE_VETERAN_LEVEL)-1)/18+Math.max(0,level-HOSTILE_VETERAN_LEVEL)/150;
export function hostilePower(n){
 const level=hostileLevel(n),standard=rankPowerGain(level),base=1+standard;
 if(!n?.hostileForm&&!n?.hostileGrowthBonus)return base;
 const line=evolutionLineage(n);if(!line)return base;
 const form=hostileForms[line].includes(n.hostileForm)?n.hostileForm:line;
 const plus=Number.isSafeInteger(n.hostileGrowthBonus)?Math.max(0,Math.min(level-1,n.hostileGrowthBonus)):0;
 const doubled=standard-rankPowerGain(level-plus);
 return (base+doubled)*shapeFactor[form]/shapeFactor[line];
}
// Cap only movement and attack tempo; rank, health and damage keep growing.
export const hostileTempo=n=>Math.min(2,hostilePower(n));
export const hostileVeteran=n=>hostileLevel(n)>=HOSTILE_VETERAN_LEVEL;
export function hostileRankLabel(n){
 const level=hostileLevel(n),form=hostileEvolutionForm(n);
 const orcOffice=n.chieftain&&smartHostileKin(n)==='Orc',className=orcOffice?{melee:'Melee',ranged:'Ranged',magic:'Mage'}[n.chieftainClass]??'Mage':null;
 const name=orcOffice?form+' Chieftain \u00b7 '+className:n.hostileForm&&form!==evolutionLineage(n)?form+(n.chieftain?' Chieftain':''):(n.creature??'Hostile');
 return (hostileVeteran(n)?(n.chieftain?'Veteran ':n.eliteUnder||form==='Goblin'||form==='Hobgoblin'||form==='Bugbear'?'Elite ':'Alpha '):'')+
  name+' · Lv '+level;
}
function preserveHostileVitality(n,before){
 const ratio=hostilePower(n)/before;
 n.maxHp=(n.maxHp??n.hp)*ratio;
 n.hp=Math.min(foundationCapacity(n,'hp',n.maxHp),n.hp*ratio);
}
function evolutionChoice(s,n,form,now){
 const stage=Object.hasOwn(hostileRoutes,form)?hostileRoutes[form]:null;
 const level=hostileLevel(n);
 if(!stage||!n.id||level<stage.level)return null;
 const state=n.hostileEvolution?.v===1&&n.hostileEvolution.form===form?n.hostileEvolution:(n.hostileEvolution={v:1,form});
 if((state.notBefore??0)>now)return null;
 if(!['advance','stay'].includes(state.decision)){
  const bandSeed=wildNameSeed(String(n.id)+'|'+form);
  const trait=hash(s.seed,bandSeed>>>0,stage.level,14537);
  state.decision=trait<.68?'advance':'stay';
  // This exact level's ordinary growth has happened already. The choice
  // never reprices old levels or the rest of a just-loaded batch.
  state.decidedLevel=level;
 }
 return {stage,state};
}
export function growHostileRank(s,n){
 if(!n||n.dead||!(n.hp>0))return false;
 const now=realmCalendarTime(s);n.hostileBirth??=now;
 const form=hostileEvolutionForm(n),from=hostileLevel(n);
 const age=Math.max(0,now-n.hostileBirth),wins=Math.max(0,Math.floor(n.hostileKills??0));
 const combatRank=wins<=veteranWins?1+Math.floor(wins/HOSTILE_KILLS_PER_LEVEL):HOSTILE_VETERAN_LEVEL+wins-veteranWins;
 const wanted=Math.min(form?HOSTILE_MAX_LEVEL:HOSTILE_VETERAN_LEVEL,1+Math.floor(age/HOSTILE_AGE_PER_LEVEL+1e-9),combatRank);
 if(wanted<=from){
  if(form&&!n.child)evolutionChoice(s,n,form,now);
  return false;
 }
 const before=hostilePower(n),state=n.hostileEvolution;
 const extra=form&&state?.v===1&&state.form===form&&state.decision==='stay'&&Number.isSafeInteger(state.decidedLevel)
  ?Math.max(0,wanted-Math.max(from,state.decidedLevel)):0;
 n.hostileLevel=wanted;
 if(extra)n.hostileGrowthBonus=(Number.isSafeInteger(n.hostileGrowthBonus)?n.hostileGrowthBonus:0)+extra;
 if(form&&!n.child){
  const gain=wanted-from+extra;n.stats??={};
  for(const key of evolutionTraining[form])n.stats[key]=(Number.isFinite(n.stats[key])?n.stats[key]:1)+gain;
  evolutionChoice(s,n,form,now);
 }
 preserveHostileVitality(n,before);return true;
}
const wellEnough=(n,key,threshold,base)=>((n[key]??base)/foundationCapacity(n,key,base))+1e-9>=threshold;
export function stepHostileEvolution(s,n,threatened=()=>false){
 if(!n||n.dead||n.hp<=0||n.child)return null;
 const form=hostileEvolutionForm(n);if(!form)return null;
 const now=realmCalendarTime(s),q=evolutionChoice(s,n,form,now);
 if(!q||q.state.decision!=='advance')return null;
 const r=q.stage;
 if((n.hostileKills??0)<hostileWinsForLevel(r.level)||now-(n.hostileBirth??now)+1e-9<r.days*DAY||
    !wellEnough(n,'hp',r.health,n.maxHp??n.hp)||!wellEnough(n,'food',r.food,100)||!wellEnough(n,'water',r.water,100)||
    n.inside||n.houseRamp||n.fortWall||n.rescue||n.arriving||n.combat||n.livestockStrike||n.spoilsStrike||
    n.spoilsFight||n.orcChallenge||n.campHerdWork||n.battleRetreat||n.guardHeld||(n.guardUntil??0)>s.time||
    (n.nextHit??0)>s.time||!Number.isFinite(n.x+n.y)||wetPlacementTile(s,n.x,n.y)||threatened(n))return null;
 if(r.rocky){
  const x=Math.floor(n.x),y=Math.floor(n.y);
  if(![[0,0],[-1,0],[1,0],[0,-1],[0,1]].some(([u,v])=>['hill','peak'].includes(terrain(s,x+u,y+v))))return null;
 }
 const old=hostilePower(n);
 n.hostileForm=r.to;
 n.hostileEvolution={v:1,form:r.to,notBefore:now+.32*DAY};
 preserveHostileVitality(n,old);
 return {from:form,to:r.to,level:hostileLevel(n)};
}
export function creditHostileVictory(s,source){
 if(!source||source.dead||!(source.hp>0))return false;
 source.hostileBirth??=realmCalendarTime(s);
 source.hostileKills=Math.min(65535,(source.hostileKills??0)+1);
 growHostileRank(s,source);return true;
}
const wildSpecies=n=>oozeType(n)?'ooze:'+(n.oozeColor??'green'):wildType(n)?n.wild:
 /^Wight\b/i.test(n?.creature??'')?'wight':/^Ogre\b/i.test(n?.creature??'')?'ogre':null;
export const isWildPackAlpha=(s,n)=>!!wildSpecies(n)&&hostileVeteran(n)&&(n.wildAlpha===true||s.hostileBands?.[n.bandId]?.alpha===n.id);
const activeWildUnit=n=>!!wildSpecies(n)&&n.hp>0&&!n.dead&&!n.camp&&!n.event;
const alphaPeers=(s,band)=>[...new Set(band?.members??[])].map(id=>s.foes[id]).filter(n=>activeWildUnit(n)&&n.bandId===band.id);
export function wildPackAllies(s,a,b){
 if(!a?.bandId||a.bandId!==b?.bandId)return false;
 const leader=s.foes[s.hostileBands?.[a.bandId]?.alpha];
 return activeWildUnit(leader)&&hostileVeteran(leader);
}
export function wildPackRivals(s,a,b){
 if(!a?.bandId||!b?.bandId||a.bandId===b.bandId)return false;
 const clash=s.hostileBands?.[a.bandId]?.alphaClash;
 return clash?.other===b.bandId&&clash.until>s.time;
}
export function promoteVeteranOrc(s,n){
 if(!hostileVeteran(n)||n.dead||n.hp<=0||n.chieftain||smartHostileKin(n)!=='Orc')return false;
 const town=s.director?.towns?.[n.camp];
 if(town?.kind==='warcamp'&&town.warKind==='Orc'){
  if(town.roster.some(id=>{const e=s.foes[id];return e?.hp>0&&!e.dead&&e.chieftain&&e.camp===town.id;}))return false;
  crownBandOrc(s,{leader:n.id},n);town.leader=n.id;n.leader=true;return true;
 }
 let band=roamingBand(s,n);
 if(!band&&!n.camp&&!n.flag&&!n.event&&!n.bandId){
  const id='chief:'+n.id;
  band=(s.hostileBands??={})[id]={id,kind:'orc',members:[n.id],x:n.x,y:n.y,turn:0,moveAt:s.time};
  n.bandId=id;
 }
 if(!band||bandChief(s,band))return false;
 crownBandOrc(s,band,n);return true;
}
const alphaAudit=new WeakMap();
function registerAlphaPack(s,n,bands){
 const id='alpha:'+n.id;
 n.bandId=id;
 return bands[id]={id,kind:oozeType(n)?n.oozeColor??'green':wildSpecies(n),members:[n.id],x:n.x,y:n.y,turn:0,moveAt:s.time};
}
export function advanceWildAlphaPacks(s,nearby){
 if((alphaAudit.get(s)??-Infinity)>s.time)return;
 alphaAudit.set(s,s.time+1.8);
 const bands=s.hostileBands??={};
 const leaders=new Map();
 for(const n of Object.values(s.foes)){
  if(!activeWildUnit(n)||!hostileVeteran(n))continue;
  let band=bands[n.bandId];
  if(!band||band.mergedInto||band.settled){
   band=registerAlphaPack(s,n,bands);
  }
  const prior=leaders.get(band.id);
  if(!prior||n.id===band.alpha||prior.id!==band.alpha&&(n.hostileKills??0)>(prior.hostileKills??0))leaders.set(band.id,n);
 }
 for(const [id,lead] of leaders)bands[id].alpha=lead.id;
 for(const n of Object.values(s.foes))if(hostileVeteran(n)&&wildSpecies(n)){
  if(leaders.get(n.bandId)===n)n.wildAlpha=true;
  else if(n.wildAlpha)delete n.wildAlpha;
 }
 for(const [id,lead] of leaders){
  const band=bands[id],ownPack=alphaPeers(s,band),species=wildSpecies(lead);
  if(band.alphaClash?.until>s.time){
   const rival=bands[band.alphaClash.other],prey=alphaPeers(s,rival),near=prey.filter(e=>distance(e,lead)<=24&&sameRealmLand(s,e,lead));
   if(near.length){
    const preyLead=near.reduce((a,b)=>distance(a,lead)<distance(b,lead)?a:b);
    band.alphaClash.x=preyLead.x;band.alphaClash.y=preyLead.y;
    if(rival.alphaClash?.other===id)Object.assign(rival.alphaClash,{x:lead.x,y:lead.y});
    continue;
   }
  }
  if(band.alphaClash){
   const other=bands[band.alphaClash.other];if(other?.alphaClash?.other===id)delete other.alphaClash;
   delete band.alphaClash;band.alphaCheckAt=s.time+22;
  }
  if((band.alphaCheckAt??0)>s.time)continue;
  band.alphaCheckAt=s.time+10;
  const contacts=nearby(lead).filter(n=>activeWildUnit(n)&&wildSpecies(n)===species&&n.bandId!==id&&
   distance(lead,n)<=12&&sameRealmLand(s,lead,n)&&!bands[n.bandId]?.alphaClash);
  contacts.sort((a,b)=>distance(lead,a)-distance(lead,b)||a.id.localeCompare(b.id));
  const peer=contacts[0];if(!peer)continue;
  const rival=bands[peer.bandId]??registerAlphaPack(s,peer,bands);
  if(rival.mergedInto||rival.settled)continue;
  const other=alphaPeers(s,rival);if(!other.length||other.some(n=>wildSpecies(n)!==species))continue;
  const {seed}=realmLocalCoordinates(s,lead.x,lead.y);
  const roll=hash(seed,wildNameSeed(id),wildNameSeed(rival.id),Math.floor(realmCalendarTime(s)/DAY)+16881);
  const limit=Math.min(20,Math.max(6,2*(HOSTILE_GROUP_RANGES[band.kind]?.[1]??5)));
  if(!leaders.has(rival.id)&&ownPack.length+other.length<=limit&&roll<.56){
   for(const n of other){n.bandId=id;if(!band.members.includes(n.id))band.members.push(n.id);}
   rival.mergedInto=id;band.goal??={x:lead.x,y:lead.y};
  }else{
   const until=s.time+44,otherId=rival.id;
   band.alphaClash={other:otherId,until,x:peer.x,y:peer.y};
   rival.alphaClash={other:id,until,x:lead.x,y:lead.y};
   band.alphaCheckAt=rival.alphaCheckAt=until+22;
  }
 }
}
export function wildEliteScout(s,chief,seen){
 const band=roamingBand(s,chief);
 if(!band||bandChief(s,band)!==chief||band.clash||band.founding||band.eliteScout?.until>s.time||(band.eliteScoutAt??0)>s.time)return;
 band.eliteScoutAt=s.time+6;
 const pool=bandMembers(s,band).filter(n=>n!==chief&&!n.frontierNeed&&!n.combat&&distance(chief,n)<10);
 const captain=pool.find(hostileVeteran);
 if(!captain||pool.length<4)return;
 const target=seen.find(n=>distance(chief,n)>=8&&distance(chief,n)<=15&&sameRealmLand(s,chief,n));
 if(!target)return;
 const members=[captain,...pool.filter(n=>n!==captain&&!hostileVeteran(n)).slice(0,2)];
 if(members.length<2)return;
 band.eliteScout={leader:captain.id,chief:chief.id,members:members.map(n=>n.id),target:target.id,x:target.x,y:target.y,until:s.time+32};
 band.eliteScoutAt=s.time+60;
}
