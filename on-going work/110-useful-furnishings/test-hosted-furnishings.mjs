import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('furniture-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'111',ASHEN_PORT:String(port)},stdio:'inherit'});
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

 const M=await import(pathToFileURL(resolve(hostRoot,'public/realms/sim.mjs')));
 const W=await import(pathToFileURL(resolve(hostRoot,'public/realms/world.mjs')));
 let position;
 edit(s=>{
  Object.assign(s,{buildings:{},claims:{},construction:{},roads:{},roadLines:{},roadTypes:{},walls:{},roadJobs:{},voxelWater:{},people:{},foes:{},drops:{},waterPacking:80,outdoorFurniture:{}});
  for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])s.director[k]=1e6;
  assert(W.setRealmOptions(s,{foundationTilt:.6,visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0,hunger:0,thirst:0}).ok);
  const p=s.players[2],start={x:Math.floor(p.x),y:Math.floor(p.y)};
  for(let y=start.y-20;y<=start.y+20;y++)for(let x=start.x-20;x<=start.x+20;x++)s.nodes[W.cellKey(x,y)]={kind:'clear'};
  Object.assign(p,{inside:null,goal:null,pack:{furn_chest:1,furn_desk:1,wood:5}});
  for(let y=start.y-13;!position&&y<=start.y+13;y++)for(let x=start.x-13;!position&&x<=start.x+13;x++){
   Object.assign(p,{x:x+.5,y:y+.5});
   const chest={x:x+1.76,y:y+.5,angle:.17},desk={x:x-.76,y:y+.5,angle:.37};
   if(M.inspectFurniturePlacement(s,p,'furn_chest',chest.x,chest.y,chest.angle).ok&&M.inspectFurniturePlacement(s,p,'furn_desk',desk.x,desk.y,desk.angle).ok)position={chest,desk};
  }
  assert(position,'dry space for a chest and desk');
  Object.assign(s.players[g.role],{x:p.x+.25,y:p.y+.25,inside:null,goal:null,pack:{}});
 });
 for(const [kind,coord] of Object.entries(position))ok(await host({action:'furniturePlace',item:'furn_'+kind,...coord}));
 const world=read().world;
 const [chest,desk]=['chest','desk'].map(kind=>Object.values(world.outdoorFurniture).find(o=>o.kind===kind).id);
 const initial=await guest({action:'status'});assert(initial.ok);assert(initial.world.outdoorFurniture[chest]);
 ok(await host({action:'furnitureUse',id:chest,mode:'deposit',item:'wood',qty:4,nonce:'store-wood'}));
 ok(await host({action:'furnitureUse',id:chest,mode:'deposit',item:'wood',qty:4,nonce:'store-wood'}));
 ok(await host({action:'furnitureUse',id:desk,mode:'write',text:'private-world-note-847921!'}));
 assert.equal(read().world.outdoorFurniture[chest].state.stock.wood,4);
 const deniedUse=denied(await guest({action:'furnitureUse',id:chest,mode:'withdraw',item:'wood',qty:4}));
 assert(!JSON.stringify(deniedUse).includes('private-world-note-847921!'));
 const after=await guest({action:'status',revision:initial.revision});assert(after.ok);
 assert(!JSON.stringify(after.world??after.patch).includes('private-world-note-847921!'));
 assert(!JSON.stringify(after.world?.outdoorFurniture??after.patch?.maps.outdoorFurniture??{}).includes('stock'));
 const owner=await host({action:'status'});assert.equal(owner.world.outdoorFurniture[chest].state.stock.wood,4);
 denied(await host({action:'furniturePack',id:chest}));
 ok(await host({action:'furnitureUse',id:chest,mode:'withdraw',item:'wood',qty:4}));
 ok(await host({action:'furniturePack',id:chest}));
 const final=read().world;assert(!final.outdoorFurniture[chest]);assert.deepEqual(final.players[2].pack,{wood:5,furn_chest:1});
 console.log('PASS actual host: both seats receive placements, private storage/notes never leave authorized seat, a full fixture can’t pack, exact inventory plus deduplication and persistence.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
