import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2],name+'.mjs')));
const A=await load('architecture'),S=await load('sim'),W=await load('world'),M=await load('assets3d');
const {FURNITURE_ITEMS,LIGHT_FIXTURES,PORTABLE_LIGHTS,furniturePreview}=A;
const {createRealm,enableDirector,enableRetribution,applyRealm,inspectFurniturePlacement,listFurniture,furnitureUseOptions,furnitureStateBlocksPacking,furnitureStateView,visiblePortableLight,portableLightView}=S;
const s=createRealm(678123,6);enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);
Object.assign(s,{buildings:{},claims:{},outdoorFurniture:{},people:{},foes:{},drops:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLinks:{},nodes:{},walls:{},waters:{},voxelWater:{}});
const p=s.players[2];p.pack={wood:35,stone:12,ore:12,fiber:12,glass:5,charcoal:10};p.inside=null; p.rest=null;
assert(W.setRealmOptions(s,{foundationTilt:.60,visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0}).ok);
for(let y=-6;y<=38;y++)for(let x=-6;x<=38;x++)s.nodes[x+','+y]={kind:'clear'};
const act=(action,extra={})=>applyRealm(s,2,{action,...extra});
const yes=r=>{assert(r.ok,r.reason??r.message);return r;};
const no=(r,why)=>{assert(!r.ok,r.reason??r.message);if(why)assert.match(r.reason??r.message,why);return r;};
for(const k of ['standingTorch','wallSconce','lanternPost','handTorch','lantern']){
 const item='furn_'+k, recipe=FURNITURE_ITEMS[item].cost,before={...p.pack};
 yes(act('furnitureCraft',{item}));assert.equal(p.pack[item],1);
 for(const [mat,n] of Object.entries(recipe))assert.equal(p.pack[mat],before[mat]-n);
}
const portable=(kind,mode)=>act('portableLight',{item:PORTABLE_LIGHTS[kind].item,mode});
{
 const wood=p.pack.wood;
 yes(portable('handTorch','hand'));assert.equal(p.pack.wood,wood-1);
 const light=visiblePortableLight(s,p);
 assert(light.radius>5&&light.mode==='hand'&&light.litUntil>s.time);
 assert.deepEqual(Object.keys(portableLightView(s,p)).sort(),['kind','litUntil','mode']);
 yes(portable('handTorch','belt'));assert.equal(p.pack.wood,wood-1);
 const belt=visiblePortableLight(s,p);
 assert(belt.radius<light.radius&&belt.height<light.height&&belt.litUntil===light.litUntil);
 assert.deepEqual(visiblePortableLight(s,{hp:100,portableLight:portableLightView(s,p)}),belt);
 assert.equal(visiblePortableLight(s,{...p,offline:true}),null);
 assert.equal(visiblePortableLight(s,{...p,ghost:true}),null);
 assert.equal(visiblePortableLight(s,{...p,pack:{}}),null);
 assert.equal(visiblePortableLight({...s,time:belt.litUntil},p),null);
 const mesh={boxes:[],box(...a){this.boxes.push(a);}};
 assert(M.addPortableLightModel(mesh,p,1.2,belt));assert(mesh.boxes.length>=3);
 yes(portable('handTorch','stow'));assert.equal(p.pack.furn_handTorch,1);
 assert.equal(visiblePortableLight(s,p),null);
 const coal=p.pack.charcoal;
 yes(portable('lantern','hand'));assert.equal(p.pack.charcoal,coal-1);
 no(portable('lantern','body'),/pack/);
 yes(act('drop',{item:'furn_lantern'}));assert(!p.pack.furn_lantern);
 assert.equal(p.portableLight,undefined);assert.equal(visiblePortableLight(s,p),null);
 no(act('furniturePlace',{item:'furn_handTorch',x:p.x,y:p.y,angle:0}),/placeable/);
}
const inspect=(item,x,y,angle=0)=>inspectFurniturePlacement(s,p,item,x,y,angle);
const place=(item,x,y,angle=0)=>act('furniturePlace',{item,x,y,angle});
let outside;
for(let y=3;y<=27&&!outside;y++)for(let x=3;x<=27;x++){
 Object.assign(p,{x:x+.52,y:y+1.6,inside:null});
 if(inspect('furn_standingTorch',x+.5,y+.5,.4).ok){outside={x:x+.5,y:y+.5};break;}
}
assert(outside,'real buildable outdoor spot');
no(place('furn_wallSconce',outside.x,outside.y),/inside wall/);
yes(place('furn_standingTorch',outside.x,outside.y,.4));
const standing=Object.values(s.outdoorFurniture).find(q=>q.kind==='standingTorch');
const options=(id,b=null)=>furnitureUseOptions(s,p,b,id);
const use=(id,mode,building)=>act('furnitureUse',{id,mode,building});
assert(options(standing.id).actions.some(a=>a.mode==='lightFuel'&&a.label.includes('wood')));
const wood=p.pack.wood;
yes(use(standing.id,'lightFuel'));assert.equal(p.pack.wood,wood-1);
assert(standing.state.litUntil>s.time&&options(standing.id).actions.some(a=>a.mode==='lightOut'));
assert(furnitureStateBlocksPacking(s,null,standing.id));
assert(furnitureStateView(s,{role:3},null,standing.state,standing.id).litUntil===standing.state.litUntil);
yes(use(standing.id,'lightOut'));assert(!furnitureStateBlocksPacking(s,null,standing.id));
const kit=FURNITURE_ITEMS.furn_lanternPost;
let roadside;
for(let y=9;y<=28&&!roadside;y++)for(let x=8;x<=26;x++){
 const point={x:x+.5,y:y+.5},tile=W.cellKey(x-1,y);
 if(W.roadAt(s,x-1,y))continue;
 Object.assign(p,{x:x+.9,y:y+.5,inside:null});
 if(!/verge/.test(inspect(kit.item,point.x,point.y).reason??''))continue;
 s.roads[tile]='dirt';s.roadTypes[tile]='town';s.mapRevision++;
 if(inspect(kit.item,point.x,point.y).ok){roadside=point;break;}
 delete s.roads[tile];delete s.roadTypes[tile];s.mapRevision++;
}
assert(roadside,'a legal unoccupied roadside verge');
yes(place(kit.item,roadside.x,roadside.y));
const post=Object.values(s.outdoorFurniture).find(q=>q.kind===kit.kind);
 yes(use(post.id,'lightFuel'));assert(post.state.litUntil>s.time+200);
const bx=19.5,by=21.5,b=s.buildings.workroom={id:'workroom',flag:'flag',type:'house',owner:2,claimedBy:2,reservedHome:2,
 x:bx,y:by,angle:0,radius:2.5,hp:100,stock:{},queue:[],furniture:{placed:[],removed:{}}};
s.buildings.flag={id:'flag',flag:'flag',type:'flag',owner:2,x:28,y:28,radius:1,hp:100,stock:{}};
const bounds=S.roomBounds(b);
Object.assign(p,{x:bx,y:by,inside:b.id,houseHeight:0});
for(const f of listFurniture(s,b,0))if(f.id.startsWith('default:'))b.furniture.removed[f.id]=true;
no(inspect('furn_wallSconce',bx,by),/solid inside wall/);
no(inspect('furn_wallSconce',bx+bounds.w-.20,by),/solid inside wall/);
const side=[-1,1].find(side=>inspect('furn_wallSconce',bx-.12,by+side*(bounds.h-.19),.57).ok);
assert(side,'a side wall clear of stair landings');
const x=bx-.12,y=by+side*(bounds.h-.19);
const fit=yes(inspect('furn_wallSconce',x,y,.57));assert(fit.mounted&&Math.abs(fit.worldAngle+side*Math.PI*.5)<1e-8);
yes(place('furn_wallSconce',x,y,.57));
const sconce=listFurniture(s,b,0).find(q=>q.kind==='wallSconce');
assert(sconce&&Math.abs(sconce.x-fit.mounted.x)<1e-8&&Math.abs(sconce.y-fit.mounted.y)<1e-8);
yes(use(sconce.id,'lightFuel',b.id));assert(b.fixtureState[sconce.id].litUntil>s.time);
assert(!furnitureUseOptions(s,{...p,houseHeight:1},b,sconce.id).actions.length);
for(const q of [standing,post,sconce]){
 assert(LIGHT_FIXTURES[q.kind].radius>4);
 const preview=q.kind==='wallSconce'?sconce:furniturePreview(null,q.item,q.x,q.y);
 const mesh={boxes:[],box(...args){this.boxes.push(args);}};
 assert(M.addFurnitureModel(mesh,preview,0));assert(mesh.boxes.length>=4);
}
const save=structuredClone(s);
assert(save.buildings.workroom.fixtureState[sconce.id].litUntil>s.time);
assert(save.outdoorFurniture[post.id].state.litUntil>s.time);
console.log('PASS three stationary fixtures, wall and roadside placement, fuel/expiry/stow, distinctly stronger off-hand than belt light, pack ownership, floor visibility, persistence, and distinct meshes.');
