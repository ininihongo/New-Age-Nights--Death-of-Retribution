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
const {reveal,advanceRealm,applyRealm}=await load('public/realms/sim.mjs');
const temp=mkdtempSync('/tmp/nan-battle-'),socket=createServer(),pause=n=>new Promise(r=>setTimeout(r,n));
await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;
await new Promise(r=>socket.close(r));
const url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,['worker/local-host.mjs'],{cwd:app,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'117',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
async function call(body,cookie){
 return (await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v));return v;};
const reject=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false);return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<75;i++){try{if((await fetch(url)).ok)break;}catch{}await pause(90);}
 const hostCookie=await seat(),guestCookie=await seat();
 const created=await call({action:'create',appearance},hostCookie);assert(created.ok,created.error);
 assert.equal(created.world.warPlanning,1);
 const host=a=>call({...a,key:created.key},hostCookie);
 const {room,token}=ok(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},guestCookie);
 const joined=await guest({action:'partyJoin',token,name:'Rook',appearance});assert(joined.ok,joined.error);
 const seatNo=joined.role;
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const get=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const put=q=>db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 const q=get(),s=q.world;
 Object.assign(s,{people:{},foes:{},buildings:{},nodes:{},walls:{},roads:{},roadLines:{},claims:{},tileEarth:{},drops:{},time:54});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextRegionalSurvey'])s.director[k]=1e8;
 s.calendar={version:1,anchor:54,calendarAt:54,pace:5};
 setRealmOptions(s,{worldEvents:0,visitorRate:0,weatherIntensity:0,hazards:0,hunger:0,thirst:0});
 for(let y=-15;y<16;y++)for(let x=-15;x<16;x++){
   const k=x+','+y;s.nodes[k]={kind:'clear'};s.tileEarth[k]=10*(.48-groundHeight(s,x+.5,y+.5));
 }
 const lot=(id,type,x,y,r)=>({id,type,x,y,radius:r,hp:100,stock:{},qualities:{},queue:[],flag:'flag',owner:2,angle:0,door:{hp:45,open:true,locked:false}});
 const f=s.buildings.flag=lot('flag','flag',-6,-6,.65),command=s.buildings.command=lot('command','warCommand',0,0,1.22);
 const yard=s.buildings.yard=lot('yard','barracks',-5,-5,1.22);
 const dirs={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
 const gates=Object.fromEntries(Object.entries(dirs).map(([side,[dx,dy]])=>{
  const x=dx*8,y=dy*8,id='gate:'+side;
  s.walls[id]={id,x,y,hp:55,kind:'wood',owner:2,flag:f.id,a:{x:x-dy,y:y-dx},b:{x:x+dy,y:y+dx},gate:{side,open:true}};
  return [side,{id,x,y,dx,dy,built:true}];
 }));
 s.warCamps={2:{id:'camp',status:'ready',owner:2,x:0,y:0,radius:8,flag:f.id,command:{id:command.id,x:0,y:0},table:{x:.2,y:0},bell:{x:2,y:1,built:true},gates,projects:[],fires:[],supplies:{},sightings:{}}};
 const resident=(id,x,y)=>({id,name:id,x,y,flag:f.id,hp:100,maxHp:100,settled:true,pack:{},quality:{},food:100,water:100,mealUntil:8000,
  weapon:'sword',armor:'armor',unit:{kind:'melee',stage:'active',base:yard.id,camp:null},royalRegiment:'company',militaryRank:id==='captain'?'captain':'soldier'});
 const cap=s.people.captain=resident('captain',4,2);s.people.runner=resident('runner',3,1);
 s.director.royalRegiments={company:{id:'company',flag:f.id,captain:cap.id,members:[cap.id,'runner'],nextAt:9000}};
 for(const r of [2,seatNo]){
  Object.assign(s.players[r],{x:.1+r*.05,y:0,inside:command.id,hp:100,goal:null,nextRefresh:1e8});reveal(s,s.players[r],15);
 }
 s.social={faction:{[seatNo]:2}};put(q);
 const member=ok(await host({action:'warFactionOffice',target:seatNo,rank:'captain'}));
 assert.equal(member.socialView.warMembers[seatNo].rank,'captain');
 reject(await guest({action:'warFactionOffice',target:2,rank:'captain',flag:f.id}));
 assert.equal((await guest({action:'status'})).socialView.warOffice.rank,'captain');
 const row={orders:[{id:'company',formation:'wedge',tactic:'captain',spread:'wide',maneuver:'charge'}]};
 reject(await guest({action:'warPlanRead'}));
 reject(await guest({action:'warPlanSave',rows:[row],gate:'north',confirm:true}));
 const draft=ok(await host({action:'warPlanRead'}));assert.equal(draft.result.warPlan.captains.length,1);
 const first=ok(await host({action:'warPlanSave',revision:draft.revision,rows:[row],gate:'north',confirm:true,nonce:'war-first'}));
 assert.equal(first.result.warPlan.plan.revision,1);
 const revise={action:'warPlanSave',revision:first.revision,planRevision:1,rows:[{orders:[{...row.orders[0],formation:'line'}]}],gate:'north',confirm:true};
 const second=ok(await host(revise));assert.equal(second.result.warPlan.plan.revision,2);
 reject(await host(revise));assert.equal(get().world.battlePlans.plans[2].revision,2);
 const projection=await guest({action:'status'});
 for(const k of ['battlePlans','warPost','warSpeech','warCamps','warSiege'])assert(!Object.hasOwn(projection.world,k),'foreign view omitted '+k);
 assert(!projection.world.warControls.camp,'foreign view has no command table plan or roster');
 const g=get(),world=g.world,plan=world.battlePlans.plans[2],h=world.players[2],n=world.people.captain;
 Object.assign(plan,{phase:'mustered',anchor:{x:1,y:1},heading:{x:1,y:0},march:0,lastGap:0});
 Object.assign(h,{inside:null,x:1,y:1});Object.assign(n,{x:1,y:1});
 put(g);
 ok(await guest({action:'realmSay',text:'Forward march',voice:'shout',nonce:'outsider'}));
 assert(!get().world.battlePlans.plans[2].radio);
 ok(await host({action:'realmSay',text:'Forward march',voice:'talk',nonce:'too-quiet'}));
 assert(!get().world.battlePlans.plans[2].radio);
 ok(await host({action:'realmSay',text:'Forward march',voice:'shout',nonce:'king-order'}));
 assert(get().world.battlePlans.plans[2].radio);
 const finish=get();advanceRealm(finish.world,.40,[2,seatNo]);
 assert.equal(finish.world.battlePlans.plans[2].march,1,'authoritative shout relay changes the army after the delay');
 assert(finish.world.warSpeech.some(o=>o.speaker==='captain'&&o.voice==='shout'));
 const paper=finish.world.battlePlans.plans[2].paper;
 const corpse={id:'fallen',x:1,y:1,pack:{},warPlanPapers:[paper],unclaimed:true,corpse:{name:'Fallen captain',meat:0,fadesAt:1000}};
 finish.world.drops.fallen=corpse;
 const spy=finish.world.players[seatNo];Object.assign(spy,{x:1.3,y:1,inside:null});
 assert(applyRealm(finish.world,seatNo,{action:'warPlanLoot',pile:corpse.id,id:paper}).ok);
 put(finish);
 const read=ok(await guest({action:'warPlanPaper',id:paper}));
 assert(read.result.warPlan.readOnly);
 assert.equal(read.result.warPlan.plan.rows[0].orders[0].formation,'line');
 reject(await guest({action:'warPlanSave',rows:[row],gate:'north',confirm:true}));
 console.log('PASS native two-seat faction office, table access, world versus plan revisions, quiet/royal shout authority, scoped projections and lootable read-only dispatch.');
}finally{
 db?.close();const gone=new Promise(r=>child.once('exit',r));child.kill('SIGINT');await Promise.race([gone,pause(1800)]);rmSync(temp,{recursive:true,force:true});
}
