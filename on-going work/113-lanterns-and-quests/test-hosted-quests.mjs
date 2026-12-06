import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('quest-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'114',ASHEN_PORT:String(port)},stdio:'inherit'});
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
 const gRole=g.role;
 const {reveal}=await import(pathToFileURL(resolve(hostRoot,'public/realms/sim.mjs')));
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const write=q=>db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const before=read(),s=before.world,p=s.players[2],peer=s.players[gRole];
 Object.assign(s,{foes:{},people:{},buildings:{},drops:{},roads:{},roadTypes:{},construction:{}});
 Object.assign(p,{x:17.7,y:6.5,inside:null,houseHeight:0,goal:null,rest:null});
 Object.assign(peer,{x:6.5,y:6.5,inside:null,houseHeight:0,goal:null,rest:null});
 peer.pack.wood=14;
 const citizen=(id,name,x)=>({id,name,x,y:6.5,hp:100,flag:'town',town:'wrentest',pack:{gold:18},settled:true,
  persona:{voice:'Good to see you.',quest:'supplies',trade:'wood'},food:100,water:100,buffs:{},quality:{}});
 const courier=citizen('messenger','Iris',7),retired=citizen('leader','Rowan',9),successor=citizen('successor','Mira',9.6);
 courier.messenger='wire';retired.leader=true;
 Object.assign(s.people,{messenger:courier,leader:retired,successor});
 s.buildings.town={id:'town',flag:'town',type:'flag',x:10.5,y:6.5,hp:100,radius:.7,stock:{},generated:true,queue:[]};
 s.director.towns={wrentest:{id:'wrentest',name:'Wrenstead',x:10.5,y:6.5,flag:'town',leader:'leader',generated:true,structures:[],roster:['leader','successor','messenger'],relation:0,count:3}};
 s.director.messengers={wire:{id:'wire',person:'messenger',town:'wrentest',title:'Timber for the west gate',text:'Bring back timber for repairs.',kind:'supplies',phase:'waiting'}};
 reveal(s,p,30);reveal(s,peer,30);write(before);

 ok(await guest({action:'dialogue',id:'messenger',choice:'accept',nonce:'guest-accept-messenger'}));
 let saved=read(),world=saved.world;
 assert.equal(world.director.messengers.wire.decision,'accepted');
 assert.equal(world.players[gRole].quests['quest:wire'].state,'active');
 assert.equal(world.players[2].quests['quest:wire'],undefined,'messenger must not put guest quest in host journal');
 const recent=(await guest({action:'status'})).world;
 assert(recent.director.reports.some(r=>r.kind==='reply'&&r.privateTo===gRole));
 const hostView=(await host({action:'status'})).world;
 assert(!hostView.players[gRole].quests,'the guest’s quest list is not projected to the host hero view');
 assert(!hostView.director.reports.some(r=>r.kind==='reply'&&r.privateTo===gRole));
 denied(await host({action:'npcQuest',id:'quest:wire',choice:'finish'}));
 denied(await guest({action:'npcQuest',id:'quest:wire',choice:'finish'}),'not near giver');

 // Simulate a save in which the giver died between accepting and returning.
 // Requests below reload the actual SQLite save from disk on every send.
 saved=read();world=saved.world;
 world.people.leader.hp=0;world.people.successor.leader=true;
 Object.assign(world.players[gRole],{x:9.2,y:6.5,goal:null,inside:null,houseHeight:0});
 write(saved);
 const finish={action:'npcQuest',id:'quest:wire',choice:'finish',nonce:'guest-collect-reward'};
 const got=ok(await guest(finish));assert.match(got.result.message,/Quest completed/);
 world=read().world;
 const guestXP=world.players[gRole].xp,guestWood=world.players[gRole].pack.wood;
 assert(guestXP>0);assert.equal(guestWood,9);assert.equal(world.players[2].xp,0);
 assert.equal(world.players[gRole].quests['quest:wire'].person,'successor');
 assert.equal(world.players[gRole].quests['quest:wire'].state,'complete');
 assert.equal(world.people.successor.pack.wood,5);
 // Identical nonce may return the original acknowledgement, but never repeats payment.
 ok(await guest(finish));
 denied(await guest({...finish,nonce:'second-reward-attempt'}));
 world=read().world;
 assert.equal(world.players[gRole].xp,guestXP);assert.equal(world.players[gRole].pack.wood,guestWood);
 assert.equal(world.people.successor.pack.wood,5);
 assert.equal(world.director.journal.filter(e=>e.type==='quest.completed'&&e.quest==='quest:wire').length,1);
 console.log('PASS native host actual host + authenticated guest: messenger accepted by the guest, private journal/reply, role and proximity checks, old dead giver handoff and successful guest turn-in, idempotent rewards after repeated requests.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
