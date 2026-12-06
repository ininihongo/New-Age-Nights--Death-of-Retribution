import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const {groundHeight,setRealmOptions}=await import(pathToFileURL(resolve(hostRoot,'public/realms/world.mjs')));
const {reveal,explored}=await import(pathToFileURL(resolve(hostRoot,'public/realms/sim.mjs')));
const lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),temp=mkdtempSync(resolve(tmpdir(),'party-ping-host-'));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'116',ASHEN_PORT:String(port)},stdio:'inherit'});
let db,i=0;
async function call(body,cookie){
 return (await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v.result));return v;};
const deny=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false,JSON.stringify(v.result));return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<70;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(95);}
 const own=await seat(),aSeat=await seat(),bSeat=await seat();
 const start=await call({action:'create',appearance},own);assert(start.ok,start.error);
 const host=a=>call({...a,nonce:a.nonce??'host-'+(++i),key:start.key},own);
 const first=ok(await host({action:'partyInvite',kind:'player'})).result;
 const room=first.room,other=ok(await host({action:'partyInvite',kind:'player'})).result;
 const A=a=>call({...a,nonce:a.nonce??'seat-a-'+(++i),room},aSeat),B=a=>call({...a,nonce:a.nonce??'seat-b-'+(++i),room},bSeat);
 const joinA=await A({action:'partyJoin',token:first.token,name:'Ally'});assert(joinA.ok,joinA.error);
 const joinB=await B({action:'partyJoin',token:other.token,name:'Other party'});assert(joinB.ok,joinB.error);
 const ra=joinA.role,rb=joinB.role;
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const readRow=()=>db.prepare('SELECT revision,state FROM rooms WHERE id=?').get(room);
 const read=()=>unwrapLocalState(readRow().state);
 const write=q=>db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const q=read(),s=q.world;
 Object.assign(s,{buildings:{},claims:{},people:{},foes:{},outdoorFurniture:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLines:{},roadLinks:{},nodes:{},walls:{},tileEarth:{},ringCheckAt:1e8});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextRegionalSurvey'])s.director[k]=1e8;
 setRealmOptions(s,{hazards:0,hunger:0,thirst:0,visitorRate:0,weatherIntensity:0,worldEvents:0,voxelDynamics:0});
 for(let y=-8;y<=8;y++)for(let x=-9;x<=9;x++){
  const k=x+','+y;s.nodes[k]={kind:'clear'};s.tileEarth[k]=10*(.4-groundHeight(s,x+.5,y+.5));
 }
 for(const [id,x] of [[2,.7],[ra,1.35],[rb,1.9]]){
  Object.assign(s.players[id],{x,y:.5,hp:100,inside:null,goal:null});reveal(s,s.players[id]);
 }
 write(q);
 assert(explored(s.players[2],2.5,2.5)&&explored(s.players[ra],2.5,2.5)&&explored(s.players[rb],2.5,2.5));
 // A realm invite is not an actual in-world party or automatic access.
 const personal=ok(await B({action:'partyPing',x:2.5,y:2.5,nonce:'personal'}));
 assert.equal(personal.pings.length,1);
 assert.equal((await host({action:'status'})).pings.length,0);
 ok(await host({action:'socialOffer',kind:'party',target:ra}));
 const offer=(await A({action:'status'})).socialView.incoming.find(o=>o.kind==='party');
 ok(await A({action:'socialReply',id:offer.id,accept:true}));
 const before=readRow(),sent=ok(await A({action:'partyPing',x:2.11,y:2.15,revision:before.revision,nonce:'test-party-ping'}));
 assert.equal(readRow().revision,before.revision,'no new save revision when a ping is sent');
 assert.equal(readRow().state,before.state,'no ping, clock advancement, or nonce in the save');
 assert.equal(sent.pings.length,1);
 assert.equal(sent.pings[0].x,2.5);assert.equal(sent.pings[0].y,2.5);assert(sent.pings[0].left>9900);
 const same=ok(await A({action:'partyPing',x:3.1,y:2.1,nonce:'test-party-ping'}));
 assert.equal(same.pings.length,1);assert.equal(same.pings[0].id,sent.pings[0].id);
 deny(await A({action:'partyPing',x:3.1,y:2.1}));
 deny(await A({action:'partyPing',x:1e9,y:0}));
 deny(await A({action:'partyPing',x:10_000,y:10_000}));
 const hostMark=await host({action:'status',revision:sent.revision});
 assert.equal(hostMark.pings[0].id,sent.pings[0].id);
 assert(!Object.hasOwn(hostMark.pings[0],'actor')&&!Object.hasOwn(hostMark.pings[0],'audience'));
 assert.deepEqual((await B({action:'status'})).pings.map(p=>p.id),personal.pings.map(p=>p.id));
 // Faction membership does not grant access to a party's markers.
 ok(await host({action:'socialOffer',kind:'faction',target:rb}));
 const faction=(await B({action:'status'})).socialView.incoming.find(o=>o.kind==='faction');
 ok(await B({action:'socialReply',id:faction.id,accept:true}));
 assert.equal((await B({action:'status'})).pings.some(p=>p.id===sent.pings[0].id),false);
 // A charted recipient can receive it, but moving into uncharted fog cannot leak it.
 const altered=read(),chartedVision=altered.world.players[2].vision;altered.world.players[2].vision={};altered.world.players[2].x=110.5;write(altered);
 const fogOnly=await host({action:'status'});
 assert(!explored(read().world.players[2],2.5,2.5));assert(!fogOnly.pings.length);
 const charted=read();Object.assign(charted.world.players[2],{x:.7,y:.5,vision:chartedVision});write(charted);
 const returned=await host({action:'status'});
 assert.equal(returned.pings[0]?.id,sent.pings[0].id);
 ok(await host({action:'socialKick',kind:'party',target:ra}));
 assert.equal((await host({action:'status'})).pings.length,0,'party kick revokes receiver view immediately');
 assert.equal((await A({action:'status'})).pings[0].id,sent.pings[0].id,'sender retains their own marker');
 await sleep(10_020);
 assert.equal((await A({action:'status'})).pings.length,0,'actual wall-clock expiry');
 assert.equal((await B({action:'status'})).pings.length,0);
 console.log('PASS: native hosted party ping / 3 authenticated seats, faction exclusion, revision delta, kick, dedupe, real-time expiry.');
}finally{
 db?.close();const exit=proc.exitCode===null?new Promise(r=>proc.once('exit',r)):null;
 proc.kill();await exit;rmSync(temp,{force:true,recursive:true});
}
