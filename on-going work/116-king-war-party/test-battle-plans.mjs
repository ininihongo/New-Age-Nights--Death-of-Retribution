import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {battlePlanAction,battlePlanView,battlePlanStatus,battlePlanShout,battlePlanManages,battleRegimentAttached,battlePlanPaper,moveBattlePlanPapers,advanceBattlePlans,battleFormationSlots}=await import(pathToFileURL(resolve(process.argv[2],'battle-plan.mjs')));
const fixtures=()=>{
 const king={id:'king',role:2,x:0,y:0,hp:100};
 const guest={id:'captain-player',role:3,x:0,y:0,hp:100};
 const thief={id:'thief',role:4,x:0,y:0,hp:100};
 const c={id:'camp',owner:2,x:0,y:0,command:{x:0,y:0},table:{x:0,y:0},bell:{x:0,y:1},radius:7,status:'ready',gates:{
  north:{x:0,y:-7,dx:0,dy:-1},east:{x:7,y:0,dx:1,dy:0},west:{x:-7,y:0,dx:-1,dy:0},south:{x:0,y:7,dx:0,dy:1}
 }};
 const records=[
  {id:'m',captain:'captain-a',members:['captain-a','melee-a','melee-b'],flag:'home',kind:'melee'},
  {id:'r',captain:'captain-b',members:['captain-b','ranged-a'],flag:'home',kind:'ranged'},
  {id:'mp',captain:'captain-player',members:['magic-a','magic-b'],flag:'home',kind:'magic'}
 ];
 const s={time:0,players:{2:king,3:guest,4:thief},warCamps:{2:c},warSiege:{},people:{},foes:{},drops:{},buildings:{home:{id:'home',x:45,y:57,hp:100,owner:2}}};
 for(const r of records)for(const id of r.members)s.people[id]={id,name:id,hp:100,maxHp:100,x:.2,y:2,unit:{kind:r.kind}};
 const calls=[],reports=[],released=[],stances=[];
 const h={halfBeat:.15,armyRegiments:(_s,p)=>p.role===2?records:[],speakNpc:(s,n,text,voice)=>calls.push({at:s.time,id:n.id,text,voice}),
 noteWorld:(_s,type,data)=>reports.push({type,...data}), releaseRegiment:(_s,_p,r)=>released.push(r.id),
 walk:(_s,n,p,dt,speed)=>{const dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy);if(d>0){n.x+=dx/d*Math.min(d,speed*dt);n.y+=dy/d*Math.min(d,speed*dt);}},
 face:(n,x,y)=>{n.facing={x,y};},guard:(s,n)=>stances.push({id:n.id,at:s.time}),
 nearCombat:s=>Object.values(s.foes),isEnemyOf:(s,n,o)=>o===s.foes[o.id],battleVisible:()=>true,fight:()=>false};
 return {s,king,guest,c,h,calls,reports,released,stances};
};
const order=(id,opts={})=>({id,formation:'line',tactic:'captain',spread:'normal',maneuver:'march',...opts});
const run=(x,fn,limit=120)=>{
 for(let i=0;i<limit*20;i++){
  if(fn())return true;
  x.s.time+=.05;
  advanceBattlePlans(x.s,.05,x.h);
 }
 return fn();
};
const act=(x,action,extra={},p=x.king)=>battlePlanAction(x.s,p,{action,...extra},x.h);
const ok=r=>assert(r.ok,r.message);
const rows=[{orders:[order('m'),order('r')]},{orders:[order('mp',{maneuver:'fallback',formation:'wedge',spread:'wide',tactic:'stand'})]}];

{
 const x=fixtures(),{s,king,guest,c,h}=x;
 assert.equal(battlePlanView(s,guest,h),null);
 const view=battlePlanView(s,king,h);assert.equal(view.captains.length,3);assert.equal(view.plan,null);
 assert(!act(x,'warPlanSave',{rows,gate:'north'}).ok);
 assert(!act(x,'warPlanSave',{confirm:true,rows,gate:'north'},guest).ok);
 assert(!act(x,'warPlanSave',{confirm:true,rows:[{orders:[order('m'),order('m')]}],gate:'north'}).ok);
 assert(!act(x,'warPlanSave',{confirm:true,rows:[{orders:[order('unknown')]}],gate:'north'}).ok);
 assert(!act(x,'warPlanSave',{confirm:true,rows,gate:'__proto__'}).ok);
 ok(act(x,'warPlanSave',{confirm:true,rows,gate:'north'}));
 assert(battleRegimentAttached(s,'m'));assert(battlePlanManages(s,s.people['melee-a']));
 assert.equal(s.people['captain-a'].warPlanPapers,undefined,'papers are not granted before delivery');
 assert(run(x,()=>battlePlanStatus(s,king).delivered===3,12),'captains received orders via physically moving runners');
 assert(x.reports.filter(o=>o.type==='war_plan.collected').length===3);
 assert(x.reports.filter(o=>o.type==='war_plan.delivered').length===3);
 const paper=s.people['captain-a'].warPlanPapers[0];
 assert.equal(battlePlanPaper(s,s.players[4],paper),null,'an unrelated captain cannot guess a plan id');
 const corpse={};assert.equal(moveBattlePlanPapers(s,s.people['captain-a'],corpse),1);
 assert.equal(moveBattlePlanPapers(s,corpse,s.players[4],paper),1);
 assert(battlePlanPaper(s,s.players[4],paper).readOnly);assert.equal(battlePlanPaper(s,s.players[4],paper).plan.revision,1);
 assert(!act(x,'warPlanSave',{confirm:true,planRevision:0,rows,gate:'north'}).ok);
 ok(act(x,'warPlanSave',{confirm:true,planRevision:1,rows,gate:'north'}));
 assert.equal(battlePlanPaper(s,s.players[4],paper).plan.revision,1,'a stolen paper keeps its original revision');
 assert.equal(battlePlanView(s,king,h).plan.revision,2);
 ok(act(x,'warPlanMuster'));
 assert(!run(x,()=>battlePlanStatus(s,king).phase==='mustered',5),'stay inside until the king arrives at the selected gate');
 king.y=c.gates.north.y-2.5;
 assert(run(x,()=>battlePlanStatus(s,king).phase==='mustered',70),JSON.stringify(s.battlePlans.plans[2]));
 const q=s.battlePlans.plans[2];
 assert(s.people['melee-a'].y<s.people['ranged-a'].y,'ranged line is behind melee');
 assert(s.people['ranged-a'].y<s.people['magic-a'].y,'second row is behind the first');
 king.y=s.people['captain-a'].y+1;
 assert.equal(battlePlanShout(s,king,'Forward march','talk',h),null);
 const initial=q.anchor.y,eventAt=s.time;
 ok(battlePlanShout(s,king,'Forward march!','shout',h));
 run(x,()=>s.time>=eventAt+.09,1);assert.equal(q.anchor.y,initial);assert.equal(x.calls.length,0);
 run(x,()=>s.time>=eventAt+.19,1);assert(x.calls.some(c=>c.voice==='shout'));assert(!x.calls.some(c=>c.voice==='talk'));assert.equal(q.anchor.y,initial);
 assert(run(x,()=>q.anchor.y<initial,1));assert(x.calls.some(c=>c.voice==='talk'));
 assert(x.calls.filter(c=>c.voice==='shout').every(c=>c.at-eventAt>=.15-1e-6));
 assert(x.calls.filter(c=>c.voice==='talk').every(c=>c.at-eventAt>=.3-1e-6));
 ok(battlePlanShout(s,king,'Reverse march','shout',h));assert(run(x,()=>q.march===-1,2));
 const reverseStart=q.anchor.y;assert(run(x,()=>q.anchor.y>reverseStart+.35,3));
 assert.deepEqual(s.people['melee-a'].facing,{x:0,y:-1},'reversing never turns the line around');
 ok(battlePlanShout(s,king,'Prepare for battle','shout',h));assert(run(x,()=>q.phase==='preparing',2));
 ok(act(x,'warPlanSelect',{delta:1}));assert.equal(battlePlanStatus(s,king).selected,1);
 ok(act(x,'warPlanSwap'));assert.equal(battlePlanStatus(s,king).front,1);
 assert(!act(x,'warPlanAdvance').ok,'no engage until row positions are ready');
 assert(run(x,()=>!q.movingRows,32));
 ok(act(x,'warPlanAdvance'));assert(run(x,()=>q.phase==='battle',2));
 assert.equal(q.commands.mp.maneuver,'fallback');assert(!q.commands.m);
 const before=s.people['magic-a'].y;
 assert(run(x,()=>s.people['magic-a'].y>before+.3,6), 'fallback yields ground while facing the threat');
 assert.deepEqual(s.people['magic-a'].facing,{x:0,y:-1});assert(x.stances.some(c=>c.id==='magic-a'));
 ok(battlePlanShout(s,king,'Mass retreat','shout',h));assert(run(x,()=>q.phase==='resting',80));
 king.x=0;king.y=0;
 assert(!act(x,'warPlanBreak').ok);ok(act(x,'warPlanBreak',{confirm:true}));
 assert(run(x,()=>!s.battlePlans.plans[2],110),'regiments physically regroup then return home');
 assert.equal(x.released.length,3);
 assert(s.people['melee-a'].y>50);assert(!battlePlanManages(s,s.people['melee-a']));
 const done=s.people['captain-a'].warPlanPapers.find(id=>s.battlePlans.papers[id].broken);
 assert(done);assert(battlePlanPaper(s,s.people['captain-a'],done).broken);
}
{
 const x=fixtures();ok(act(x,'warPlanSave',{confirm:true,rows,gate:'north'}));
 assert(run(x,()=>battlePlanStatus(x.s,x.king).delivered===3,12));
 const save=JSON.parse(JSON.stringify(x.s));x.s=save;x.king=save.players[2];
 const cap=x.s.people['captain-a'];x.king.x=cap.x;x.king.y=cap.y;
 ok(act(x,'warPlanHome',{id:'m'}));
 assert(run(x,()=>x.released.includes('m'),55));
 assert(battleRegimentAttached(x.s,'r'));
 assert(!battleRegimentAttached(x.s,'m'),'Go Home releases only the selected regiment');
 assert(x.s.people['melee-a'].x>40);
}
for(const type of ['line','column','circle','box','wedge']){
 const px=battleFormationSlots(13,type,'tight'),py=battleFormationSlots(13,type,'far');
 assert.equal(px.length,13);assert.equal(new Set(px.map(p=>JSON.stringify(p))).size,13);
 assert(px.some((p,i)=>Math.hypot(p.front,p.right)<Math.hypot(py[i].front,py[i].right)));
}
console.log('PASS battle plan authority, courier and captured paper revision, muster geometry, voice timing, reverse/fallback, row swaps, retreat, break orders and Go Home.');
