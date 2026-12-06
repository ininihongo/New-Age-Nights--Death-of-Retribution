import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]),load=k=>import(pathToFileURL(resolve(root,k+'.mjs')));
const {createRealm,enableDirector,enableRetribution,enableDynasty,realmGuest,advanceRealm,applyRealm,childcareOptions,babysitterOptions,houseSpec}=await load('sim');
const {cellKey,setRealmOptions,DAY}=await load('world');
const {architectureBed}=await load('architecture');
const tick=(s,n=1)=>{for(let i=0;i<n;i++)advanceRealm(s,.2,[2,3]);};
const talk=(s,role,n,choice,more)=>applyRealm(s,role,{action:'dialogue',id:n.id,choice,...more});
const phase=({child})=>child.childcare?.phase;
const until=(f,cond,max=340)=>{for(let i=0;i<max&&!cond();i++)tick(f.s);assert(cond(),JSON.stringify({
 time:f.s.time,phase:phase(f),child:[f.child.x,f.child.y,f.child.inside],sitter:[f.sitter.x,f.sitter.y,f.sitter.inside,f.sitter.task]
}));};
function setup(withSchool=true){
 const s=createRealm(404,6),d=enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);enableDynasty(s);
 assert(setRealmOptions(s,{hunger:0,thirst:0,hazards:0,worldEvents:0,weatherIntensity:0,raidFrequency:0,townGrowth:0,
  diplomacy:0,expeditions:0,visitorRate:0,voxelDynamics:0}).ok);
 for(const k of ['lastSurvey','nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','nextEvolution'])d[k]=1e6;
 s.calendar=null;s.time=9;s.voxelWater={};
 for(let y=-23;y<=23;y++)for(let x=-23;x<=23;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
 const b=(id,type,x,y,owner=2,flag='f')=>({id,type,x,y,flag,owner,hp:100,radius:1.2,stock:{},queue:[],qualities:{},door:{open:false,locked:true,hp:45}});
 const f=b('f','flag',5.5,4.0),h={...b('h','house',8.5,5.5),claimedBy:2,familyCot:true};
 const sh=b('sh','house',6.2,5.5);sh.door.locked=false;
 const school=b('sc','school',9.8,9.5);school.door.locked=false;
 s.buildings={f,h,sh,...(withSchool?{sc:school}:{})};
 const p=s.players[2],mom=realmGuest(s,3);
 Object.assign(p,{x:7,y:5.5,gender:'male',name:'Rowan',pack:{gold:20}});
 Object.assign(mom,{x:7,y:5.5,gender:'female',name:'Ayla',pack:{gold:50,food:2,water:2}});
 const person=(id,x,y)=>({id,name:id,gender:'female',x,y,face:1,hp:100,pack:{},quality:{},food:100,water:100,
  stamina:100,task:null,flag:f.id,home:sh.id,settled:true,mode:'resident',mealUntil:1e8});
 const c=architectureBed(h,0,houseSpec(s,h));
 const child=s.people.Bea={...person('Bea',h.x+c.x,h.y+c.y),parents:['p3@0','p2@0'],mother:'p3@0',birthFlag:f.id,child:true,ageOrigin:-8,
  birthHome:h.id,home:h.id,inside:h.id,houseHeight:0};
 const sitter=s.people.Sitter={...person('Sitter',7,5.5),job:withSchool?school.id:null,civic:{purse:{}}};
 p.children=[child.id];mom.children=[child.id];s.players[3]=mom;p.residentFavor={Sitter:{favor:80}};mom.residentFavor={Sitter:{favor:80}};
 return {s,p,mom,h,school,sh,child,sitter,person};
}
const floatPlace=(a,b)=>Object.assign(a,{x:b.x,y:b.y,inside:b.inside??null,houseHeight:b.houseHeight??0});
{
 const f=setup(),{s,p,mom,h,school,child,sitter}=f;
 const hire=talk(s,2,sitter,'babysit',{child:child.id});assert(hire.ok,hire.message);
 assert.equal(p.pack.gold,20,'reserve now, pay only at physical pickup');
 assert.equal(childcareOptions(s,p,child).mayCancel,true);assert.equal(childcareOptions(s,mom,child).mayCancel,false);
 assert.equal(childcareOptions(s,mom,child).suppliedBy,'Rowan');assert.equal(childcareOptions(s,p,child).suppliedBy,'your pack');
 assert(babysitterOptions(s,mom,sitter).children[0].active);
 floatPlace(mom,child);
 assert(!talk(s,3,child,'cancelBabysitting').ok);
 assert(talk(s,3,child,'childFollow',{parent:'father'}).ok);
 assert.equal(child.childcare.payer,'p2@0');
 assert.equal(childcareOptions(s,p,child).follow,'father');
 Object.assign(mom,{x:7,y:5.5,inside:null});
 until(f,()=>phase(f)==='escortSchool');assert.equal(sitter.inside,h.id,'authorized sitter entered locked birth home');
 assert.equal(p.pack.gold,10);
 assert.equal(sitter.civic.purse.gold,10);
 until(f,()=>phase(f)==='class');
 assert.equal(child.inside,school.id);assert(child.schooling);
 const x=sitter.x,y=sitter.y;
 tick(s,24);assert(Math.hypot(sitter.x-x,sitter.y-y)>.15,'sitter resumed regular teacher work while child in class');
 s.time=76.1;sitter.task={kind:'assigned-work'};
 tick(s,8);assert.equal(phase(f),'finishing');assert(child.schooling&&child.inside===school.id,'wait in class while caregiver finishes');
 sitter.task=null;
 until(f,()=>phase(f)==='homecare',425);
 assert.equal(sitter.inside,h.id);assert.equal(child.inside,h.id);assert.equal(p.pack.gold,10,'only one charge across morning and afternoon');
 s.time=141;tick(s,40);
 assert.equal(phase(f),'night');assert.equal(child.inside,h.id,'child stays in birth home at night');
 assert.notEqual(sitter.inside,h.id,'sitter leaves birth home after night falls');
 const save=structuredClone(s);
 s.time=DAY+11;until(f,()=>phase(f)==='escortSchool');
 assert.equal(p.pack.gold,undefined);assert.equal(mom.pack.gold,50,'other parent’s purse never billed');
 assert.equal(sitter.civic.purse.gold,20);
 save.time=2*DAY+11;save.players[2].pack.gold=1;
 const reloaded={...f,s:save,child:save.people.Bea,sitter:save.people.Sitter};
 until(reloaded,()=>phase(reloaded)==='funds');
 assert.match(childcareOptions(save,save.players[2],reloaded.child).status,/needs 10 gold/);
 assert.equal(save.players[2].pack.gold,1);
}
{
 const f=setup(false),{s,p,mom,h,child,sitter}=f;
 assert.equal(babysitterOptions(s,p,sitter).children[0].hasSchool,false);
 assert.match(talk(s,2,sitter,'babysit',{child:child.id}).message,/no school/i);
 until(f,()=>phase(f)==='homecare');
 assert.equal(child.inside,h.id);assert.equal(sitter.inside,h.id);assert.equal(p.pack.gold,10);
 floatPlace(p,child);
 assert(talk(s,2,child,'cancelBabysitting').ok);
 assert.equal(child.childcare.sitter,undefined);
 assert(talk(s,2,child,'childFollow',{parent:'father'}).ok);
 Object.assign(p,{x:10,y:5.5,inside:null});Object.assign(mom,{x:20,y:5.5,inside:null});
 s.time=105;until(f,()=>child.inside==null&&Math.hypot(child.x-p.x,child.y-p.y)<1.45);
 child.food=30;child.water=30;p.pack.food=1;p.pack.water=1;
 tick(s);assert(child.food>62&&child.water>70);
 assert.equal(p.pack.food,undefined);assert.equal(p.pack.water,undefined);
 assert.equal(mom.pack.food,2);assert.equal(mom.pack.water,2);
 Object.assign(p,{x:22,y:15,inside:null});
 child.food=0;child.water=0;child.hp=.3;
 until(f,()=>child.hp===0,30);
 assert(child.childcare.unattended);assert.equal(child.deathCause,'thirst');
}
{
 const {s,p,mom,child}=setup(false);
 s.time=87;
 floatPlace(p,child);
 Object.assign(mom,{x:6.2,y:5.5,inside:null});
 assert(talk(s,2,child,'greet').ok);
 const x=child.x,y=child.y;
 tick(s,10);
 assert.equal(child.x,x,'the child stays close enough to answer a parent during conversation');
 assert.equal(child.y,y);
 assert(talk(s,2,child,'childFollow',{parent:'father'}).ok);
}
console.log('PASS: parent permissions, single daily wages, physical school/home escort, duty resumption, night handoff, save rollover, missing school, and finite family provisions.');
