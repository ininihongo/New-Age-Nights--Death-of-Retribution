import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('construction-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'102',ASHEN_PORT:String(port)},stdio:'inherit'});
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
 const {BUILD}=await import(pathToFileURL(resolve(hostRoot,'public/realms/rules.mjs')));
 let at;
 edit(s=>{
  Object.assign(s,{buildings:{},claims:{},construction:{},roads:{},roadLines:{},roadTypes:{},walls:{},roadJobs:{},voxelWater:{},people:{},foes:{},drops:{},waterPacking:80});
  for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])s.director[k]=1e6;
  assert(setRealmOptions(s,{foundationTilt:.6,visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0}).ok);
  const p=s.players[2],start={x:Math.floor(p.x),y:Math.floor(p.y)};
  const flag={id:'town',type:'flag',flag:'town',owner:2,...start,x:start.x+.5,y:start.y+.5,hp:100,radius:.8,stock:{},qualities:{},queue:[],nextVisitor:1e6};
  s.buildings[flag.id]=flag;
  const [cx,cy]=chunkAt(flag.x,flag.y);
  for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)s.claims[cellKey(x,y)]=flag.id;
  for(let y=start.y-19;y<=start.y+19;y++)for(let x=start.x-19;x<=start.x+19;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
  for(let y=start.y-11;!at&&y<=start.y+11;y++)for(let x=start.x-11;x<=start.x+11;x++){
   if(inspectStructurePlacement(s,{...p,x,y},'tent',x+.5,y+.5).ok){at={x:x+.5,y:y+.5};break;}
  }
  assert(at,'clear build lot near spawn');
  Object.assign(p,at,{inside:null,goal:null,pack:{...BUILD.tent[1]}});
  Object.assign(s.players[g.role],{x:at.x+2,y:at.y,inside:null,goal:null,pack:{}});
 });
 const placed=ok(await host({action:'build',type:'tent',...at}));
 const [id]=Object.keys(placed.world.construction);assert(id);

 edit(s=>{
  s.buildings.hut={id:'hut',type:'builder',flag:'town',owner:2,hp:100,x:at.x+16,y:at.y+3,radius:1,stock:{},queue:[],qualities:{}};
  const n={id:'builder',x:at.x+12,y:at.y+1,name:'Sable',hp:100,flag:'town',job:'hut',settled:true,pack:{},quality:{},food:100,water:100,buffs:{},mode:'resident'};
  s.people[n.id]=n;
  const j=s.construction[id];j.worker=n.id;n.workApproachId=id;n.workApproachAt=1e6;n.workApproach={x:j.x,y:j.y};
  j.haul={courier:n.id,bag:{...j.required}};
  j.work=j.labor-.14;
 });
 const before=await guest({action:'status'});assert(before.ok&&before.world?.construction[id]);
 ok(await host({action:'deliverConstruction',id}));
 let complete=false;
 for(let i=0;i<20;i++){
  const state=await host({action:'status'});assert(state.ok,state.error);
  if(!state.world.construction[id]){complete=true;break;}
  await sleep(130);
 }
 assert(complete,'the hero finishes with builder en route');
 const delta=await guest({action:'status',revision:before.revision});
 assert(delta.ok);
 assert(delta.patch?.maps.construction?.del.includes(id),'guest receives completion through normal delta');
 const world=read().world,hand=world.people.builder;
 assert(Object.values(world.buildings).some(b=>b.type==='tent'));
 assert(!world.construction[id]&&hand.workApproachId!==id);
 assert(Math.hypot(hand.x-at.x,hand.y-at.y)>5,'builder did not teleport');
 assert.deepEqual(Object.values(world.drops).find(x=>x.ownerRole===2).pack,BUILD.tent[1]);
 console.log('PASS hosted builder already carrying the order: player supplies and finishes, cargo is recovered physically, and the guest sees completion.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
