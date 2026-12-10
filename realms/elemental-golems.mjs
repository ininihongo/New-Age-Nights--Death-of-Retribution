import {groundHeight,terrain} from './world.mjs';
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
const OWN=Object.hasOwn;
const getDefinition=id=>typeof id==='string'&&OWN(ELEMENTAL_GOLEMS,id)?ELEMENTAL_GOLEMS[id]:null;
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
 const rows=elementalGolemActors(s);
 if(rows.length>=GOLEM_LIMITS.realm||rows.filter(n=>n.ownerId===owner.id&&n.ownerLife===life).length>=GOLEM_LIMITS.owner)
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

function releaseBinding(s,n,api,cause='dismissed'){
 if(!s.elementalGolems?.[n.id])return;
 delete s.elementalGolems[n.id];n.hp=0;n.dead=true;n.unbound=cause;
 golemCue(s,api,'golem:dissolve',n,n,getDefinition(n.golemId)?.body);
}
export function handleElementalGolemDeath(s,n,api={}){
 if(!n?.golemId||!s.elementalGolems?.[n.id]||n.hp>0)return false;
 const d=getDefinition(n.golemId),owner=elementalGolemOwner(s,n);
 if(d?.ability==='rekindle'&&n.golemPhase!=='ember'&&n.rekindle>=d.balance.cost&&owner&&
    (health(owner)||owner.rescue)&&placeable(s,n,n,api,{avoidActors:false})){
  n.rekindle=0;n.dead=false;n.hp=Math.max(6,Math.round(n.maxHp*.075));
  n.golemPhase='ember';n.reformAt=s.time+clock(api,d.balance.duration);delete n.pending;delete n.targetId;
  delete n.elementalStatus;delete n.elementalStatuses;n.buffs={};
  golemCue(s,api,'golem:ember',n,n,d.body);
  return true;
 }
 releaseBinding(s,n,api,'destroyed');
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
 const id=a?.id,n=typeof id==='string'&&s.elementalGolems&&OWN(s.elementalGolems,id)?s.elementalGolems[id]:null;
 if(!n||!health(owner)||elementalGolemOwner(s,n)!==owner)return {ok:false,message:'This is not your construct.'};
 const command=a.command;
 if(!['follow','hold','guard','attack','dismiss'].includes(command))return {ok:false,message:'Unknown construct order.'};
 if(gap(owner,n)>GOLEM_LIMITS.commandReach)return {ok:false,message:'Your construct is too far away to hear.'};
 if(command==='dismiss'){releaseBinding(s,n,api);return {ok:true,message:n.name+' was dismissed.'};}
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
  // Even spatial steps need a supported landing in the same room/level
  // and cannot cross wall, locked door or terrain cover between positions.
  for(let i=len;i>=.45;i-=.23){
   const q=offset(n,d,i);
   if(placeable(s,q,n,api)&&!obstructed(s,n,q,api)){n.x=q.x;n.y=q.y;break;}
  }
 }else if(api.displace)api.displace(s,n,d.x*len,d.y*len);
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
export function stepElementalGolems(s,dt,api={}){
 if(!s.elementalGolems)return;
 const tick=clamp(Number(dt)||0,0,.70);
 for(const n of Object.values(s.elementalGolems)){
  n.golemWalking=false;
  const d=getDefinition(n.golemId),owner=elementalGolemOwner(s,n);
  if(!d||!owner||!health(owner)&&!owner.rescue||owner.rescue?.state==='dead'){
   releaseBinding(s,n,api,'owner lost');continue;
  }
  if(n.hp<=0){handleElementalGolemDeath(s,n,api);continue;}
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
export function addReliefGolem(mesh,o,h,time=0){
 if(!getDefinition(o?.golemId)||!Number.isFinite(h))return false;
 const v=visuals(o,time),{d,base,mid,bright,pulse,opacity:a}=v;
 const width=sides[d.shape],mass=o.shedUntil?.84:1;
 const [w,depth,midH,top]=[width[0]*mass,...width.slice(1)],dir=heading(o),side={x:-dir.y,y:dir.x},yaw=Math.atan2(dir.y,dir.x);
 const at=(u,v)=>({x:o.x+side.x*u+dir.x*v,y:o.y+side.y*u+dir.y*v});
 const solid=(u,v,height,r,b,c=[base,mid,bright],m=6)=>prism(mesh,at(u,v),h+height,r,b,c,m,yaw,a);
 if(o.golemPhase==='ember'){solid(0,0,.035,.16,.08,[base,mid,bright]);solid(0,0,.10,.07,.10,[mid,bright,bright]);return true;}
 if(o.golemPhase==='vapor'){
  for(let i=0;i<7;i++)ribbon(mesh,o,h+.08+i*.12,.20+i*.085,time*2.3+i*.83,i%2?bright:mid,.19);
  return true;
 }
 if(d.body==='E'||d.shape==='kiln'||d.shape==='obsidian'){
  if(d.shape==='wheel'){
   const center=h+midH;
   for(let i=0;i<9;i++){
    const p=i*TAU/9+time*(o.golemWalking?5:1.6),g=at(Math.cos(p)*.36,0);
    prism(mesh,g,center+Math.sin(p)*.36,.113,.16,[base,mid,i%3===0?bright:mid],5,yaw,a);
   }
   solid(0,0,midH-.26,.23,.40);
  }else{
   for(const j of [-1,1]){
    const stride=v.limbs(j===1?0:1);
    solid(j*w*.48,stride,.03,w*.29,midH*.5,[base,mid,base],4);
    solid(j*w*.93,-stride*.45,midH*.48,w*.30,(top-midH)*.61+midH*.31,[base,mid,base],5);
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
   rayPiece(mesh,q,side,dir,[[-.095,0,z],[.099,0,z-.04],[.125,.02,z+.34],[b,.04,h+top*(.74+i*.043)],[b-.085,-.02,z+.32]],i%2?mid:base,a*.84);
  }
  solid(0,0,.22,.21,midH*.83,[base,mid,bright]);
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
