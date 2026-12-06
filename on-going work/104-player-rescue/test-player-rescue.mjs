import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=resolve(process.argv[2]??'docs/realms'),load=part=>import(pathToFileURL(resolve(root,part+'.mjs')));
const {createRealm,realmGuest,enableDirector,enableRetribution,enableDynasty,advanceRealm,advanceRestingRealm,applyRealm,
 RESCUE_SECONDS,heroBed,inspectFurniturePacking,syncRealmRescues,realmRescueOptions,realmRescueView,dynastyFallSnapshots,replayRealmMotion,predictRealmStep}=await load('sim');
const {setRealmOptions}=await load('world');

function fixture(){
 const s=createRealm(404,6),d=enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);enableDynasty(s);
 s.time=51;s.people={};s.foes={};s.drops={};s.waterCycle=null;
 assert(setRealmOptions(s,{manaRegen:0,hazards:0,worldEvents:0,townGrowth:0,weatherIntensity:0,visitorRate:0,voxelDynamics:0}).ok);
 for(const k of ['lastSurvey','nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','nextEvolution'])d[k]=1e6;
 for(let y=-12;y<=20;y++)for(let x=-12;x<=20;x++)s.nodes[x+','+y]={kind:'clear'};
 const patient=s.players[3]=realmGuest(s,3),medic=s.players[2];
 Object.assign(medic,{x:5.3,y:5.5,inside:null,houseHeight:0,hp:100,weapon:'wand',mana:100,nextRefresh:1e8,pack:{food:2,water:2,wand:1}});
 Object.assign(patient,{x:5.5,y:5.5,inside:null,hp:.011,food:0,water:18,pack:{wood:9},xp:321,points:5,life:2,nextRefresh:1e8});
 const tick=(wall)=>advanceRestingRealm(s,wall,[2,3]);
 const healer = a=>applyRealm(s,2,a);
 const heal = () =>healer({action:'spell',spell:'heal',target:patient.id});
 const yes=r=>assert(r.ok,r.message),no=r=>assert(!r.ok,r.message);
 const ally=()=>s.social={party:{3:2},friends:{},faction:{}};
 const home=(owner=2,type='house')=>{
  const h=s.buildings.home={type,id:'home',flag:'flag',x:9.5,y:9.5,radius:1.25,hp:100,owner,familyCot:true,
   stock:{},queue:[],qualities:{},door:{hp:45,open:true}};
  s.buildings.flag={type:'flag',id:'flag',flag:'flag',x:8.5,y:7.5,radius:1,hp:100,owner,stock:{},queue:[],qualities:{},nextVisitor:1e9};
  Object.assign(medic,{x:h.x,y:h.y,inside:h.id,houseHeight:0});
  const bed=heroBed(s,medic);assert(bed);
  Object.assign(medic,{x:bed.x,y:bed.y});syncRealmRescues(s);
  return {h,bed};
 };
 return {s,tick,medic,patient,ally,healer,heal,yes,no,home};
}

{
 const {s,tick,medic,patient,ally,healer,heal,yes,no,home}=fixture();
 tick(.2);
 assert.equal(patient.hp,0);assert.equal(patient.rescue.state,'downed');
 assert.equal(patient.deathCause,'starvation');
 assert.equal(patient.rescue.remaining,RESCUE_SECONDS);
 assert.equal(patient.rescue.duration,RESCUE_SECONDS);
 no(applyRealm(s,3,{action:'endRun'}));no(applyRealm(s,3,{action:'succession',choice:'new'}));
 assert(!patient.runEnded);assert.deepEqual(dynastyFallSnapshots(s),{});
 const xy=[patient.x,patient.y];
 assert.equal(replayRealmMotion(s,patient,[[1,0,120,true]]),0);
 predictRealmStep(s,patient,1,0,.25);
 assert.deepEqual([patient.x,patient.y],xy);
 no(heal());assert.equal(medic.mana,100,'a stranger cannot stabilize a downed hero');
 ally();
 medic.inside='fake-floor';medic.houseHeight=1;
 no(heal());assert.equal(medic.mana,100,'cannot heal across floors');
 medic.inside=null;medic.houseHeight=0;
 tick(RESCUE_SECONDS-.1);assert(patient.rescue.remaining>0&&patient.rescue.remaining<.11);
 yes(heal());assert.equal(patient.rescue.state,'stabilized');
 assert(medic.mana<100&&patient.rescue.health>0);
 assert(!patient.runEnded);assert.deepEqual(dynastyFallSnapshots(s),{});
 assert(!Object.hasOwn(realmRescueView(s,medic,patient),'killer'));
 const simulatedSave=structuredClone(s);
 assert.equal(simulatedSave.players[3].rescue.state,'stabilized');
 medic.nextHit=0;const mp=medic.mana;
 no(heal());assert.equal(medic.mana,mp,'no repeated healing can skip bed rest');
 no(healer({action:'rescueGive',item:'gold',targetRole:3}));
 yes(healer({action:'rescueGive',item:'food',targetRole:3}));
 assert.equal(medic.pack.food,1);assert.equal(patient.food,36);
 no(healer({action:'rescueCarry',targetRole:'3'}));
 yes(healer({action:'rescueCarry',targetRole:3}));assert.equal(medic.carryingPlayerRole,3);
 assert.equal(patient.rescue.state,'carried');assert.equal(patient.rescue.carrierRole,2);
 no(healer({action:'carryCorpse',id:'none'}));no(healer({action:'sleep',mode:'hour'}));
 medic.x+=.2;syncRealmRescues(s);
 assert.deepEqual([patient.x,patient.y],[medic.x,medic.y]);
 yes(healer({action:'attack'}));assert(!medic.carryingPlayerRole&&patient.rescue.state==='stabilized'&&!medic.combat);
 yes(healer({action:'rescueCarry',targetRole:3}));medic.offline=true;syncRealmRescues(s);
 assert(!medic.carryingPlayerRole&&patient.rescue.state==='stabilized','a disconnected carrier leaves the patient at their feet');
 medic.offline=false;yes(healer({action:'rescueCarry',targetRole:3}));
 const third=s.players[4]=realmGuest(s,4);
 Object.assign(third,{x:medic.x-.2,y:medic.y,nextRefresh:1e8,pack:{food:1}});
 s.social.party[4]=2;
 no(applyRealm(s,4,{action:'rescueCarry',targetRole:3}));
 yes(applyRealm(s,4,{action:'rescueGive',item:'food',targetRole:3}));
 assert.equal(third.pack.food,undefined,'a nearby third ally can feed but not steal a carried patient');
 assert(patient.food>70);
 home(9);
 no(healer({action:'rescueBed'}));assert.equal(patient.rescue.state,'carried','a foreign private bed is not available');
 const {h,bed}=home();h.claimedBy=2;h.reservedHome=2;
 s.players[4].inside=h.id;s.players[4].rest={house:h.id,floor:0,furniture:bed.furniture};
 no(healer({action:'rescueBed'}));delete s.players[4].rest;
 assert(realmRescueOptions(s,medic,patient).bed);yes(healer({action:'rescueBed'}));
 assert.equal(patient.rescue.state,'resting');assert.equal(patient.rescue.bedId,h.id);
 assert.equal(patient.rescue.bedFurniture,bed.furniture);
 assert.equal(patient.rescue.bedFloor,0);
 const pack=inspectFurniturePacking(s,medic,h,bed.furniture);
 assert(!pack.ok&&pack.reason.includes('unoccupied'),'even the property owner cannot pack an occupied recovery bed');
 no(healer({action:'sleep',mode:'hour'}));
 const before=patient.rescue.health;
 tick(20);
 assert.equal(patient.rescue.health,before,'no health gained if one of the two needs is below 25');
 patient.water=25;tick(1);
 assert.equal(patient.rescue.health,before,'exactly 25 is not enough');
 yes(healer({action:'rescueGive',item:'water',targetRole:3}));assert.equal(medic.pack.water,1);assert.equal(patient.water,61);
 no(applyRealm(s,3,{action:'wake'}));
 tick(5);assert(patient.rescue.health>before&&patient.hp===0,'bed recovery is gradual and keeps the player immobile');
 tick(52);assert.equal(patient.hp,100);assert.equal(patient.rescue,undefined);
 assert.equal(patient.xp,321);assert.equal(patient.points,5);assert.equal(patient.life,2);assert.deepEqual(patient.pack,{wood:9});
 assert(!patient.runEnded);assert.deepEqual(dynastyFallSnapshots(s),{});
 assert(s.log.filter(v=>v.text.includes('made a full recovery')).length===1);
 tick(2);assert(s.log.filter(v=>v.text.includes('made a full recovery')).length===1);
}

{
 const {s,tick,medic,patient,ally,no,heal}=fixture();ally();
 Object.assign(patient,{food:90,water:0});tick(.4);
 assert.equal(patient.deathCause,'thirst');
 assert.equal(patient.rescue.state,'downed');
 // Host privilege does not imply healing; the healer needs magic or an actual ally-healing ability.
 medic.weapon='quarterstaff';no(heal());assert.equal(medic.mana,100);
 assert(!patient.runEnded);tick(RESCUE_SECONDS+.01);assert(!patient.rescue);assert(patient.runEnded);
 assert.equal(patient.deathCause,'bled out');assert.equal(dynastyFallSnapshots(s)[3].players[3].runEnded,true);
 assert.equal(dynastyFallSnapshots(s)[3].players[3].deathCause,'bled out');
 medic.weapon='wand';no(heal());assert.equal(medic.mana,100);
}

{
 const {s,tick,patient,medic,ally,healer,yes}=fixture();ally();tick(.2);
 medic.stats.charisma=4;yes(healer({action:'ability',stat:'charisma'}));
 assert.equal(patient.rescue.state,'stabilized','existing friendly Charisma healing also stabilizes');
}
{
 const {s,patient}=fixture();
 patient.food=100;patient.water=100;patient.hp=100;
 s.dynastyAudit=-1;patient.ageOrigin=-200;
 advanceRealm(s,.2,[2,3]);
 assert.equal(patient.hp,0);assert.equal(patient.rescue,undefined);assert.equal(patient.deathCause,'old age');assert(patient.runEnded);
}
{
 const {s,patient,tick,medic,ally,healer,yes}=fixture();ally();
 Object.assign(patient,{food:100,water:100,hp:1});
 medic.weapon='quarterstaff';yes(healer({action:'attack',aim:[1,0]}));
 for(let i=0;i<5&&!patient.rescue;i++)tick(.16);
 assert.equal(patient.rescue?.state,'downed');assert.equal(patient.deathCause,'combat');
 assert(!patient.runEnded);
}
{
 const {s,tick,patient,medic}=fixture();
 tick(.2);
 patient.rescue.remaining=7.4;delete patient.rescue.duration;
 const saved=JSON.parse(JSON.stringify(s)),legacy=saved.players[3];
 assert.equal(realmRescueView(saved,saved.players[2],legacy).duration,RESCUE_SECONDS);
 assert.equal(realmRescueView(saved,saved.players[2],legacy).remaining,177.4);
 syncRealmRescues(saved);
 assert.equal(legacy.rescue.duration,180);
 assert(Math.abs(legacy.rescue.remaining-177.4)<1e-8);
 advanceRestingRealm(saved,50,[2,3]);
 assert(Math.abs(legacy.rescue.remaining-127.4)<1e-7,'a reload preserves age and the extended duration');
 assert.equal(patient.rescue.remaining,7.4,'upgrading a loaded copy does not modify the source');
 assert(medic.hp>0);
}
console.log('PASS: real-time combat/needs rescue, safe expiry and old age, authorized healing and supplies, body carry and offline recovery, bed gating and complete continuity.');
