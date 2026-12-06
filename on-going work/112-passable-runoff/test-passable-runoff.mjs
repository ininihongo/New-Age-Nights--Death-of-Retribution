import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=k=>import(pathToFileURL(resolve(process.argv[2],k+'.mjs')));
const {createRealm,enableDirector,enableRetribution,advanceRealm,applyRealm,predictRealmStep,walk,reveal,inspectRoadTile}=await load('sim');
const {GRASS_FLOOD_TIME,cellKey,terrain,groundHeight,wetPlacementTile,plantWaterAt,foundationWaterAt,waterSurfaceLevel,
 drawOceanWater,updateMeadowGrass,setRealmOptions,markWaterChanged,gradeAllows,mappedWaterway}=await load('world');
const {LAND_WATER_COVER,waterDiamond,waterRenderHead,reliefDiamond,reliefVertical}=await load('terrain3d');
const {enableOceanCycle}=await load('hydrology');
const {placeLooseWater}=await load('voxels');
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
const s=createRealm(123,3);enableDirector(s);s.localDialogue=true;enableRetribution(s);enableOceanCycle(s);
Object.assign(s,{roads:{},nodes:{},people:{},foes:{},drops:{},claims:{},walls:{},buildings:{},localDialogue:true,waterPacking:80,waterBodyVolume:2});
assert(setRealmOptions(s,{hazards:0,hunger:0,thirst:0,weatherIntensity:0,voxelDynamics:0}).ok);
const start={x:-3.5,y:.5};
for(let y=-5;y<=6;y++)for(let x=-8;x<=10;x++){
 const k=cellKey(x,y);s.nodes[k]={kind:'clear'};
 (s.tileEarth??={})[k]=-10*groundHeight(s,x+.5,y+.5);
}
s.mapRevision++;
const pay=(state,x,y,n)=>assert(drawOceanWater(state,n)&&placeLooseWater(state,x,y,n,false));
const key='-1,0';
assert(!mappedWaterway(s,-1,0));
const dry=structuredClone(s);
for(let y=-1;y<=2;y++)for(let x=-2;x<=2;x++)pay(s,x,y,180);
for(const world of [s,JSON.parse(JSON.stringify(s))]){
 const bed=groundHeight(world,-.5,.5);
 assert(waterSurfaceLevel(world,-1,0)-bed>2,'true hydraulic stock is still there');
 assert(!wetPlacementTile(world,-1,0));assert(!foundationWaterAt(world,-1,0));assert(plantWaterAt(world,-1,0));
 assert(gradeAllows(world,-1.2,.5,-.3,.5));
 world.waterMotion={[key]:{crest:20}};
 near(waterRenderHead(world,-1,0)-bed,LAND_WATER_COVER);
 const floor=reliefDiamond(world,-1,0),water=waterDiamond(world,-1,0);
 assert(water.every((q,i)=>q[2]>=floor[i][2]-1e-7&&q[2]-floor[i][2]<=LAND_WATER_COVER*reliefVertical(world)+1e-7));
 assert.equal(waterRenderHead(world,6,0),null,'no water is painted on a dry tile');
}
function cross(source,mode){
 const w=structuredClone(source),p=w.players[2];
 Object.assign(p,start,{inside:null,stamina:100,bodyCart:null});
 if(mode==='cart'){
  w.bodyCarts={cart:{id:'cart',kind:'handcart',x:-4.56,y:.5,ownerRole:2,driverRole:2}};
  Object.assign(p,{bodyCart:'cart',bodyCartX:-4.56,bodyCartY:.5});
 }
 if(mode==='npc'||mode==='wagon'){
  const unit={id:'worker',...start,pack:{}},wagon=mode==='wagon';
  for(let i=0;i<160;i++){walk(w,unit,{x:4.5,y:.5},.05,3,wagon);w.time+=.05;}
  assert(unit.x>4.3);
  return unit;
 }
 for(let i=0;i<90;i++){predictRealmStep(w,p,1,0,.023,false);w.time+=.023;}
 assert(p.x>1,'passed the same pooled tiles as the dry run: '+p.x);
 return p;
}
for(const mode of ['hero','npc','cart','wagon']){
 const a=cross(s,mode),b=cross(dry,mode);near(a.x,b.x);near(a.y,b.y);
 if(mode==='cart')near(a.bodyCartX,b.bodyCartX);
}
const cliff=structuredClone(s);cliff.tileEarth[key]=20;cliff.mapRevision++;
assert(!gradeAllows(cliff,-1.2,.5,-.3,.5),'a real ridge is still solid');

const road=structuredClone(s),owner=road.players[2];
Object.assign(owner,start);
road.buildings.flag={id:'flag',type:'flag',x:-4.5,y:2.5,hp:100,radius:.8,flag:'flag',owner:2};
assert(inspectRoadTile(road,owner,{flag:'flag',kind:'dirt'},-1,0).ok,'dirt roads do not need a bridge over runoff');

const plant=structuredClone(dry),hero=plant.players[2];Object.assign(hero,{x:-1.5,y:.5,pack:{seed:1}});
assert(['grass','forest'].includes(terrain(plant,-1,0)));
reveal(plant,hero,6);
const asWet=structuredClone(plant);pay(asWet,-1,0,180);
assert(applyRealm(plant,2,{action:'plant',x:-1,y:0}).ok,'dry soil can be planted');
assert(!applyRealm(asWet,2,{action:'plant',x:-1,y:0}).ok,'soaked soil still affects planting');
asWet.nodes[key]={kind:'grass',cap:5,amount:5};updateMeadowGrass(asWet);
assert(Number.isFinite(asWet.grassFlood[key]));
asWet.time+=GRASS_FLOOD_TIME+1;updateMeadowGrass(asWet);
assert.equal(asWet.nodes[key].kind,'clear','long surface cover still kills submerged grass');

const surge=structuredClone(s);surge.time=80;
assert(setRealmOptions(surge,{voxelDynamics:1}).ok);
const hero2=surge.players[2];Object.assign(hero2,{x:-.5,y:.5,hp:100});
surge.buildings.test={id:'test',type:'flag',x:-.5,y:.5,hp:100,radius:.8,flag:'test',owner:2};
surge.drops.supplies={id:'supplies',x:-.5,y:.5,pack:{wood:2}};
surge.director.wave={version:2,x:-.5,y:.5,start:80,next:80,shore:[],budget:0,fronts:{[key]:{x:-1,y:0,dx:1,dy:0,energy:1}},damage:0,lost:0};
advanceRealm(surge,.2,[2]);
assert(surge.director.wave.next>80,'real surge simulation ran');
assert.equal(surge.buildings.test.hp,100);assert.equal(hero2.hp,100);assert.equal(surge.drops.supplies.pack.wood,2);

let river=null;
for(let y=-130;y<130&&!river;y++)for(let x=-130;x<130;x++)if(terrain(s,x,y)==='river'){river=[x,y];break;}
assert(river);assert(wetPlacementTile(s,...river));assert.match(foundationWaterAt(s,...river),/river/);
pay(s,...river,80);markWaterChanged(s);
assert(waterRenderHead(s,...river)-groundHeight(s,river[0]+.5,river[1]+.5)>LAND_WATER_COVER);
console.log('PASS: soaked land stays walkable at exactly dry-ground speed for player, follower, handcart, and wagon; wet cover height bounded in relief; real ridge/channel protected; foliage and water stock survive the appropriate effects; surge only moves water.');
