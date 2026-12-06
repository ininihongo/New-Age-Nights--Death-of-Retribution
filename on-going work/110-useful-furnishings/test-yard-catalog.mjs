import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=f=>import(pathToFileURL(resolve(process.argv[2],f+'.mjs')));
const {FURNITURE_ITEMS,YARD_FURNITURE,furniturePreview}=await load('architecture');
const {COMMODITIES}=await load('rules');
const {WAR_SIEGE_KITS}=await load('war-camp');
const {applyRealm,createRealm,enableDirector,enableRetribution,enableCargoLimits,realmGuest,inspectFurniturePlacement,
 bodyCartViews,canPackBodyCart,replayRealmMotion,npcYardFixture,npcYardFixtures}=await load('sim');
const {setRealmOptions}=await load('world');
const expected={
 handcart:{wood:3,fiber:1},timber:{wood:2},baskets:{wood:1,fiber:1},cookware:{wood:1,stone:1},
 toolrack:{wood:2,ore:1},wares:{wood:2,fiber:1},ceramics:{wood:1,stone:2},firewood:{wood:1}
};
assert.deepEqual(Object.fromEntries(Object.entries(YARD_FURNITURE).filter(([,q])=>!Object.hasOwn(WAR_SIEGE_KITS,q.item)).map(([kind,q])=>[kind,q.cost])),expected);
const world=createRealm(1234,5);enableDirector(world,{combat:true});enableRetribution(world);enableCargoLimits(world);
Object.assign(world,{time:60,people:{},foes:{},drops:{},buildings:{},claims:{},roads:{},roadTypes:{},roadLinks:{},roadJobs:{},walls:{}});
assert(setRealmOptions(world,{foundationTilt:.6,hazards:0,weatherIntensity:0,voxelDynamics:0}).ok);
for(let y=-22;y<22;y++)for(let x=-22;x<22;x++)world.nodes[x+','+y]={kind:'clear'};
const hero=world.players[2],guest=world.players[3]=realmGuest(world,3);
const act=(s,action,data={},role=2)=>applyRealm(s,role,{action,...data});
const okay=r=>{assert(r.ok,r.message);return r;};
const no=r=>assert.equal(r.ok,false,r.message);
for(const [kind,def] of Object.entries(YARD_FURNITURE)){
 if(Object.hasOwn(WAR_SIEGE_KITS,def.item))continue; // Checked by the war camp crew test.
 const item='furn_yard_'+kind;
 assert.equal(def.outdoorOnly,true);
 assert.equal(FURNITURE_ITEMS[item],def);assert(COMMODITIES.includes(item));
 assert.equal(furniturePreview(null,item,1.5,5.3,.3).yardKind,kind);
 hero.pack={...expected[kind]};okay(act(world,'furnitureCraft',{item}));assert.deepEqual(hero.pack,{[item]:1});
}
const item=YARD_FURNITURE.handcart.item;
hero.pack={[item]:1};
let spot;
for(let y=-18;y<18&&!spot;y++)for(let x=-18;x<18;x++){
 const q={x:x+.25,y:y+.53,angle:0};
 Object.assign(hero,{x:q.x+.8,y:q.y});
 if(inspectFurniturePlacement(world,hero,item,q.x,q.y,q.angle).ok){spot=q;break;}
}
assert(spot,'flat outdoor spot for a full-width cart');
Object.assign(hero,{x:spot.x+.8,y:spot.y});
Object.assign(guest,{x:spot.x+.7,y:spot.y});
okay(act(world,'furniturePlace',{item,...spot}));
const id=Object.keys(world.bodyCarts)[0],cart=world.bodyCarts[id];
assert(cart&&cart.kind==='handcart'&&cart.craftedItem===item);
assert.equal(hero.pack[item],undefined);assert(!world.outdoorFurniture?.[id]);
assert.equal(bodyCartViews(world).filter(q=>q.id===id).length,1,'single cart with real rendered pose');
assert(canPackBodyCart(world,hero,cart));
assert(!canPackBodyCart(world,guest,cart));
no(act(world,'packBodyCart',{id},3));
hero.pack.wood=3;
okay(act(world,'cartStore',{id,item:'wood',qty:3}));no(act(world,'packBodyCart',{id}));
okay(act(world,'cartTake',{id,item:'wood',qty:3}));assert.equal(hero.pack.wood,3);
okay(act(world,'hitchBodyCart',{id}));no(act(world,'packBodyCart',{id}));
const x0=hero.x;
replayRealmMotion(world,hero,[[1,0,1000,false]]);
assert(hero.x>x0+.12);
const s=structuredClone(world),p=s.players[2],coordinate=p.bodyCartX;
okay(act(s,'hitchBodyCart',{id}));assert.equal(s.bodyCarts[id].x,coordinate);
okay(act(s,'packBodyCart',{id}));assert.equal(p.pack[item],1);assert.equal(s.bodyCarts[id],undefined);
no(act(s,'packBodyCart',{id}));
const house=s.buildings.cabin={id:'cabin',type:'lumber',flag:'town',owner:2,x:p.x-4,y:p.y,radius:.85,hp:100,stock:{},queues:[],
 yardClutter:{kind:'timber',u:0,v:2,turn:.4,variant:.45,state:{stock:{wood:3},quality:{wood:2}}}};
s.buildings.town={id:'town',type:'flag',flag:'town',owner:2,x:p.x-8,y:p.y,radius:.72,hp:100};
const row=npcYardFixture(s,'town-yard:cabin');
assert(row&&row.yardKind==='timber'&&row.item==='furn_yard_timber'&&row.state.stock.wood===3);
assert.equal(npcYardFixtures(s,row).length,1);
assert.equal(npcYardFixtures(s,{x:row.x+100,y:row.y+100}).length,0);
house.yardClutter.kind='handcart';
assert.equal(npcYardFixture(s,'town-yard:cabin'),null);
assert(bodyCartViews(s).some(x=>x.id==='cabin'));
assert(!canPackBodyCart(s,p,bodyCartViews(s).find(x=>x.id==='cabin')));
console.log('PASS shared player/NPC yard recipes; physical outdoor handcart with real cargo, hitch, movement, reload, safe owner-only re-pack; bounded NPC yard lookup.');
