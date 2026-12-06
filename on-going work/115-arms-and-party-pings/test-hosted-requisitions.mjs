import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const app=resolve(process.argv[2]),load=p=>import(pathToFileURL(resolve(app,p)));
const {unwrapLocalState}=await load('worker/local-transfer.mjs');
const {groundHeight,setRealmOptions}=await load('public/realms/world.mjs');
const {roomBounds}=await load('public/realms/sim.mjs');
const temp=mkdtempSync('/tmp/nan-arms-'),socket=createServer(),pause=n=>new Promise(r=>setTimeout(r,n));
await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;
await new Promise(r=>socket.close(r));
const url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,['worker/local-host.mjs'],{cwd:app,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'116',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
async function call(body,cookie){
 return (await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v));return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<75;i++){try{if((await fetch(url)).ok)break;}catch{}await pause(90);}
 const hostCookie=await seat(),guestCookie=await seat();
 const created=await call({action:'create',appearance},hostCookie);assert(created.ok,created.error);
 assert.equal(created.world.armory,1,'new launch enables arms rules automatically');
 const host=a=>call({...a,key:created.key},hostCookie);
 const {room,token}=ok(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},guestCookie);
 const joined=await guest({action:'partyJoin',token,name:'Rook',appearance});assert(joined.ok,joined.error);
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const get=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const q=get(),s=q.world;
 Object.assign(s,{people:{},foes:{},buildings:{},nodes:{},walls:{},roads:{},roadLines:{},claims:{},tileEarth:{},drops:{},time:54});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextRegionalSurvey'])s.director[k]=1e8;
 s.calendar={version:1,anchor:54,calendarAt:54,pace:5};
 setRealmOptions(s,{worldEvents:0,visitorRate:0,weatherIntensity:0,hazards:0,hunger:0,thirst:0});
 for(let y=-7;y<13;y++)for(let x=-8;x<14;x++){
   const k=x+','+y;s.nodes[k]={kind:'clear'};s.tileEarth[k]=10*(.45-groundHeight(s,x+.5,y+.5));
 }
 const lot=(id,type,x,y,r)=>({id,type,x,y,radius:r,hp:100,stock:{},qualities:{},queue:[],flag:'flag',owner:2,angle:0,door:{hp:45,open:true,locked:false}});
 const flag=s.buildings.flag=lot('flag','flag',0,0,.66),store=s.buildings.store=lot('store','store',2,5,1.1),forge=s.buildings.forge=lot('forge','smith',5,3,1.15);
 Object.assign(store.stock,{wood:23,fiber:6,ore:16,food:24,water:20});
 const smith={id:'smith',name:'Smith',job:'forge',flag:'flag',hp:100,settled:true,pack:{},quality:{},
   x:forge.x-roomBounds(forge).w*.35,y:forge.y,inside:'forge',mealUntil:1e5};
 s.people.smith=smith;
 for(const r of [2,joined.role])Object.assign(s.players[r],{x:smith.x+.26,y:smith.y,inside:'forge',houseHeight:0,hp:100,goal:null});
 s.mapRevision++;db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const order={action:'armsRequisition',id:smith.id,order:{sword:1,armor:1,pick:1},nonce:'one-crown-order'};
 const deny=await guest(order);assert(deny.ok&&!deny.result?.ok,'a guest beside the same smith cannot consume the king’s resources');
 assert(!get().world.buildings.flag.requisitions);
 const authorized=ok(await host(order));
 assert.match(authorized.result.message,/Required: .*ore.*Forge time/i);
 const first=authorized.world.buildings.flag.requisitions;
 assert(first.length===1&&first[0].requirements.ore>0);
 ok(await host(order));assert.equal(get().world.buildings.flag.requisitions.length,1);
 const projection=await guest({action:'status'});
 assert(!projection.world.buildings.flag.requisitions,'private quote and cargo never go to the other seat');
 assert.equal(get().world.buildings.store.stock.ore,16,'quote does not silently withdraw ore');
 console.log('PASS real two-seat king/guest authority, quote/time from the smith, retry safety, private order view, and no instant withdrawal.');
}finally{
 db?.close();const gone=new Promise(r=>child.once('exit',r));child.kill('SIGINT');await Promise.race([gone,pause(1800)]);rmSync(temp,{recursive:true,force:true});
}
