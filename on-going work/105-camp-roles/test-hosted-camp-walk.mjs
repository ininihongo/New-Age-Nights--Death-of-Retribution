import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const load=p=>import(pathToFileURL(resolve(hostRoot,p)));
const {unwrapLocalState}=await load('worker/local-transfer.mjs');
const {setRealmOptions,distance}=await load('public/realms/world.mjs');
const temp=mkdtempSync(join(tmpdir(),'camp-travel-')),lease=createServer(),wait=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'106',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
const post=async(body,cookie)=>(await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v.result));return v;};

try{
 for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}await wait(70);}
 const hostCookie=await seat(),guestCookie=await seat();
 const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
 const starting=await post({action:'create',appearance},hostCookie);assert(starting.ok,starting.error);
 const host=a=>post({...a,key:starting.key},hostCookie);
 const {room,token}=ok(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>post({...a,room},guestCookie);
 const added=await guest({action:'partyJoin',token,name:'Alder',appearance});assert(added.ok,added.error);
 const guestRole=added.role;assert(guestRole>=3);
 db=new DatabaseSync(join(temp,'worlds.sqlite'));
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const edit=(fn,ms=0)=>{const g=read();fn(g.world,g);g.at=Date.now()-ms;db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(g),room);};
 const center={x:8.5,y:5.5},id='legacy-camp',troops=['chief','axeman1','axeman2','bowman','caster','worker1','worker2','worker3'];
 edit(s=>{
  s.seed=404;s.time=32;s.director.towns={};s.director.events={};s.hostileBands={};
  for(const k of ['lastSurvey','nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','nextEvolution','nextStrategy'])s.director[k]=1e6;
  assert(setRealmOptions(s,{hunger:0,thirst:0,hazards:0,worldEvents:0,townGrowth:0,weatherIntensity:0,visitorRate:0,voxelDynamics:0}).ok);
  s.people={};s.foes={};s.drops={};s.buildings={};s.claims={};s.roadJobs={};s.waterCycle=null;
  for(let y=-15;y<=27;y++)for(let x=-15;x<=27;x++)s.nodes[x+','+y]={kind:'clear'};
  for(let y=3;y<=7;y++)for(const x of [11,12,14,15])s.nodes[x+','+y]={kind:'tree',cap:30,amount:30};
  for(const role of [2,guestRole])Object.assign(s.players[role],{x:8.3,y:17.5,inside:null,hp:100,nextRefresh:1e8});
  s.director.towns[id]={...center,id,name:'The Test Hold',kind:'warcamp',warKind:'Orc',orcSociety:1,stage:'founding',
   faction:'orc:'+id,generated:true,started:s.time,foundAt:s.time,roster:troops,leader:'chief',met:true,structures:[],basket:{},flag:null};
  for(const [i,key] of troops.entries()){
   const kind=i<5?'Orc':'Goblin',tier=[3,1,1,2,3,1,1,1][i],x=center.x+((i%4)-1.5)*.4,y=center.y+(i>=4?.45:-.35);
   s.foes[key]={id:key,x,y,x0:x,y0:y,camp:id,flag:null,tier,warKind:kind,creature:kind+' veteran',hp:45,maxHp:45,
    pack:{},quality:{},buffs:{},stats:{},food:100,water:100,stamina:100,mana:100,guardUntil:0,nextHit:0,
    weapon:tier===3?'wand':tier===2?'bow':'axe',militia:kind==='Goblin',...(i===0?{chieftain:true,leader:true}:{})};
  }
  s.director.nextCampLabor=0;
 });
 // Force only one small server tick across the planning boundary. The
 // next requests must keep walking even though the realm is reloaded.
 const pulse=async(client,ms=120)=>{
  edit(()=>{},ms);const v=await client({action:'status',aim:[1,0]});assert(v.ok,v.error);return v;
 };
 await pulse(host);const first=read().world,watch=first.director.towns[id].campWatch;
 assert(watch?.pairs.some(p=>p.ids.includes('axeman1')&&p.ids.includes('axeman2')));
 assert(watch.posts.includes('bowman')&&watch.posts.includes('caster'));
 assert(watch.posts.every(k=>!k.startsWith('worker')));
 assert(!first.director.towns[id].flag&&first.director.towns[id].goblinWorkforce);
 const starts=Object.fromEntries(troops.map(k=>[k,first.foes[k]]));
 assert(troops.some(k=>first.foes[k].campTravel&&k.startsWith('worker')),'founding workers have a physical route');
 let last=first,sameDecisionMoves=0,workerMoves=0,patrolMoves=0,other;
 for(let i=0;i<64;i++){
  other=await pulse(i%2?guest:host);
  const now=read().world;
  assert.equal(now.director.towns[id].flag,null,'all movement in this probe precedes the flag');
  for(const k of troops){
   const d=distance(last.foes[k],now.foes[k]);
   assert(d<.65,'camp footsteps may not jump');
   if(d>1e-4&&now.director.lastCampLabor===last.director.lastCampLabor){
    sameDecisionMoves++;
    if(k.startsWith('worker'))workerMoves++;
    if(k.startsWith('axeman'))patrolMoves++;
   }
  }
  last=now;
 }
 assert(sameDecisionMoves>20&&workerMoves>0&&patrolMoves>0,'small requests preserve worker and patrol movement between decisions');
 assert(['axeman1','axeman2','bowman','caster'].every(k=>distance(starts[k],last.foes[k])>1.5),'both roles physically spread out');
 assert(troops.filter(k=>k.startsWith('worker')).some(k=>distance(starts[k],last.foes[k])>1));
 const both=[await host({action:'status'}),await guest({action:'status'})];
 for(const v of both){
  assert(v.ok,v.error);
  const shown=troops.map(k=>v.world.foes[k]).filter(Boolean);
  assert(shown.length>0,'each observer sees some of the camp');
  for(const n of shown)assert(!Object.hasOwn(n,'campTravel'),'private navigation does not enter the snapshot');
 }
 console.log('PASS: real two-seat host preserves small physical Orc patrol and Goblin work steps across serialized requests, on an old mixed camp before its flag.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,wait(2000)]);rmSync(temp,{recursive:true,force:true});
}
