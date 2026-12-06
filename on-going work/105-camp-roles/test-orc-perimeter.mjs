import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]??'realms'),load=f=>import(pathToFileURL(resolve(root,f+'.mjs')));
const {createRealm,enableDirector,enableHostileFrontier,enableRetribution,enableGoblinBands,advanceRealm,buildingsOf}=await load('sim');
const {cellKey,chunkAt,terrain,wetPlacementTile,waterAt,resourceNodeAt,setRealmOptions,distance,hash,enableWildernessGrowth,enableFloatObjects,enableBountifulResources}=await load('world');
function arena(goblins=8,seed=404,extraOrcs=3){
 const s=createRealm(seed,5),d=enableDirector(s,{combat:true});s.localDialogue=true;enableHostileFrontier(s);enableRetribution(s);enableGoblinBands(s);
 s.biomeEcology=1;enableWildernessGrowth?.(s);enableFloatObjects?.(s);enableBountifulResources?.(s);
 d.nextWildSurvey=d.nextPioneers=d.nextCampSeed=d.nextEvent=d.nextStrategy=1e6;
 for(const p of Object.values(s.players)){p.offline=true;p.x=-1020;p.y=1020;}
 assert(setRealmOptions(s,{hunger:0,thirst:0,worldEvents:0,hazards:0,weatherIntensity:0,foundationTilt:.6,workSpeed:.4,constructionCost:.5}).ok);
 const src={x:8.5,y:5.5},band=s.hostileBands={roving:{id:'roving',kind:'orc',x:src.x,y:src.y,members:[],turn:0,moveAt:1e6}};
 function unit(id,dx,dy,kind,extra={}){
  const p={x:src.x+dx,y:src.y+dy};
  return s.foes[id]={id,...p,x0:p.x,y0:p.y,maxHp:kind==='Orc'?64:33,hp:kind==='Orc'?64:33,food:100,water:100,stamina:100,mana:100,nextHit:0,guardUntil:0,
   buffs:{},pack:{},quality:{},stats:{},weapon:kind==='Orc'?'greatclub':'axe',tier:1,creature:kind+' warrior',
   warKind:kind,bandId:'roving',packSite:'original-den:'+kind,...extra};
 }
 const chief=unit('chief',0,0,'Orc',{chieftain:true,advisor:true,bandJob:'chieftain',militia:true});
 unit('escort',.8,1.4,'Orc',{bandJob:'warrior'});unit('scout',-.5,.8,'Orc',{bandJob:'scout',tier:2,weapon:'bow'});unit('hex',.4,-1.15,'Orc',{bandJob:'warrior',tier:3,weapon:'spellstaff'});
 for(let i=0;i<extraOrcs;i++)unit('guard'+i,-1.5+i*.75,-.8,'Orc',{bandJob:'warrior'});
 for(let i=0;i<goblins;i++)unit('g'+i,((i%4)-1.5)*.66,1.6+Math.floor(i/4)*.65,'Goblin',{bandJob:'forager'});
 band.roving.members=Object.keys(s.foes);
 for(let y=-10;y<32;y++)for(let x=-10;x<47;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
 for(const [x,y] of [[7,7],[8,9],[7,9],[11,5],[15,5]]) s.nodes[cellKey(x,y)]={kind:'bush',cap:24,amount:24,fiberReserve:5};
 s.nodes['8,8']={kind:'spring',ready:0};
 return {s,d,src,chief,band:band.roving};
}
let {s,d}=arena();
for(let i=0;i<80&&!Object.values(d.towns).some(t=>t.expeditionBand);i++)advanceRealm(s,.2,[]);
let camp=Object.values(d.towns).find(t=>t.expeditionBand);
assert(camp&&!camp.flag);
const u=Math.floor(camp.x),v=Math.floor(camp.y);
for(let y=v-29;y<=v+29;y++)for(let x=u-29;x<=u+29;x++){
 if(s.nodes[cellKey(x,y)]?.kind!=='spring')s.nodes[cellKey(x,y)]={kind:'clear'};
}
for(const [dx,dy] of [[0,0],[0,2],[1,1],[-2,-1],[2,1],[-1,2],[2,-1],[-1,-2],[1,-2],[-2,1],[0,-2],[-2,0]]){
 s.nodes[cellKey(u+dx,v+dy)]={kind:'tree',cap:20,amount:20,offsetU:.5,offsetV:.5};
}
const step=()=>advanceRealm(s,.2,[]);
for(let i=0;i<470&&!camp.campWatch;i++)step();
assert(camp.campWatch?.phase==='founding'&&!camp.flag,'camp watch starts before the flag');
const melee=['escort','guard0','guard1','guard2'].sort(),posted=['chief','hex','scout'].sort();
assert.deepEqual(camp.campWatch.pairs.flatMap(p=>p.ids).sort(),melee);
assert.deepEqual(camp.campWatch.posts.slice().sort(),posted);
const original=new Map([...melee,...posted].map(id=>[id,{x:s.foes[id].x,y:s.foes[id].y}]));
const motion=new Map([...melee,...posted].map(id=>[id,0]));
const startLeg=camp.campWatch.pairs.map(p=>p.leg);
for(let i=0;i<120;i++){
 assert(!camp.flag,'guard movement starts before even the first flag');
 const stepBefore=new Map([...melee,...posted].map(id=>[id,{x:s.foes[id].x,y:s.foes[id].y}]));
 step();
 for(const [id,prev] of stepBefore){
  const stride=distance(prev,s.foes[id]);
  assert(stride<.8,'guard walks continuously; no spawn snap or teleport');
  motion.set(id,motion.get(id)+stride);
 }
}
assert(melee.every(id=>motion.get(id)>5&&distance(s.foes[id],original.get(id))>2),'both partners from each melee pair patrol');
assert(camp.campWatch.pairs.some((p,i)=>p.leg!==startLeg[i]),'a patrol advances before a flag is placed');
assert(posted.every(id=>distance(s.foes[id],original.get(id))>3),'ranged and caster guards walk to outlying positions');
for(let i=0;i<posted.length;i++)for(let j=0;j<i;j++)
 assert(distance(s.foes[posted[i]],s.foes[posted[j]])>2.5,'posted guards are distributed across distinct posts');

const saved=camp.id;
s=JSON.parse(JSON.stringify(s));camp=s.director.towns[saved];d=s.director;
// Also exercise inherited camp members that have no old travelling band.
// The old spawn tether must not interfere with guard position.
for(const id of [...melee,...posted])delete s.foes[id].bandId;
camp.campWatch.signature='legacy-watch';
const postPositions=new Map(posted.map(id=>[id,{x:s.foes[id].x,y:s.foes[id].y}]));
for(let i=0;i<35;i++)step();
assert.deepEqual(camp.campWatch.pairs.flatMap(p=>p.ids).sort(),melee);
assert(posted.every(id=>distance(s.foes[id],postPositions.get(id))<.65),'sentries hold their posts after reload without snapping to the spawn point');
const kill=s.foes[camp.campWatch.pairs[0].ids[0]];
kill.hp=0;kill.dead=true;
for(let i=0;i<6;i++)step();
assert(!camp.campWatch.pairs.some(p=>p.ids.includes(kill.id)));
assert.equal(camp.campWatch.pairs.length,1);
assert(camp.campWatch.posts.length===posted.length+1);
console.log('PASS: before the first flag, melee Orcs walk in pairs through multiple stops while ranged and spellcasters take separate guard posts; migration, no spawn tether and casualty reassignment.');
