import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2],name+'.mjs')));
const {createRealm,enableDirector,applyRealm,realmGuest,npcQuestDetails,predictRealmStep,advanceRealm,enableRetribution,setRealmFacing}=await load('sim');
const {groundHeight,wetPlacementTile,setRealmOptions}=await load('world');
const {localQuestContract}=await load('campaign');
const fixture=()=>{
 const s=createRealm(123,3),d=enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);
 setRealmOptions(s,{hazards:0,worldEvents:0,weatherIntensity:0,hunger:0,thirst:0,visitorRate:0,expeditions:0,townGrowth:0,raidFrequency:0});
 s.nodes={};s.buildings={};s.people={};s.foes={};s.drops={};s.roads={};s.walls={};s.claims={};s.tileEarth={};
 for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){
  s.nodes[x+','+y]={kind:'clear'};s.tileEarth[x+','+y]=-10*groundHeight(s,x+.5,y+.5);
 }
 s.mapRevision++;d.lastSurvey=1e8;d.nextEvent=1e8;
 const p=s.players[2],g=s.players[3]=realmGuest(s,3);
 const n={id:'n1',name:'Rowan',x:1.5,y:1.5,flag:'banner',town:'west',settled:true,hp:100,pack:{gold:16},quality:{},persona:{voice:'Hello',quest:'hunt',trade:'wood'}};
 const successor={...n,id:'n2',name:'Mira',x:2.5,pack:{gold:16}};
 Object.assign(p,{x:2.25,y:1.5});Object.assign(g,{x:2.25,y:1.5});
 Object.assign(s.people,{n1:n,n2:successor});s.buildings.banner={id:'banner',flag:'banner',type:'flag',x:1.5,y:1.5,radius:.6,hp:100};
 d.towns.west={id:'west',name:'Wrenstead',x:1.5,y:1.5,flag:'banner',leader:n.id,roster:[n.id,successor.id],generated:true,structures:[],count:0};
 return {s,d,p,g,n,successor};
};
const put=(p,n,kind,extra={})=>p.quests['npc:'+n.id]={id:'npc:'+n.id,person:n.id,giverFlag:n.flag,giverName:n.name,state:'offered',name:'Contract',kind,...extra};
const action=(s,p,id,choice)=>applyRealm(s,p.role,{action:'npcQuest',id,choice});
const ok=v=>assert(v.ok,v.message);
{
 const {s,p,g,n,successor}=fixture(),q=put(g,n,'bundle',{needs:{wood:2,food:3}});
 ok(action(s,g,q.id,'accept'));
 assert(action(s,p,q.id,'finish').ok===false);
 g.pack.food=2;assert.match(action(s,g,q.id,'finish').message,/1 more food/);assert.equal(n.pack.wood??0,0);
 g.pack.food=3;n.hp=0;successor.leader=true;
 g.x=40;assert(!action(s,g,q.id,'finish').ok);assert.equal(q.person,successor.id);
 Object.assign(g,{x:successor.x+.3,y:successor.y,inside:'upper',houseHeight:2});assert(!action(s,g,q.id,'finish').ok,'wrong floor denied');
 g.inside=null;g.houseHeight=0;
 assert(npcQuestDetails(s,g,q).near&&npcQuestDetails(s,g,q).ready);
 const before=g.xp;
 ok(action(s,g,q.id,'finish'));assert.equal(q.state,'complete');assert(g.xp>before);
 assert.equal(successor.pack.wood,2);assert.equal(successor.pack.food,3);
 assert.equal(p.xp,0);assert.equal(p.quests[q.id],undefined);
 assert(!action(s,g,q.id,'finish').ok);assert.equal(successor.pack.food,3);
}
{
 const {s,g,n}=fixture(),q=put(g,n,'scout',{state:'active',target:{x:5.5,y:1.5},objectiveVersion:1});
 Object.assign(g,{x:3.97,y:1.5,nextRefresh:1e8});
 predictRealmStep(s,g,1,0,.22);
 assert(q.visited,'client motion records a waypoint immediately, before the next creature refresh');
 Object.assign(g,{x:n.x+.4,y:n.y});ok(action(s,g,q.id,'finish'));
}
{
 const {s,g,n}=fixture(),q=put(g,n,'surveyCircuit',{target:{x:888,y:888}});
 ok(action(s,g,q.id,'accept'));assert.equal(q.kind,'surveyCircuit');assert.equal(q.stops.length,3);
 assert(q.stops.every(q=>!wetPlacementTile(s,q.x,q.y)));
 assert(!action(s,g,q.id,'finish').ok);
 for(const [i,point] of q.stops.entries()){
  Object.assign(g,point);advanceRealm(s,.05,[g.role]);assert.equal(q.reached,i+1);
 }
 Object.assign(g,{x:n.x+.4,y:n.y});ok(action(s,g,q.id,'finish'));
}
{
 const {s,g,n,successor}=fixture(),q=put(g,n,'dispatch');
 ok(action(s,g,q.id,'accept'));assert.equal(q.recipient,successor.id);
 g.x=40;assert(!action(s,g,q.id,'dispatch').ok);
 g.x=successor.x;g.y=successor.y;
 ok(applyRealm(s,g.role,{action:'dialogue',id:successor.id,choice:'greet'}));
 assert(q.delivered);assert(npcQuestDetails(s,g,q).ready);
 g.x=n.x;g.y=n.y;ok(action(s,g,q.id,'finish'));
}
{
 const {s,p,g,n}=fixture(),a=put(p,n,'hunt'),b=put(g,n,'hunt');
 ok(action(s,p,a.id,'accept'));ok(action(s,g,b.id,'accept'));assert.notEqual(a.foe,b.foe);
 const foe=s.foes[b.foe];Object.assign(foe,{hp:1,x:g.x+.8,y:g.y,x0:g.x+.8,y0:g.y});
 s.foes[a.foe].x+=8;setRealmFacing(g,[1,0]);
 ok(applyRealm(s,g.role,{action:'attack',target:b.foe}));
 advanceRealm(s,.42,[]);
 assert(b.defeated,'real combat persists completion');assert(!a.defeated,'do not complete another hero’s contract');
 delete s.foes[b.foe];for(const id of Object.keys(s.drops))delete s.drops[id];
 const restored=JSON.parse(JSON.stringify(s));ok(action(restored,restored.players[3],b.id,'finish'));
 assert(!action(restored,restored.players[2],a.id,'finish').ok);
}
{
 const {s,g,n}=fixture();
 const q=put(g,n,'scout',{state:'active',target:{x:1e6,y:1e6}});
 Object.assign(g,{x:n.x+.3,y:n.y,nextRefresh:0});advanceRealm(s,.04,[g.role]);
 assert(q.routeUpdated&&q.objectiveVersion===1&&Math.abs(q.target.x-n.x)<20);
}
{
 const {s,p,n}=fixture();
 const kinds=new Set(Array.from({length:80},(_,i)=>localQuestContract(s,p,{id:'resident'+i},n.persona).kind));
 for(const k of ['hunt','surveyCircuit','dispatch','bundle'])assert(kinds.has(k));
}
console.log('PASS quests: authenticated hero isolation, reassigned giver and same-floor authority, no duplicate reward, motion survey, ordered trail marks, dispatch, combat kill surviving cleanup/save, and repairing unreachable legacy objectives.');
