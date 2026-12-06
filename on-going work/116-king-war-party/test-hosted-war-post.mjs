import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const app=resolve(process.argv[2]??'host'),load=p=>import(pathToFileURL(resolve(app,p)));
const {unwrapLocalState}=await load('worker/local-transfer.mjs');
const {groundHeight,setRealmOptions}=await load('public/realms/world.mjs');
const {roomBounds}=await load('public/realms/sim.mjs');
const temp=mkdtempSync(resolve(tmpdir(),'nan-war-post-')),socket=createServer(),pause=n=>new Promise(r=>setTimeout(r,n));
await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;
await new Promise(r=>socket.close(r));
const url='http://127.0.0.1:'+port;
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:app,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'117',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
const call=async(body,cookie)=>(await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const okay=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v));return v;};
const reject=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false,JSON.stringify(v.result));};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<75;i++){try{if((await fetch(url)).ok)break;}catch{}await pause(85);}
 const hc=await seat(),gc=await seat(),oc=await seat();
 const create=await call({action:'create',appearance},hc);assert(create.ok,create.error);assert.equal(create.world.warPlanning,1);
 const host=a=>call({...a,key:create.key},hc);
 const {room,token}=okay(await host({action:'partyInvite',kind:'player'})).result;
 const spectatorInvite=okay(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},gc),observer=a=>call({...a,room},oc);
 const A=await guest({action:'partyJoin',token,name:'A Captain',appearance}),
  B=await observer({action:'partyJoin',token:spectatorInvite.token,name:'Uninvolved',appearance});
 assert(A.ok&&B.ok,A.error??B.error);
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const write=g=>db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(g),room);
 const q=read(),s=q.world;
 Object.assign(s,{people:{},foes:{},buildings:{},nodes:{},walls:{},roads:{},roadLines:{},claims:{},tileEarth:{},drops:{},time:54,ringCheckAt:1e8});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextRegionalSurvey'])s.director[k]=1e8;
 s.director.towns={};
 s.calendar={version:1,anchor:54,calendarAt:54,pace:5};
 setRealmOptions(s,{worldEvents:0,visitorRate:0,weatherIntensity:0,hazards:0,hunger:0,thirst:0,voxelDynamics:0});
 for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){
  const key=x+','+y;s.nodes[key]={kind:'clear'};s.tileEarth[key]=10*(.45-groundHeight(s,x+.5,y+.5));
 }
 const lot=(id,type,flag,x,y,owner)=>({id,type,x,y,radius:type==='flag'?.67:1.27,hp:100,stock:{},qualities:{},queue:[],flag,owner,angle:0,
  door:{hp:45,open:true,locked:false}});
 s.buildings.home=lot('home','flag','home',-7,-4,2);
 s.buildings.guest=lot('guest','flag','guest',5,4,A.role);
 const office=s.buildings.post=lot('post','posthouse','home',-5,0,2),inside=office.x-roomBounds(office).w*.35;
 s.people.postman={id:'postman',name:'Courier Robin',job:'post',flag:'home',hp:100,settled:true,pack:{},quality:{},x:inside,y:office.y,inside:'post',mealUntil:1e8};
 for(const [r,x] of [[2,inside+.22],[A.role,inside-.19],[B.role,inside+.3]]){
  Object.assign(s.players[r],{x,y:office.y,inside:'post',houseHeight:0,hp:100,goal:null,nextRefresh:1e8});
 }
 s.mapRevision++;write(q);
 const unseen=await host({action:'status'});
 assert.equal(unseen.world.posthouse.offices[0]?.people.length,0);
 okay(await host({action:'warContact',target:A.role}));
 const known=await host({action:'status'}),contact=known.world.posthouse.offices[0].people[0];
 assert(contact?.id);assert.equal(known.world.posthouse.offices[0].people.length,1);
 const moved=read();
 Object.assign(moved.world.players[A.role],{x:4.7,y:3.6,inside:null});write(moved);
 const ink='Northern ford receipt, PRIVATE 117.';
 reject(await observer({action:'warPostSend',office:'post',kind:'direct',to:contact.id,text:'interference'}));
 const op={action:'warPostSend',office:'post',kind:'direct',to:contact.id,text:ink,nonce:'post-117-unique-seal'};
 const sent=okay(await host(op)),id=sent.result.id;
 assert.equal(sent.world.posthouse.ledger[0].state,'outbound');
 assert.equal(sent.world.posthouse.ledger[0].text,ink);
 assert(!Object.hasOwn(sent.world,'warPost'),'raw world save must not be projected to host');
 okay(await host(op));assert.equal(Object.keys(read().world.warPost.letters).length,1,'same HTTP nonce is idempotent');
 const old=await guest({action:'status'});
 assert(!old.world.posthouse.ledger.length&&!JSON.stringify(old).includes(ink),'nothing revealed before courier reaches the recipient');
 assert(!Object.hasOwn(old.world,'warPost'));
 let delivered=null;
 for(let i=0;i<65&&!delivered;i++){
  const realtime=read(),now=Date.now();realtime.at=now-2200;realtime.seen[2]=realtime.seen[A.role]=realtime.seen[B.role]=now;
  write(realtime);
  const g=await guest({action:'status'});
  assert(g.ok,g.error);
  delivered=g.world.posthouse.ledger.find(l=>l.id===id);
 }
 assert(delivered?.text===ink,'courier had to walk across actual authoritative terrain: '+JSON.stringify(read().world.people.postman));
 const other=await observer({action:'status'});
 assert(other.ok&&!other.world.posthouse.ledger.length);
 assert(!JSON.stringify(other).includes(ink)&&!Object.hasOwn(other.world,'warPost'),'the unrelated client receives neither plaintext nor raw ledger');
 assert(!Object.hasOwn(other.world.people.postman??{},'warCourier'),'courier assignment token is also private');
 assert(delivered.direction==='in');
 console.log('PASS native host: three authenticated seats, face-to-face discovery, forged send refused, HTTP retry idempotence, physical private delivery, and outsider projection.');
}finally{
 db?.close();const done=proc.exitCode===null?new Promise(r=>proc.once('exit',r)):null;
 proc.kill();await Promise.race([done,pause(1800)]);rmSync(temp,{force:true,recursive:true});
}
