import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../../docs/realms/',import.meta.url);
const {createRealm,enableDirector,enableRoyalRealms,enableWarPlanning,enableRealmArmory,advanceRealm,applyRealm,realmWarPostView,roomBounds}
 =await import(new URL('sim.mjs',dir));
const {groundHeight,setRealmOptions,distance}=await import(new URL('world.mjs',dir));
const s=createRealm(123,3),d=enableDirector(s,{combat:true});
s.localDialogue=true;enableRoyalRealms(s);enableWarPlanning(s);enableRealmArmory(s);
setRealmOptions(s,{hazards:0,worldEvents:0,weatherIntensity:0,hunger:0,thirst:0,visitorRate:0,expeditions:0,townGrowth:0,raidFrequency:0});
s.nodes={};s.buildings={};s.people={};s.foes={};s.drops={};s.roads={};s.walls={};s.claims={};s.tileEarth={};d.towns={};
for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){
 s.nodes[x+','+y]={kind:'clear'};s.tileEarth[x+','+y]=-10*groundHeight(s,x+.5,y+.5);
}
s.mapRevision++;d.lastSurvey=1e8;d.nextEvent=1e8;
const build=(id,type,x,y,flag,extras={})=>({id,type,x,y,hp:100,stock:{},qualities:{},queue:[],flag,radius:type==='flag'?.65:1.2,owner:2,
 door:{hp:45,open:true,locked:false},angle:0,...extras});
s.buildings.home=build('home','flag',-3,-3,'home');
const post=s.buildings.post=build('post','posthouse',-4,2,'home');
s.buildings.foothill=build('foothill','flag',6,1,'foothill',{generated:true,owner:null});
s.buildings.depot=build('depot','store',8,4,'foothill',{generated:true,stock:{food:18,water:18}});
const person=(id,name,x,y,flag,extras={})=>({id,name,x,y,hp:100,mana:100,food:100,water:100,stamina:100,flag,settled:true,pack:{},quality:{},mealUntil:5000,...extras});
const worker=s.people.courier=person('courier','Courier',post.x-roomBounds(post).w*.37,post.y,'home',{job:'post',inside:'post'});
const cap=s.people.cap=person('cap','Captain Elen',6,2,'foothill',{weapon:'sword',armor:'armor',unit:{kind:'melee'},militaryRank:'captain',royalRegiment:'reg',civicRank:{version:1,xp:765}});
const wing=s.people.wing=person('wing','Hal',6,3,'foothill',{weapon:'axe',armor:'armor',unit:{kind:'melee'},royalRegiment:'reg'});
const regiment=d.royalRegiments={reg:{id:'reg',flag:'foothill',captain:'cap',members:['cap','wing'],hold:true}};
const p=s.players[2];Object.assign(p,{x:6.4,y:2,inside:null,nextRefresh:1e8});
assert(applyRealm(s,2,{action:'dialogue',choice:'greet',id:'cap'}).ok,'real face-to-face dialogue introduces the captain');
Object.assign(p,{x:worker.x+.2,y:worker.y,inside:'post'});
const contact=realmWarPostView(s,p).offices[0]?.people.find(x=>x.name===cap.name);
assert(contact?.id,'the ruler knows the captain when physically inside the named posthouse');
const start={x:worker.x,y:worker.y};
const res=applyRealm(s,2,{action:'warPostSend',office:post.id,kind:'assemble',to:contact.id});
assert(res?.ok,res?.message);
advanceRealm(s,1,[2]);
assert(distance(worker,start)>.1&&s.warPost.letters[res.id].phase==='outbound','the real worker takes physical steps instead of instantly delivering');
for(let i=0;i<15;i++)advanceRealm(s,5,[2]);
assert(s.warPost.letters[res.id].reachedAt,'the actual messenger physically met the captain');
assert(['arrived','follow'].includes(s.warPost.columns.reg?.phase),'the actual regiment mustered and reached the king’s settlement: '+JSON.stringify({col:s.warPost.columns.reg,cap:[cap.x,cap.y],wing:[wing.x,wing.y],m:regiment.reg.mission}));
p.inside=null;p.x=cap.x+.17;p.y=cap.y;
assert(applyRealm(s,2,{action:'warPostCaptain',id:'reg',mode:'home'}).ok);
for(let i=0;i<14;i++)advanceRealm(s,5,[2]);
assert(!s.warPost.columns.reg&&!regiment.reg.mission&&distance(cap,s.buildings.depot)<4,'real regiment returned to its home depot');
console.log('PASS Posthouse integration: actual realm dialogue, moving courier, military muster, king command, and physical Go Home.');
