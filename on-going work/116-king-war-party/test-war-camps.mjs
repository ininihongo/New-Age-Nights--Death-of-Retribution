import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=n=>import(pathToFileURL(resolve(process.argv[2],n+'.mjs')));
const {createRealm,enableDirector}=await load('sim');
const {cellKey,wetPlacementFootprint,terrain,distance,wallBlocks,wallRun,groundHeight}=await load('world');
const {recruitWarTrapper,startWarCamp,tickWarTrapper,warCampStation,warCampView,warCampObjects,supplyWarCamp,toggleWarGate,replaceWarGate,
 placeWarSiege,orderWarSiege,inspectWarSiegePlacement,tickWarSiegeShots}=await load('war-camp');
const s=createRealm(80809,3);enableDirector(s);
s.people={};s.buildings={};s.claims={};s.walls={};s.roads={};s.roadJobs={};s.nodes={};s.foes={};s.drops={};s.director.towns={};s.tileEarth={};
const point=[];
for(let y=-384;y<384&&!point.length;y+=25)for(let x=-384;x<384&&!point.length;x+=25){
 if(!wetPlacementFootprint(s,x,y,14)&&!Array.from({length:27},(_,i)=>i-13).some(i=>Array.from({length:27},(_,j)=>j-13).some(j=>terrain(s,x+i,y+j)==='peak')))point.push(x,y);
}
assert(point.length,'find a dry campsite in a real procedural world');
const [cx,cy]=point;
for(let y=cy-25;y<=cy+25;y++)for(let x=cx-25;x<=cx+25;x++){
 s.nodes[cellKey(x,y)]={kind:'clear'};s.tileEarth[cellKey(x,y)]=(1-groundHeight(s,x+.5,y+.5))*10;
}
s.mapRevision++;
const p=s.players[2];Object.assign(p,{x:cx,y:cy,hp:100,inside:null,rest:null,pack:{wood:100,ore:10,fiber:40,stone:24,furn_yard_warRam:1}});
const away={id:'guest',role:3,x:cx+.3,y:cy+.4,hp:100,pack:{wood:200}};
s.players[3]=away;
const flag={id:'banner',type:'flag',hp:100,x:cx-19,y:cy,owner:p.role,radius:.72,flag:'banner'};
const yard={id:'yard',type:'trapperYard',hp:100,flag:flag.id,x:cx-17,y:cy,radius:1.17,owner:p.role};
s.buildings[flag.id]=flag;s.buildings[yard.id]=yard;
const workers=Array.from({length:4},(_,i)=>({id:'npc'+i,name:'Trapper '+i,x:cx-3+i,y:cy+2,hp:100,pack:{},settled:true,flag:flag.id}));
for(const n of workers)s.people[n.id]=n;
const journal=[];let hit=0;
const api={canCommand:(state,p)=>p.role===2,canGround:()=>true,bumpMap:state=>state.mapRevision++,noteWorld:(after,type,info)=>journal.push({type,info}),
 walk:(state,n,to,dt,v)=>{const d=distance(n,to),step=Math.min(d,v*dt);if(!d)return true;n.x+=(to.x-n.x)/d*step;n.y+=(to.y-n.y)/d*step;return d<=step;},
 armTrapper:()=>true,
 harvest:(state,p,k)=>{
  if(!state.nodes[k]||state.nodes[k].kind==='clear')return 'Bare';
  let old=state.nodes[k];
  if(old.kind==='tree'){state.nodes[k]={kind:'stump',cap:1,ready:0};p.pack.wood=1;return null;}
  state.nodes[k]={kind:'clear',ready:0};
  if(old.kind==='stump')p.pack.wood=1;
  return null;
 },
 siegeTarget:()=>({id:'hostileWall'}),siegeHit:(state,q,target,impact)=>{assert.equal(target.id,'hostileWall');hit+=impact;return true;}
};
assert(recruitWarTrapper(s,away,yard,'npc0',api));
assert.equal(recruitWarTrapper(s,p,yard,'npc0',{...api,armTrapper:()=>false}), 'Trappers need an available melee weapon and mail at the settlement storehouse.');
for(const n of workers)assert.equal(recruitWarTrapper(s,p,yard,n.id,api),null);
assert(!startWarCamp(s,away,api).ok);
s.nodes[cellKey(cx,cy)]={kind:'tree',cap:1,amount:1};
const founded=startWarCamp(s,p,api);assert(founded.ok,founded.message);
const c=founded.camp;assert.equal(c.radius,10);
assert(!startWarCamp(s,p,api).ok);
assert.equal(warCampView(s,away,api),null);
assert.equal(warCampStation(s,p,'table',api),null);
assert(Object.values(c.gates).every(q=>!q.built));
for(const [item,quantity] of Object.entries({wood:95,ore:9,fiber:30,stone:20}))assert(supplyWarCamp(s,p,{item,quantity},api).ok);
assert.equal(p.pack.wood,5);
const tick=(state,n=1)=>{
 for(let i=0;i<n;i++){state.time+=.25;for(const o of Object.values(state.people))tickWarTrapper(state,o,.25,api);}
};
tick(s,36);
assert.notEqual(s.nodes[cellKey(cx,cy)].kind,'tree','Trappers must physically fell the tree over the command tent site');
const state=JSON.parse(JSON.stringify(s));
const camp=state.warCamps[2],hero=state.players[2];
for(let i=0;i<500&&camp.status!=='ready';i++)tick(state);
assert.equal(camp.status,'ready',JSON.stringify(camp.projects.filter(x=>x.progress!=='built')));
assert.equal(state.nodes[cellKey(cx,cy)].kind,'clear','remove stump too');
assert.equal(state.buildings[camp.command.id].type,'warCommand');
assert(camp.fires.length>=1&&Object.values(state.buildings).filter(o=>o.type==='warTent').length>=2);
assert.equal(Object.keys(camp.gates).length,4);
assert(camp.projects.filter(o=>o.kind==='wall').length>12);
assert(camp.bell.built&&warCampObjects(state).some(o=>o.kind==='musterBell'));
Object.assign(hero,camp.table,{inside:camp.command.id});
assert(warCampStation(state,hero,'table',api));
assert(warCampView(state,hero,api).map.tiles.length===400);
Object.assign(hero,camp.bell,{inside:null});
assert(warCampStation(state,hero,'bell',api));
const gate=camp.gates.north;
assert(!wallBlocks(state,gate.x,gate.y));
Object.assign(hero,{x:gate.x,y:gate.y+.98});
assert(toggleWarGate(state,hero,{id:gate.id},api).ok);
assert(wallBlocks(state,gate.x,gate.y));
assert(toggleWarGate(state,hero,{id:gate.id},api).ok);
assert(!wallBlocks(state,gate.x,gate.y));
const edge=camp.projects.find(q=>q.kind==='wall'&&!Object.values(camp.gates).some(v=>distance(v,q)<4));
Object.assign(hero,{x:edge.x,y:edge.y-1,pack:{...hero.pack,wood:20}});
assert(replaceWarGate(state,hero,{id:edge.segment,span:'single'},api).ok);
assert(state.walls[edge.segment].gate);
const layout=state.warCamps[2];
const lot=Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;return {x:cx+Math.cos(a)*4.6,y:cy+Math.sin(a)*4.6};})
 .find(q=>inspectWarSiegePlacement(state,{...hero,x:q.x,y:q.y},{...q,item:'furn_yard_warRam'},api).ok);
assert(lot,'find a free site inside finished camp');
Object.assign(hero,lot);
const artillery=structuredClone(state),officer=artillery.players[2];
officer.pack.furn_yard_warCatapult=1;
assert(placeWarSiege(artillery,officer,{...lot,item:'furn_yard_warCatapult'},api).ok);
const catapult=Object.values(artillery.warSiege)[0];
tick(artillery,160);
assert.equal(catapult.progress,catapult.labor);
assert.equal(catapult.crew.length,3);
const enemy=artillery.foes.foe={id:'foe',x:catapult.x+9,y:catapult.y,hp:100};
const delayed={...api,siegeTarget:()=>enemy,siegeHit:(state,q,target,impact)=>{target.hp-=impact;return true;}};
assert(orderWarSiege(artillery,officer,catapult.id,'hold',delayed).ok);
const fire=()=>{
 artillery.time+=.05;
 for(const n of Object.values(artillery.people))tickWarTrapper(artillery,n,.05,delayed);
};
for(let i=0;i<60&&!artillery.warSiegeShots?.length;i++)fire();
const shell=artillery.warSiegeShots?.[0];assert(shell?.at>artillery.time);
assert(artillery.fx.some(o=>o.ref===shell.id&&o.siege==='warCatapult'&&o.arc>0));
tickWarSiegeShots(artillery,delayed);assert.equal(enemy.hp,100,'a shot cannot deal damage before arriving');
enemy.y+=3;artillery.time=shell.at+.01;
tickWarSiegeShots(artillery,delayed);assert.equal(enemy.hp,100,'the projectile does not track a moving unit');
artillery.time=catapult.nextFire+.02;
for(let i=0;i<60&&!artillery.warSiegeShots?.length;i++)fire();
const second=artillery.warSiegeShots?.[0];assert(second);
artillery.time=second.at+.01;tickWarSiegeShots(artillery,delayed);
assert(enemy.hp<100,'a stationary target can be hit, but only when the projectile arrives');
assert(placeWarSiege(state,hero,{...lot,item:'furn_yard_warRam'},api).ok);
const engine=Object.values(state.warSiege)[0];
assert.equal(hero.pack.furn_yard_warRam,undefined);
assert(!orderWarSiege(state,hero,engine.id,'hold',api).ok);
tick(state,120);
assert.equal(engine.progress,engine.labor);
assert(engine.crew.length>=engine.needCrew);
assert(!orderWarSiege(state,state.players[3],engine.id,'hold',api).ok);
assert(orderWarSiege(state,hero,engine.id,'hold',api).ok);
tick(state,30);
assert(hit>0,'assembled engine attacks only with its complete crew');
const before=hit;for(const id of engine.crew.slice(1))state.people[id].hp=0;
state.people.npc2.hp=0;state.people.npc3.hp=0;
tick(state,30);assert.equal(hit,before,'one survivor cannot fire a two-person engine');
console.log('PASS: shared war camp resource clearance and real construction, save/reload, camp gates, command table/bell scope, procedural map, labor-only siege kit, crew-gated operation, and a delayed non-homing siege projectile.');
