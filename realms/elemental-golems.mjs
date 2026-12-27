import {royalDetained,jailedActor} from './jail.mjs';
import {battleCampDetained} from './battle-plan.mjs';
import {facets,frame} from './frontier-art.mjs';
import {creatureFoot,drawJointedLeg} from './procedural-locomotion.mjs';
import {groundHeight,terrain,hash} from './world.mjs';
import {proceduralClassUnlocked} from './procedural-special.mjs';
import {releaseElementalEffect,applyElementalStatus,cleanseElementalStatus} from './elemental-effects.mjs';

// Constructs use real realm actor records but never join population and
// economy rosters. Their state, cooldowns and reserved energy are plain JSON.
export const GOLEM_LIMITS=Object.freeze({
 owner:3,realm:48,commandReach:22,placementReach:12,followDistance:2.1,
 detect:9,guard:7,energyPerSecond:2.3,health:540,damage:65,armor:24,upgrade:26
});
const ABILITY={
 'faultstep':       {cd:5,cost:18,range:4.8,radius:1.45,hold:.42},
 'lava-fissure':    {cd:7,cost:23,range:5.5,radius:.85,duration:4},
 'mending-wall':    {cd:11,cost:30,range:3.5,radius:1,duration:5.6,repair:24},
 'burning-roll':    {cd:5.8,cost:21,range:4.6,radius:.82,duration:1.8},
 'root-surge':      {cd:7,cost:22,range:3.8,radius:2.6,duration:1.65},
 'pressure-vent':   {cd:6,cost:20,range:2.3,radius:2.4,push:1.6},
 'crosswind-step':  {cd:5,cost:18,range:4.2,radius:.79,duration:3.0},
 'flare-dash':      {cd:4.6,cost:19,range:4.9,radius:.73,duration:2.4},
 'second-wind':     {cd:8,cost:25,range:3.2,radius:3.6,duration:2.4,repair:15},
 'abrasive-vortex': {cd:6.3,cost:23,range:5.9,radius:1.32,duration:3.2},
 'silt-curtain':    {cd:9,cost:27,range:4.5,radius:1.15,duration:4.2},
 'scalding-shroud': {cd:6,cost:20,range:2.8,radius:1.95,duration:3.25},
 'cinderburst':     {cd:6.5,cost:23,range:4.3,radius:.8},
 'firestream':      {cd:7.2,cost:26,range:4.9,radius:.72,duration:1.6},
 'siphon-flame':    {cd:6.2,cost:22,range:3.1,radius:1.35,repair:15},
 'emberstep':       {cd:5.7,cost:22,range:5.1,radius:1.45,hold:.45},
 'fired-aegis':     {cd:9,cost:29,range:4.2,radius:1.5,duration:5.5},
 'rekindle':        {cd:0,cost:36,range:0,radius:0,duration:2.2},
 'engulfing-mire':  {cd:7.1,cost:22,range:4.4,radius:2.0,duration:3},
 'frostwake':       {cd:6.3,cost:20,range:4.7,radius:.74,duration:3.6},
 'purging-surge':   {cd:8.8,cost:23,range:2.8,radius:2.8,repair:18},
 'anchored-current':{cd:7,cost:23,range:4.9,radius:2.0,duration:3.7},
 'boiling-jet':     {cd:5.5,cost:20,range:6.5,radius:.43,push:1.2},
 'flashboil':       {cd:6.7,cost:24,range:2.6,radius:2.7,duration:2.25}
};
const row=(name,body,job,shape,colors,health,damage,armor,speed,ability,signature)=>Object.freeze({
 name,body,job,shape,colors:Object.freeze(colors.split(' ')),health,damage,armor,speed,ability,signature,
 balance:Object.freeze(ABILITY[ability])
});
export const ELEMENTAL_GOLEMS=Object.freeze({
 'striding-bastion':row('Striding Bastion','E','guard','bastion','#676c78 #a1a7b1 #d8c791',167,17,10,2.7,'faultstep','Faultstep'),
 'magma-colossus':row('Magma Colossus','E','assault','colossus','#4d3e42 #9a665a #ff873d',170,24,8,2.5,'lava-fissure','Lava Fissure'),
 'clay-warden':row('Clay Warden','E','guard','warden','#946449 #b78961 #e4cfab',154,15,9,2.5,'mending-wall','Mending Wall'),
 'cinderwheel':row('Cinderwheel Golem','E','pursuit','wheel','#6c5c56 #bd885a #ffd27b',130,20,7,3.55,'burning-roll','Burning Roll'),
 'grove-sentinel':row('Grove Sentinel','E','control','tree','#475945 #99ab71 #d1ea8a',143,16,8,2.8,'root-surge','Root Surge'),
 'geyser':row('Geyser Golem','E','control','geyser','#7d776c #c6a487 #d4f5ff',139,18,8,2.73,'pressure-vent','Pressure Vent'),
 'slipstream-guardian':row('Slipstream Guardian','A','guard','anchors','#486e7c #95c8d5 #d8ffff',113,15,7,4.3,'crosswind-step','Crosswind Step'),
 'flashfire-tempest':row('Flashfire Tempest','A','pursuit','comet','#9c694a #fcc07a #fff2b6',99,22,3,4.9,'flare-dash','Flare Dash'),
 'quickening-gale':row('Quickening Gale','A','support','gale','#4c8e88 #99e0bf #caffdf',105,13,3,4.35,'second-wind','Second Wind'),
 'ashstorm':row('Ashstorm Golem','A','harass','sand','#76706b #b8b3a1 #f2bc88',104,17,4,3.85,'abrasive-vortex','Abrasive Vortex'),
 'siltveil':row('Siltveil Golem','A','support','silt','#548a90 #9ed1c0 #d9e0b6',110,14,4,3.9,'silt-curtain','Silt Curtain'),
 'steamwisp':row('Steamwisp Golem','A','pursuit','steam','#7ca4ad #bddae0 #fff5fb',92,17,2,4.5,'scalding-shroud','Scalding Shroud'),
 'obsidian-pyre':row('Obsidian Pyre','F','assault','obsidian','#352f46 #79657b #ff7662',126,25,7,3.3,'cinderburst','Cinderburst'),
 'wildfire':row('Wildfire Golem','F','pursuit','flame','#a83f32 #ff8547 #ffdd6a',115,23,3,4,'firestream','Firestream'),
 'pale-pyre':row('Pale Pyre','F','assault','pale','#8460a0 #dfb6e8 #fff2fb',121,21,4,3.25,'siphon-flame','Siphon Flame'),
 'riftflame':row('Riftflame Golem','F','pursuit','rift','#763e73 #e367a2 #ffb6db',105,22,4,4.25,'emberstep','Emberstep'),
 'kilnheart':row('Kilnheart Golem','F','support','kiln','#7a482f #dd9673 #ffd080',144,17,8,3.0,'fired-aegis','Fired Aegis'),
 'phoenix':row('Phoenix Golem','F','assault','phoenix','#a7462b #ffa358 #fff377',123,22,5,3.8,'rekindle','Rekindle'),
 'mire-warden':row('Mire Warden','W','control','mire','#4a624b #8b9960 #ccdd9e',144,17,6,2.8,'engulfing-mire','Engulfing Mire'),
 'rimecurrent':row('Rimecurrent Golem','W','pursuit','rime','#487898 #a2cfe7 #f4fdff',120,18,7,3.6,'frostwake','Frostwake'),
 'renewal-tide':row('Renewal Tide','W','support','tide','#3c8489 #6fd3be #d2fff0',111,14,4,3.56,'purging-surge','Purging Surge'),
 'undertow':row('Undertow Golem','W','control','undertow','#43517f #698fc3 #b6d7ff',132,18,6,3.25,'anchored-current','Anchored Current'),
 'hotspring':row('Hotspring Golem','W','harass','spring','#4e7f9a #7fcac6 #ffd6b1',108,17,4,3.5,'boiling-jet','Boiling Jet'),
 'stormheart':row('Stormheart Golem','W','assault','storm','#3e5f9c #59a8d5 #fff8a4',120,22,4,3.65,'flashboil','Flashboil')
});
// Class-bound companions use the same authority/ownership, collision, damage
// and replication path as golems, but have their own stats, bodies and AI.
const CLASS_MINIONS=Object.freeze({
 'class-mirror-image':{name:'Mirror image',shape:'mirror',body:'W',colors:['#d1edf0','#9fc3d2','#f6fbff'],health:1,damage:0,armor:0,speed:0,reach:0,job:'support',stationary:true},
 'class-thread-decoy':{name:'Thread-strung dummy',shape:'skeleton',body:'E',colors:['#30293f','#72668d','#bca8e8'],health:1,damage:0,armor:0,speed:0,reach:0,job:'support',stationary:true},
 'class-wick-eye':{name:'Wick spirit eye',shape:'wisp',body:'A',colors:['#427586','#b6edf4','#f5ffff'],health:12,damage:0,armor:0,speed:0,reach:0,job:'support',stationary:true},
 'class-hound':{name:'Stray hound',shape:'hound',body:'E',colors:['#5c4536','#a4774a','#d7ba92'],health:36,damage:6,armor:1,speed:4.7,reach:1.1,job:'pursuit'},
 'class-bone-brute':{name:'Armored bone brute',shape:'skeleton',body:'E',colors:['#646078','#c4bba4','#f6efe1'],health:100,damage:13,armor:6,speed:2.7,reach:1.3,job:'guard'},
 'class-skeletal-hound':{name:'Skeletal hound',shape:'hound',body:'E',colors:['#766858','#d8cfb6','#faf0ce'],health:42,damage:8,armor:1,speed:5.0,reach:1.25,job:'pursuit'},
 'class-ember-skull':{name:'Ember skull',shape:'skull',body:'F',colors:['#6a302e','#ed8d45','#fff1b5'],health:22,damage:5,armor:0,speed:4.0,reach:1.0,job:'pursuit',blast:2},
 'class-healing-wisp':{name:'Healing spirit wisp',shape:'wisp',body:'W',colors:['#568080','#a7d0bd','#ecffe1'],health:24,damage:0,armor:0,speed:4.0,reach:0,job:'support',heal:6},
 'class-bone-golem':{name:'Bone golem',shape:'skeleton',body:'E',colors:['#777070','#d0c4a8','#f6efe1'],health:145,damage:17,armor:10,speed:2.4,reach:1.5,job:'guard'},
 'class-pier-pile':{name:'Wooden pier piling',shape:'pier-pile',body:'E',colors:['#55412d','#96754e','#c3a478'],health:32,damage:0,armor:2,speed:0,reach:0,job:'hold',stationary:true},
 'class-stone-pillar':{name:'Ruined stone pillar',shape:'pillar',body:'E',colors:['#565550','#89847b','#b3ab9a'],health:45,damage:0,armor:3,speed:0,reach:0,job:'hold',stationary:true},
 'class-glass-spire':{name:'Glass spire',shape:'glass',body:'E',colors:['#447e96','#83bbc7','#e0f5fa'],health:26,damage:0,armor:1,speed:0,reach:6,job:'harass',stationary:true},
 'class-turret':{name:'Skull sentry',shape:'turret',body:'E',colors:['#7a6857','#c9b68e','#eff5de'],health:44,damage:0,armor:3,speed:0,reach:6,job:'harass',stationary:true},
 'class-graft':{name:'Grafted chimera',shape:'skeleton',body:'E',colors:['#80604a','#c8ab87','#efe1bd'],health:56,damage:8,armor:2,speed:3.2,reach:1.3,job:'pursuit'},
 'class-bone-chassis':{name:'Bone chassis',shape:'chassis',body:'E',colors:['#66584d','#c7bda5','#f1e5c6'],health:30,damage:0,armor:2,speed:2.6,reach:0,job:'guard',stationary:true},
 'class-thrall':{name:'Reanimated thrall',shape:'skeleton',body:'E',colors:['#786456','#bbaf9b','#f1ead7'],health:30,damage:7,armor:1,speed:3.1,reach:1.15,job:'pursuit'}
});
export const subclassMinionTypes=Object.freeze(Object.keys(CLASS_MINIONS).map(k=>k.slice(6)));
const OWN=Object.hasOwn;
const getDefinition=id=>typeof id==='string'?(OWN(ELEMENTAL_GOLEMS,id)?ELEMENTAL_GOLEMS[id]:OWN(CLASS_MINIONS,id)?CLASS_MINIONS[id]:null):null;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const health=n=>Number.isFinite(n?.hp)&&n.hp>0&&!n.dead&&!n.soulForm&&!n.ghost;
const bodyIdentity=p=>p.familyIdentity??(p.role?p.id+'@'+(p.life??0):p.id);
const point=p=>({x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,...(p.fortWall?{fortWall:p.fortWall,fortHeight:p.fortHeight}:null)});
const direction=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,l=Math.hypot(x,y);return l>.001?{x:x/l,y:y/l}:{x:1,y:0};};
const turned=(d,a)=>({x:d.x*Math.cos(a)-d.y*Math.sin(a),y:d.x*Math.sin(a)+d.y*Math.cos(a)});
const offset=(p,d,l)=>({...point(p),x:p.x+d.x*l,y:p.y+d.y*l});
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const clock=(api,n)=>n*(api.timeScale??api.wallRate??.3);
function obstructed(s,a,b,api){const t=api.cover?.(s,a,b);return t===true||Number.isFinite(t)&&t>=0&&t<.985;}
function golemCue(s,api,name,from,end=from,body='E'){
 const palette={E:'#c49867',A:'#bee9ff',F:'#f47741',W:'#4bbfd1'};
 const distance=gap(from,end);
 api.cue?.(s,{...point(from),tx:end.x,ty:end.y,radius:distance>1?.85:.53,width:.24,
  mode:distance>.26?'line':name==='golem:mark'?'mark':'impact',color:palette[body],name,lifetime:.55,time:s.time});
}
function ownActor(s,id,role=null){
 if(typeof id!=='string'||id.length>128)return null;
 if(Number.isInteger(role)&&s.players?.[role]?.id===id)return s.players[role];
 for(const bank of [s.elementalGolems,s.people,s.foes,s.soulWorld?.vessels])if(bank&&OWN(bank,id))return bank[id];
 return Object.values(s.players??{}).find(n=>n.id===id)??null;
}
export function elementalGolemOwner(s,n){
 if(!n?.golemId)return null;
 const p=ownActor(s,n.ownerId,n.ownerRole);
 return p&&bodyIdentity(p)===n.ownerLife?p:null;
}
export function elementalGolemArmor(n,time=Infinity){return n?.golemPhase==='ember'?0:n?.golemId?Math.max(0,Math.min(GOLEM_LIMITS.armor,(n.armorRating??0)*(n.shellUntil>time?.65:1))):0;}
const affinity={
 E:{E:.74,A:1.04,F:.96,W:1.11},
 A:{E:1.16,A:.77,F:.98,W:.94},
 F:{E:.94,A:1.04,F:.70,W:1.25},
 W:{E:.95,A:1.04,F:1.17,W:.72}
};
export function elementalGolemAffinity(n,e){
 const d=getDefinition(n?.golemId);
 return d?(affinity[d.body]?.[e]??1):1;
}
export function elementalGolemActors(s){return Object.values(s.elementalGolems??{}).filter(n=>health(n)&&getDefinition(n.golemId)&&finitePoint(n));}
export function elementalGolemCountActors(s){return [...elementalGolemActors(s),...Object.values(s.subclassHarnesses??{}).map(r=>r.minion).filter(health)];}
function attributes(n){
 const rank=k=>Math.min(100,Math.max(0,Number(n?.stats?.[k])||0));
 const intelligence=rank('intelligence'),endurance=rank('endurance'),perception=rank('perception'),agility=rank('agility'),charisma=rank('charisma');
 return {intelligence,endurance,perception,agility,charisma};
}
export function elementalGolemStats(golemId,upgrades,owner,power=1){
 const d=getDefinition(golemId);if(!d)return null;
 const U=Math.min(GOLEM_LIMITS.upgrade,Math.max(0,Math.floor(upgrades)||0));
 const {intelligence:I,endurance:E,perception:P,agility:A,charisma:C}=attributes(owner);
 const mastery=clamp(Number(power)||1,.45,2.2);
 const durable=d.body==='E'?1.4:d.body==='W'?1.08:.83;
 const violent=d.body==='F'?1.34:d.body==='A'?1.09:.85;
 return {
  maxHp:clamp(Math.round(d.health+I*.49+E*.75+(mastery-1)*18+U*(4.5+I*.07+E*.065)*durable),30,GOLEM_LIMITS.health),
  armorRating:clamp(d.armor+E*.074+U*(.21+E*.009)*durable,0,GOLEM_LIMITS.armor),
  attackForce:clamp(d.damage+(I*.14+P*.08)*violent+(mastery-1)*5+U*(.44+I*.009)*violent,5,GOLEM_LIMITS.damage),
  movement:clamp(d.speed+A*.009+U*(d.body==='A'?.045:.013),1.6,5.9),
  abilityPower:clamp(.88+(mastery-1)*.34+I*.008+U*(.022+I*.00048),.62,2.45),
  maxEnergy:clamp(64+I*.37+U*(1.45+I*.018),40,180),
  repairBudget:Math.round(clamp(32+I*.24+C*.31+U*(1.15+C*.011),25,124)),
  upgrades:U
 };
}
function placeable(s,p,owner,api,{avoidActors=true}={}){
 if(!finitePoint(p))return false;
 if(api.placement&&!api.placement(s,p,owner))return false;
 if(api.blocked?.(s,p.x,p.y,owner))return false;
 if(avoidActors&&((api.near?.(s,p.x,p.y,1.1)??[]).some(n=>health(n)&&gap(n,p)<.62)||
    elementalGolemActors(s).some(n=>gap(n,p)<.64)))return false;
 if(!api.placement&&!p.inside){
  if(terrain(s,Math.floor(p.x),Math.floor(p.y))==='ocean')return false;
  const h=groundHeight(s,p.x,p.y);
  for(const [x,y] of [[.35,0],[-.35,0],[0,.35],[0,-.35]])if(Math.abs(groundHeight(s,p.x+x,p.y+y)-h)>.55)return false;
 }
 return true;
}
export function elementalGolemPoint(cast){
 if(!finitePoint(cast?.origin))return null;
 const o=cast.origin,d=cast.dir&&finitePoint(cast.dir)?direction({x:0,y:0},cast.dir):{x:1,y:0};
 if(!finitePoint(cast.aim))return offset(o,d,2.3);
 const dist=gap(o,cast.aim),line=dist<1.4?d:direction(o,cast.aim);
 return offset(o,line,clamp(dist,1.6,GOLEM_LIMITS.placementReach));
}
export function elementalGolemProjection(cast,outcome,x,y){
 const d=getDefinition(outcome?.golemId),p=finitePoint({x,y})&&finitePoint(cast?.origin)?{...point(cast.origin),x,y}:elementalGolemPoint(cast);
 if(!d||!p)return null;
 return {...p,id:'elemental-projection-'+(cast.sourceId??cast.ownerRole??'local'),golemId:outcome.golemId,projection:true,hp:1,name:d.name,aimX:cast.dir?.x??1,aimY:cast.dir?.y??0,
  upgrades:outcome.upgrades??0,golemPhase:'binding'};
}
export function summonElementalGolem(s,cast,outcome,api={}){
 const d=getDefinition(outcome?.golemId),p=elementalGolemPoint(cast);
 if(!d||!p||outcome.kind!=='golem'||!Number.isFinite(cast.fundedSeconds)||cast.fundedSeconds<20)return {ok:false,message:'The binding is not complete.'};
 const owner=ownActor(s,cast.sourceId??cast.actor?.id,cast.ownerRole??cast.actor?.role);
 const life=cast.life??cast.ownerLife??(cast.actor?bodyIdentity(cast.actor):owner&&bodyIdentity(owner));
 if(!owner||owner.soulForm||owner.ghost||life!==bodyIdentity(owner))return {ok:false,message:'The binding lost its caster.'};
 const rows=elementalGolemCountActors(s);
 if(rows.reduce((sum,n)=>sum+(n.chassisCount??1),0)>=GOLEM_LIMITS.realm||rows.filter(n=>n.ownerId===owner.id&&n.ownerLife===life).reduce((sum,n)=>sum+(n.chassisCount??1),0)>=GOLEM_LIMITS.owner)
  return {ok:false,message:'No room for another binding. Dismiss one of your constructs first.'};
 if(!placeable(s,p,owner,api)||obstructed(s,cast.origin,p,api))
  return {ok:false,message:'The construct could not form here. The binding dissipated.'};
 const stats=elementalGolemStats(outcome.golemId,outcome.upgrades,owner,cast.power);
 const id='golem'+(s.elementalGolemSerial=(s.elementalGolemSerial??0)+1);
 const a={id,...p,...stats,maxHp:stats.maxHp,hp:stats.maxHp,mana:stats.maxEnergy,stamina:100,
  ownerRole:owner.role??null,ownerId:owner.id,ownerLife:life,ownerFaction:owner.flag??owner.nomadFaction??null,
  golemId:outcome.golemId,name:d.name,signature:d.signature,command:'follow',anchor:point(owner),
  born:s.time,abilityAt:s.time+clock(api,.45),nextHit:s.time+clock(api,.38),scanAt:s.time,aimX:cast.dir?.x??1,aimY:cast.dir?.y??0,
  rekindle:d.ability==='rekindle'?d.balance.cost:0,recipe:Array.isArray(outcome.elements)?outcome.elements.slice(0,3):[d.body],
  pack:{},buffs:{},quality:{},role:null};
 (s.elementalGolems??={})[id]=a;
 golemCue(s,api,'golem:summon',a,a,d.body);
 // A fatal composite still resolves once at the last valid spot. The
 // construct is subsequently released by the ordinary owner-death rule.
 if(owner.hp<=0&&!owner.rescue)releaseBinding(s,a,api,'owner lost');
 return {ok:true,golem:a,message:d.name+' is bound.'};
}

export function canSummonSubclassMinion(s,owner,type,at,api={}){
 const d=CLASS_MINIONS['class-'+type];
 if(!d||!health(owner)||owner.ghost||!finitePoint(at)||gap(owner,at)>26||!placeable(s,at,owner,api)||obstructed(s,owner,at,api))return false;
 const rows=elementalGolemCountActors(s);
 const owned=rows.filter(n=>n.ownerId===owner.id&&n.ownerLife===bodyIdentity(owner));
 const count=owned.reduce((sum,n)=>sum+(n.chassisCount??1),0);
 const limit=type==='thrall'&&proceduralClassUnlocked(owner,'cls-the-ossuary-palanquin-bearer')||['bone-brute','skeletal-hound','ember-skull','healing-wisp'].includes(type)&&proceduralClassUnlocked(owner,'cls-the-grave-robber-gambler')?4:GOLEM_LIMITS.owner;
 return rows.reduce((sum,n)=>sum+(n.chassisCount??1),0)<GOLEM_LIMITS.realm&&count<limit;
}
export function summonSubclassMinion(s,owner,type,at,api={},corpse=null,options={}){
 if(!canSummonSubclassMinion(s,owner,type,at,api))return null;
 const kind='class-'+type,d=CLASS_MINIONS[kind];
 if(corpse&&(!corpse.corpse||s.drops?.[corpse.id]!==corpse||corpse.burial||corpse.reserved||corpse.cemeteryWorker||corpse.cemeteryInTransit||corpse.bodyBench||corpse.carriedByRole||corpse.carriedByPerson||corpse.cartId||corpse.corpse.person||corpse.corpse.estatePending||corpse.corpse.purified))return null;
 const id='golem'+(s.elementalGolemSerial=(s.elementalGolemSerial??0)+1);
 const a={id,...point(at),golemId:kind,name:corpse?'Reanimated '+corpse.corpse.name:d.name,signature:d.name,ownerId:owner.id,ownerRole:owner.role??null,ownerLife:bodyIdentity(owner),ownerFaction:owner.flag??owner.nomadFaction??null,
  maxHp:corpse?10:d.health,hp:corpse?10:d.health,armorRating:d.armor,attackForce:d.damage,movement:d.speed,abilityPower:1,maxEnergy:40,mana:40,
  born:s.time,command:d.stationary?'hold':'follow',anchor:d.stationary?point(at):point(owner),abilityAt:s.time,nextHit:s.time,scanAt:s.time,
  aimX:owner.aimX??1,aimY:owner.aimY??0,pack:{},buffs:{},quality:{},recipe:[d.body],role:null};
 if(type==='pier-pile'){a.pierPile=true;a.pierCover=!!options.pierCover;a.pierSpike=!!options.pierSpike;a.radius=.22;a.pierCost=2;s.subclassPierCount=(s.subclassPierCount??0)+1;}
 if(type==='stone-pillar'){a.stonePillar=true;a.pillarHeight=options.opaque?1.8:.68;a.pillarOpaque=!!options.opaque;a.radius=.40;a.pillarCost=options.stoneCost??2;s.subclassPillarCount=(s.subclassPillarCount??0)+1;}
 if(type==='glass-spire'){a.glassObstacle=true;a.glassHeight=clamp(options.height??1,1,3);a.glassAttack=!!options.attack;a.glassCost=options.glassCost??1;a.radius=.42;s.subclassGlassCount=(s.subclassGlassCount??0)+1;}
 if(type==='graft'){
  if(!Array.isArray(options.graftParts)||!(options.splitFragment?[1,2]:[2,3]).includes(options.graftParts.length)||new Set(options.graftParts).size!==options.graftParts.length||options.graftParts.some(k=>!['pelt','core','plating','wing','venom'].includes(k)))return null;
  a.graftParts=[...options.graftParts];a.name=(a.graftParts.length===3?'Apex Chimera':'Grafted chimera')+' ('+a.graftParts.join(' + ')+')';
  if(a.graftParts.includes('pelt')){a.maxHp+=12;a.hp+=12;}
  if(a.graftParts.includes('plating'))a.armorRating+=2;
  if(a.graftParts.includes('wing'))a.movement+=1.3;
  if(a.graftParts.length===3){a.radius=.49;a.maxHp+=12;a.hp+=12;}
  if(options.splitFragment){a.graftFragment=true;a.radius=.23;a.name='Chimera fragment ('+a.graftParts.join(' + ')+')';a.maxHp=a.hp=Math.max(1,Math.floor(options.fragmentHP));a.attackForce=Math.max(1,Math.floor(options.fragmentForce));}
 }
 if(Number.isFinite(options.duration)&&options.duration>0)a.subclassExpiresAt=s.time+clock(api,Math.min(600,options.duration));
 if(corpse){a.subclassCorpse=corpse;delete s.drops[corpse.id];}
 if(type==='wick-eye')s.subclassWickEyeUntil=Math.max(s.subclassWickEyeUntil??0,a.subclassExpiresAt??s.time+clock(api,30));
 (s.elementalGolems??={})[id]=a;golemCue(s,api,'golem:summon',a,a,d.body);
 return a;
}
// A chassis is a reversible assembly of actual living skeleton actors,
// not a new source of bodies, health or loot. The component records are
// authority-only; rendered chassis needs only count and physical dimensions.
const CHASSIS_CLASS='cls-the-ossuary-palanquin-bearer';
const chassisDetained=(s,p)=>royalDetained(s,p)||jailedActor(s,p)||battleCampDetained(s,p);
const isChassis=n=>n?.golemId==='class-bone-chassis';
const isRig=n=>n?.golemId==='class-bone-golem'&&n.rigPilotEnabled===true;
const chassisActor=(s,id)=>{const n=typeof id==='string'?s.elementalGolems?.[id]:null;return isChassis(n)||isRig(n)?n:null;};
const eligibleSkeleton=(s,p,n,api)=>n?.golemId==='class-thrall'&&n.subclassCorpse&&health(n)&&elementalGolemOwner(s,n)===p&&gap(p,n)<=6&&(!api.sameSpace||api.sameSpace(s,p,n))&&!obstructed(s,p,n,api);
export function boneChassisFor(s,p){
 const n=chassisActor(s,p?.chassisRide);
 // Host projection intentionally has no private seat identity records.
 return !!n&&health(n)&&!chassisDetained(s,p)&&(s.sneakServerView||n.chassisSeats?.some(r=>r?.id===p.id&&r.life===bodyIdentity(p)))?n:null;
}
export function bonePilotIsDriver(s,n,p){return isRig(n)?n.chassisSeats?.[0]?.id===p.id&&n.chassisSeats?.[0]?.life===bodyIdentity(p)||s.sneakServerView&&p.chassisRide===n.id:n.ownerId===p.id;}
function chassisSeat(n,i){const d=direction({x:0,y:0},{x:n.aimX??1,y:n.aimY??0}), lateral=i===0?0:(i%2?1:-1)*(n.chassisFortress?.68:.40),back=i===0?0:n.chassisFortress?(i<=2?.42:-.48):i===3?-.55:-.20;return{x:n.x+d.x*back-d.y*lateral,y:n.y+d.y*back+d.x*lateral};}
export function boneCatapultSeat(s,n,p){
 return !!n&&n.golemId==='class-bone-chassis'&&p?.chassisRide===n.id&&p.id!==n.ownerId&&n.chassisSeats?.some(r=>r?.id===p.id&&r.life===bodyIdentity(p)&&r.catapultUntil>s.time);
}
export function detachBoneCatapultPassenger(s,n,p){
 if(!boneCatapultSeat(s,n,p))return false;const i=n.chassisSeats.findIndex(r=>r?.id===p.id&&r.life===bodyIdentity(p));
 n.chassisSeats[i]=null;delete p.chassisRide;delete p.chassisLift;return true;
}
function chassisRider(s,r){const p=ownActor(s,r.id,r.role);return p&&bodyIdentity(p)===r.life?p:null;}
export function boneChassisSync(s,n,api=null){
 for(const [i,r]of (n.chassisSeats??[]).entries()){if(!r)continue;const p=chassisRider(s,r);if(!health(p)||p.offline||p.rescue||chassisDetained(s,p)||api?.allied&&elementalGolemOwner(s,n)!==p&&!api.allied(s,p,elementalGolemOwner(s,n))){if(p){delete p.chassisRide;delete p.chassisLift;}n.chassisSeats[i]=null;continue;}
 const q=chassisSeat(n,i);p.x=q.x;p.y=q.y;p.chassisLift=isRig(n)?.32:n.chassisFortress?.94:.75;}
}
export function boneChassisFits(s,n,x,y,api){
 if(n.chassisPhalanx){
  const d=direction({x:0,y:0},{x:n.aimX??1,y:n.aimY??0});
  return [-1,-.5,0,.5,1].every(l=>[-.28,0,.28].every(f=>{const a=x+d.x*f-d.y*l,b=y+d.y*f+d.x*l;return api.placement?.(s,{x:a,y:b},n)!==false&&!api.blocked?.(s,a,b,n);}));
 }
 const r=n.radius??.85;
 return [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]].every(([dx,dy])=>api.placement?.(s,{x:x+dx,y:y+dy},n)!==false&&!api.blocked?.(s,x+dx,y+dy,n));
}
export function boneChassisMoved(s,n,p){
 const dx=p.x-n.x,dy=p.y-n.y;if(Math.hypot(dx,dy)>.001){const d=direction(n,p);n.aimX=d.x;n.aimY=d.y;n.golemWalking=true;n.movedAt=s.time;}
 n.x=p.x;n.y=p.y;boneChassisSync(s,n);
}
function dismountChassis(s,n,p,api,forced=false){
 const i=n.chassisSeats?.findIndex(r=>r?.id===p.id&&r.life===bodyIdentity(p))??-1;if(i<0)return false;
 let q=chassisDetained(s,p)?null:Array.from({length:12},(_,j)=>offset(n,{x:Math.cos(j*Math.PI/6),y:Math.sin(j*Math.PI/6)},(n.radius??.85)+.5)).find(q=>placeable(s,q,p,api));
 if(!q&&!forced)return false;
 n.chassisSeats[i]=null;delete p.chassisRide;delete p.chassisLift;if(q)Object.assign(p,point(q));return true;
}
// Each support pair belongs to one actual assembled skeleton. Breaking
// it leaves the same bone fragments in the platform, never creates loot.
// Rebuilding changes support integrity, not the shared health pool.
function fortressLimbMask(n){let mask=0;for(const [i,l] of (n.chassisLimbs??[]).entries())if(l.broken)mask|=1<<i;n.chassisLimbMask=mask;return mask;}
export function boneChassisMobility(n){if(!n?.chassisFortress)return 1;let intact=8;for(let i=0;i<8;i++)if((n.chassisLimbMask??0)&1<<i)intact--;return intact/8;}
export function noteFortressLimbDamage(s,n,amount){
 if(!n?.chassisFortress||!Array.isArray(n.chassisLimbs)||!(amount>0))return;
 let left=amount;
 for(const l of n.chassisLimbs){if(l.broken||left<=0)continue;const spent=Math.min(l.hp,left);l.hp-=spent;left-=spent;if(l.hp<=.001){l.hp=0;l.broken=true;l.fragments=true;}}
 fortressLimbMask(n);
}
export function rebuildBoneFortress(s,n,owner,api){
 if(!n?.chassisFortress||!health(n)||elementalGolemOwner(s,n)!==owner)return false;
 const rows=(n.chassisLimbs??[]).filter(l=>l.broken&&l.fragments&&n.chassisParts?.some(p=>p.id===l.component));
 if(!rows.length)return false;
 for(const l of rows){l.fragments=false;l.broken=false;l.hp=l.max;}
 fortressLimbMask(n);golemCue(s,api,'Fortress limbs rebuilt',n,n,'W');return true;
}
export function enableBoneFortress(s,n,owner,api){
 if(!isChassis(n)||n.chassisCount!==4||n.chassisPhalanx||n.chassisCharge||elementalGolemOwner(s,n)!==owner)return false;
 if(!boneChassisFits(s,{...n,radius:1.38,chassisFortress:true},n.x,n.y,api))return false;
 if(n.chassisSeats?.some(r=>{const p=r&&chassisRider(s,r);return r&&(!p||chassisDetained(s,p));}))return false;
 if(!n.chassisFortress){const max=Math.max(1,n.maxHp/8);n.chassisLimbs=n.chassisParts.flatMap(part=>[-1,1].map(side=>({component:part.id,side,max,hp:max,broken:false,fragments:false})));n.chassisLimbMask=0;}
 n.chassisFortress=true;n.radius=1.38;n.name='Bone fortress';while(n.chassisSeats.length<5)n.chassisSeats.push(null);boneChassisSync(s,n,api);return true;
}
export function canTeleportBoneFortress(s,n,owner,at,api,forming=false){
 if(api.teleportAnchored?.(s,n)||!isChassis(n)||n.chassisCount!==4||n.chassisPhalanx||!n.chassisFortress&&!forming||elementalGolemOwner(s,n)!==owner||!finitePoint(at)||gap(n,at)<.3||gap(n,at)>4.01||n.chassisCharge)return false;
 const riders=(n.chassisSeats??[]).filter(Boolean).map(r=>chassisRider(s,r));if(riders.some(p=>api.teleportAnchored?.(s,p)||!health(p)||p.offline||p.rescue||chassisDetained(s,p)||p!==owner&&!api.allied?.(s,p,owner)))return false;
 const radius=1.38;if(!boneChassisFits(s,{...n,radius,chassisFortress:true},at.x,at.y,api))return false;
 return !(api.near?.(s,at.x,at.y,radius+.5)??[]).some(t=>health(t)&&t.id!==n.id&&!riders.includes(t)&&gap(t,at)<radius+.22);
}
export function teleportBoneFortress(s,n,owner,at,api){
 if(!canTeleportBoneFortress(s,n,owner,at,api))return false;
 n.x=at.x;n.y=at.y;boneChassisSync(s,n,api);golemCue(s,api,'Bone fortress translocation',n,n,'A');return true;
}
export function enableBonePhalanx(s,n,owner,api){
 if(!isChassis(n)||n.chassisCount!==3||n.chassisSeats?.some(Boolean)||n.chassisCharge||elementalGolemOwner(s,n)!==owner)return false;
 const d=direction({x:0,y:0},{x:owner.aimX??1,y:owner.aimY??0});
 if(!boneChassisFits(s,{...n,chassisPhalanx:true,aimX:d.x,aimY:d.y},n.x,n.y,api))return false;
 n.chassisPhalanx=true;n.aimX=d.x;n.aimY=d.y;n.name='Bone phalanx';const b=n.subclassBuffs??={};b.armor={amount:4,until:Number.MAX_SAFE_INTEGER};return true;
}
export function advanceBonePhalanx(s,n,api){
 if(!n.chassisPhalanx||n.chassisPhalanxMove)return false;
 const d=direction({x:0,y:0},{x:n.aimX??1,y:n.aimY??0});
 if(!boneChassisFits(s,n,n.x+d.x*.12,n.y+d.y*.12,api))return false;
 n.chassisPhalanxMove={dx:d.x,dy:d.y,left:3,until:s.time+clock(api,8)};return true;
}
function stepBonePhalanx(s,n,dt,api){
 const q=n.chassisPhalanxMove;if(!q)return;
 if(q.until<=s.time||q.left<.03){delete n.chassisPhalanxMove;return;}
 const stride=Math.min(.18,q.left,Math.max(0,dt)*3),x=n.x,y=n.y;
 if(!boneChassisFits(s,n,x+q.dx*stride,y+q.dy*stride,api)||!api.phalanxStep?.(s,n,q.dx*stride,q.dy*stride)){delete n.chassisPhalanxMove;return;}
 const moved=Math.hypot(n.x-x,n.y-y);if(moved<.001){delete n.chassisPhalanxMove;return;}q.left-=moved;n.golemWalking=true;n.movedAt=s.time;
}
export function thrustBonePhalanx(s,n,owner,api){
 if(!n.chassisPhalanx||n.nextPhalanxHit>s.time)return false;
 const d=direction({x:0,y:0},{x:n.aimX??1,y:n.aimY??0});
 const foes=(api.near?.(s,n.x,n.y,2)??[]).filter(t=>validFoe(s,n,t,api)&&hasSight(s,n,t,api)&&
  (t.x-n.x)*d.x+(t.y-n.y)*d.y>=.1&&(t.x-n.x)*d.x+(t.y-n.y)*d.y<=1.65&&Math.abs((t.x-n.x)*-d.y+(t.y-n.y)*d.x)<=1.12);
 if(!foes.length)return false;
 n.nextPhalanxHit=s.time+clock(api,6);
 for(const t of foes.slice(0,3)){
  const q=1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100),21349)*6);
  api.chassisDamage?.(s,owner,t,q,'piercing');golemCue(s,api,'Spear-wall thrust',n,t,'E');
 }return true;
}
export function armBoneCharge(s,p,at,api,opts={}){
 const n=boneChassisFor(s,p);if(!(isChassis(n)||opts.mainspring&&isRig(n))||n.chassisPhalanx||n.ownerId!==p.id||!bonePilotIsDriver(s,n,p)||!finitePoint(at)||n.chassisCharge||gap(n,at)<.5||gap(n,at)>Math.min(6,opts.range??2.5)+.01)return false;
 const d=direction(n,at),next=offset(n,d,.18);
 if(!boneChassisFits(s,n,next.x,next.y,api)&&!(opts.ram&&api.chassisRamContact?.(s,n,p,next)))return false;
 n.chassisCharge={x:at.x,y:at.y,contacts:[],until:s.time+clock(api,6),dice:opts.dice??[1,8],...(opts.mainspring?{mainspring:true}:null),...(opts.ram?{ram:true,breach:!!opts.breach,shield:!!opts.shield,structures:[],shieldTotal:0}:null)};return true;
}
function stepBoneCharge(s,n,owner,dt,api){
 const c=n.chassisCharge;if(!c)return;
 if(!health(owner)||boneChassisFor(s,owner)!==n||c.until<=s.time||gap(n,c)<.16){delete n.chassisCharge;return;}
 const roll=()=>{let damage=0;for(let i=0;i<Math.min(c.dice[0],6);i++)damage+=1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100)+i,10297)*Math.min(c.dice[1],20));return damage;};
 const credit=dealt=>{if(c.shield&&dealt>0){c.shieldTotal+=dealt*.5;api.chassisRamShield?.(s,owner,dealt*.5);}};
 if(c.ram){
  const d=direction(n,c),next=offset(n,d,Math.min(.20,gap(n,c))),obstacle=api.chassisRamContact?.(s,n,owner,next);
  if(obstacle&&!c.structures.includes(obstacle.id)){
   c.structures.push(obstacle.id);
   const dealt=api.chassisRamDamage?.(s,owner,obstacle,c.breach?Infinity:3+roll())??0;credit(dealt);
   golemCue(s,api,'Charnel ram',n,obstacle.pt??n,'E');
  }
 }
 const old=point(n);api.chassisStep?.(s,owner,c,dt);
 const len=gap(n,old);if(len<.001){delete n.chassisCharge;return;}
 // Swept contact, not just a target selected at cast-time. An actor gets
 // at most one impact during this charge; side riders are not hit.
 for(const t of api.near?.(s,n.x,n.y,(n.radius??.85)+len+.6)??[]){
  if(!validFoe(s,n,t,api)||c.contacts.includes(t.id))continue;
  const dx=n.x-old.x,dy=n.y-old.y,k=clamp(((t.x-old.x)*dx+(t.y-old.y)*dy)/(len*len),0,1);
  if(Math.hypot(t.x-old.x-k*dx,t.y-old.y-k*dy)>(n.radius??.85)+(t.radius??.20)||!hasSight(s,n,t,api))continue;
  c.contacts.push(t.id);const damage=roll()+(c.ram?3:0);
  if(c.mainspring&&damage<=0)continue;
  credit(api.chassisDamage?.(s,owner,t,damage,'bludgeon')??0);golemCue(s,api,'Bone chassis trample',n,t,'E');
 }
 if(gap(n,c)<.16)delete n.chassisCharge;
}
export function boneChassisContact(s,x,y,z=null,except=null){
 if(!(s.subclassChassisCount>0))return null;
 for(const n of Object.values(s.elementalGolems??{}))if((isChassis(n)||isRig(n))&&health(n)&&n.id!==except&&
  (z==null||z<=groundHeight(s,n.x,n.y)+(n.chassisFortress?1.45:1.05))){
  if(n.chassisPhalanx){const d=direction({x:0,y:0},{x:n.aimX??1,y:n.aimY??0}),dx=x-n.x,dy=y-n.y;if(Math.abs(dx*d.x+dy*d.y)<=.28&&Math.abs(-dx*d.y+dy*d.x)<=1)return n;}
  else if(gap(n,{x,y})<=(n.radius??.85))return n;
 }
 return null;
}
export function installNecroTurret(s,n,upgrades){
 if(n?.golemId!=='class-turret'||!health(n))return false;
 if(upgrades.includes('cover')&&!n.necroTurretCover){n.necroTurretCover=true;n.radius=.48;s.subclassNecroCoverCount=(s.subclassNecroCoverCount??0)+1;}
 if(upgrades.includes('bolt')){n.necroTurretBolt=true;n.nextHit=Math.max(n.nextHit??0,s.time);}
 if(upgrades.includes('saves')&&!n.necroTurretSaves){n.necroTurretSaves=true;s.subclassNecroSaveCount=(s.subclassNecroSaveCount??0)+1;}
 return true;
}
export function necroTurretContact(s,x,y,z=null,except=null){
 if(!(s.subclassNecroCoverCount>0))return null;
 return Object.values(s.elementalGolems??{}).find(n=>n.necroTurretCover&&health(n)&&n.id!==except&&gap(n,{x,y})<=(n.radius??.48)&&
  (z==null||z<=groundHeight(s,n.x,n.y)+.84))??null;
}
export function necroTurretSave(s,target,api){
 if(!(s.subclassNecroSaveCount>0)||!health(target))return 0;
 for(const n of Object.values(s.elementalGolems??{}))if(n.necroTurretSaves&&health(n)&&gap(n,target)<=3&&(!api.sameSpace||api.sameSpace(s,n,target))&&
   api.allied?.(s,elementalGolemOwner(s,n)??n,target)&&!obstructed(s,n,target,api))return 2;
 return 0;
}
export function enableBoneRig(s,n){
 if(n?.golemId!=='class-bone-golem'||!health(n))return false;
 if(!n.rigPilotEnabled){n.rigPilotEnabled=true;n.chassisSeats=[null];n.radius=.54;s.subclassChassisCount=(s.subclassChassisCount??0)+1;}
 return true;
}
function rigSlamDice(s,n){if(!n.rigSlamArmed)return 0;delete n.rigSlamArmed;let value=0;for(let i=0;i<2;i++)value+=1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100)+i,25341)*6);return value;}
export function pilotBoneGolemAttack(s,p,a,api){
 const n=boneChassisFor(s,p);if(!isRig(n)||!bonePilotIsDriver(s,n,p))return null;
 if(n.nextHit>s.time||p.elementalChannel||p.rescue||p.stunnedUntil>s.time)return {ok:false,message:'The rig cannot strike yet.'};
 const v=direction({x:0,y:0},{x:p.aimX??1,y:p.aimY??0}),reach=1.5;
 const target=(api.near?.(s,n.x,n.y,reach+.2)??[]).filter(t=>validFoe(s,n,t,api)&&gap(n,t)<=reach&&hasSight(s,n,t,api)&&((t.x-n.x)*v.x+(t.y-n.y)*v.y)>=gap(n,t)*.35)
  .sort((a,b)=>gap(n,a)-gap(n,b)||a.id.localeCompare(b.id))[0];
 n.nextHit=s.time+clock(api,1.5);n.aimX=v.x;n.aimY=v.y;n.abilityCue={signature:'Bone rig gauntlet',until:s.time+clock(api,.36)};
 if(target){const bonus=rigSlamDice(s,n),before=target.hp;api.chassisDamage?.(s,p,target,n.attackForce+bonus,'bludgeon');if(target.hp<before)api.windingContact?.(s,n,elementalGolemOwner(s,n),target);golemCue(s,api,'Bone rig gauntlet',n,target,'E');}
 return {ok:true,message:target?'The rig struck.':'The gauntlet swung through empty air.'};
}
export function boneChassisView(s,p,api){
 const owner=proceduralClassUnlocked(p,CHASSIS_CLASS),rows=elementalGolemActors(s);
 return {owner,eligible:owner?rows.filter(n=>eligibleSkeleton(s,p,n,api)).map(n=>({id:n.id,name:n.name,hp:n.hp})):[],
  platforms:rows.filter(n=>(isChassis(n)||isRig(n))&&gap(p,n)<=3&&(!api.sameSpace||api.sameSpace(s,p,n))&&(elementalGolemOwner(s,n)===p||(elementalGolemOwner(s,n)&&api.allied?.(s,p,elementalGolemOwner(s,n))))&&!obstructed(s,p,n,api)).map(n=>({id:n.id,name:n.name,owned:elementalGolemOwner(s,n)===p,hp:n.hp,maxHp:n.maxHp,count:n.chassisCount,rig:isRig(n),fortress:!!n.chassisFortress,catapultEligible:isChassis(n)&&n.ownerId!==p.id&&!n.chassisPhalanx,catapultConsented:boneCatapultSeat(s,n,p),volleyEligible:n.chassisCount===4,volleyOptIn:!!n.chassisSeats?.find(r=>r?.id===p.id&&r.life===bodyIdentity(p))?.volleyOptIn,phalanx:!!n.chassisPhalanx,free:n.chassisPhalanx?0:(n.chassisSeats??[]).slice(isRig(n)||elementalGolemOwner(s,n)===p?0:1).filter(r=>!r).length,riding:p.chassisRide===n.id}))};
}
export function commandBoneChassis(s,p,a,api={}){
 const fail=message=>({ok:false,message}),ok=message=>({ok:true,message});
 if(!health(p)||p.offline||p.rescue)return fail('Only a living character may use the chassis.');
 if(chassisDetained(s,p))return fail('A detained character may not board or command a bone chassis.');
 const n=chassisActor(s,a.id);
 if(a.command==='assembleChassis'){
  if(!proceduralClassUnlocked(p,CHASSIS_CLASS)||!Array.isArray(a.ids)||a.ids.length<2||a.ids.length>4||new Set(a.ids).size!==a.ids.length||a.ids.some(id=>typeof id!=='string'||id.length>128))return fail('Select two to four distinct owned skeletons.');
  const parts=a.ids.map(id=>s.elementalGolems?.[id]);
  if(!parts.every(n=>eligibleSkeleton(s,p,n,api)))return fail('Every skeleton must be alive, nearby and your own.');
  const at=parts[0],r=.58+.12*parts.length;
  if(parts.some(n=>gap(n,at)>4)||!boneChassisFits(s,{...at,radius:r},at.x,at.y,api))return fail('The skeletons need an open assembly area.');
  const id='golem'+(s.elementalGolemSerial=(s.elementalGolemSerial??0)+1),d=CLASS_MINIONS['class-bone-chassis'];
  const frame={id,...point(at),golemId:'class-bone-chassis',name:'Bone chassis',signature:'Bone chassis',ownerId:p.id,ownerRole:p.role??null,ownerLife:bodyIdentity(p),ownerFaction:p.flag??null,
   hp:parts.reduce((q,n)=>q+n.hp,0),maxHp:parts.reduce((q,n)=>q+n.maxHp,0),armorRating:d.armor,attackForce:0,movement:d.speed,command:'hold',anchor:point(at),born:s.time,aimX:p.aimX??1,aimY:p.aimY??0,
   pack:{},buffs:{},quality:{},recipe:['E'],role:null,radius:r,chassisCount:parts.length,chassisParts:parts,chassisSeats:Array(parts.length).fill(null)};
  for(const n of parts)delete s.elementalGolems[n.id];
  s.elementalGolems[id]=frame;s.subclassChassisCount=(s.subclassChassisCount??0)+1;return ok('Skeletons joined into a bone platform.');
 }
 if(!n)return fail('That chassis no longer exists.');
 if(a.command==='catapultConsent'){
  const seat=n.chassisSeats?.find(r=>r?.id===p.id&&r.life===bodyIdentity(p));const owner=elementalGolemOwner(s,n);
  if(!seat||n.golemId!=='class-bone-chassis'||n.chassisPhalanx||p===owner||boneChassisFor(s,p)!==n||!owner||!api.allied?.(s,p,owner)||typeof a.enabled!=='boolean')return fail('Only your own occupied allied platform seat can consent.');
  seat.catapultUntil=a.enabled?s.time+30*(api.wallRate??.3):0;return ok(a.enabled?'Your seat has consented to one catapult toss.':'Catapult toss consent revoked.');
 }
 if(a.command==='fortressVolleyConsent'){
  const seat=n.chassisSeats?.find(r=>r?.id===p.id&&r.life===bodyIdentity(p));
  if(!seat||n.chassisCount!==4||boneChassisFor(s,p)!==n||typeof a.enabled!=='boolean')return fail('Only your own occupied fortress seat may consent.');
  seat.volleyOptIn=a.enabled;return ok(a.enabled?'Your seat will join fortress volleys when your bow and ammunition are ready.':'Your seat will not spend ammunition on fortress volleys.');
 }
 if(a.command==='dismountChassis')return dismountChassis(s,n,p,api)?ok('Dismounted.'):fail('No safe space to dismount.');
 const owner=elementalGolemOwner(s,n);
 if(!health(owner)||gap(p,n)>2.5||api.sameSpace&&!api.sameSpace(s,p,n)||obstructed(s,p,n,api))return fail('The chassis is out of reach.');
 if(a.command==='boardChassis'){
  if(n.chassisPhalanx)return fail('A linked skeleton wall is not a riding platform.');
  if(p.chassisRide||p.livestockMount||p.inside||p.bodyCart||p.bodyCarry||!(owner===p||api.allied?.(s,p,owner)))return fail('You cannot board this chassis.');
  const i=owner===p||isRig(n)?0:n.chassisSeats.findIndex((r,j)=>j>0&&!r);
  if(i<0||n.chassisSeats[i])return fail('No seat is available.');
  n.chassisSeats[i]={id:p.id,role:p.role??null,life:bodyIdentity(p)};p.chassisRide=n.id;p.goal=null;p.task=null;boneChassisSync(s,n);return ok('Boarded the bone platform.');
 }
 if(a.command==='disassembleChassis'&&owner===p&&isChassis(n)){
  if(n.chassisSeats.some(Boolean))return fail('Everyone must dismount first.');
  releaseBinding(s,n,api,'disassembled');return ok('The skeletons separated.');
 }
 return fail('Only the owner may disassemble the chassis.');
}
function releaseChassis(s,n,api,cause){
 for(const r of n.chassisSeats??[]){const p=r&&chassisRider(s,r);if(p)dismountChassis(s,n,p,api,true);}
 const parts=n.chassisParts??[];delete n.chassisParts;delete n.chassisSeats;s.subclassChassisCount=Math.max(0,(s.subclassChassisCount??1)-1);
 const ratio=clamp(n.hp/Math.max(1,parts.reduce((sum,g)=>sum+g.hp,0)),0,1);
 for(const [i,g]of parts.entries()){
  const q=offset(n,{x:Math.cos(i*2*Math.PI/parts.length),y:Math.sin(i*2*Math.PI/parts.length)},.48);
  Object.assign(g,point(q));g.hp*=ratio;
  if(cause==='disassembled'&&g.hp>0&&(g.subclassExpiresAt==null||g.subclassExpiresAt>s.time)){g.dead=false;g.command='hold';g.anchor=point(g);s.elementalGolems[g.id]=g;}
  else if(g.subclassCorpse){const d=g.subclassCorpse;delete g.subclassCorpse;Object.assign(d,point(q),{reserved:null});(s.drops??={})[d.id]=d;}
 }
}
function releaseBinding(s,n,api,cause='dismissed'){
 if(!s.elementalGolems?.[n.id])return;
 if(n.golemId==='class-hound')api.houndRelease?.(s,n);
 if(isChassis(n))releaseChassis(s,n,api,cause);
 if(isRig(n)){for(const r of n.chassisSeats??[]){const p=r&&chassisRider(s,r);if(p)dismountChassis(s,n,p,api,true);}s.subclassChassisCount=Math.max(0,(s.subclassChassisCount??1)-1);}
 if(n.subclassCorpse){
  const corpse=n.subclassCorpse;delete n.subclassCorpse;
  Object.assign(corpse,point(n),{reserved:null});
  // The original body, ID and contents are returned; no duplicate loot is
  // produced on dismissal, destruction, or owner death.
  (s.drops??={})[corpse.id]=corpse;
 }
 if(n.glassObstacle&&cause==='destroyed'&&Number.isSafeInteger(n.glassCost)&&n.glassCost>0){
  // The spire was paid with real glass. Its destroyed material becomes
  // one ordinary, physical drop; taking/recycling/reshaping it all consume
  // the same finite stack. No loot is generated from dismissal.
  const id='glass-shard-'+(s.glassShardSerial=(s.glassShardSerial??0)+1);
  (s.drops??={})[id]={id,x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0,flag:n.ownerFaction??null,
   ownerRole:n.ownerRole??null,ownerPerson:n.ownerLife,pack:{glass:n.glassCost},
   glassShard:{ownerId:n.ownerId,ownerLife:n.ownerLife,cost:n.glassCost,height:n.glassHeight,attack:!!n.glassAttack,
    onDeath:!!n.glassShatterOnDeath,bonus:n.glassShatterRadiusBonus??0}};
 }
 if(n.pierPile){const id='pier-debris-'+(s.pierDebrisSerial=(s.pierDebrisSerial??0)+1);if(n.pierCost>0)(s.drops??={})[id]={id,...point(n),flag:n.ownerFaction??null,ownerRole:n.ownerRole??null,ownerPerson:n.ownerLife,pack:{wood:n.pierCost}};n.pierCost=0;s.subclassPierCount=Math.max(0,(s.subclassPierCount??1)-1);}
 if(n.stonePillar){
  const id='pillar-debris-'+(s.pillarDebrisSerial=(s.pillarDebrisSerial??0)+1);
  if(Number.isSafeInteger(n.pillarCost)&&n.pillarCost>0)(s.drops??={})[id]={id,...point(n),flag:n.ownerFaction??null,ownerRole:n.ownerRole??null,ownerPerson:n.ownerLife,pack:{stone:n.pillarCost}};
  n.pillarCost=0;s.subclassPillarCount=Math.max(0,(s.subclassPillarCount??1)-1);
 }
 if(n.necroTurretCover)s.subclassNecroCoverCount=Math.max(0,(s.subclassNecroCoverCount??1)-1);
 if(n.necroTurretSaves)s.subclassNecroSaveCount=Math.max(0,(s.subclassNecroSaveCount??1)-1);
 if(n.glassObstacle)s.subclassGlassCount=Math.max(0,(s.subclassGlassCount??1)-1);
 delete s.elementalGolems[n.id];n.hp=0;n.dead=true;n.unbound=cause;
 golemCue(s,api,'golem:dissolve',n,n,getDefinition(n.golemId)?.body);
}
export function handleElementalGolemDeath(s,n,api={}){
 if(!n?.golemId||!s.elementalGolems?.[n.id]||n.hp>0)return false;
 const d=getDefinition(n.golemId),owner=elementalGolemOwner(s,n);
 api.organDeath?.(s,n);
 if(n.glassShatterOnDeath&&owner){
  const radius=clamp(2+(n.glassShatterRadiusBonus??0),2,7);
  for(const t of api.near?.(s,n.x,n.y,radius)??[])if(validFoe(s,n,t,api)&&gap(n,t)<=radius&&!obstructed(s,n,t,api)){
   t.subclassBlindUntil=Math.max(t.subclassBlindUntil??0,s.time+clock(api,6));
   applyElementalStatus(s,t,{id:'bleed',duration:6,magnitude:1},n,api);
  }
  golemCue(s,api,'Glass spire shatters',n,n,'E');
 }
 if(d?.blast&&owner){
  for(const t of api.near?.(s,n.x,n.y,d.blast)??[])if(validFoe(s,n,t,api)&&gap(n,t)<=d.blast)
   api.damage?.(s,n,t,12,{id:n.golemId,name:'Ember skull blast',weights:{F:1}},point(n));
  golemCue(s,api,'Ember skull blast',n,n,'F');
 }
 if(d?.ability==='rekindle'&&n.golemPhase!=='ember'&&n.rekindle>=d.balance.cost&&owner&&
    (health(owner)||owner.rescue)&&placeable(s,n,n,api,{avoidActors:false})){
  n.rekindle=0;n.dead=false;n.hp=Math.max(6,Math.round(n.maxHp*.075));
  n.golemPhase='ember';n.reformAt=s.time+clock(api,d.balance.duration);delete n.pending;delete n.targetId;
  delete n.elementalStatus;delete n.elementalStatuses;n.buffs={};
  golemCue(s,api,'golem:ember',n,n,d.body);
  return true;
 }
 const split=n.golemId==='class-graft'&&n.graftParts?.length===3&&health(owner)&&n.subclassApexSplit?.ownerLife===bodyIdentity(owner)&&!n.subclassCorpse&&n.subclassApexSplit?.armed;
 const parts=split?[...n.graftParts]:null,origin=point(n),hp=n.maxHp,force=n.attackForce;
 releaseBinding(s,n,api,'destroyed');
 if(parts){
  const rows=elementalGolemCountActors(s),used=rows.filter(q=>q.ownerId===owner.id&&q.ownerLife===bodyIdentity(owner)).reduce((s,q)=>s+(q.chassisCount??1),0);
  if(used+2<=GOLEM_LIMITS.owner&&rows.reduce((s,q)=>s+(q.chassisCount??1),0)+2<=GOLEM_LIMITS.realm){
   const opts=[.85,1.25,1.6].flatMap(r=>Array.from({length:8},(_,i)=>offset(origin,{x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)},r))).filter(q=>canSummonSubclassMinion(s,owner,'graft',q,api));
   const first=opts[0],second=first&&opts.find(q=>gap(q,first)>.9);
   if(second){
    const children=[];for(const [i,at] of [first,second].entries()){const g=summonSubclassMinion(s,owner,'graft',at,api,null,{graftParts:i===0?parts.slice(0,1):parts.slice(1),splitFragment:true,fragmentHP:hp/2,fragmentForce:force/2});if(!g)break;children.push(g);}
    if(children.length!==2){for(const g of children)delete s.elementalGolems[g.id];}else{n.graftParts=[];n.subclassApexSplit.armed=false;}
   }
  }
 }
 return false;
}
function validFoe(s,n,other,api){
 if(!health(other)||other.id===n.id||other.id===n.ownerId)return false;
 const owner=elementalGolemOwner(s,n),peer=elementalGolemOwner(s,other)??other;
 if(!owner)return false;
 if(api.allied?.(s,owner,peer)||api.sameSpace&&!api.sameSpace(s,n,other))return false;
 return !!(api.hostile??api.enemy)?.(s,owner,peer);
}
function hasSight(s,n,target,api){
 if(api.sight)return api.sight(s,n,target);
 return !obstructed(s,n,target,api);
}
function targetById(s,id,api){return typeof id==='string'?(api.actor?.(s,id)??ownActor(s,id)):null;}
export function commandElementalGolem(s,owner,a,api={}){
 if(['assembleChassis','boardChassis','dismountChassis','disassembleChassis','fortressVolleyConsent','catapultConsent'].includes(a?.command))return commandBoneChassis(s,owner,a,api);
 const rideable=chassisActor(s,a?.id);if(isChassis(rideable)||isRig(rideable)&&rideable.chassisSeats?.some(Boolean))return {ok:false,message:'Dismount the occupied construct before issuing ordinary orders.'};
 const id=a?.id,n=typeof id==='string'&&s.elementalGolems&&OWN(s.elementalGolems,id)?s.elementalGolems[id]:null;
 if(!n||!health(owner)||elementalGolemOwner(s,n)!==owner)return {ok:false,message:'This is not your construct.'};
 const command=a.command;
 if(!['follow','hold','guard','attack','dismiss'].includes(command))return {ok:false,message:'Unknown construct order.'};
 if(gap(owner,n)>GOLEM_LIMITS.commandReach)return {ok:false,message:'Your construct is too far away to hear.'};
 if(command==='dismiss'){releaseBinding(s,n,api);return {ok:true,message:n.name+' was dismissed.'};}
 if(n.golemId==='class-mirror-image')return {ok:false,message:'The mirror image remains where it was projected.'};
 if(n.golemPhase==='ember')return {ok:false,message:'Wait for the ember to take shape.'};
 let anchor=point(n),enemy=null;
 if(command==='guard'&&(a.x!==undefined||a.y!==undefined)){
  if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||Math.hypot(a.x-owner.x,a.y-owner.y)>GOLEM_LIMITS.commandReach)
   return {ok:false,message:'That guard position is out of reach.'};
  anchor={...point(owner),x:a.x,y:a.y};
  if(!placeable(s,anchor,owner,api,{avoidActors:false}))return {ok:false,message:'That guard position is blocked.'};
 }else if(command==='attack'){
  enemy=targetById(s,a.targetId,api);
  if(!validFoe(s,n,enemy,api)||gap(owner,enemy)>GOLEM_LIMITS.commandReach||!hasSight(s,owner,enemy,api))
   return {ok:false,message:'Choose a visible hostile in command range.'};
 }
 if(n.golemId==='class-hound'){api.houndRelease?.(s,n);delete n.subclassHoundCamp;delete n.subclassHoundPile;}
 n.command=command;n.anchor=anchor;n.commandTarget=enemy?.id??null;delete n.targetId;n.scanAt=s.time;
 const verb={follow:'is following',hold:'is holding position',guard:'is guarding the area',attack:'is engaging '+(enemy?.name??enemy?.creature??'the target')}[command];
 return {ok:true,message:n.name+' '+verb+'.'};
}

const WEIGHTS={
 'striding-bastion':{E:.79,A:.21},'magma-colossus':{E:.63,F:.37},'clay-warden':{E:.66,W:.34},
 cinderwheel:{E:.46,A:.24,F:.3},'grove-sentinel':{E:.45,A:.22,W:.33},geyser:{E:.43,F:.22,W:.35},
 'slipstream-guardian':{A:.72,E:.28},'flashfire-tempest':{A:.63,F:.37},'quickening-gale':{A:.57,W:.43},
 ashstorm:{A:.46,E:.25,F:.29},siltveil:{A:.46,E:.27,W:.27},steamwisp:{A:.42,F:.23,W:.35},
 'obsidian-pyre':{F:.68,E:.32},wildfire:{F:.72,A:.28},'pale-pyre':{F:.63,W:.37},
 riftflame:{F:.46,E:.24,A:.30},kilnheart:{F:.42,E:.34,W:.24},phoenix:{F:.46,A:.26,W:.28},
 'mire-warden':{W:.68,E:.32},rimecurrent:{W:.73,A:.27},'renewal-tide':{W:.69,F:.31},
 undertow:{W:.47,E:.27,A:.26},hotspring:{W:.46,E:.24,F:.30},stormheart:{W:.46,A:.27,F:.27}
};
const status=(id,duration,magnitude=1)=>({id,duration,magnitude});
const phase=(mode,opts={})=>({mode,trigger:'release',...opts});
function eruption(s,n,api,name,dir,to,phases,from=n){
 const d=getDefinition(n.golemId),source=elementalGolemOwner(s,n);
 if(!source)return;
 const origin=point(from);
 const profile={id:n.golemId,weights:WEIGHTS[n.golemId]};
 releaseElementalEffect(s,{sourceId:n.id,ownerRole:source.role,actor:{
  id:n.id,name:n.name,golemId:n.golemId,ownerId:source.id,ownerRole:source.role??null,ownerLife:n.ownerLife
 },origin,dir,aim:finitePoint(to)?point(to):offset(from,dir,1),power:n.abilityPower},
 {kind:'spell',name,recipe:n.recipe.join(''),elements:n.recipe,profile,effect:{summary:name,phases}},api);
}
function friendly(s,n,api,r){
 const owner=elementalGolemOwner(s,n);
 const choices=new Map();
 for(const a of [n,owner,...(api.near?.(s,n.x,n.y,r)??[])]){
  if(!health(a)||gap(n,a)>r||api.sameSpace&&!api.sameSpace(s,n,a))continue;
  const peer=elementalGolemOwner(s,a)??a;
  if(peer===owner||api.allied?.(s,owner,peer))choices.set(a.id,a);
 }
 return [...choices.values()].sort((a,b)=>{
  const missing=x=>1-(x.hp/(x.maxHp??x.vitalCaps?.hp??100));
  return missing(b)-missing(a)||gap(n,a)-gap(n,b)||a.id.localeCompare(b.id);
 });
}
function mend(s,n,a,amount,api){
 const max=api.maxHp?.(s,a)??a.maxHp??a.vitalCaps?.hp??100;
 if(!health(a)||!n.repairBudget||a.hp>=max)return 0;
 const amt=Math.max(0,Math.min(n.repairBudget,amount,max-a.hp)),st=a.hp;
 if(api.heal)api.heal(s,n,a,amt);
 else a.hp=Math.min(max,a.hp+amt);
 // Realm settings may change restoration efficacy, but cannot make a
 // single capped support pulse draw more health from the binding budget.
 a.hp=Math.min(a.hp,st+amt);
 const recovered=clamp(a.hp-st,0,amt);
 n.repairBudget=Math.max(0,n.repairBudget-recovered);
 return recovered;
}
function safeShift(s,n,d,len,api,teleport=false){
 const from=point(n);
 if(len<=.10||n.command==='hold')return from;
 if(teleport){
  if(api.teleportAnchored?.(s,n))return from;
  // Even spatial steps need a supported landing in the same room/level
  // and cannot cross wall, locked door or terrain cover between positions.
  for(let i=len;i>=.45;i-=.23){
   const q=offset(n,d,i);
   if(placeable(s,q,n,api)&&!obstructed(s,n,q,api)){n.x=q.x;n.y=q.y;break;}
  }
 }else if(api.displace)api.displace(s,n,d.x*len,d.y*len,{voluntary:true});
 else api.walk?.(s,n,offset(n,d,len),.2,len/.2);
 return from;
}
function abilityReady(s,n,target,d,api){
 const q=d.balance,unhurt=n.hp>=n.maxHp,close=target&&gap(n,target)<=q.range&&hasSight(s,n,target,api);
 if(n.abilityAt>s.time||n.golemPhase||n.pending||n.mana<q.cost)return false;
 switch(d.ability){
 case 'rekindle':return false;
 case 'mending-wall':return close||!unhurt&&n.repairBudget>0;
 case 'second-wind':return !!close||friendly(s,n,api,q.radius).some(a=>a.hp<(a.maxHp??a.vitalCaps?.hp??100)*.94)&&n.repairBudget>0;
 case 'fired-aegis':return !!close||friendly(s,n,api,q.range).some(a=>a.lastHurt!=null&&s.time-a.lastHurt<2);
 case 'purging-surge':return !!close||friendly(s,n,api,q.radius).some(a=>a.hp<(a.maxHp??a.vitalCaps?.hp??100)*.92||
   ['burn','wet','slow','root','aim'].some(k=>((a.elementalStatus??a.elementalStatuses)?.[k]?.until??0)>s.time));
 default:return !!close;
 }
}
function chooseFieldPoint(s,n,target,api,d,r=1.5){
 const face=target?direction(n,target):heading(n);
 for(const a of [0,.62,-.62,1.1,-1.1]){
  const q=offset(n,turned(face,a),r);
  if(placeable(s,q,n,api)&&!obstructed(s,n,q,api))return q;
 }
 return null;
}
const heading=n=>direction({x:0,y:0},{x:n.aimX??1,y:n.aimY??0});
function performAbility(s,n,target,d,api){
 const q=d.balance,dir=target?direction(n,target):heading(n);
 const here=point(n),dest=target?offset(n,dir,Math.max(.55,Math.min(q.range,gap(n,target)))):offset(n,dir,1.2);
 const cast=(ps,from=n,to=dest,heading=dir)=>eruption(s,n,api,d.signature,heading,to,ps,from);
 const portray=(v,p=n,end=p)=>golemCue(s,api,v,p,end,d.body);
 const skill=n.attackForce*.55;
 const scaled=b=>b+n.abilityPower*.22;
 const power=n.abilityPower;
 const hit=(a,b,m=1)=>api.damage?.(s,a,b,skill*m,{id:n.golemId,weights:WEIGHTS[n.golemId]},point(a),{name:d.signature});
 const safeAim=(q,dist)=>target?Math.max(.7,Math.min(dist,gap(n,q)-.67)):dist;
 const area=(opts={})=>phase('area',{anchor:'caster',radius:q.radius,...opts});
 const field=(opts={})=>phase('field',{anchor:'caster',radius:q.radius,duration:q.duration,interval:.65,
  pulses:Math.min(14,1+Math.floor(q.duration/.65)),...opts});
 n.mana=Math.max(0,n.mana-q.cost);n.abilityAt=s.time+clock(api,q.cd);
 n.abilityCue={signature:d.signature,until:s.time+clock(api,.7)};
 switch(d.ability){
 case 'faultstep':{
  const pre=safeShift(s,n,dir,safeAim(target,2.6),api,true);
  portray('golem:step',pre,n);
  cast([area({damage:skill*1.45,status:[status('stagger',q.hold,.85)]})]);
  break;
 }
 case 'lava-fissure':
  cast([phase('line',{damage:skill*.83,range:q.range,width:.57,status:[status('burn',3.2,scaled(1.6))],
    terrain:{kind:'fissures',radius:.52,depth:.18,height:.18,duration:q.duration}}),
    phase('field',{delay:.7,anchor:'aim',radius:q.radius,duration:q.duration,interval:.95,damage:skill*.36,status:[status('burn',2,scaled(.65))]})]);
  break;
 case 'mending-wall':{
  const place=chooseFieldPoint(s,n,target,api,d,1.8);
  if(place)cast([phase('area',{damage:0,anchor:'aim',radius:q.radius,
     terrain:{kind:'cover',radius:q.radius,height:.68,duration:q.duration}})],n,place);
  const healed=mend(s,n,n,q.repair*power,api);
  if(healed>0)portray('golem:mend');
  if(!place&&!healed)n.abilityAt=Math.min(n.abilityAt,s.time+clock(api,2));
  break;
 }
 case 'burning-roll':{
  const pre=safeShift(s,n,dir,safeAim(target,3.05),api);
  const length=gap(pre,n);
  portray('golem:roll',pre,n);
  cast([phase('line',{damage:skill*1.18,range:Math.max(1,length+.8),width:q.radius,push:1.05,status:[status('burn',q.duration,scaled(.7))]}),
   phase('scatter',{anchor:'aim',radius:1.4,count:4,spread:.8,damage:skill*.22,status:[status('burn',q.duration,.55)]})],pre,n);
  break;
 }
 case 'root-surge':
  cast([area({damage:skill*.68,status:[status('root',q.duration,1)]}),
   phase('line',{delay:.24,range:Math.min(q.range,3.2),width:.65,damage:skill*.42,status:[status('root',q.duration*.68,1)]})]);
  break;
 case 'pressure-vent':
  cast([area({damage:skill*1.45,push:q.push,status:[status('burn',1.25,scaled(.51))]})]);
  break;
 case 'crosswind-step':{
  const side=turned(dir,target&&target.hp>target.maxHp*.45?1.18:-1.18);
  const pre=safeShift(s,n,side,2.65,api);
  const wake=offset(pre,side,-.72);
  portray('golem:step',pre,n);
  cast([phase('field',{anchor:'aim',radius:q.radius,duration:q.duration,interval:.45,damage:0,push:.38,
    status:[status('slow',.55,.22)],veil:.38})],n,wake,side);
  break;
 }
 case 'flare-dash':{
  const pre=safeShift(s,n,dir,safeAim(target,3.9),api);
  portray('golem:dash',pre,n);
  cast([phase('line',{range:Math.max(1,gap(pre,n)+.85),width:q.radius,damage:skill*1.20,status:[status('burn',q.duration,scaled(1.35))]})],pre,n);
  break;
 }
 case 'second-wind':{
  let healed=0;
  for(const a of friendly(s,n,api,q.radius).slice(0,5)){
   applyElementalStatus(s,a,status('haste',q.duration,.28),n,api);
   healed+=mend(s,n,a,Math.min(q.repair*power-healed,7.5*power),api);
  }
  portray('golem:wind');
  break;
 }
 case 'abrasive-vortex':
  cast([field({speed:1.82,range:q.range,damage:skill*.58,push:-.23,veil:.16,
   status:[status('aim',1.28,.36)]})]);
  break;
 case 'silt-curtain':
  cast([field({speed:1.08,range:q.range,damage:0,veil:.68,status:[status('slow',.65,.27)]})]);
  break;
 case 'scalding-shroud':
  cast([field({speed:.24,damage:skill*.62,veil:.19,status:[status('wet',1.65,.25),status('burn',1,.65)]})]);
  break;
 case 'cinderburst':
  cast([phase('cone',{range:q.range,angle:1.28,damage:skill*1.43,status:[status('burn',2.1,scaled(.84))]}),
   phase('scatter',{anchor:'aim',delay:.2,radius:1.05,damage:skill*.32,count:5,spread:.94})]);
  n.shellUntil=s.time+clock(api,.66);
  break;
 case 'firestream':
  n.pending={kind:'sweep',origin:here,dir,at:s.time+clock(api,.34),index:0,remaining:4};
  cast([phase('cone',{range:q.range,angle:.57,damage:skill*.58,status:[status('burn',1.45,.7)]})],n,dest,turned(dir,-.55));
  break;
 case 'siphon-flame':{
  // Damage is attributed through the normal combat route, and only HP
  // actually removed can return as repair. No overkill or ward farming.
  const picks=(api.near?.(s,n.x,n.y,q.range)??[]).filter(a=>validFoe(s,n,a,api)&&gap(n,a)<=q.range&&hasSight(s,n,a,api))
    .sort((a,b)=>gap(n,a)-gap(n,b)).slice(0,3);
  let landed=0;
  for(const a of picks){
   const amount=Math.max(0,Number(hit(n,a,1.25))||0);
   if(amount>0)applyElementalStatus(s,a,status('burn',1.65,.7),n,api);
   landed+=amount;
  }
  mend(s,n,n,Math.min(q.repair*power,landed*.42),api);
  portray('golem:siphon',n,picks[0]??n);
  break;
 }
 case 'emberstep':
  n.pending={kind:'emberstep',dir,at:s.time+clock(api,q.hold),range:safeAim(target,3.7)};
  portray('golem:mark',offset(n,dir,n.pending.range));
  break;
 case 'fired-aegis':{
  const allies=friendly(s,n,api,q.range).filter(a=>hasSight(s,n,a,api));
  const a=allies.find(a=>a!==n&&a.lastHurt!=null&&s.time-a.lastHurt<3.5)??n;
  applyElementalStatus(s,a,status('shield',q.duration,Math.min(38,15*power+n.armorRating*.48)),n,api);
  portray('golem:ward',a);
  break;
 }
 case 'engulfing-mire':
  cast([field({anchor:'aim',damage:skill*.40,status:[status('slow',1.15,.48)]}),
   phase('area',{anchor:'aim',delay:.19,radius:q.radius*.7,damage:skill*.19,status:[status('root',1.02,1)],maxTargetWeight:1.3})]);
  break;
 case 'frostwake':{
  const pre=safeShift(s,n,dir,safeAim(target,3.15),api);
  const dist=Math.max(1,gap(pre,n));
  cast([phase('line',{range:dist+.8,width:q.radius,damage:skill*.84,status:[status('slow',2.4,.45)]})],pre,n);
  for(const f of [.2,.48,.76]){
   const p=offset(pre,dir,dist*f);cast([field({anchor:'aim',damage:0,status:[status('slow',1.35,.32)],
    terrain:{kind:'frost',radius:.52,duration:q.duration,height:0}})],n,p);
  }
  portray('golem:dash',pre,n);
  break;
 }
 case 'purging-surge':{
  let cleared=false;
  for(const a of friendly(s,n,api,q.radius)){
   if(cleanseElementalStatus(a,s.time,1)){cleared=true;break;}
  }
  const healed=mend(s,n,n,q.repair*power,api);
  n.shedUntil=s.time+clock(api,.82);
  if(cleared||healed)portray('golem:mend');
  cast([area({damage:skill*.54,push:.85})]);
  break;
 }
 case 'anchored-current':
  cast([field({anchor:'aim',damage:skill*.39,push:-.62,status:[status('slow',1.22,.39)]})]);
  break;
 case 'boiling-jet':
  cast([phase('projectile',{speed:11.7,range:q.range,radius:q.radius,damage:skill*1.14,push:q.push,status:[status('burn',2.2,scaled(1.02))]})]);
  break;
 case 'flashboil':
  n.golemPhase='vapor';n.reformAt=s.time+clock(api,q.duration);
  cast([area({damage:skill*1.35,push:1.08,status:[status('burn',1.65,.8)]}),
   field({damage:skill*.38,veil:.23})]);
  portray('golem:vapor');
  break;
 }
}
function advancePending(s,n,d,api){
 const p=n.pending;if(!p||s.time+1e-8<p.at)return !!p;
 const q=d.balance;
 if(p.kind==='emberstep'){
  delete n.pending;const pre=safeShift(s,n,p.dir,p.range,api,true);
  golemCue(s,api,'golem:step',pre,n,d.body);
  eruption(s,n,api,d.signature,p.dir,n,[phase('area',{anchor:'caster',radius:q.radius,damage:n.attackForce*.91,
   status:[status('burn',2.3,1.04)]})]);
 }else if(p.kind==='sweep'){
  const angle=turned(p.dir,-.34+.24*p.index);
  eruption(s,n,api,d.signature,angle,offset(n,angle,q.range),[phase('cone',{range:q.range,angle:.64,
   damage:n.attackForce*.36,status:[status('burn',1.5,.72)]})]);
  p.index++;p.remaining--;p.at+=clock(api,.34);if(!p.remaining)delete n.pending;
 }else delete n.pending;
 return true;
}
function nearbyTarget(s,n,owner,anchor,api){
 if(n.command==='attack'){
  const q=targetById(s,n.commandTarget,api);
  if(validFoe(s,n,q,api)&&gap(n,q)<=GOLEM_LIMITS.commandReach*1.55&&gap(owner,q)<=GOLEM_LIMITS.commandReach*1.7)return q;
  n.command='follow';n.commandTarget=null;
 }
 if(n.scanAt>s.time){
  const q=targetById(s,n.targetId,api);
  if(validFoe(s,n,q,api)&&gap(n,q)<=12&&gap(anchor,q)<=10)return q;
  return null;
 }
 n.scanAt=s.time+clock(api,.45);
 const radius=n.command==='guard'?GOLEM_LIMITS.guard:GOLEM_LIMITS.detect;
 let pick=null,pickCost=Infinity;
 for(const a of (api.near?.(s,n.x,n.y,radius+1)??[])){
  if(!validFoe(s,n,a,api)||gap(anchor,a)>radius||!hasSight(s,n,a,api))continue;
  const cost=gap(n,a)+gap(anchor,a)*.19+(a.id===n.targetId?-.55:0);
  if(cost<pickCost||(cost===pickCost&&a.id<(pick?.id??'~'))){pick=a;pickCost=cost;}
 }
 n.targetId=pick?.id??null;return pick;
}
function maintainWalk(s,n,goal,dt,api){
 if(!api.walk)return;
 const old=point(n),near=gap(n,goal);
 if(near<.19)return;
 api.walk(s,n,goal,dt,n.movement);
 if(gap(n,old)>.008){n.movedAt=s.time;n.golemWalking=true;return;}
 if((n.detourAt??0)>s.time)return;
 n.detourAt=s.time+clock(api,.57);
 const front=direction(n,goal);
 for(const turn of [.64,-.64,1.25,-1.25]){
  const skip=offset(n,turned(front,turn),Math.min(near,2));
  if(api.blocked?.(s,skip.x,skip.y,n))continue;
  api.walk(s,n,skip,dt,n.movement);
  if(gap(n,old)>.008){n.movedAt=s.time;n.golemWalking=true;return;}
 }
}
function stepClassMinion(s,n,owner,d,tick,api){
 if(n.golemId==='class-hound'){api.houndCamp?.(s,n,owner);if(n.houndFetching||n.houndRidden||n.houndDragging)return;}
 if(n.subclassCatapultUntil>s.time||n.subclassWingFlying||n.subclassClawClimbing||n.subclassPuppetMovingUntil>s.time||n.stunnedUntil>s.time||n.jawUntil>s.time&&n.subclassGrip?.target||n.jawReactionUntil>s.time)return;
 // One identity-bound physical claw command only. Pounce uses real
 // movement and a finite two-tile allowance; contact happens afterward.
 let claw=n.subclassClawAction,clawTarget=null;
 if(claw){
  const target=targetById(s,claw.target,api);
  if(claw.until<=s.time||!validFoe(s,n,target,api)||!hasSight(s,n,target,api)||!health(owner)||bodyIdentity(owner)!==claw.ownerLife){delete n.subclassClawAction;claw=null;}
  else{
   clawTarget=target;
   const distance=gap(n,target);
   if(distance>d.reach){
    if(!claw.pounce||claw.left<=.02){delete n.subclassClawAction;return;}
    const step=Math.min(claw.left,Math.max(0,distance-d.reach*.86),tick*6),before=point(n),dir=direction(n,target);
    if(step>.001)api.clawPounce?.(s,n,dir.x*step,dir.y*step);
    const moved=gap(n,before);claw.left-=moved;
    if(moved<.001)delete n.subclassClawAction;else {n.golemWalking=true;n.movedAt=s.time;}
    return;
   }
  }
 }
 const anchor=d.stationary?n.anchor:n.command==='guard'||n.command==='hold'?n.anchor:owner;
 if(d.heal&&n.abilityAt<=s.time){
  const ally=friendly(s,n,api,3).find(t=>t.hp<(api.maxHp?.(s,t)??t.maxHp??100)&&hasSight(s,n,t,api));
  if(ally){api.heal?.(s,n,ally,d.heal);golemCue(s,api,'Healing wisp',n,ally,'W');n.abilityAt=s.time+clock(api,2);}
 }
 const dual=n.subclassDualCore,activeDual=dual?.until>s.time&&dual.ownerLife===bodyIdentity(owner),repeat=activeDual&&dual.extra&&dual.extra.at<=s.time?dual.extra:null;
 const extraTarget=repeat&&targetById(s,repeat.target,api),extra=!!(repeat&&validFoe(s,n,extraTarget,api)&&bodyIdentity(extraTarget)===repeat.life&&gap(n,extraTarget)<=d.reach&&hasSight(s,n,extraTarget,api));
 if(repeat)delete dual.extra;if(dual&&!activeDual)delete n.subclassDualCore;
 const foe=extra?extraTarget:clawTarget??((d.damage||n.glassAttack||n.necroTurretBolt)?nearbyTarget(s,n,owner,anchor,api):null);
 if(foe){const v=direction(n,foe);n.aimX=v.x;n.aimY=v.y;
  const contactReach=api.choirBorrowReach?.(s,n)??d.reach;
  if(gap(n,foe)<=contactReach&&hasSight(s,n,foe,api)&&(extra||n.nextHit<=s.time)){
   if(!extra)n.nextHit=s.time+clock(api,(n.glassAttack||n.necroTurretBolt)?6:d.shape==='hound'?.85:1.5);
   n.abilityCue={signature:n.name+' strike',until:s.time+clock(api,.36)};
   if(d.stationary){
    releaseElementalEffect(s,{sourceId:n.id,ownerRole:owner.role,actor:n,origin:point(n),dir:v,aim:point(foe),power:1},
     {kind:'spell',name:n.name+' bolt',recipe:'E',elements:['E'],profile:{id:n.golemId,weights:{E:1},...(n.necroTurretBolt?{damageType:'necrotic'}:null)},effect:{phases:[phase('projectile',{speed:9,range:d.reach,radius:.22,damage:1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100),8823)*(n.glassAttack?6:8))})]}},api);
   }else {
    const [count,sides]=n.subclassThrallOvercharge?.until>s.time?n.subclassThrallOvercharge.dice??[0,0]:[0,0];
    let bonus=0;for(let i=0;i<Math.min(6,count);i++)bonus+=1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100)+i,8817)*Math.max(1,Math.min(20,sides)));
    if(n.golemId==='class-hound')bonus+=api.houndBiteBonus?.(s,n,owner,foe)??0;
    if(n.golemId==='class-bone-golem'&&n.rigSlamArmed)bonus+=rigSlamDice(s,n);
    if(n.graftParts?.includes('core'))bonus+=1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100),8819)*6);
    const before=foe.hp;
    const profile={id:n.golemId,name:n.name+' strike',weights:{[n.graftParts?.includes('core')?'F':d.body]:1},...(n.golemId==='class-bone-golem'?{damageType:'bludgeon'}:null)};
    if(n.golemId==='class-thrall'&&api.choirMinionStrike)api.choirMinionStrike(s,n,owner,foe,n.attackForce+bonus,profile);
    else api.damage?.(s,n,foe,n.attackForce+bonus,profile,point(n));
    if(foe.hp<before){api.windingContact?.(s,n,owner,foe);if(n.golemId==='class-hound')api.houndFleaContact?.(s,n,owner,foe);}
    if(claw&&clawTarget===foe){delete n.subclassClawAction;
     if(foe.hp<before&&foe.hp>0)api.clawContact?.(s,n,owner,foe,claw);
    }
    if(n.graftParts?.includes('venom')&&foe.hp>0)applyElementalStatus(s,foe,{id:'poison',duration:6,magnitude:1.5},n,api);
    if(foe.hp<before)api.organContact?.(s,n,owner,foe);
    if(activeDual&&foe.hp<before){if(dual.energy&&health(foe))api.dualCoreEnergy?.(s,n,owner,foe);if(dual.double&&!extra&&health(foe))dual.extra={target:foe.id,life:bodyIdentity(foe),at:s.time+clock(api,.65)};}
   }
   golemCue(s,api,n.abilityCue.signature,n,foe,d.body);
  }else if(!d.stationary&&n.command!=='hold'&&gap(anchor,foe)<GOLEM_LIMITS.detect&&gap(n,foe)>contactReach*.8)maintainWalk(s,n,foe,tick,api);
 }else if(!d.stationary&&n.command!=='hold'&&gap(n,anchor)>(n.subclassHoundCamp?.id ? .3 : GOLEM_LIMITS.followDistance))maintainWalk(s,n,anchor,tick,api);
}
// Immediate learned Rapid Stitch F decision on exactly the newly paid graft.
export function activateRapidGraft(s,n,owner,api){
 if(n?.golemId!=='class-graft'||s.elementalGolems?.[n.id]!==n||!health(n)||!health(owner)||elementalGolemOwner(s,n)!==owner)return false;
 n.nextHit=s.time;stepClassMinion(s,n,owner,CLASS_MINIONS[n.golemId],.03,api);return true;
}
export function activateUndeadHorde(s,owner,api){
 const types=new Set(['class-thrall','class-bone-brute','class-skeletal-hound','class-ember-skull','class-healing-wisp','class-bone-golem','class-turret']);
 let acted=0;for(const n of Object.values(s.elementalGolems??{})){
  if(!types.has(n.golemId)||!health(n)||elementalGolemOwner(s,n)!==owner||gap(n,owner)>6||api.sameSpace&&!api.sameSpace(s,n,owner)||n.chassisSeats?.some(Boolean)||n.subclassCatapultUntil>s.time||n.subclassPuppetMovingUntil>s.time||n.stunnedUntil>s.time)continue;
  n.nextHit=s.time;n.abilityAt=s.time;n.scanAt=s.time;stepClassMinion(s,n,owner,CLASS_MINIONS[n.golemId],.03,api);acted++;
 }return acted;
}
export function stepElementalGolems(s,dt,api={}){
 if(!s.elementalGolems)return;
 const tick=clamp(Number(dt)||0,0,.70);
 for(const n of Object.values(s.elementalGolems)){
  n.golemWalking=!!(n.subclassWingFlying||n.houndFetching&&n.movedAt===s.time);
  const d=getDefinition(n.golemId),owner=elementalGolemOwner(s,n);
  if(!d||!owner||!health(owner)&&!owner.rescue||owner.rescue?.state==='dead'){
   releaseBinding(s,n,api,'owner lost');continue;
  }
  if(n.hp<=0){handleElementalGolemDeath(s,n,api);continue;}
  if(n.subclassExpiresAt!=null&&n.subclassExpiresAt<=s.time){releaseBinding(s,n,api,'expired');continue;}
  const upkeep=n.proceduralUpkeep;
  if(upkeep&&upkeep.next<=s.time){
   if(!health(owner)||!(owner.mana>=upkeep.cost)){releaseBinding(s,n,api,'ritual fuel exhausted');continue;}
   owner.mana-=upkeep.cost;upkeep.next=s.time+clock(api,upkeep.interval);
  }
  if(n.golemId==='class-bone-chassis'){
   // Bound skeletons keep their original expiry. An assembly cannot turn
   // a timed reanimation into a permanent mount. Dismantle before expiry
   // so remaining skeletons retain original identities and timers.
   if(n.chassisParts?.some(g=>g.subclassExpiresAt!=null&&g.subclassExpiresAt<=s.time)){releaseBinding(s,n,api,'disassembled');continue;}
   boneChassisSync(s,n,api);
   const regen=n.subclassMarrowRegen;
   if(regen&&regen.next<=s.time&&regen.until>=s.time&&regen.remaining>0){
    const q=1+Math.floor(hash(s.seed??0,(s.subclassMinionHitSerial=(s.subclassMinionHitSerial??0)+1),Math.floor(s.time*100),2118)*6);
    api.heal?.(s,owner,n,q,{cap:q});regen.remaining--;regen.next+=clock(api,6);
   }
   if(regen&&(regen.remaining<=0||regen.until<s.time))delete n.subclassMarrowRegen;
   if(n.chassisPhalanx)stepBonePhalanx(s,n,tick,api);else stepBoneCharge(s,n,owner,tick,api);continue;}
  if(isRig(n)&&n.chassisSeats?.some(Boolean)){boneChassisSync(s,n,api);if(n.chassisCharge?.mainspring)stepBoneCharge(s,n,owner,tick,api);if(n.chassisSeats.some(Boolean))continue;}
  if(CLASS_MINIONS[n.golemId]){stepClassMinion(s,n,owner,d,tick,api);continue;}
  if(n.shedUntil!=null&&n.shedUntil<=s.time)delete n.shedUntil;
  if(n.golemPhase==='ember'){
   if(s.time>=n.reformAt){
    if(!placeable(s,n,n,api,{avoidActors:false})){releaseBinding(s,n,api,'ember lost');continue;}
    n.hp=Math.round(n.maxHp*.42);delete n.golemPhase;delete n.reformAt;
    n.abilityAt=s.time+clock(api,1.6);n.nextHit=s.time+clock(api,.62);golemCue(s,api,'golem:rekindle',n,n,d.body);
   }
   continue;
  }
  if(n.golemPhase==='vapor'){
   if(s.time<n.reformAt)continue;
   delete n.golemPhase;delete n.reformAt;golemCue(s,api,'golem:recoalesce',n,n,d.body);
  }
  n.mana=Math.min(n.maxEnergy,n.mana+tick*GOLEM_LIMITS.energyPerSecond);
  if(advancePending(s,n,d,api))continue;
  const anchor=n.command==='guard'||n.command==='hold'?n.anchor:owner;
  const target=nearbyTarget(s,n,owner,anchor,api),dist=target?gap(n,target):Infinity;
  if(target){
   const d=direction(n,target);n.aimX=d.x;n.aimY=d.y;n.face=d.x>=0?1:-1;
  }
  if(abilityReady(s,n,target,d,api)){performAbility(s,n,target,d,api);continue;}
  const distance=d.job==='harass'?4.5:1.18;
  if(target&&dist<=distance&&hasSight(s,n,target,api)&&n.nextHit<=s.time){
   const dir=direction(n,target),close=distance<2;
   n.nextHit=s.time+clock(api,close?1.0:1.5);
   n.abilityCue={signature:close?'Elemental strike':'Elemental bolt',until:s.time+clock(api,.36)};
   eruption(s,n,api,n.abilityCue.signature,dir,target,close
    ?[phase('cone',{range:1.32,angle:.7,damage:n.attackForce,limit:1})]
    :[phase('projectile',{speed:8.7,range:distance+.4,radius:.29,damage:n.attackForce*.77})]);
   continue;
  }
  // A hold order is a true stand-ground order; guard bounds are relative
  // to the player's chosen anchor, not to each successive target.
  if(n.command==='hold')continue;
  if(target&&dist>distance*.77&&gap(anchor,target)<=GOLEM_LIMITS.guard+2||target&&n.command==='attack'){
   if(dist>distance*.77)maintainWalk(s,n,target,tick,api);
   continue;
  }
  if(gap(n,anchor)>(n.command==='guard'?.7:GOLEM_LIMITS.followDistance))maintainWalk(s,n,anchor,tick,api);
 }
}

const TAU=Math.PI*2;
function visuals(n,time){
 const d=getDefinition(n.golemId),[base,mid,bright]=d.colors;
 const pulse=Math.sin(time*4+n.x*.43+n.y*.17);
 return {d,base,mid,bright,pulse,opacity:n.projection?.56:n.golemPhase==='vapor'?.42:1,
  limbs:n.golemWalking?j=>Math.sin(time*8+j*Math.PI)*.16:j=>0};
}
function disk(ctx,x,y,r,color,stretch=1){ctx.beginPath();ctx.ellipse(x,y,r,r*stretch,0,0,TAU);ctx.fillStyle=color;ctx.fill();}
function polygon(ctx,points,color){
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
const sides={
 bastion:[.39,.21,.78,1.30],colossus:[.49,.26,.94,1.56],warden:[.35,.27,.77,1.21],
 wheel:[.39,.13,.69,1.02],tree:[.31,.16,.72,1.51],geyser:[.38,.22,.80,1.33],
 anchors:[.39,.15,.76,1.25],comet:[.28,.11,.75,1.32],gale:[.31,.15,.74,1.17],
 sand:[.34,.22,.79,1.26],silt:[.42,.19,.72,1.14],steam:[.28,.16,.62,1.20],
 obsidian:[.34,.23,.77,1.37],flame:[.34,.14,.76,1.54],pale:[.31,.13,.72,1.21],
 rift:[.27,.16,.72,1.42],kiln:[.41,.23,.77,1.33],phoenix:[.48,.13,.80,1.43],
 mire:[.46,.24,.68,1.12],rime:[.31,.14,.75,1.32],tide:[.37,.21,.72,1.23],
 undertow:[.42,.31,.75,1.18],spring:[.30,.19,.65,1.21],storm:[.40,.16,.80,1.30]
};
export function drawClassicGolem(ctx,o,x,y,z,time=0){
 if(!getDefinition(o?.golemId)||!Number.isFinite(z)||z<=0)return false;
 const v=visuals(o,time),{d,base,mid,bright,pulse}=v;
 if(CLASS_MINIONS[o.golemId]){
  if(o.golemId==='class-hound'&&o.houndRidden)z*=1.65;
  if(o.golemId==='class-graft')z*=o.graftFragment?.62:o.graftParts?.length===3?1.38:1;
  const X=u=>x+u*z,Y=h=>y-h*z,orb=(u,h,r,c)=>disk(ctx,X(u),Y(h),r*z,c,.8);
  const bone=(a,b,w,c)=>{ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=Math.max(1,w*z);ctx.moveTo(X(a[0]),Y(a[1]));ctx.lineTo(X(b[0]),Y(b[1]));ctx.stroke();};
  ctx.save();
  orb(0,0,.25,'#20202070');
  if(d.shape==='chassis'){
   const w=o.chassisPhalanx?1:o.radius??.85;for(let i=0;i<(o.chassisCount??2);i++){const u=-w+(2*w*i/(Math.max(2,o.chassisCount??2)-1));if(o.chassisFortress){for(let j=0;j<2;j++){if((o.chassisLimbMask??0)&1<<(2*i+j))orb(u+(j?1:-1)*.08,.73,.04,bright);else bone([u+(j?1:-1)*.08,.06],[u,.8],.075,mid);}}else bone([u,.06],[u,.8],.09,mid);orb(u,.94,.115,bright);for(let r=0;r<3;r++)bone([u-.13,.72-r*.13],[u+.13,.72-r*.13],.045,bright);}
   bone([-w,.70],[w,.70],.16,base);bone([-w,.82],[w,.82],.07,bright);if(o.chassisFortress){bone([-w,1.24],[w,1.24],.11,bright);for(const j of [-1,1])bone([j*w,.70],[j*w,1.24],.12,mid);}if(o.chassisPhalanx)for(let i=-1;i<=1;i++)bone([i*.67,.52],[i*.67+.23,.96],.045,bright);if(o.chassisCatapultCue?.to>time){const fired=time>=o.chassisCatapultCue.launchAt;bone([-.44,.88],[fired?.32:-.40,fired?1.63:1.1],.09,bright);orb(fired?.35:-.42,fired?1.64:1.12,.16,mid);}
  }else if(d.shape==='pier-pile'){
   polygon(ctx,[[X(-.2),Y(0)],[X(-.15),Y(.73)],[X(.1),Y(.78)],[X(.2),Y(0)]],mid);
   bone([-.16,.1],[.16,.1],.06,base);bone([-.14,.65],[.14,.65],.05,base);
   if(o.pierSpike)polygon(ctx,[[X(-.13),Y(.68)],[X(0),Y(.97)],[X(.13),Y(.68)]],bright);
  }else if(d.shape==='pillar'){
   const h=o.pillarHeight??.68,a=o.pillarFallAngle??0,dx=Math.cos(a)*Math.min(h,o.pillarFallProgress??0);
   polygon(ctx,[[X(-.40),Y(0)],[X(-.28+dx),Y(h*(1-(o.pillarFallProgress??0)))],[X(.28+dx),Y(h*(1-(o.pillarFallProgress??0)))],[X(.40),Y(0)]],mid);
   bone([-.39,.04],[.39,.04],.08,base);
  }else if(d.shape==='glass'){
   const h=o.glassHeight??1;ctx.globalAlpha=.82;
   for(const j of [-1,1])polygon(ctx,[[X(j*.37),Y(.04)],[X(j*.09),Y(h*.84)],[X(j*.03),Y(h)],[X(j*.14),Y(.06)]],j===-1?base:mid);
   polygon(ctx,[[X(-.13),Y(.03)],[X(-.03),Y(h)],[X(.15),Y(.05)]],bright);
  }else if(d.shape==='hound'){
   bone([-.32,.42],[.24,.45],.095,mid);orb(.35,.49,.15,mid);
   for(const j of [-1,1]){bone([j*.23,.42],[j*.25+v.limbs(j),.06],.075,bright);}
   bone([-.32,.42],[-.48,.57],.05,base);orb(.43,.52,.035,base);if(o.houndPotion){orb(.55,.42,.065,'#bf526a');orb(.55,.48,.028,'#c3a87b');}
  }else if(d.shape==='skull'||d.shape==='wisp'){
   const h=.6+pulse*.06;orb(0,h,.23,mid);orb(-.075,h+.026,.044,base);orb(.075,h+.026,.044,base);
   for(let i=0;i<5;i++)orb(Math.sin(time*3+i)*.18,.2+i*.08,.035,bright);
  }else{
   const h=d.shape==='turret'?.70:1.08;
   if(d.shape==='turret'){bone([-.40,.05],[.40,.05],.12,base);if(o.necroTurretCover)for(const j of [-1,1])bone([j*.40,.05],[j*.40,.66],.08,mid);if(o.necroTurretBolt)orb(0,.43,.09,'#ae75d9');if(o.necroTurretSaves)orb(0,.15,.055,'#8ac4ca');}
   bone([0,.12],[0,h-.18],.065,mid);
   for(let i=0;i<4;i++)bone([-.15,h-.25-i*.1],[.15,h-.25-i*.1],.045,bright);
   for(const j of [-1,1]){
    bone([0,.46],[j*.16,.21],.07,mid);bone([j*.16,.21],[j*.19+v.limbs(j),.04],.055,bright);
    bone([0,h-.24],[j*.26,h-.4],.06,mid);bone([j*.26,h-.4],[j*.22,h-.62],.055,bright);
   }
   orb(0,h,.15,mid);orb(-.05,h+.025,.035,base);orb(.05,h+.025,.035,base);
   if(o.rigPilotEnabled){bone([-.31,.18],[-.31,.82],.10,mid);bone([.31,.18],[.31,.82],.10,mid);bone([-.31,.78],[.31,.78],.08,bright);}
   if(o.graftParts?.includes('wing'))for(const j of [-1,1]){polygon(ctx,[[X(j*.08),Y(h-.18)],[X(j*.65),Y(h-.05+.09*pulse)],[X(j*.31),Y(h-.52)]],base);}
   if(o.graftParts?.includes('plating'))orb(0,h-.4,.17,base);
   if(o.graftParts?.includes('core'))orb(0,h-.4,.07,'#ff9c49');
  }
  if(o.clockworkTailUntil>time){const h=d.shape==='chassis'?.6:.48,u=Math.sin(time*5)*.25;bone([-.12,h],[-.38,h-.08],.075,mid);bone([-.38,h-.08],[-.63+u,h-.21],.055,bright);orb(-.63+u,h-.21,.055,base);}
  if(o.jawUntil>time){const y=d.shape==='chassis'?.82:1.03;bone([-.11,y-.04],[.11,y-.04],.055,'#89959a');bone([-.11,y+.04],[.11,y+.04],.055,'#bec7c8');}
  if(o.brassRibUntil>time){const w=d.shape==='chassis'?o.radius??.85:.33;
   for(let j=0;j<3;j++)bone([-w,.42+j*.13],[w,.42+j*.13],.085,j%2?'#b39156':'#c6a36c');
  }
  ctx.restore();return true;
 }
 const width=sides[d.shape],mass=o.shedUntil?.84:1;
 const [wide,depth,middle,top]=[width[0]*mass,...width.slice(1)],step=v.limbs(0);
 const X=q=>x+q*z,Y=q=>y-q*z;
 const poly=(points,color)=>polygon(ctx,points.map(([u,h])=>[X(u),Y(h)]),color);
 const orb=(u,h,r,c,f=1)=>disk(ctx,X(u),Y(h),r*z,c,f);
 const line=(points,color,w,alpha=1)=>{
  ctx.save();ctx.globalAlpha*=alpha;ctx.lineWidth=Math.max(.7,w*z);ctx.strokeStyle=color;
  ctx.beginPath();ctx.moveTo(X(points[0][0]),Y(points[0][1]));
  for(let j=1;j<points.length;j++)ctx.lineTo(X(points[j][0]),Y(points[j][1]));
  ctx.stroke();ctx.restore();
 };
 ctx.save();ctx.globalAlpha*=v.opacity;
 if(o.golemPhase==='ember'){
  orb(0,.08,.18,mid,.52);orb(0,.14+pulse*.028,.084,bright);ctx.restore();return true;
 }
 if(o.golemPhase==='vapor'){
  for(let i=0;i<8;i++){
   const a=i*TAU/8+time;
   orb(Math.cos(a)*(.26+i*.025),.22+i*.11+.06*pulse,.13+(i%3)*.035,i%2?bright:mid,.69);
  }
  ctx.restore();return true;
 }
 orb(0,0,wide*.92,'#17192480',.31);
 if(d.body==='E'||d.shape==='kiln'||d.shape==='obsidian'){
  for(const j of [-1,1]){
   const s=step*j;
   poly([[j*wide*.24+s,.05],[j*wide*.76+s,.05],[j*wide*.68,middle*.48],[j*wide*.26,middle*.48]],base);
   poly([[j*wide*.59,middle*.95],[j*wide*1.23,middle*1.06],[j*wide*1.30,middle*.47+s],[j*wide*.92,middle*.38+s]],j===-1?base:mid);
  }
  if(d.shape==='wheel'){
   orb(0,middle,.42,base);
   for(let i=0;i<6;i++){
    const a=i*TAU/6+time*(step?5:1.7);
    orb(Math.cos(a)*.32,middle+Math.sin(a)*.32,.115,i%2?bright:mid,.79);
   }
  }else{
   poly([[-wide*.75,middle*.42],[-wide*.92,middle*.9],[-wide*.46,top*.86],[wide*.44,top*.82],[wide*.87,middle],[wide*.69,middle*.42]],base);
   poly([[-wide*.52,middle*.51],[-wide*.74,middle*1.01],[-wide*.31,top*.88],[wide*.58,top*.79],[wide*.62,middle*.59]],mid);
   poly([[-wide*.37,top*.78],[-wide*.31,top*.94],[-wide*.05,top*1.01],[wide*.30,top*.96],[wide*.40,top*.80]],d.shape==='tree'?base:mid);
   if(d.shape==='colossus'||d.shape==='kiln'||d.shape==='obsidian')
    line([[-wide*.3,middle*.5],[0,middle*.68],[-.04,middle*.81],[wide*.34,middle*1.09]],bright,.038,.87);
   if(d.shape==='tree')for(const j of [-1,1]){
    line([[j*.12,middle*.72],[j*.34,middle*1.17],[j*.25,top]],bright,.031);
    orb(j*.29,top*.94,.132,mid,.70);
   }
   if(d.shape==='geyser')for(let i=0;i<4;i++){
    const a=time*2+i*1.8;
    orb(Math.cos(a)*.14,top*.77+(i+1)*.075+Math.sin(a)*.042,.034+i*.006,bright);
   }
  }
 }else if(d.body==='A'){
  for(let j=0;j<7;j++){
   const h=.18+j*(top-.14)/7,edge=wide*(.34+j/8),phi=time*3+j*.84;
   line([[Math.cos(phi)*edge,h],[-edge*.86,h+.07],[edge*.62,h+.15],[Math.cos(phi+1.9)*edge,h+.19]],j%3===0?bright:mid,.045,.67);
   if(d.shape==='anchors'||d.shape==='sand'||d.shape==='silt')orb(Math.cos(phi+1)*edge,h+.08,.046+(j%3)*.014,base);
  }
  orb(0,middle*1.16,.19,mid,.81);orb(0,middle*1.17,.089,bright,.92);
 }else if(d.body==='F'){
  for(let j=0;j<5;j++){
   const u=(j-2)*wide*.29,b=Math.sin(time*5+j*1.18)*.065;
   poly([[u-wide*.28,.12],[u-wide*.32,middle*.54],[u-.11,top*.76],[u+b,top*(.79+j*.034)],[u+.13,middle*.92],[u+wide*.37,.34]],j%2?mid:base);
  }
  if(d.shape==='phoenix')for(const j of [-1,1]){
   const flap=.13*Math.sin(time*5+j*.2);
   poly([[0,middle*.73],[j*wide*.95,middle*1.00],[j*wide*1.62,top*.89+flap],[j*wide*1.36,middle*.68],[j*wide*.72,middle*.55]],mid);
   line([[0,middle*.76],[j*wide*.72,middle*.90],[j*wide*1.48,top*.86+flap]],bright,.040);
  }
  if(d.shape==='rift'){line([[-wide*.45,middle*.45],[-wide*.6,top*.54],[-wide*.36,top*.94]],bright,.022);
    line([[wide*.45,middle*.45],[wide*.59,top*.54],[wide*.36,top*.94]],bright,.022);}
  orb(0,middle*.70,.12,bright,.86);
 }else{
  const tide=.07*Math.sin(time*3);
  poly([[-wide,.11],[-wide*1.16,middle*.26],[-wide*.63,middle*.47],[-wide*.77,top*.70],[wide*.08,top*.93+tide],[wide*.53,top*.82],[wide*.70,middle*.50],[wide*1.03,middle*.22],[wide,.10]],base);
  for(let i=0;i<4;i++){
   const h=.21+i*.17,t=Math.sin(time*3+i*1.41),w=wide*(1.02-i*.15);
   line([[-w,h],[t*.16,h+.10],[w,h+.048]],i===3?bright:mid,.029+i*.004,.86);
  }
  if(d.shape==='rime')for(const i of [-1,1])poly([[i*wide,middle*.60],[i*wide*1.22,top*.9],[i*wide*.41,middle*.82]],bright);
  if(d.shape==='mire')for(const i of [-1,1])orb(i*wide*.8,middle*.3,.13,mid,.64);
  if(d.shape==='spring'||d.shape==='storm')for(let i=0;i<4;i++)orb(Math.cos(time*3+i*1.6)*.30,top*.72+i*.075+.04*pulse,.030,bright);
 }
 const head=d.body==='E'?top*.85:d.body==='A'?middle*1.16:top*.69;
 for(const j of [-1,1])orb(j*.067,head,.032,bright,.72);
 if(o.projection||o.abilityCue?.until>time){
  line([[-wide*1.18,.10],[-wide*.65,.02],[0,-.025],[wide*.65,.02],[wide*1.18,.10]],bright,.020,o.projection?.56:.76);
 }
 ctx.restore();
 return true;
}
function prism(mesh,n,z,r,height,colors,sides=6,a=0,alpha=1){
 const {x,y}=n,[base,mid,bright]=colors;
 const low=i=>[x+Math.cos(a+TAU*i/sides)*r,y+Math.sin(a+TAU*i/sides)*r,z];
 const high=i=>[x+Math.cos(a+TAU*i/sides)*r*.72,y+Math.sin(a+TAU*i/sides)*r*.72,z+height];
 for(let j=0;j<sides;j++){
  const p=low(j),q=low(j+1),u=high(j),v=high(j+1),c=j%3===0?mid:base;
  mesh.tri(p,q,v,c,alpha);mesh.tri(p,v,u,c,alpha);mesh.tri(u,v,[x,y,z+height*1.035],j%4===0?bright:mid,alpha);
 }
}
function ribbon(mesh,n,h,r,phase,ink,opacity){
 const {x,y}=n;
 for(let i=0;i<8;i++){
  const a=phase+i*.29,b=a+.35,y0=h+i*.032,y1=y0+.040;
  const v=(a,r,z)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z];
  mesh.tri(v(a,r,y0),v(b,r,y1),v(a,r*.68,y0+.065),ink,opacity);
  mesh.tri(v(a,r*.68,y0+.065),v(b,r,y1),v(b,r*.68,y1+.065),ink,opacity);
 }
}
function rayPiece(mesh,center,side,forward,points,ink,alpha){
 const pos=([x,y,z])=>[center.x+side.x*x+forward.x*y,center.y+side.y*x+forward.y*y,z];
 for(let i=1;i<points.length-1;i++)mesh.tri(pos(points[0]),pos(points[i]),pos(points[i+1]),ink,alpha);
}
export function addReliefGolem(mesh,o,h,time=0,combatTime=time){
 if(!getDefinition(o?.golemId)||!Number.isFinite(h))return false;
 const v=visuals(o,time),{d,base,mid,bright,pulse,opacity:a}=v;
 if(CLASS_MINIONS[o.golemId]){
  const dir=heading(o),f=facets(mesh,frame(o.x,o.y,h,Math.atan2(dir.y,dir.x),o.golemId==='class-graft'?(o.graftFragment?.62:o.graftParts?.length===3?1.38:1):o.golemId==='class-hound'&&o.houndRidden?1.65:1),a);
  const rod=(u,v,r=.035,c=mid)=>f.rod(u,v,r,r,c,5);
  if(d.shape==='chassis'){
   const count=o.chassisCount??2,w=o.radius??.85;
   if(o.chassisFortress){f.mass(0,0,.90,w*.88,w*.78,.09,base,6);for(const j of [-1,1]){rod([-w*.75,j*w*.7,.80],[-w*.75,j*w*.7,1.40],.07,mid);rod([-w*.75,j*w*.7,1.40],[w*.75,j*w*.7,1.40],.053,bright);}}else if(o.chassisPhalanx)f.mass(0,0,.70,.10,1,.07,base,6);else f.mass(0,0,.70,w*.88,w*.78,.07,base,6);
   for(let i=0;i<count;i++){const angle=TAU*i/count,x=o.chassisPhalanx?0:Math.cos(angle)*w*.78,y=o.chassisPhalanx?(i-1)*.67:Math.sin(angle)*w*.78;
    rod([x,y,.16],[x,y,.8],.052,mid);f.mass(x,y,.94,.11,.11,.12,bright,6);
    for(let j=0;j<3;j++)rod([x-.13,y,.70-j*.13],[x+.13,y,.70-j*.13],.028,bright);
    if(o.chassisFortress){for(let j=0;j<2;j++){const side=j?1:-1;if((o.chassisLimbMask??0)&1<<(2*i+j))f.mass(x,y+side*.10,.96,.12,.055,.048,bright,5);else rod([x,y,.34],[x+v.limbs(i),y+side*.12,.04],.055,bright);}}else rod([x,y,.15],[x+v.limbs(i),y,.04],.055,bright);if(o.chassisPhalanx)rod([-.1,y,.68],[.58,y,.75],.045,bright);
   }
   if(o.chassisCatapultCue?.to>combatTime){const fired=combatTime>=o.chassisCatapultCue.launchAt,dir=o.chassisCatapultCue,q=facets(mesh,frame(o.x,o.y,h,Math.atan2(dir.dirY,dir.dirX)),a);q.rod([-.48,0,.84],[fired?.42:-.42,0,fired?1.65:1.10],.065,.065,bright,5);q.mass(fired?.42:-.42,0,fired?1.65:1.10,.20,.25,.11,mid,6);}
  }else if(d.shape==='pier-pile'){
   f.mass(0,0,.39,.19,.19,.39,mid,6);f.mass(0,0,.12,.20,.20,.048,base,6);f.mass(0,0,.66,.195,.195,.043,base,6);
   if(o.pierSpike)f.gem(0,0,.82,.15,.15,.25,bright,6);
  }else if(d.shape==='pillar'){
   const height=o.pillarHeight??.68,angle=o.pillarFallAngle??0,fall=(o.pillarFallProgress??0)*Math.PI/2;
   const cf=facets(mesh,frame(o.x,o.y,h,angle),1),segments=5;
   for(let i=0;i<segments;i++){const t=(i+.5)*height/segments;cf.mass(Math.sin(fall)*t,0,Math.cos(fall)*t,.36,.33,height/segments*.52,i%2?mid:base,6);}
  }else if(d.shape==='glass'){
   const height=o.glassHeight??1,crystal=facets(mesh,frame(o.x,o.y,h,Math.atan2(dir.y,dir.x)),.78);
   crystal.gem(0,0,height*.46,.42,.40,height*.92,mid,6);
   for(let i=0;i<5;i++){const angle=i*TAU/5;crystal.gem(Math.cos(angle)*.24,Math.sin(angle)*.24,height*.24,.15,.15,height*.46,i%2?bright:base,5);}
  }else if(d.shape==='hound'){
   rod([-.30,0,.42],[.22,0,.45],.09);
   f.mass(.32,0,.49,.16,.12,.13,mid,6);f.mass(.44,0,.45,.13,.09,.08,base,5);
   for(const j of [-1,1])for(const k of [-1,1])rod([j*.22,k*.10,.42],[j*.25+v.limbs(j),k*.12,.06],.035,bright);
   rod([-.3,0,.43],[-.5,0,.58],.035,base);if(o.houndPotion){f.mass(.56,0,.40,.05,.05,.09,'#bf526a',6);f.mass(.56,0,.47,.024,.024,.035,'#c3a87b',5);}
  }else if(d.shape==='wisp'||d.shape==='skull'){
   const height=.65+pulse*.06;f.mass(0,0,height,.20,.18,.20,mid,7);
   for(const k of [-1,1])f.gem(.15,k*.07,height+.02,.05,.04,.05,base,4);
   for(let i=0;i<5;i++)f.gem(Math.sin(time*3+i)*.16,Math.cos(time*3+i)*.16,.18+i*.10,.037,.037,.061,bright,4);
  }else{
   const height=d.shape==='turret'?.7:1.14;
   if(d.shape==='turret'){f.mass(0,0,.10,.44,.39,.10,base,6);if(o.necroTurretCover)for(const j of [-1,1]){rod([-.30,j*.36,.09],[-.30,j*.36,.70],.076,mid);rod([-.30,j*.36,.70],[.20,j*.36,.70],.05,bright);}if(o.necroTurretBolt)f.gem(.12,0,.43,.10,.09,.11,'#ae75d9',6);if(o.necroTurretSaves)f.gem(0,0,.17,.10,.10,.05,'#8ac4ca',6);}
   rod([0,0,.25],[0,0,height-.16],.04,mid);
   for(let i=0;i<4;i++)rod([0,-.15,height-.25-i*.095],[0,.15,height-.25-i*.095],.024,bright);
   for(const j of [-1,1]){
    rod([0,0,.45],[0,j*.14,.22],.04,mid);rod([0,j*.14,.22],[v.limbs(j),j*.17,.04],.035,bright);
    rod([0,0,height-.25],[0,j*.25,height-.45],.036,mid);rod([0,j*.25,height-.45],[.08,j*.22,height-.62],.032,bright);
   }
   f.mass(0,0,height,.13,.13,.15,mid,6);
   if(o.rigPilotEnabled){for(const j of [-1,1]){rod([-.16,j*.34,.12],[-.14,j*.32,.84],.08,base);rod([-.14,j*.32,.84],[.18,j*.32,.87],.06,bright);}rod([-.14,-.32,.84],[-.14,.32,.84],.07,mid);}
   if(o.graftParts?.includes('wing'))for(const j of [-1,1]){
    rod([0,j*.10,height-.25],[-.21,j*.64,height-.10+.09*pulse],.055,base);
    f.mass(-.18,j*.38,height-.24,.29,.24,.047,base,4);
   }
   if(o.graftParts?.includes('plating'))f.mass(0,0,height-.4,.18,.25,.18,base,5);
   if(o.graftParts?.includes('core'))f.gem(.16,0,height-.4,.065,.07,.07,'#ff9c49',5);
   for(const j of [-1,1])f.gem(.105,j*.05,height+.03,.035,.027,.026,base,4);
  }
  if(o.clockworkTailUntil>combatTime){const h=d.shape==='chassis'?.6:.48;rod([-.12,0,h],[-.38,.05,h-.08],.05,mid);rod([-.38,.05,h-.08],[-.63,Math.sin(time*5)*.25,h-.21],.04,bright);f.gem(-.65,Math.sin(time*5)*.25,h-.21,.07,.06,.06,base,5);}
  if(o.jawUntil>combatTime){const y=d.shape==='chassis'?.82:1.03;f.mass(.12,0,y-.04,.10,.12,.035,'#849398',5);f.mass(.12,0,y+.04,.10,.12,.035,'#b7c3c4',5);}
  if(o.brassRibUntil>combatTime){const w=d.shape==='chassis'?o.radius??.85:.33;
   for(let j=0;j<3;j++)for(const sign of [-1,1])f.mass(0,sign*w*.70,.42+j*.13,w*.66,.045,.065,j%2?'#a87f45':'#c6a36c',6);
  }
  return true;
 }
 const width=sides[d.shape],mass=o.shedUntil?.84:1;
 const [w,depth,midH,top]=[width[0]*mass,...width.slice(1)],dir=heading(o),side={x:-dir.y,y:dir.x},yaw=Math.atan2(dir.y,dir.x);
 const at=(u,v)=>({x:o.x+side.x*u+dir.x*v,y:o.y+side.y*u+dir.y*v});
 const solid=(u,v,height,r,b,c=[base,mid,bright],m=6)=>prism(mesh,at(u,v),h+height,r,b,c,m,yaw,a);
 // Radiating mineral plates follow the same body clock as the elemental shell.
 const crest=facets(mesh,frame(o.x,o.y,h,yaw),a);
 if(o.golemPhase==='ember'){
  for(let i=0;i<5;i++)crest.gem(.088*Math.cos(i*1.26),.088*Math.sin(i*1.26),.144,.04,.04,.106+.04*Math.sin(i+time*4),bright,4);
  solid(0,0,.035,.16,.08,[base,mid,bright]);solid(0,0,.10,.07,.10,[mid,bright,bright]);return true;}
 if(o.golemPhase==='vapor'){
  for(let i=0;i<7;i++)crest.gem(.205*Math.cos(i+time),.205*Math.sin(i+time),.135*i,.044,.046,.097,mid,4);
  for(let i=0;i<7;i++)ribbon(mesh,o,h+.08+i*.12,.20+i*.085,time*2.3+i*.83,i%2?bright:mid,.19);
  return true;
 }
 // Ability cues expire on the realm clock. Ambient motion uses presentation seconds.
 const duration=o.abilityCue?.signature?.startsWith('Elemental ')? .108:.21;
 const remaining=(o.abilityCue?.until??-1)-combatTime;
 const drive=remaining>0&&remaining<duration?Math.sin(Math.PI*remaining/duration):0;
 // Split shoulder planes carry the material up into the head, with the
 // bright secondary colour confined to the fissure and eye slits.
 const phoenix=d.shape==='phoenix';
 if(!phoenix&&d.shape!=='wheel'){
  const cz=top*.697;
  crest.mass(.012,0,cz,w*.604,w*.855,top*.234,mid,6);
  crest.mass(.04,0,top*.887,w*.428,w*.446,top*.153,base,5);
  for(const j of [-1,1]){
   crest.mass(-.015,j*w*.802,cz,w*.371,w*.394,top*.149,base,5);
   crest.rod([w*.421,j*w*.046,top*.881],[w*.35,j*w*.288,top*.923],.023,.032,bright,4);
   crest.rod([w*.567,j*w*.074,cz],[w*.21,j*w*.716,cz+.086],.039,.055,base,4);
   const wrist=[w*(.36+drive*.56),j*w*.834,top*(.378+drive*.216)];
   crest.rod([0,j*w*.85,cz],wrist,w*.256,w*.19,mid,5);
   crest.mass(...wrist,w*.286,w*.249,w*.327,base,5);
  }
 }
 const count=3+Object.keys(ELEMENTAL_GOLEMS).indexOf(o.golemId)%4;
 for(let i=0;i<count;i++){
  const u=i/(count-1)-.5,bob=.028*Math.sin(time*2+i);
  crest.rod([-.06,u*w*.85,top*.84],[-.12+drive*.29,u*w*(1.61+.61*drive),top+.151+drive*.129-.24*Math.abs(u)+bob],w*.126,0,i%2?mid:bright,4);
 }
 crest.gem(w*.59,0,midH*.9,w*.185,w*.35,.181,mid,4);
 crest.gem(w*.73+drive*.103,0,midH*.9,w*.122+drive*.085,w*.217,.116+.019*Math.sin(time*4),bright,4);
 if(d.body==='E'||d.shape==='kiln'||d.shape==='obsidian'){
  if(d.shape==='wheel'){
   const center=h+midH;
   for(let i=0;i<9;i++){
    const p=i*TAU/9+time*(o.golemWalking?5:1.6),g=at(Math.cos(p)*.36,0);
    prism(mesh,g,center+Math.sin(p)*.36,.113,.16,[base,mid,i%3===0?bright:mid],5,yaw,a);
   }
   solid(0,0,midH-.26,.23,.40);
  }else{
   const floor=h,phase=(o.gait??0)*1.25,weight=Math.min(1,(o.stride??0)*2.3);
   if(o.footPlacement)h+=weight*(.019-.019*Math.cos(phase*2-.65));
   for(const j of [-1,1]){
    const stride=o.footPlacement?-j*.16*weight*Math.cos(phase):v.limbs(j===1?0:1);
    if(o.footPlacement){
     const origin=at(j*w*.48,0),hip=at(j*w*.58,0);
     const foot=creatureFoot(o,j>0?1:0,[o.x,o.y,floor],[origin.x,origin.y],
      {offset:j>0?.5:0,cadence:1.25,scale:Math.max(1,w),length:.15,lift:.08,stance:.67});
     drawJointedLeg(mesh,[hip.x,hip.y,h+midH*.54],foot,midH*.31,midH*.27,[dir.x,dir.y,0],w*.35,base,.075,a);
    }else solid(j*w*.48,stride,.03,w*.29,midH*.5,[base,mid,base],4);
    crest.rod([0,j*w*.55,midH*.62],[stride,j*w*.55,.281],w*.298,w*.212,mid,5);
   }
   solid(0,0,.33,w*.72,midH*.64,[base,mid,d.shape==='colossus'?bright:mid],6);
   solid(0,.04,midH*.95,w*.53,top-midH*.93,[base,mid,mid],5);
   if(d.shape==='colossus'||d.shape==='kiln'||d.shape==='obsidian')
    for(let i=0;i<3;i++)solid((i-1)*.081,w*.43,.40+i*.14,.039,.17,[mid,bright,bright],4);
   if(d.shape==='tree')for(const j of [-1,1]){
    solid(j*w*.74,depth*.24,midH*.84,.095,.48,[base,bright,mid],4);
    solid(j*w,j*.08,top*.83,.19,.20,[base,mid,bright],5);
   }
   if(d.shape==='geyser')for(let i=0;i<5;i++)
    solid(Math.sin(time*3+i*1.8)*.18,Math.cos(time*3+i*1.8)*.16,top*.76+i*.081,.042,.034,[mid,bright,bright],5);
  }
 }else if(d.body==='A'){
  for(let i=0;i<6;i++){
   const t=time*3.5+i*.87,r=w*(.54+i*.10);
   ribbon(mesh,o,h+.10+i*.137,r,t,i%3===0?bright:mid,a*.65);
   if(['anchors','sand','silt'].includes(d.shape))solid(Math.cos(t)*r,Math.sin(t)*r,i*.146+.17,.056,.073,[base,mid,bright],4);
  }
  solid(0,0,midH*.61,w*.44,(top-midH*.72)*.65,[base,mid,bright]);
 }else if(d.body==='F'){
  for(let i=0;i<7;i++){
   const p=i*TAU/7,timeP=time*(3+i*.06)+i,b=.12*Math.sin(timeP);
   const width=w*(.66+i*.037),x=Math.cos(p)*width,y=Math.sin(p)*width;
   const q=at(x,y),z=h+.14+(i%3)*.1;
   rayPiece(mesh,q,side,dir,[[-.095,0,z],[.099,0,z-.04],[.125,.02,z+.34],[b,.04,h+top*(phoenix?.36+i*.032:.74+i*.043)],[b-.085,-.02,z+.32]],i%2?mid:base,a*.84);
  }
  solid(0,0,.22,.21,midH*.83,[base,mid,bright]);
  if(phoenix){
   crest.mass(0,0,.80,.31,.223,.374,base,7);
   crest.rod([0,0,.78],[.233,0,1.269],.192,.117,mid,6);
   crest.mass(.247,0,1.261,.183,.131,.167,mid,6);
   crest.rod([.366,0,1.279],[.531,0,1.20],.081,0,bright,4);
   for(const j of [-1,1]){
    crest.gem(.339,j*.109,1.298,.028,.021,.021,'#4a2443',4);
    for(let i=0;i<5;i++){
     const t=i/5,tip=[-.23-t*.61,j*(1.02-t*.51),1.32-t*.686+Math.sin(time*4.5)*.165];
     crest.rod([-.039,j*.19,.875],tip,.154,0,i%2?base:mid,4);
    }
   }
  }
  if(d.shape==='phoenix')for(const j of [-1,1]){
   const flap=.15*Math.sin(time*4.5);
   rayPiece(mesh,o,side,dir,[[0,0,h+.64],[j*w*.89,.08,h+.82],[j*w*1.67,-.14,h+top*.90+flap],[j*w*1.36,-.44,h+.82+flap],[j*w*.60,-.28,h+.50]],mid,a*.81);
  }
  if(d.shape==='rift')for(const j of [-1,1])solid(j*w*.71,0,.48,.042,top*.53,[mid,bright,bright],4);
 }else{
  solid(0,0,.02,w*.96,midH*.43,[base,mid,mid]);
  solid(0,-.02,midH*.36,w*.68,top*.54,[base,mid,bright]);
  for(let i=0;i<4;i++)ribbon(mesh,o,h+.13+i*.195,w*(1.12-i*.16),-time*(1.75+i*.13)+i*.9,i===3?bright:mid,a*.69);
  if(d.shape==='rime')for(const j of [-1,1])solid(j*w*.83,0,.50,.092,top*.46,[mid,bright,bright],4);
  if(d.shape==='spring'||d.shape==='storm')for(let i=0;i<5;i++)
   solid(Math.cos(time*3+i*1.9)*w*.71,Math.sin(time*3+i*1.9)*depth,top*.69+i*.084,.034,.039,[mid,bright,bright],4);
 }
 const level=h+(d.body==='E'?top*.87:d.body==='A'?midH*.97:top*.67);
 for(const j of [-1,1]){
  const q=at(j*.068,depth*.86),g=.028;
  mesh.tri([q.x-side.x*g,q.y-side.y*g,level],[q.x+side.x*g,q.y+side.y*g,level],[q.x,q.y,level+.055],bright,a);
 }
 if(o.projection){
  ribbon(mesh,o,h+.023,w*1.38,time*1.3,bright,.66);
  ribbon(mesh,o,h+.05,w*1.38,time*1.3+Math.PI,bright,.59);
 }
 return true;
}
