import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('teardown-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'110',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
async function call(body,cookie){
 return (await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v.result));return v;};
const denied=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false);return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<70;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(90);}

 const own=await seat(),friend=await seat();
 const start=await call({action:'create',appearance},own);assert(start.ok,start.error);
 const host=a=>call({...a,key:start.key},own);
 const {room,token}=ok(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},friend);
 const g=await guest({action:'partyJoin',token,name:'Alder',appearance});assert(g.ok,g.error);
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const edit=fn=>{const q=read();fn(q.world);db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);};
 const {inspectStructurePlacement}=await import(pathToFileURL(resolve(hostRoot,'public/realms/sim.mjs')));
 const {cellKey,chunkAt,setRealmOptions}=await import(pathToFileURL(resolve(hostRoot,'public/realms/world.mjs')));

 const {inRoom}=await import(pathToFileURL(resolve(hostRoot,'public/realms/sim.mjs')));
 const {roadAt,wetPlacementTile}=await import(pathToFileURL(resolve(hostRoot,'public/realms/world.mjs')));
 let at,tile;
 edit(s=>{
  Object.assign(s,{buildings:{},claims:{},construction:{},roads:{},roadLines:{},roadTypes:{},walls:{},roadJobs:{},voxelWater:{},people:{},foes:{},drops:{},waterPacking:80});
  for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])s.director[k]=1e6;
  assert(setRealmOptions(s,{foundationTilt:.6,visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0,hunger:0,thirst:0,workSpeed:4}).ok);
  const p=s.players[2],start={x:Math.floor(p.x),y:Math.floor(p.y)};
  const flag={id:'town',type:'flag',flag:'town',owner:2,x:start.x+5.5,y:start.y+.5,hp:100,radius:.8,stock:{},qualities:{},queue:[],nextVisitor:1e6};
  s.buildings[flag.id]=flag;
  const [cx,cy]=chunkAt(flag.x,flag.y);
  for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)s.claims[cellKey(x,y)]=flag.id;
  for(let y=start.y-19;y<=start.y+19;y++)for(let x=start.x-19;x<=start.x+19;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
  for(let y=start.y-11;!at&&y<=start.y+11;y++)for(let x=start.x-11;x<=start.x+11;x++){
   if(inspectStructurePlacement(s,{...p,x,y},'tent',x+.5,y+.5,0).ok&&!wetPlacementTile(s,x+2,y)&&!roadAt(s,x+2,y)){at={x:x+.5,y:y+.5};tile={x:x+2,y};break;}
  }
  assert(at,'clear lot near spawn');
  s.buildings.old={id:'old',flag:'town',owner:2,type:'tent',...at,hp:100,radius:.95,facing:0,angle:0,stock:{food:1},builtCost:{wood:4,fiber:4}};
  s.roads[cellKey(tile.x,tile.y)]='dirt';s.roadTypes[cellKey(tile.x,tile.y)]='town';
  Object.assign(p,{x:at.x+1.5,y:at.y,inside:null,goal:null,pack:{}});
  Object.assign(s.players[g.role],{x:at.x+2.8,y:at.y,inside:null,goal:null,pack:{}});
  assert(!inRoom(s.buildings.old,p.x,p.y));
 });
 const house={kind:'building',id:'old'},road={kind:'road',...tile};
 async function command(action,target,who=host,nonce){return who({action,...target,...(nonce?{nonce}:{})});}
 denied(await command('scheduleTeardown',house,guest));
 ok(await command('scheduleTeardown',house));
 ok(await command('scheduleTeardown',road));
 const before=await guest({action:'status'});assert(before.ok);
 assert.equal(Object.keys(before.world.teardowns).length,2);
 denied(await command('workTeardown',road,guest));
 const first=ok(await command('workTeardown',house,host,'patch-110-test-1'));
 ok(await command('workTeardown',house,host,'patch-110-test-1'));
 assert.equal(read().world.teardowns['building:old'].done,1);
 await sleep(480);
 for(let i=0;i<6&&read().world.buildings.old.hp>0;i++){
  const r=await command('workTeardown',house,host,'patch-110-b-'+i);
  if(!r.result?.ok)assert.match(r.result?.message??'',/Wait a moment/);
  await sleep(470);
 }
 assert.equal(read().world.buildings.old.hp,0);
 assert.deepEqual(read().world.players[2].pack,{wood:2,fiber:2});
 for(let i=0;i<6&&read().world.roads[cellKey(tile.x,tile.y)];i++){
  const r=await command('workTeardown',road,host,'patch-110-r-'+i);
  if(!r.result?.ok)assert.match(r.result?.message??'',/Wait a moment/);
  await sleep(470);
 }
 const after=await guest({action:'status',revision:before.revision});
 assert(after.ok);
 if(after.patch){
  assert(after.patch.maps.teardowns.del.includes('building:old'));
  assert(after.patch.maps.teardowns.del.includes('road:'+cellKey(tile.x,tile.y)));
  assert(after.patch.maps.roads.del.includes(cellKey(tile.x,tile.y)));
 }else assert.equal(Object.keys(after.world.teardowns).length,0);
 const final=read().world;
 assert.equal(roadAt(final,tile.x,tile.y),null);assert.deepEqual(final.players[2].pack,{wood:2,fiber:2});
 assert(Object.values(final.drops).some(d=>d.pack.food===1));
 console.log('PASS real host: guest view and permission checks, duplicate receipt, building stock and salvage, road yields none, removal delta.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
