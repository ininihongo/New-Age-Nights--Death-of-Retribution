import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=f=>import(pathToFileURL(resolve(process.argv[2],f+'.mjs')));
const {createRealm,realmGuest,enableDirector,enableRetribution,enableCargoLimits,applyRealm,inspectFurniturePlacement,inspectFurniturePacking,outdoorFurnitureAt,outdoorFurnitureView,canUseOutdoorFurniture,inspectStructurePlacement,reveal}=await load('sim');
const {cellKey,chunkAt,setRealmOptions,annexWorld}=await load('world');
const {drawFurnitureGhost,drawRealm}=await load('render');
const {YARD_FURNITURE}=await load('architecture');
const {INDUSTRY_RECIPES}=await load('industry');
const good=r=>{assert(r.ok,r.reason??r.message);return r;};
const bad=(r,re)=>{assert.equal(r.ok,false,r.reason??r.message);assert.match(r.reason??r.message,re);};
let s=createRealm(678123,6);enableDirector(s,{combat:true});enableRetribution(s);enableCargoLimits(s);
Object.assign(s,{people:{},buildings:{},foes:{},drops:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLinks:{},roadLines:{},nodes:{},claims:{},waters:{},voxelWater:{},walls:{},waterFeeds:{},roadBridges:{},bodyCarts:{}});
good(setRealmOptions(s,{foundationTilt:.6,visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0}));
let p=s.players[2],guest=s.players[3]=realmGuest(s,3);
const ox=Math.floor(p.x),oy=Math.floor(p.y);
for(let y=oy-16;y<=oy+16;y++)for(let x=ox-16;x<=ox+16;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
p.pack={furn_bench:2,furn_crate:2,[YARD_FURNITURE.timber.item]:1};
const place=(a,item='furn_bench')=>applyRealm(s,2,{action:'furniturePlace',item,...a});
const inspect=(q,item='furn_bench')=>inspectFurniturePlacement(s,p,item,q.x,q.y,q.angle);
let at;
for(let y=oy-9;!at&&y<=oy+9;y++)for(let x=ox-9;x<=ox+9;x++){
 const q={x:x+.5,y:y+.5,angle:Math.PI*.31};
 Object.assign(p,{x:q.x+1.1,y:q.y,inside:null});
 if(inspect(q).ok){at=q;break;}
}
assert(at,'a usable outdoor plot by spawn');
const key=cellKey(Math.floor(at.x),Math.floor(at.y));
const fit=good(inspect(at));
assert.equal(fit.building,null);assert(fit.outdoor);assert.equal(fit.fixture.x,at.x);
s.roads[key]='dirt';s.roadTypes[key]='town';
bad(inspect(at),/roads|paths/);
delete s.roads[key];delete s.roadTypes[key];
s.voxelWater[key]=80;
good(inspect(at)); // Standing water does not reserve land. Mapped channels still do.
delete s.voxelWater[key];
s.nodes[key]={kind:'stone',ready:0};
bad(inspect(at),/resource/);
s.nodes[key]={kind:'clear'};
good(place(at));assert.equal(p.pack.furn_bench,1);
const prop=outdoorFurnitureAt(s,p,at.x,at.y);assert(prop&&prop.kind==='bench');
assert(Math.abs(prop.angle-at.angle)<1e-9);assert.equal(prop.ownerRole,2);
assert(!outdoorFurnitureAt(s,p,at.x+.59,at.y+.59),'pick respects the actual footprint');
bad(inspect(at,'furn_crate'),/overlap/);
Object.assign(guest,{x:p.x,y:p.y,inside:null});
assert(!canUseOutdoorFurniture(s,guest,s.outdoorFurniture[prop.id],'interact'));
bad(applyRealm(s,3,{action:'furniturePack',id:prop.id}),/not yours/);
const claim=cellKey(...chunkAt(at.x,at.y));
s.buildings.flag={id:'flag',type:'flag',x:at.x+8,y:at.y+7,flag:'flag',hp:100,radius:.7,owner:2};
s.claims[claim]='flag';
assert.match(inspectStructurePlacement(s,p,'tent',at.x,at.y,0).reason,/outdoor furniture/);
delete s.claims[claim];delete s.buildings.flag;

s=JSON.parse(JSON.stringify(s));p=s.players[2];guest=s.players[3];
assert.deepEqual(outdoorFurnitureView(s.outdoorFurniture[prop.id]),prop);
s.outdoorFurniture[prop.id].state={stock:{wood:1}};
bad(inspectFurniturePacking(s,p,null,prop.id),/empty/i);
delete s.outdoorFurniture[prop.id].state;
good(applyRealm(s,2,{action:'furniturePack',id:prop.id}));
assert.equal(p.pack.furn_bench,2);assert.equal(outdoorFurnitureAt(s,p,at.x,at.y),null);
bad(applyRealm(s,2,{action:'furniturePack',id:prop.id}),/not yours/);
p.pack={...YARD_FURNITURE.timber.cost};
good(applyRealm(s,2,{action:'furnitureCraft',item:YARD_FURNITURE.timber.item}));
good(place(at,YARD_FURNITURE.timber.item));
const timber=outdoorFurnitureAt(s,p,at.x,at.y);
assert.equal(timber.yardKind,'timber');assert.equal(timber.w,YARD_FURNITURE.timber.w);
assert.equal(Object.values(s.outdoorFurniture).length,1);

const cam={x:at.x,y:at.y,w:580,h:420,scale:32};
const captures=[];
const empty=()=>{},gradient={addColorStop(){}};
const ctx=new Proxy({fillRect(...a){captures.push(a);},fill(){captures.push(['color',this.fillStyle]);},
 createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:40}),
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getLineDash:()=>[]}, {get:(o,k)=>o[k]??empty});
const preview={...timber,valid:true};
assert(drawFurnitureGhost(ctx,s,cam,preview,false));assert(drawFurnitureGhost(ctx,s,cam,preview,true));
assert(captures.length>8,'actual yard geometry is used in placement previews');

const house={id:'house',flag:'flag',type:'house',radius:1.3,hp:100,x:at.x+5,y:at.y+4,stock:{},furniture:{},claimedBy:2};
s.buildings.house=house;s.buildings.flag={id:'flag',type:'flag',flag:'flag',owner:2,hp:100,x:house.x+6,y:house.y,radius:.7};
Object.assign(p,{x:house.x,y:house.y,inside:house.id,pack:{[YARD_FURNITURE.timber.item]:1}});
bad(inspect({x:house.x,y:house.y,angle:0},YARD_FURNITURE.timber.item),/only be placed outdoors/);
const fresh=createRealm(994281,6);enableDirector(fresh,{combat:true});enableRetribution(fresh);
s.outdoorFurniture[timber.id].state={stock:{wood:3}};
const batch={id:'fixture-batch',item:'furn_log',kind:'log',x:at.x+1.2,y:at.y,angle:.48,flag:null,ownerRole:2,
 state:{batch:{item:'plank',ready:s.time+10,owner:'src-player'}}};
s.outdoorFurniture[batch.id]=batch;
const annex=good(annexWorld(fresh,s));
const moved=Object.values(fresh.outdoorFurniture).find(f=>f.item===timber.item);
assert(moved.x!==timber.x&&moved.angle===timber.angle);
assert.equal(moved.ownerRole,undefined);
assert.deepEqual(moved.state.stock,{wood:3});
assert.deepEqual(Object.values(fresh.drops).find(d=>d.id.endsWith(':fixture-batch:fixture')).pack,INDUSTRY_RECIPES.plank.inputs);
assert.deepEqual(s.outdoorFurniture[batch.id],batch,'the source archive remains intact');
console.log('PASS outdoor neutrality, exact rotated picking, collision/roads/water/resources/foundation checks, save-and-reload, safe nonduplicating packing, original yard art, and 2D/3D placement previews.');
