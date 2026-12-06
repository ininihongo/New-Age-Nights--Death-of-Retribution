import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=resolve(process.argv[2]??'docs/realms'),load=k=>import(pathToFileURL(resolve(root,k+'.mjs')));
const {advanceRealm,createRealm,enableDirector,enableRetribution,doorPoint}=await load('sim');
const {setRealmOptions,cellKey}=await load('world');

function fixture(directed=false){
 const s=createRealm(404,6),p=s.players[2];
 if(directed){
  const d=enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);
  for(const k of ['lastSurvey','nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','nextEvolution'])d[k]=1e6;
  s.waterCycle=null;
 }
 assert(setRealmOptions(s,{manaRegen:0,hazards:0,worldEvents:0,weatherIntensity:0,raidFrequency:0,townGrowth:0,
  diplomacy:0,expeditions:0,visitorRate:0,voxelDynamics:0}).ok);
 for(let y=-15;y<=20;y++)for(let x=-15;x<=20;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
 Object.assign(p,{x:4.5,y:5.5,food:0,water:100,hp:.001,nextRefresh:1e8});
 const tick=(n=1)=>{for(let i=0;i<n;i++)advanceRealm(s,.1,[2]);};
 const add=(id,x,y,props={})=>s.people[id]={id,name:id,x,y,party:2,weapon:'wand',mana:50,hp:100,
  stamina:100,food:100,water:100,aimX:1,aimY:0,pack:{},quality:{},settled:true,...props};
 return {s,p,tick,add};
}

{
 const {s,p,tick,add}=fixture();
 const mage=add('mage',11.5,5.5);
 const extra=add('backup',12.5,5.5);
 const bystander=add('stranger',5.1,5.5,{party:null});
 const melee=add('fighter',4,5.5,{weapon:'sword'});
 const exhausted=add('empty',4.5,6.5,{mana:0});
 const job={kind:'test-original-task'};
 mage.task=job;
 tick();
 assert.equal(p.rescue?.state,'downed');
 assert(mage.x<11.5&&mage.x>10.9,'out-of-range healer walks to the rescue without teleporting');
 assert.equal(mage.mana,50,'no mana spent before reaching casting range');
 assert.equal(extra.mana,50);
 let oldX=mage.x;
 for(let i=0;i<28&&p.rescue?.state==='downed';i++){
  tick();
  assert(Math.abs(mage.x-oldX)<.55,'only one bounded movement step per simulation tick');
  oldX=mage.x;
 }
 assert.equal(p.rescue?.state,'stabilized');
 assert(mage.mana<50,'genuine healing spends the caster’s mana');
 assert.equal(mage.task,job,'the brief rescue does not discard earlier work');
 assert.equal(mage.combatCue?.kind,'heal');
 assert(s.fx.some(fx=>fx.k==='heal'));
 assert.equal(extra.mana,50,'only one NPC casts');
 assert.equal(bystander.mana,50,'a neutral stranger does not answer the rescue');
 assert.equal(melee.mana,50,'only genuine spellcasters may rescue');
 assert.equal(exhausted.mana,0,'an exhausted mage cannot cast');
 const balance=mage.mana;
 tick(20);
 assert.equal(mage.mana,balance,'the stabilized patient does not trigger repeated casts');
}

{
 const {s,p,tick,add}=fixture();
 add('hostile',4.8,5.5,{party:null,creature:'Orc',warKind:'Orc'});
 add('stranger',5.2,5.5,{party:null});
 add('out-of-range',40.5,5.5);
 tick();
 assert.equal(p.rescue?.state,'downed','no false rescue from a hostile, neutral or remote caster');
 tick(40);
 assert.equal(p.hp,0);
 assert.notEqual(p.rescue?.state,'stabilized');
 for(const n of Object.values(s.people))assert.equal(n.mana,50);
}

{
 const {p,tick,add}=fixture();
 const legacy=add('legacywatch',5.5,5.5,{watch:{issued:'wand'},weapon:null,mana:undefined});
 tick();
 assert.equal(p.rescue?.state,'stabilized','a real legacy mage can cast even if its save predates mana initialization');
 assert(Number.isFinite(legacy.mana)&&legacy.mana<100);
}

{
 const {s,p,tick,add}=fixture(true);
 const h=s.buildings.cottage={id:'cottage',type:'hovel',x:4.5,y:5.5,radius:1.5,hp:100,stock:{},familyShelterUntil:1e6,door:{open:false,locked:true,hp:45}};
 p.inside=h.id;
 const entry=doorPoint(h,.65);
 const mage=add('party-mage',entry.x,entry.y);
 tick(5);
 assert.equal(p.rescue?.state,'downed','a locked door prevents healing through it');
 assert.equal(mage.mana,50);
 h.door.locked=false;delete h.familyShelterUntil;
 for(let i=0;i<20&&p.rescue?.state==='downed';i++)tick();
 assert.equal(p.rescue?.state,'stabilized','the caster opens and walks through the unlocked entrance');
 assert.equal(mage.inside,h.id);
}
{
 const {p,tick,add}=fixture();
 add('companion',11.5,5.5);
 tick();
 assert.equal(p.rescue?.state,'downed');
 p.offline=true;
 for(let i=0;i<20&&p.rescue?.state==='downed';i++)tick();
 assert.equal(p.rescue?.state,'stabilized','a brief network disconnect does not stop an NPC tending a downed ally');
}
console.log('NPC rescue: physical approach, single cast, mana, allegiance, job preservation and door route passed');
