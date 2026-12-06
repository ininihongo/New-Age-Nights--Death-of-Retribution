import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]??'docs/realms');
const load=file=>import(pathToFileURL(resolve(root,file+'.mjs')));
const {createRealm,enableDirector,applyRealm,advanceRealm,enableRealmArmory,realmArmoryStatus}=await load('sim');
const {cellKey,setRealmOptions,terrain,waterTile}=await load('world');
const {ARMORY_ROLES}=await load('armory');

function fixture({directed=false,strict=true}={}){
 const s=createRealm(404,directed?5:1);
 if(directed){
  const d=enableDirector(s,{combat:true});s.localDialogue=true;
  for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextStrategy','nextRegionalSurvey'])d[k]=1e6;
 }
 if(strict)enableRealmArmory(s);
 setRealmOptions(s,{hunger:0,thirst:0,hazards:0,worldEvents:0,weatherIntensity:0,raidFrequency:0,visitorRate:0,townGrowth:0,diplomacy:0,expeditions:0,voxelDynamics:0});
 s.time=65;s.nextWatchAt=1e6;
 const p=s.players[2];Object.assign(p,{x:0.5,y:0.5});
 const building=(id,type,stock={},x=1,y=1,generated=false,flag='banner')=>{
  const b={id,type,x,y,stock,flag,generated,owner:2,hp:100,radius:1,qualities:{},queue:[],facing:1,nextVisitor:1e6};
  s.buildings[id]=b;return b;
 };
 const citizen=(id,extra={})=>{
  const n={id,x:0,y:0,name:id,flag:'banner',hp:100,food:100,water:100,stamina:100,mana:100,pack:{},quality:{},mode:'resident',settled:true,mealUntil:1e6,buffs:{},...extra};
  s.people[id]=n;return n;
 };
 const flag=building('banner','flag',{},12,12);
 return {s,p,flag,building,citizen};
}
{
 const {s,p,building,citizen}=fixture();
 const store=building('store','store',{sword:2,bow:1,wand:1,leathers:1,robes:1,ballista:5,axe:1});
 building('enemy','store',{armor:30},0,0,false,'wrong-banner');
 building('smith','smith',{armor:30});
 const n=citizen('resident',{job:'smith'});
 building('hall','barracks');
 const a={action:'recruit',id:'hall',person:n.id};
 assert(!applyRealm(s,2,a).ok,'wrong armor, foreign stores and a smith shelf cannot fill mail requirement');
 assert.equal(n.job,'smith');assert(!n.unit);assert.equal(store.stock.sword,2);
 const reserve=building('reserve','store',{armor:1});
 s.markets.ship={reserves:{reserve:{armor:1}},phase:'outbound',errands:{}};
 assert(!applyRealm(s,2,a).ok,'caravan reservations exclude the spare mail');
 assert.equal(reserve.stock.armor,1);
 delete s.markets.ship;
 assert.equal(realmArmoryStatus(s,'banner').ready.melee,1);
 store.qualities.axe=4;
 assert(applyRealm(s,2,a).ok);
 assert.equal(n.unit.kind,'melee');assert.equal(n.weapon,'axe');assert.equal(n.armor,'armor');assert.equal(n.quality.axe,4);
 assert.deepEqual(n.pack,{axe:1,armor:1});assert.equal(store.stock.axe,undefined);assert.equal(reserve.stock.armor,undefined);
 assert(!applyRealm(s,2,a).ok,'repeat does not consume gear twice');
 assert.equal(realmArmoryStatus(s,'banner').deployed.melee,1);
 assert.equal(realmArmoryStatus(s,'banner').ready.melee,0);
 assert.equal(realmArmoryStatus(s,'banner').rating,'Light watch');

 for(const [role,type,arm] of [['ranged','range','bow'],['magic','university','wand']]){
  const spec=ARMORY_ROLES[role],old=store.stock[spec.armor],b=building(type,type),other=citizen(role);
  delete store.stock[spec.armor];store.stock.armor=3;
  assert(!applyRealm(s,2,{action:'recruit',id:b.id,person:other.id}).ok,'mail is not a universal substitute for '+role);
  store.stock[spec.armor]=old;
  assert(applyRealm(s,2,{action:'recruit',id:b.id,person:other.id}).ok);
  assert.deepEqual(other.pack,{[arm]:1,[spec.armor]:1});assert.equal(store.stock[spec.armor],undefined);
 }
 assert.deepEqual(realmArmoryStatus(s,'banner').deployed,{melee:1,ranged:1,magic:1});
 assert(!applyRealm(s,2,{action:'recruit',id:'range',person:citizen('reserves').id}).ok,'ballista is not a portable archer kit');
 assert.equal(store.stock.ballista,5);
}
{
 const {s,building,citizen}=fixture({strict:false});
 const watch=citizen('watch',{watch:{kind:'melee',issued:'quarterstaff'}});
 const full=citizen('full',{unit:{stage:'equipment',kind:'melee'},weapon:'axe',armor:'armor',pack:{axe:1,armor:1}});
 const pending=citizen('pending',{unit:{stage:'equipment',kind:'magic'},weapon:'wand',pack:{wand:1}});
 const depot=building('store','store',{});
 assert(enableRealmArmory(s));assert(!enableRealmArmory(s));
 assert(watch.watch&&full.unit,'do not remove old actual troops');
 assert(!pending.unit);assert.equal(pending.pack.wand,1);
 assert.deepEqual(depot.stock,{},'migration does not create new gear');
}
{
 const {s,p,flag,building,citizen}=fixture({directed:true});
 flag.generated=true;
 const depot=building('store','store',{food:100,water:100,wood:50,fiber:45},4,5,true);
 const guard=citizen('a');
 for(let i=0;i<6;i++)citizen('other:'+i,{x:4.01+i*.003,y:5.16});
 // Station the test recruit by the storehouse appointment, not inside a wall.
 const land=[];
 for(let y=-18;y<=18;y++)for(let x=-18;x<=18;x++)if(!waterTile(terrain(s.seed,x,y)))land.push({x:x+.5,y:y+.5});
 const dry=land.find(q=>[-2,-1,0,1,2].every(dx=>!waterTile(terrain(s.seed,q.x+dx|0,q.y|0)))&&q.x>2&&q.y>2);
 assert(dry);
 Object.assign(depot,dry);Object.assign(flag,{x:dry.x+3,y:dry.y});Object.assign(p,flag,{id:'p2'});p.role=2;p.hp=100;
 Object.assign(guard,{x:dry.x+1.5,y:dry.y});
 for(const n of Object.values(s.people))if(n!==guard){n.x=dry.x+2;n.y=dry.y+1;}
 const step=seconds=>{for(let t=0;t<seconds-1e-8;t+=.2)advanceRealm(s,.2,[2]);};
 s.nextWatchAt=0;step(.2);
 assert(!Object.values(s.people).some(n=>n.watchRecruit||n.watch),'raw wood/fiber cannot directly become a watch weapon');
 depot.stock.quarterstaff=1;s.nextWatchAt=0;step(.2);
 assert(!guard.watchRecruit,'finished weapon is not enough without armor');
 depot.stock.armor=1;s.nextWatchAt=0;step(.2);
 assert(guard.watchRecruit||guard.watch,'a funded local watch appoints a real resident');
 assert(!guard.watch,'resident trains before joining the watch');
 step(6);
 assert(guard.watch,'resident completes funded training');
 assert.equal(guard.weapon,'quarterstaff');assert.equal(guard.armor,'armor');
 assert.equal(depot.stock.quarterstaff,undefined);assert.equal(depot.stock.armor,undefined);
 assert.equal(Object.values(s.people).filter(n=>n.watch).length,1,'second guard cannot reuse the same kit');
}
{
 function work(armed){
  const {s,building,citizen}=fixture();
  s.foes={};s.nextWatchAt=1e9;
  const spot={x:4,y:7},mine=building('mine','mine',{},spot.x,spot.y);
  const depot=building('depot','store',armed?{pick:1}:{},spot.x-1.5,spot.y);
  depot.qualities.pick=3;
  const wrong=building('foreign-depot','store',{pick:10},spot.x-1.5,spot.y,false,'another-town');
  const n=citizen('miner',{...spot,job:mine.id,workAt:0});
  let amount=0;
  for(let i=0;i<120&&!amount;i++){
   advanceRealm(s,.2,[]);
   amount=n.pack.stone??Object.values(s.drops).find(d=>d.pack.stone)?.pack.stone??0;
  }
  assert.equal(wrong.stock.pick,10,'workers cannot borrow tools from other towns');
  if(armed){
   assert.equal(depot.stock.pick,undefined,'a real tool left the depot');
   assert.equal(n.pack.pick,1);
   assert.equal(n.quality.pick,3);
   assert.equal(realmArmoryStatus(s,'banner').holders.pick,1);
  }
  return {time:s.time,amount};
 }
 const bare=work(false),tool=work(true);
 assert(bare.amount>0,'workers still gather without a tool');
 assert(tool.time<bare.time&&tool.amount>bare.amount,'the correct funded tool speeds extraction and improves yield');
}
console.log('PASS: finite role-specific armor + weapons, trade reservations, generated town training, migration, and optional tool efficiency.');
