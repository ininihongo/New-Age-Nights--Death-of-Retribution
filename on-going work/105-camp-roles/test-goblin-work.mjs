import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]??'realms'),load=f=>import(pathToFileURL(resolve(root,f+'.mjs')));
const {createRealm,enableDirector,enableHostileFrontier,enableRetribution,advanceRealm,buildingsOf}=await load('sim');
const {cellKey,chunkAt,terrain,wetPlacementTile,waterAt,resourceNodeAt,setRealmOptions,distance,hash,enableWildernessGrowth,enableFloatObjects,enableBountifulResources}=await load('world');
function arena(goblins=8,seed=404,extraOrcs=3){
 const s=createRealm(seed,5),d=enableDirector(s,{combat:true});s.localDialogue=true;enableHostileFrontier(s);enableRetribution(s);
 s.biomeEcology=1;enableWildernessGrowth?.(s);enableFloatObjects?.(s);enableBountifulResources?.(s);
 d.nextWildSurvey=d.nextPioneers=d.nextCampSeed=d.nextEvent=d.nextStrategy=1e6;
 for(const p of Object.values(s.players)){p.offline=true;p.x=-1020;p.y=1020;}
 assert(setRealmOptions(s,{hunger:0,thirst:0,worldEvents:0,hazards:0,weatherIntensity:0,foundationTilt:.6,workSpeed:4,constructionCost:.5}).ok);
 const src={x:8.5,y:5.5},band=s.hostileBands={roving:{id:'roving',kind:'orc',x:src.x,y:src.y,members:[],turn:0,moveAt:1e6}};
 function unit(id,dx,dy,kind,extra={}){
  const p={x:src.x+dx,y:src.y+dy};
  return s.foes[id]={id,...p,x0:p.x,y0:p.y,maxHp:kind==='Orc'?64:33,hp:kind==='Orc'?64:33,food:100,water:100,stamina:100,mana:100,nextHit:0,guardUntil:0,
   buffs:{},pack:{},quality:{},stats:{},weapon:kind==='Orc'?'greatclub':'axe',tier:1,creature:kind+' warrior',
   warKind:kind,bandId:'roving',packSite:'original-den:'+kind,...extra};
 }
 const chief=unit('chief',0,0,'Orc',{chieftain:true,advisor:true,bandJob:'chieftain',militia:true});
 unit('escort',.8,1.4,'Orc',{bandJob:'warrior'});unit('scout',-.5,.8,'Orc',{bandJob:'scout'});
 for(let i=0;i<extraOrcs;i++)unit('guard'+i,-1.5+i*.75,-.8,'Orc',{bandJob:'warrior'});
 for(let i=0;i<goblins;i++)unit('g'+i,((i%4)-1.5)*.66,1.6+Math.floor(i/4)*.65,'Goblin',{bandJob:'forager'});
 band.roving.members=Object.keys(s.foes);
 for(let y=-10;y<32;y++)for(let x=-10;x<47;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
 for(const [x,y] of [[7,7],[8,9],[7,9],[11,5],[15,5]]) s.nodes[cellKey(x,y)]={kind:'bush',cap:24,amount:24,fiberReserve:5};
 s.nodes['8,8']={kind:'spring',ready:0};
 return {s,d,src,chief,band:band.roving};
}
const steps=(s,total,until=()=>false)=>{
 for(let i=0;i<total&&!until();i++)advanceRealm(s,.4,[]);
};

const trip=()=>{
 const f=arena();
 advanceRealm(f.s,.2,[]);
 f.camp=Object.values(f.d.towns).find(t=>t.expeditionBand);
 assert(f.camp&&!f.camp.flag&&f.camp.faction.startsWith('orc:'));
 const {s,camp}=f;
 for(let y=Math.floor(camp.y)-29;y<=camp.y+29;y++)for(let x=Math.floor(camp.x)-29;x<=camp.x+29;x++){
  if(s.nodes[cellKey(x,y)]?.kind!=='spring')s.nodes[cellKey(x,y)]={kind:'clear'};
 }
 return f;
};
// Sparse first lot, full-sized trees well beyond the flag clearing ring.
// Use the real roaming-to-founding path, not direct calls to camp internals.
{
 let {s,camp}=trip();
 const u=Math.floor(camp.x),v=Math.floor(camp.y);
 s.nodes[cellKey(u,v)]={kind:'tree',cap:125,amount:125,offsetU:.72,offsetV:.24};
 const outer=new Set();
 for(const [dx,dy] of [[6,4],[3,7],[8,0],[-7,3],[0,-7],[6,-4],[-5,-4],[0,8],[10,3],[-4,7]]){
  if(wetPlacementTile(s,u+dx,v+dy))continue;
  const k=cellKey(u+dx,v+dy);outer.add(k);s.nodes[k]={kind:'tree',cap:24,amount:24,offsetU:.73,offsetV:.37};
 }
 assert(outer.size>=4);
 steps(s,185,()=>camp.stage==='founding');
 assert(camp.stage==='founding'&&!camp.flag);
 const ids=camp.roster.filter(id=>s.foes[id].warKind==='Goblin');
 const positions=new Map(ids.map(id=>[id,{x:s.foes[id].x,y:s.foes[id].y}]));
 const distinct=new Set(),working=new Set(),moving=new Set();
 let stocked=false;
 for(let i=0;i<205&&!camp.flag;i++){
  advanceRealm(s,.4,[]);
  const workers=ids.map(id=>s.foes[id]);
  for(const n of workers){
   if(n.laborTarget?.item==='wood'&&outer.has(n.laborTarget.key)){distinct.add(n.laborTarget.key);working.add(n.id);}
   if(distance(n,positions.get(n.id))>4)moving.add(n.id);
  }
  if((camp.basket.wood??0)>0)stocked=true;
  if(distinct.size>=3&&moving.size>=3&&stocked)break;
 }
 assert(!camp.flag,'actual gathering and movement begin before flag placement');
 assert(distinct.size>=3&&working.size>=3,'several Goblins reserve different remote groves');
 assert(moving.size>=3,'workers physically leave the founding cluster');
 assert(stocked,'some physically gathered logs make it back to the founding cache');
 const before=ids.map(id=>s.foes[id].laborTarget);
 s=JSON.parse(JSON.stringify(s));camp=s.director.towns[camp.id];
 assert.deepEqual(ids.map(id=>s.foes[id].laborTarget),before,'errands survive reload while the flag is unbuilt');
 steps(s,900,()=>!!camp.flag);
 assert(camp.flag,'remote gathering contributes without leaving a permanent blocked foundation');
 const flag=s.buildings[camp.flag];assert(flag?.hp&&flag.type==='flag');
}
console.log('PASS: real pre-flag Goblins leave the cluster for distinct exterior groves, haul logs back, save their assignments, and complete the flag.');
