import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2],name+'.mjs')));
const {createRealm,realmGuest,enableRetribution,enableDirector,applyRealm,houseLevel,heroBed,advanceRealm,furnitureUseOptions,furnitureFixtureState,furnitureStateBlocksPacking,furnitureStateView,syncRealmRescues,realmRescueOptions}=await load('sim');
const {FURNITURE_ITEMS,YARD_FURNITURE}=await load('architecture');
const {WAR_SIEGE_KITS}=await load('war-camp');
const s=createRealm(678123,6);enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);
Object.assign(s,{buildings:{},claims:{},outdoorFurniture:{},people:{},foes:{},drops:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLinks:{},nodes:{},walls:{},waters:{},voxelWater:{}});
for(let y=6;y<=33;y++)for(let x=6;x<=33;x++)s.nodes[x+','+y]={kind:'clear'};
const here={x:15.5,y:15.5};
const p=s.players[2],guest=s.players[3]=realmGuest(s,3),flags=s.buildings.flag={id:'flag',flag:'flag',type:'flag',owner:2,x:27.5,y:25.5,radius:.7,hp:100,stock:{}};
const b=s.buildings.room={id:'room',flag:'flag',type:'tent',owner:2,x:here.x,y:here.y,angle:0,radius:.95,hp:100,stock:{},queue:[],furniture:{placed:[],removed:{}}};
Object.assign(guest,{...here,pack:{},inside:b.id,ghost:false,offline:false});
const indoor=(kind,id='fixture')=>{
 Object.assign(p,{...here,inside:b.id,houseHeight:0,rest:null,ghost:false,offline:false,pack:p.pack??{},food:60,water:60});
 b.furniture.placed=[{id,item:'furn_'+kind,floor:0,x:0,y:0,angle:0}];
 return {building:b.id,id};
};
const outdoor=(item,c='outside')=>{
 const row=s.outdoorFurniture[c]={id:c,item,kind:FURNITURE_ITEMS[item]?.kind,x:here.x,y:here.y,angle:0,flag:null,ownerRole:2};
 Object.assign(p,{...here,inside:null,houseHeight:0,rest:null,ghost:false,offline:false});
 // Exterior space: remove the room's footprint for this phase.
 b.x=24;b.y=24;b.furniture.placed=[];
 return {id:c,row};
};
const act=(site,mode,args={},seat=2)=>applyRealm(s,seat,{action:'furnitureUse',id:site.id,building:site.building,mode,...args});
const yes=result=>assert(result.ok,result.message);
const no=result=>assert(!result.ok,result.message);
const covered=f=>f.actions?.length||f.recipes?.length||f.storage||f.forge;
for(const [item,def] of Object.entries(FURNITURE_ITEMS)){
 if(def.yardKind||def.portableOnly||def.outdoorOnly)continue; // Placement-specific light fixtures have their own test.
 const site=indoor(def.kind);
 const info=furnitureUseOptions(s,p,b,site.id);
 assert(covered(info),item+' has no meaningful interface');
}
{
 const site=indoor('crate','our-crate');p.pack={wood:35};p.quality={wood:4};guest.pack={wood:4};
 yes(act(site,'deposit',{item:'wood',qty:1000}));assert.equal(p.pack.wood,3);
 const state=furnitureFixtureState(s,b,site.id);
 assert.equal(state.stock.wood,32);assert.equal(state.quality.wood,4);
 assert(furnitureStateBlocksPacking(s,b,site.id));no(act(site,'withdraw',{item:'wood',qty:30},3));
 assert.equal(furnitureStateView(s,guest,b,state,site.id),null);
 const saved=JSON.parse(JSON.stringify(state));assert.equal(saved.stock.wood,32);
 yes(act(site,'withdraw',{item:'wood',qty:32}));assert.equal(p.pack.wood,35);
 assert(!furnitureStateBlocksPacking(s,b,site.id));
}
{
 const site=indoor('loom','our-loom');p.pack={fiber:3};
 no(act(site,'start',{item:'ironBar'}));assert.deepEqual(p.pack,{fiber:3});
 yes(act(site,'start',{item:'yarn'}));assert.deepEqual(p.pack,{});
 assert.equal(furnitureUseOptions(s,p,b,site.id).batch.ready,false);
 const state=furnitureFixtureState(s,b,site.id);
 assert.equal(furnitureStateView(s,guest,b,state,site.id).busy,true);assert.equal(furnitureStateView(s,guest,b,state,site.id).batch,undefined);
 assert(furnitureStateBlocksPacking(s,b,site.id));no(act(site,'claim'));
 s.time+=12;assert.equal(furnitureUseOptions(s,p,b,site.id).batch.ready,true);
 yes(act(site,'claim'));assert.equal(p.pack.yarn,3);
 no(act(site,'claim'));
}
{
 const site=indoor('hearth','our-hearth'); p.pack={wood:2};p.mana=30;p.stamina=30;
 no(act(site,'warm'));yes(act(site,'fuel'));assert.equal(p.pack.wood,1);
 assert(furnitureStateView(s,guest,b,furnitureFixtureState(s,b,site.id),site.id).litUntil>s.time);
 yes(act(site,'warm'));assert(p.stamina>30&&p.mana>30);no(act(site,'warm'));
}
{
 const site=indoor('desk','our-desk');p.mana=12;
 yes(act(site,'study'));assert(p.mana>12);no(act(site,'study'));
 yes(act(site,'write',{text:'Trade meeting at dawn.'}));
 assert.equal(furnitureUseOptions(s,p,b,site.id).text,'Trade meeting at dawn.');
 assert.equal(furnitureStateView(s,guest,b,furnitureFixtureState(s,b,site.id),site.id),null);
}
{
 const site=indoor('cot','our-cot');
 yes(act(site,'restHour'));assert.equal(p.rest.furniture,'our-cot');
 const x=p.x,y=p.y;advanceRealm(s,.18,[2]);assert.equal(p.x,x);assert.equal(p.y,y);assert(p.rest?.settled);
 yes(applyRealm(s,2,{action:'wake'}));assert(!p.rest);
}
for(const [kind,def] of Object.entries(YARD_FURNITURE)){
 if(kind==='handcart'||Object.hasOwn(WAR_SIEGE_KITS,def.item))continue; // Dedicated crew and placement tests cover field kits.
 const site=outdoor(def.item);assert(covered(furnitureUseOptions(s,p,null,site.id)),def.item+' outdoors has no functional interface');
}
{
 const site=outdoor('furn_anvil','forge');p.pack={wood:10,ore:10,stone:10,fiber:10};
 const result=applyRealm(s,2,{action:'gearPart',id:site.id,fixture:site.id,part:'blade'});
 yes(result);assert(Object.keys(p.gearParts).length>0);
}
{
 const site=outdoor('furn_cot','camp-cot');
 yes(act(site,'restHour'));assert.equal(p.rest.outdoor,site.id);
 assert.equal(heroBed(s,p).outdoor,site.id);
 assert(furnitureStateBlocksPacking(s,null,site.id));
 advanceRealm(s,.19,[2]);assert.equal(p.inside,null);
 assert(p.rest?.settled);yes(applyRealm(s,2,{action:'wake'}));
 assert(!furnitureStateBlocksPacking(s,null,site.id));
 // The existing carry/recovery state machine can also use a real outdoor cot.
 Object.assign(guest,{...here,inside:null,hp:0,food:65,water:65,rescue:{state:'carried',carrierRole:2,health:50,maxHealth:100}});
 p.carryingPlayerRole=3;
 s.social={party:{3:2},friends:{},faction:{},offers:[]};
 assert(realmRescueOptions(s,p,guest).bed);
 yes(applyRealm(s,2,{action:'rescueBed',target:3}));assert.equal(guest.rescue.outdoor,site.id);
 syncRealmRescues(s);assert.equal(guest.inside,null);
 assert(furnitureStateBlocksPacking(s,null,site.id));
}
console.log('PASS all furnishing kinds offer a real use, permission-safe storage and notes, finite timed recipes, heat, outdoor and indoor sleeping, forge, and outdoor player rescue.');
