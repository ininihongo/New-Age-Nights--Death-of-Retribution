import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2],name+'.mjs')));
const {applyRealm,advanceRealm,createRealm,enableDirector,enableRetribution,realmGuest,inspectTeardown,inspectStructurePlacement,teardownAt,atBuilding:_,inRoom,isNight}=await load('sim');
const {cellKey,chunkAt,roadAt,roadTier,roadGeometryAt,addRoadLink,groundHeight,existingRoads,setRealmOptions,wetPlacementTile}=await load('world');
const okay=r=>{assert(r.ok,r.message);return r;};
const bad=(r,word)=>{assert.equal(r.ok,false,r.message);assert.match(r.message,word);};
function fixture(){
 const s=createRealm(678123,6);enableDirector(s,{combat:true});enableRetribution(s);
 Object.assign(s,{people:{},buildings:{},foes:{},drops:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLinks:{},roadLines:{},nodes:{},claims:{},waters:{},voxelWater:{},walls:{},waterFeeds:{},roadBridges:{}});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])s.director[k]=1e6;
 okay(setRealmOptions(s,{foundationTilt:.6,visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0,hunger:0,thirst:0}));
 const p=s.players[2],o=s.players[3]=realmGuest(s,3);
 const at={x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5};
 const lot={...at,id:'house',type:'tent',flag:'town',owner:2,radius:.95,hp:100,stock:{food:3},qualities:{food:2},facing:0,angle:0,builtCost:{wood:6,fiber:4},
  furniture:{placed:[{id:'test-placed',item:'furn_cot',floor:0,x:0,y:0,angle:0}],removed:{}}};
 const flag=s.buildings.town={id:'town',type:'flag',flag:'town',owner:2,x:at.x+8,y:at.y,radius:.72,hp:100,stock:{},nextVisitor:1e8};
 s.buildings[lot.id]=lot;
 const [cx,cy]=chunkAt(at.x,at.y);
 for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)s.claims[cellKey(x,y)]=flag.id;
 for(let y=Math.floor(at.y)-22;y<=at.y+22;y++)for(let x=Math.floor(at.x)-22;x<=at.x+22;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
 Object.assign(p,{x:at.x+1.6,y:at.y,inside:null,goal:null,pack:{},food:100,water:100});
 Object.assign(o,{x:at.x+4,y:at.y,inside:null,goal:null,pack:{},food:100,water:100});
 return {s,p,o,lot,flag,at};
}
{
 let {s,p,o,lot,at}=fixture();
 const args={kind:'building',id:lot.id},call=(action,role=2)=>applyRealm(s,role,{...args,action});
 assert(!inRoom(lot,p.x,p.y));
 assert(!inspectStructurePlacement(s,p,'tent',at.x,at.y,0).ok);
 bad(call('scheduleTeardown',3),/permission/i);
 assert(inspectTeardown(s,p,args).ok);
 okay(call('scheduleTeardown'));
 assert.equal(teardownAt(s,at.x,at.y).work,5);
 assert(lot.hp>0);
 okay(call('workTeardown'));
 bad(call('workTeardown'),/wait/i);
 s.time++;okay(call('workTeardown'));
 okay(call('cancelTeardown'));
 assert.equal(teardownAt(s,at.x,at.y),null);
 s=JSON.parse(JSON.stringify(s));p=s.players[2];o=s.players[3];lot=s.buildings.house;
 okay(call('scheduleTeardown'));assert.equal(teardownAt(s,at.x,at.y).done,2);
 Object.assign(o,{x:at.x,y:at.y,inside:lot.id});
 for(let i=2;i<4;i++){s.time++;okay(call('workTeardown'));}
 s.time++;bad(call('workTeardown'),/leave/i);assert(lot.hp>0);
 Object.assign(o,{x:at.x+4,y:at.y,inside:null});
 okay(call('workTeardown'));assert(lot.hp<=0);
 assert(!teardownAt(s,at.x,at.y));
 assert.deepEqual(p.pack,{wood:3,fiber:2});
 const pile=Object.values(s.drops).find(d=>d.pack.food===3);
 assert.equal(pile?.qualities.food,2);assert.equal(pile?.pack.furn_cot,1);
 assert(inspectStructurePlacement(s,p,'tent',at.x,at.y,0).ok,'completed teardown releases the same footprint');
}
{
 const {s,p,at}=fixture(),y=Math.floor(at.y+3),x=Math.floor(at.x),k=cellKey(x,y);
 for(let i=x-1;i<=x+1;i++){const j=cellKey(i,y);s.roads[j]='stone';s.roadTypes[j]='town';}
 addRoadLink(s,{x:x-1,y},{x,y});addRoadLink(s,{x,y},{x:x+1,y});
 s.roadLines[k]={legacy:false,lines:[[0,.5,1,.5]]};
 assert(roadGeometryAt(s,x-1,y)?.edges?.some(e=>e.dx===1));
 Object.assign(p,{x:x+.6,y:y+.5});
 const args={kind:'road',x,y},call=(action,role=2)=>applyRealm(s,role,{...args,action});
 bad(call('scheduleTeardown',3),/permission/i);
 okay(call('scheduleTeardown'));
 const job=teardownAt(s,x+.3,y+.2,'road');assert(job.work>1);
 for(let i=0;i<job.work;i++){s.time++;okay(call('workTeardown'));}
 assert.deepEqual(p.pack,{});
 assert.equal(roadAt(s,x,y),null);assert.equal(roadTier(s,x,y),null);
 assert.equal(s.roadLines[k],undefined);assert.equal(s.roadLinks[k],undefined);
 assert(!roadGeometryAt(s,x-1,y)?.edges?.some(e=>e.dx===1));
 assert.equal(roadAt(s,x-1,y),'stone');assert.equal(roadAt(s,x+1,y),'stone');
}
{
 const {s,p,lot,at}=fixture();
 s.buildings.builder={id:'builder',type:'builder',x:at.x+9,y:at.y+3,radius:1.15,hp:100,flag:'town',owner:2,stock:{},queue:[],qualities:{}};
 const near=(r)=>{
  for(let d=r;d<r+3;d+=.25){
   const x=at.x+d,y=at.y;if(!wetPlacementTile(s,x,y)&&Math.abs(groundHeight(s,x,y)-groundHeight(s,at.x+2,at.y))<1)return {x,y};
  }
  return {x:at.x+4,y:at.y};
 };
 const start=near(4),n=s.people.worker={id:'worker',...start,name:'Builder',hp:100,food:100,water:100,flag:'town',job:'builder',settled:true,pack:{},quality:{},buffs:{},mode:'resident',mealUntil:1e8};
 while(isNight(s))s.time+=1;
 okay(applyRealm(s,2,{action:'scheduleTeardown',kind:'building',id:lot.id}));
 for(let i=0;i<140&&lot.hp>0;i++)advanceRealm(s,.2,[2]);
 assert(!teardownAt(s,at.x,at.y),JSON.stringify({n,job:s.teardowns,lot}));
 assert(lot.hp<=0);assert(Math.hypot(n.x-start.x,n.y-start.y)>.3);
 assert.deepEqual(p.pack,{});
 const recovered=Object.values(s.drops).reduce((bag,d)=>({wood:bag.wood+(d.pack.wood??0),fiber:bag.fiber+(d.pack.fiber??0)}),{wood:0,fiber:0});
 assert.deepEqual(recovered,{wood:3,fiber:2},'NPC salvages to physical piles, never the player pack');
}
console.log('PASS exterior teardown, permission/occupant gates, saved work and exact net salvage, released footprint, road links/deck cleanup and real builder travel.');
