import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const app=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(app,'worker/local-transfer.mjs')));
const {listFurniture,doorPoint}=await import(pathToFileURL(resolve(app,'public/realms/sim.mjs')));
const dir=mkdtempSync(resolve('property-host-')),lease=createServer(),pause=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const server=spawn(process.execPath,['worker/local-host.mjs'],{cwd:app,env:{...process.env,ASHEN_DATA_DIR:dir,ASHEN_HOST_RELEASE:'103',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const call=async(body,cookie)=>(await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
const expect=(v,ok=true)=>{assert(v.ok,v.error);assert.equal(v.result?.ok,ok,v.result?.message??JSON.stringify(v));return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<90;i++){try{if((await fetch(url)).ok)break;}catch{}if(server.exitCode!=null)throw Error('Host exited');await pause(100);}
 const own=await seat(),other=await seat();
 const start=await call({action:'create',appearance},own);assert(start.ok,start.error);
 const host=a=>call({...a,key:start.key},own);
 const {room,token}=expect(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},other);
 const joined=await guest({action:'partyJoin',token,name:'Guest',appearance});assert(joined.ok,joined.error);
 const role=joined.role,read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 db=new DatabaseSync(dir+'/worlds.sqlite');
 const edit=fn=>{const q=read();fn(q.world);db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);};
 const heroAt=(s,seat,x,y,inside=null)=>Object.assign(s.players[seat],{x,y,inside,houseHeight:0,houseRamp:null,goal:null,hp:100});
 const id='test-home',item='furn_cot';
 edit(s=>{
  const {x,y}=s.players[2],b={id,type:'tent',flag:'test-flag',hp:100,owner:2,x:x+4,y:y+2,radius:1,angle:.67,stock:{},queue:[],qualities:{}};
  s.buildings={[id]:b,[b.flag]:{...b,id:b.flag,type:'flag',x:x+6,stock:{},nextVisitor:1e6}};
  s.people={};s.foes={};heroAt(s,role,x+.2,y);
 });
 expect(await host({action:'socialOffer',kind:'faction',target:role}));
 const invitation=(await guest({action:'status'})).socialView.incoming[0].id;
 expect(await guest({action:'socialReply',id:invitation,accept:true}));
 expect(await host({action:'socialFactionPermission',target:role,permission:'claim',enabled:true}));
 edit(s=>{const b=s.buildings[id],door=doorPoint(b,.2);heroAt(s,role,door.x,door.y);});
 expect(await guest({action:'propertyClaim',id}));
 edit(s=>{const b=s.buildings[id];heroAt(s,role,b.x,b.y,id);heroAt(s,2,b.x+.14,b.y+.05,id);});
 const world=read().world,original=world.buildings[id],cot=listFurniture(world,original,0).find(o=>o.kind==='cot');
 assert(cot,'legacy cot is present before furniture changes');
 expect(await host({action:'furniturePack',building:id,id:cot.id}),false);
 expect(await guest({action:'furniturePack',building:id,id:cot.id}));
 assert(!listFurniture(read().world,read().world.buildings[id],0).some(o=>o.kind==='cot'));
 assert.equal(read().world.players[role].pack[item],1);
 expect(await guest({action:'furniturePack',building:id,id:cot.id}),false);
 expect(await guest({action:'furniturePlace',item,x:cot.x,y:cot.y,angle:cot.angle}));
 const placed=read().world,again=listFurniture(placed,placed.buildings[id],0).find(o=>o.kind==='cot');
 assert(again&&again.id!==cot.id&&placed.players[role].pack[item]==null);
 assert.equal((await host({action:'status'})).world.buildings[id].furnishingRevision,2);
 expect(await host({action:'socialKick',kind:'faction',target:role}));
 expect(await guest({action:'furniturePack',building:id,id:again.id}),false);
 assert.equal(read().world.buildings[id].furniture.placed.length,1);
 console.log('PASS hosted two-seat claim, disallowed outsider edit, exact durable pack/place cycle and immediate post-membership protection.');

}finally{
 db?.close();const exited=new Promise(r=>server.once('exit',r));server.kill('SIGINT');await Promise.race([exited,pause(2000)]);
 rmSync(dir,{recursive:true,force:true});
}
