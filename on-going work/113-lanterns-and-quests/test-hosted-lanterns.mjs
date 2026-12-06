import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('lights-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'114',ASHEN_PORT:String(port)},stdio:'inherit'});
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
 Object.assign(p,{pack:{wood:7,furn_handTorch:1,furn_lantern:1,charcoal:2},inside:null,goal:null});
 Object.assign(peer,{x:x+.65,y,pack:{wood:2},inside:null,goal:null});
 s.outdoorFurniture.torch={id:'torch',item:'furn_standingTorch',kind:'standingTorch',ownerRole:2,x:x+.25,y:y+.65,angle:0,flag:null};
 db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const equip=(mode,extra={})=>({action:'portableLight',item:'furn_handTorch',mode,...extra}),
       use=(mode,extra={})=>({action:'furnitureUse',id:'torch',mode,...extra});
 deny(await guest(equip('hand',{role:2,targetRole:2})));
 ok(await host(equip('hand',{nonce:'equip-hand-light'})));
 ok(await host(equip('hand',{nonce:'equip-hand-light'})));
 assert.equal(read().world.players[2].pack.wood,6,'same request cannot charge for fuel twice');
 let visible=(await guest({action:'status'})).world.players[2];
 assert.equal(visible.portableLight.kind,'handTorch');assert.equal(visible.portableLight.mode,'hand');
 assert(!Object.hasOwn(visible,'pack'),'other players see only the equipped light, not the owner pack');
 const first=visible.portableLight.litUntil;
 ok(await host(equip('belt')));
 visible=(await guest({action:'status'})).world.players[2];
 assert.equal(visible.portableLight.mode,'belt');assert.equal(visible.portableLight.litUntil,first);
 assert.equal(read().world.players[2].pack.wood,6);
 deny(await guest(use('lightFuel')));
 ok(await host(use('lightFuel')));
 let rival=await guest({action:'status'});
 assert(rival.world.outdoorFurniture.torch.state.litUntil>rival.world.time);
 deny(await guest(use('lightOut')));
 ok(await host(use('lightOut')));
 rival=await guest({action:'status'});
 assert(!rival.world.outdoorFurniture.torch.state?.litUntil);
 ok(await host(equip('stow')));
 visible=(await guest({action:'status'})).world.players[2];
 assert(!visible.portableLight);assert.equal(read().world.players[2].pack.wood,5);
 console.log('PASS real two-seat server: private inventory, host-validated owned portable light, duplicate-safe fuel, hand/belt state, authorized fixture controls and public station light.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
