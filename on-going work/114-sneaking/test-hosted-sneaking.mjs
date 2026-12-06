import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const {groundHeight,setRealmOptions}=await import(pathToFileURL(resolve(hostRoot,'public/realms/world.mjs')));
const temp=mkdtempSync(resolve('sneak-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'115',ASHEN_PORT:String(port)},stdio:'inherit'});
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
 const own=await seat(),aSeat=await seat(),bSeat=await seat();
 const start=await call({action:'create',appearance},own);assert(start.ok,start.error);
 const host=a=>call({...a,key:start.key},own);
 const first=ok(await host({action:'partyInvite',kind:'player'})).result;
 const room=first.room,other=ok(await host({action:'partyInvite',kind:'player'})).result;
 const A=a=>call({...a,room},aSeat),B=a=>call({...a,room},bSeat);
 const joinA=await A({action:'partyJoin',token:first.token,name:'Facing'});assert(joinA.ok,joinA.error);
 const joinB=await B({action:'partyJoin',token:other.token,name:'Looking away'});assert(joinB.ok,joinB.error);
 const ra=joinA.role,rb=joinB.role;
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const write=q=>db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const q=read(),s=q.world;
 Object.assign(s,{buildings:{},claims:{},people:{},foes:{},outdoorFurniture:{},construction:{},roadJobs:{},roads:{},roadTypes:{},roadLines:{},roadLinks:{},nodes:{},walls:{},tileEarth:{},ringCheckAt:1e8});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextRegionalSurvey'])s.director[k]=1e8;
 setRealmOptions(s,{hazards:0,hunger:0,thirst:0,visitorRate:0,weatherIntensity:0,worldEvents:0,voxelDynamics:0,playerSpeed:.8});
 s.time=50;s.calendar={version:1,anchor:50,calendarAt:50,pace:5};
 for(let y=-8;y<=8;y++)for(let x=-9;x<=9;x++){
  const k=x+','+y;s.nodes[k]={kind:'clear'};s.tileEarth[k]=10*(.4-groundHeight(s,x+.5,y+.5));
 }
 for(const [id,x] of [[2,.5],[ra,-3.5],[rb,4.5]])Object.assign(s.players[id],{x,y:.5,aimX:1,aimY:0,hp:100,inside:null,goal:null,stats:{agility:1,perception:1},pack:{}});
 s.people.ambush={id:'ambush',name:'Town scout',x:1,y:.5,hp:100,aimX:1,aimY:0,sneakUntil:1e4,pack:{},settled:false,mode:'visitor',food:100,water:100};
 s.mapRevision++;write(q);
 const before=await B({action:'status',aim:[1,0]});assert(before.world.players[2]);
 ok(await host({action:'sneak',enabled:true,nonce:'sneak-on'}));
 assert(read().world.players[2].sneaking);
 const hidden=await B({action:'status',revision:before.revision,aim:[1,0]});
 assert(hidden.active.includes(2),'still present in connected players');
 assert(hidden.patch?.peers?.del.includes('2')||hidden.world&&!hidden.world.players[2],'losing perception removes the position from this peer delta');
 const visible=await A({action:'status',aim:[1,0]});
 assert(visible.world.players[2]?.sneaking,'different observer still sees exactly the same hero crouching');
 assert(visible.world.people.ambush?.sneaking,'one observer sees a crouching town NPC');
 const otherView=await B({action:'status',aim:[1,0]});assert(!otherView.world.people.ambush);
 assert(!Object.hasOwn(visible.world.players[2],'sneakStep'),'step position stays authoritative');
 const mut=read(),b=mut.world.players[rb];Object.assign(b,{x:2.3,y:.5,aimX:1,aimY:0});write(mut);
 const silent=await B({action:'status',aim:[1,0]});assert(!silent.world.players[2]);
 const motion={id:'crouch-step-test',active:true,path:[[1,0,110,'sneak']]};
 const walked=await host({action:'status',motion});
 assert.equal(walked.ack,motion.id);assert(walked.world.players[2].x>.5&&walked.world.players[2].sneakStep);
 const audible=await B({action:'status',aim:[1,0]});assert(audible.world.players[2],'the listener behind the movement hears actual displacement');
 const expired=read();if(expired.world.players[2].sneakStep)expired.world.players[2].sneakStep.until=0;write(expired);
 const backHidden=await B({action:'status',aim:[1,0]});assert(!backHidden.world.players[2]);
 const turned=await B({action:'status',aim:[-1,0]});assert(turned.world.players[2],'turning into the line of sight detects the stationary hero');
 ok(await host({action:'sneak',enabled:false}));
 const stood=await B({action:'status',aim:[1,0]});assert(stood.world.players[2]&&!stood.world.players[2].sneaking);
 console.log('PASS three authenticated seats: individual crouch sight, hidden peer removal from deltas, town NPC concealment, hearing behind the viewer, expiry, and standing reveal.');

}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
