import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const app=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(app,'worker/local-transfer.mjs')));
const {childcareOptions}=await import(pathToFileURL(resolve(app,'public/realms/sim.mjs')));
const dir=mkdtempSync(resolve(tmpdir(),'childcare-host-')),lease=createServer(),pause=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const server=spawn(process.execPath,['worker/local-host.mjs'],{cwd:app,env:{...process.env,ASHEN_DATA_DIR:dir,ASHEN_HOST_RELEASE:'103',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const call=async(body,cookie)=>(await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
const expect=(v,ok=true)=>{assert(v.ok,v.error);assert.equal(v.result?.ok,ok,v.result?.message??JSON.stringify(v));return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<95;i++){try{if((await fetch(url)).ok)break;}catch{}if(server.exitCode!=null)throw Error('Host exited');await pause(100);}
 const own=await seat(),other=await seat();
 const start=await call({action:'create',appearance:{...appearance,gender:'male'}},own);assert(start.ok,start.error);
 const host=a=>call({...a,key:start.key},own);
 const {room,token}=expect(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},other);
 const joined=await guest({action:'partyJoin',token,name:'Ayla',appearance});assert(joined.ok,joined.error);
 const role=joined.role,read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 db=new DatabaseSync(dir+'/worlds.sqlite');
 const edit=fn=>{const q=read();fn(q.world);db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);};
 const heroAt=(s,seat,x,y,inside=null)=>Object.assign(s.players[seat],{x,y,inside,houseHeight:0,houseRamp:null,goal:null,hp:100});
 edit(s=>{
  s.calendar=null;s.time=33;
  const {x,y}=s.players[2],h={id:'birth-home',type:'tent',flag:'flag',hp:100,owner:2,claimedBy:2,x:x+4,y:y+2,radius:1,angle:.67,stock:{},queue:[],qualities:{}};
  s.buildings={[h.id]:h,flag:{...h,id:'flag',type:'flag',x:x+6,nextVisitor:1e6}};
  const n={id:'babysitter',name:'Sitter',x:x+.3,y,flag:'flag',settled:true,hp:100,home:h.id,food:100,water:100,pack:{},mode:'resident',mealUntil:1e6};
  const k={...n,id:'child',name:'Bea',child:true,mother:'p'+role+'@0',parents:['previous-heir','p'+role+'@0'],ageOrigin:-8,birthFlag:'flag',birthHome:h.id};
  s.people={[n.id]:n,[k.id]:k};s.foes={};s.players[2].familyIdentity='previous-heir';heroAt(s,role,x+.2,y);
  for(const p of [s.players[2],s.players[role]]){p.children=[k.id];p.pack.gold=40;p.residentFavor={[n.id]:{favor:80}};}
 });
 expect(await host({action:'dialogue',id:'babysitter',choice:'babysit',child:'child'}));
 expect(await guest({action:'dialogue',id:'child',choice:'cancelBabysitting'}),false);
 expect(await guest({action:'dialogue',id:'child',choice:'childFollow',parent:'father'}));
 expect(await guest({action:'dialogue',id:'babysitter',choice:'babysit',child:'child'}),false);
 const {world}=await guest({action:'status'});assert(world);
 const guestView=childcareOptions(world,world.players[role],world.people.child);
 assert(guestView&&!guestView.mayCancel&&guestView.father&&guestView.follow==='father');
 const canonical=read().world;assert.equal(canonical.people.child.childcare.payer,'previous-heir');assert.equal(canonical.players[role].pack.gold,40);
 expect(await host({action:'dialogue',id:'child',choice:'cancelBabysitting'}));
 assert.equal(read().world.people.child.childcare.sitter,undefined);
 console.log('PASS hosted two authenticated seats: host hire, guest parent preference and visible state, wrong-payer denial, and host cancellation.');
}finally{
 db?.close();const exited=new Promise(r=>server.once('exit',r));server.kill('SIGINT');await Promise.race([exited,pause(2000)]);
 rmSync(dir,{recursive:true,force:true});
}
