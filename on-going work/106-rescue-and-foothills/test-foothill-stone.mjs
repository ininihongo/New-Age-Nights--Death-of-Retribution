import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const path=resolve(process.argv[2]??'docs/realms');
const load=f=>import(pathToFileURL(resolve(path,f+'.mjs')));
const {createRealm,enableDirector,enableRetribution,applyRealm}=await load('sim');
const {cellKey,terrain,groundHeight,gradeAllows,baseNode,resourceAt,resourceNodeAt,nodeAt,wetPlacementTile,geologyBase,
 enableBountifulResources,enableFloatObjects,enableWildernessGrowth}=await load('world');
const world=seed=>{
 const s=createRealm(seed,6);enableDirector(s,{combat:true});enableRetribution(s);
 s.geology=geologyBase();enableFloatObjects?.(s);enableWildernessGrowth?.(s);enableBountifulResources(s);return s;
};
const dry=k=>['grass','forest','hill'].includes(k);
const steps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const foothills=(s,x,y)=>{
 const h=groundHeight(s,x+.5,y+.5);
 return dry(terrain(s,x,y))&&[4,8,12].some(r=>steps.some(([dx,dy])=>{
  const u=Math.floor(x/4)*4+2+dx*r,v=Math.floor(y/4)*4+2+dy*r,k=terrain(s,u,v),top=groundHeight(s,u+.5,v+.5);
  return k!=='river'&&k!=='sand'&&k!=='ocean'&&(k==='peak'||top>=3.18)&&top-h>=.59;
 }));
};
let s=world(404);
const newNodes=[],nearOrigin=[];
for(let y=-192;y<-168;y++)for(let x=-192;x<-128;x++){
 const stock=resourceNodeAt(s,x,y);
 if(!baseNode(s,x,y)&&stock?.deposit==='stone'){
  assert.equal(stock.kind,'stone');
  assert(foothills(s,x,y),'new rock must actually be below an elevated mountain');
  assert(!wetPlacementTile(s,x,y));
  newNodes.push({x,y,stock});
 }
}
for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){
 const stock=resourceNodeAt(s,x,y);
 if(stock?.kind==='stone')nearOrigin.push(cellKey(x,y));
}
assert(newNodes.length>=12,'multiple finite deposits in a lower mountain region');
for(const key of ['4,3','4,4','3,4','-5,-3'])assert(nearOrigin.includes(key),'legacy starter resource locations untouched');
const {x,y,stock}=newNodes[0],tile=cellKey(x,y),original=resourceNodeAt(s,x,y);
assert(!Object.hasOwn(s.nodes,tile),'unworked nodes are procedural, not save entries');
assert.deepEqual(resourceNodeAt(world(404),x,y),original);
assert.notDeepEqual(newNodes.map(q=>resourceNodeAt(world(401),q.x,q.y)?.kind),newNodes.map(()=> 'stone'),'no fixed layout across seeds');
const beside=steps.map(([dx,dy])=>({x:x+dx+.5,y:y+dy+.5})).find(p=>
 dry(terrain(s,Math.floor(p.x),Math.floor(p.y)))&&!wetPlacementTile(s,p.x,p.y)&&
 gradeAllows(s,p.x,p.y,x+.5,y+.5)&&Math.hypot(p.x-(stock.x??x+.5),p.y-(stock.y??y+.5))<=1.7);
assert(beside,'a miner can approach the stone from a nearby dry ledge');
const p=s.players[2];Object.assign(p,beside);p.pack={};
const gather=()=>applyRealm(s,2,{action:'gather',target:tile,mode:'stone'});
assert(gather().ok,'gather action collects real stone');
assert.equal(p.pack.stone,1);assert.equal(resourceNodeAt(s,x,y)?.amount,stock.amount-1);
s=JSON.parse(JSON.stringify(s));
assert.equal(resourceNodeAt(s,x,y)?.amount,stock.amount-1);
for(let i=1;i<stock.amount;i++)assert(gather().ok);
assert.equal(s.players[2].pack.stone,stock.amount);
assert(!gather().ok&&resourceAt(s,x,y)==='clear');
s=JSON.parse(JSON.stringify(s));s.time+=10000;
assert.equal(resourceNodeAt(s,x,y),null,'mined rock does not regrow or reroll after reload');
const controls=()=>{
 const z=world(404);
 assert.equal(nodeAt(z,x,y),'stone');return z;
};
let z=controls();z.voxelWater={[tile]:7};assert.equal(resourceNodeAt(z,x,y,{raw:true})?.kind,'stone','runoff does not erase a solid deposit');
z=controls();z.roads[tile]='stone';assert.equal(resourceNodeAt(z,x,y,{raw:true}),null);
z=controls();z.buildings.protect={type:'house',id:'protect',x:x+.5,y:y+.5,radius:1,hp:100};assert.equal(resourceNodeAt(z,x,y,{raw:true}),null);
z=controls();z.construction={protect:{x:x+.5,y:y+.5,radius:1}};assert.equal(resourceNodeAt(z,x,y,{raw:true}),null);
z=controls();z.nodes[tile]={kind:'clear',ready:0};assert.equal(resourceNodeAt(z,x,y,{raw:true}),null);
console.log('PASS: many seed-stable, reachable, dry foothill deposits; mining yields real finite stone, reload preserves depletion, and roads, buildings, and construction have priority.');
