import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {seedCommandFixture} from './war-command-fixture.mjs';

const root=resolve(process.argv[2]??'host'),required=path=>import(pathToFileURL(resolve(root,path)));
const S=await required('public/realms/sim.mjs'),W=await required('public/realms/world.mjs');
const {unwrapLocalState}=await required('worker/local-transfer.mjs');
const lease=createServer(),pause=ms=>new Promise(r=>setTimeout(r,ms)),data=mkdtempSync(resolve(tmpdir(),'war-plan-revisions-'));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,base='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const host=spawn(process.execPath,['worker/local-host.mjs'],{cwd:root,env:{...process.env,ASHEN_DATA_DIR:data,ASHEN_HOST_RELEASE:'117',ASHEN_PORT:String(port)},stdio:'inherit'});
let db,i=0;
async function request(body,cookie){
 return (await fetch(base+'/api/realms',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(base);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v.result));return v;};
const fail=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false,JSON.stringify(v.result));return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let k=0;k<70;k++){try{if((await fetch(base)).ok)break;}catch{}await pause(95);}
 const king=await seat(),visitor=await seat();
 const made=await request({action:'create',appearance},king);assert(made.ok,made.error);
 const ruler=(a,r)=>request({...a,key:made.key,...(r!=null?{revision:r}:{}),nonce:a.nonce??'king-world-'+(++i)},king);
 const invite=ok(await ruler({action:'partyInvite',kind:'player'})).result,room=invite.room;
 const guest=(a,r)=>request({...a,room,...(r!=null?{revision:r}:{}),nonce:a.nonce??'visitor-world-'+(++i)},visitor);
 const joined=await guest({action:'partyJoin',token:invite.token,name:'Visitor'});assert(joined.ok,joined.error);
 db=new DatabaseSync(data+'/worlds.sqlite');
 const row=()=>db.prepare('SELECT revision,state FROM rooms WHERE id=?').get(room);
 const world=()=>unwrapLocalState(row().state).world;
 const q=unwrapLocalState(row().state);
 seedCommandFixture(S,W,q.world);
 Object.assign(q.world.players[joined.role],{x:0,y:.25,inside:'command',hp:100,goal:null});S.reveal(q.world,q.world.players[joined.role],20);
 db.prepare('UPDATE rooms SET revision=revision+5,state=? WHERE id=?').run(JSON.stringify(q),room);
 const order={id:'regiment',formation:'wedge',tactic:'captain',spread:'normal',maneuver:'hold'};
 const save=(add={})=>({action:'warPlanSave',confirm:true,gate:'north',rows:[{orders:[order]}],...add});
 const r0=row().revision;
 assert(r0>2,'initial transport state is newer than battle plan revision zero');
 ok(await ruler({action:'warPlanRead'},r0));
 const forged=await guest(save(),row().revision);
 assert.match(fail(forged).result.message,/command table|ruler|plan/i);
 const written=ok(await ruler(save(),row().revision));
 assert.equal(written.result.warPlan?.plan?.revision,1,'first hosted commit ignores nonzero transport revision');
 assert.equal(world().battlePlans.plans[2].revision,1);
 const probe=await guest({action:'warPlanRead'},row().revision);
 assert.match(fail(probe).result.message,/command table/i);
 const r1=row().revision;
 assert.notEqual(r1,1);
 const updated=ok(await ruler(save({planRevision:1,rows:[{orders:[{...order,maneuver:'charge'}]}]}),r1));
 assert.equal(updated.result.warPlan.plan.revision,2);
 assert.equal(world().battlePlans.plans[2].rows[0].orders[0].maneuver,'charge');
 assert.match(fail(await ruler(save({planRevision:1}),row().revision)).result.message,/changed/i);
 assert.match(fail(await ruler({action:'warPlanBreak',confirm:true,planRevision:1},row().revision)).result.message,/changed/i);
 assert.equal(world().battlePlans.plans[2].revision,2);
 const visitorView=await guest({action:'status'});
 assert(visitorView.ok);
 assert.equal(visitorView.world?.warControls?.status??null,null);
 assert(!JSON.stringify(visitorView).includes('enemy-paper'),'the opposing player’s unused paper does not enter guest state');
 console.log('PASS native Host preview 117: world and plan revisions independent, stale edits and disband rejected, nearby guest cannot read or replace king’s plan.');
}finally{
 db?.close();
 if(host.exitCode==null){const gone=new Promise(r=>host.once('exit',r));host.kill('SIGINT');await Promise.race([gone,pause(1800)]);}
 rmSync(data,{recursive:true,force:true});
}
