import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('fixture-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'111',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
async function call(body,cookie){
 return (await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v.result));return v;};
const deny=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false);return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<70;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(95);}
 const own=await seat(),friend=await seat();
 const start=await call({action:'create',appearance},own);assert(start.ok,start.error);
 const host=a=>call({...a,key:start.key},own);
 const {room,token}=ok(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},friend);
 const g=await guest({action:'partyJoin',token,name:'Mira',appearance});assert(g.ok,g.error);
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const q=read(),s=q.world;
 Object.assign(s,{buildings:{},claims:{},people:{},foes:{},outdoorFurniture:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLinks:{},nodes:{},walls:{},ringCheckAt:1e8});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])s.director[k]=1e6;
 const p=s.players[2],peer=s.players[g.role],x=p.x,y=p.y;
 Object.assign(p,{pack:{wood:11},inside:null,goal:null});
 Object.assign(peer,{x:x+.65,y,pack:{wood:2},inside:null,goal:null});
 s.outdoorFurniture.chest={id:'chest',item:'furn_chest',kind:'chest',ownerRole:2,x:x+.2,y,angle:0,flag:null};
 s.outdoorFurniture.brazier={id:'brazier',item:'furn_brazier',kind:'brazier',ownerRole:2,x:x+.25,y:y+.65,angle:0,flag:null};
 db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const use=(id,mode,extra={})=>({action:'furnitureUse',id,mode,...extra});
 const before=await guest({action:'status'});assert(before.ok,before.error);
 const stored=ok(await host(use('chest','deposit',{item:'wood',qty:8,nonce:'store-use-1'})));
 assert.equal(stored.world.outdoorFurniture.chest.state.stock.wood,8);
 ok(await host(use('chest','deposit',{item:'wood',qty:8,nonce:'store-use-1'})));
 assert.equal(read().world.outdoorFurniture.chest.state.stock.wood,8,'duplicate request did not deposit twice');
 deny(await guest(use('chest','withdraw',{item:'wood',qty:8})));
 const view=await guest({action:'status'});assert(view.ok,view.error);
 assert.notEqual(view.world.outdoorFurniture.chest.state?.stock?.wood,8);
 ok(await host(use('brazier','fuel',{nonce:'fire-use-1'})));
 const after=await guest({action:'status',revision:before.revision});assert(after.ok,after.error);
 assert(!JSON.stringify(after.patch??after.world).includes('"wood":8'),'private contents do not appear in peer delta');
 const world=await guest({action:'status'});assert(world.world.outdoorFurniture.brazier.state.litUntil>world.world.time);
 assert(!world.world.outdoorFurniture.chest.state?.stock);
 ok(await host(use('chest','withdraw',{item:'wood',qty:8})));
 const w=read().world;assert.equal(w.players[2].pack.wood,10);assert.equal(w.players[g.role].pack.wood,2);
 assert(!w.outdoorFurniture.chest.state.stock.wood);
 console.log('PASS hosted fixture access: owner storage, duplicate packet idempotence, unauthorized guest theft denied, private contents hidden from full and delta world frames, public fire state visible.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
