import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {battlePlanAction,battlePlanStatus,battlePlanManages,battleRegimentAttached,battlePlanShout,advanceBattlePlans}=await import(pathToFileURL(resolve(process.argv[2],'battle-plan.mjs')));
const qDir={x:1,y:0},target={id:'city',flag:'cityflag',name:'Cliffhaven',x:100,y:0,radius:9};
const home={id:'soil',flag:'soil',owner:2,x:-10,y:0,hp:100};
const cit={id:'cityflag',flag:'cityflag',owner:99,x:100,y:0,hp:100};
const actor=(id,x,y,kind)=>({id,name:id,x,y,hp:100,maxHp:100,unit:{kind}});
const p={id:'king',role:2,x:0,y:0,hp:100};
const s={time:0,players:{2:p},people:{},foes:{},buildings:{soil:home,cityflag:cit},warSiege:{},warCamps:{2:{id:'camp',owner:2,x:0,y:0,radius:7,
 table:{x:0,y:0},bell:{x:0,y:1},gates:{east:{x:7,y:0,dx:1,dy:0,built:true}}}}};
const army=['front','second'].map((r,i)=>({id:r,flag:home.id,captain:r+'-lead',members:[r+'-lead',r+'-body'],kind:i?'ranged':'melee'}));
const defenders=['melee','melee','melee','ranged','ranged','magic'].map((kind,i)=>{
 const id='defenders-'+i;
 return {id,flag:cit.id,captain:id+'-lead',members:[id+'-lead',id+'-body',id+'-tail'],kind};
});
for(const [i,r] of [...army,...defenders].entries())for(const [j,id] of r.members.entries())
 s.people[id]=actor(id,i<2?2:96,j*.65,r.kind);
for(const [i,id] of ['ram','thrower','longbow','staging'].entries())s.warSiege[id]={id,owner:2,kind:i===0?'warRam':'warCatapult',x:1,y:3+i,hp:100,progress:12,labor:10};
const events=[],orders=[],engagements=[],bells=[],activated=[];
const h={
 armyRegiments:()=>army,defensiveTarget:()=>target,defenderRegiments:()=>defenders,halfBeat:.15,
 defenseGate:()=>({id:'west-gate',x:91,y:0,dx:-1,dy:0}),
 openDefenseGate:()=>{},onDefenseMuster:(_s,_t,_q,c)=>bells.push(c),
 onSiegeActivation:(_s,_p,_q,e,c)=>activated.push({id:e.id,c}),noteWorld:(s,type,data)=>events.push({type,data,at:s.time}),
 orderSiege:(s,p,id,o)=>{orders.push({id,at:s.time,o});s.warSiege[id].order=o;return {ok:true};},
 startFieldSiege:(s,p,q)=>{assert.equal(Object.keys(q.siegeStarted).length,3,'named units receive their exact orders before field default');orders.push({id:'staging',at:s.time,o:{maneuver:'march'}});return ['staging'];},
 stopFieldSiege:()=>orders.push({id:'stop',at:s.time,o:{}}),
 walk:(_s,n,goal,dt,v)=>{const dx=goal.x-n.x,dy=goal.y-n.y,d=Math.hypot(dx,dy);if(d){n.x+=dx/d*Math.min(d,v*dt);n.y+=dy/d*Math.min(d,v*dt);}},
 face:(_,x,y)=>assert(Number.isFinite(x+y)),nearCombat:(s,x)=>Object.values(s.people).filter(n=>Math.abs(n.x-x)<14),
 isEnemyOf:(_s,a,b)=>a.id.startsWith('defenders-')!==b.id.startsWith('defenders-'),
 fight:()=>false,engage:(s,members,targets)=>engagements.push({at:s.time,targets:targets.map(n=>n.id),members:members.map(n=>n.id)})
};
const testOrder=(id,maneuver='hold')=>({id,formation:'line',tactic:'captain',spread:'normal',maneuver});
const rows=[{orders:[testOrder('front'),testOrder('ram','charge')]},{orders:[testOrder('second','charge'),testOrder('thrower','march'),testOrder('longbow','charge')]}];
const apply=(action,extra={})=>battlePlanAction(s,p,{action,...extra},h);
const ok=r=>assert(r.ok,r.message);
const until=(fn,steps=800)=>{
 for(let i=0;i<steps&&!fn();i++){s.time+=.075;advanceBattlePlans(s,.075,h);}
 return fn();
};
ok(apply('warPlanSave',{confirm:true,rows,gate:'east'}));
ok(apply('warPlanMuster'));
p.x=9;p.y=0;
const q=s.battlePlans.plans[2];
assert(until(()=>q.phase==='mustered'&&q.defense?.phase==='holding'),JSON.stringify({phase:q.phase,defense:q.defense}));
assert.deepEqual(bells,[{melee:3,ranged:2}]);
assert.equal(Object.keys(q.defense.regiments).length,5);
assert.equal(Object.keys(s.people).length,22,'muster reuses existing actors, never spawns troops');
assert(!q.defense.regiments['defenders-5'],'magic reserves stay on normal duties');
assert(s.people['defenders-0-lead'].x<s.people['defenders-3-lead'].x-.8,'three melee regiments are in front of two ranged regiments');
assert(Math.abs(s.people['defenders-0-lead'].y-s.people['defenders-2-lead'].y)>5&&Math.abs(s.people['defenders-1-lead'].y)<2);
assert(battlePlanManages(s,s.people['defenders-0-lead']));
assert(battleRegimentAttached(s,defenders[0]));
const truce=JSON.parse(JSON.stringify(s)),tq=truce.battlePlans.plans[2],truceHooks={...h,defenseStillHostile:()=>false,noteWorld:()=>{}};
truce.time+=.075;advanceBattlePlans(truce,.075,truceHooks);
assert.equal(tq.defense.outcome,'hostilities-ended','a hereditary change or truce ends the defense without another attack');
assert.equal(tq.phase,'falling');
assert(!tq.siegeVictory,'peace does not grant a military claim to a banner');

p.x=s.people['front-lead'].x;
ok(battlePlanShout(s,p,'Prepare for battle','shout',h));assert(until(()=>q.phase==='preparing'));
const quietBefore=s.time;
until(()=>s.time>=quietBefore+1,25);
assert.equal(engagements.length,0);assert.equal(orders.length,0);
const start=s.time;
ok(apply('warPlanAdvance'));
assert.equal(q.firstAdvanceAt,start);
assert.deepEqual(orders.map(x=>x.id),['ram','thrower','longbow','staging']);
assert(orders.every(x=>x.at===start),'the first G issues all siege orders immediately, not as later rows deploy');
assert.equal(activated.length,3);
assert(!apply('warPlanAdvance').ok,'a second G cannot interrupt the captains’ call or the current row');
assert(until(()=>q.rowRun==null&&q.completedRows.length===1));
assert.equal(battlePlanStatus(s,p).completed,1);
ok(apply('warPlanAdvance'));
assert(until(()=>q.rowRun?.row===1));
assert.equal(orders.length,4,'second row must not reactivate gear');
assert(until(()=>engagements.length>0,1600),'defenders engage the real attacking regiment once it reaches the line');
assert(engagements.every(e=>e.targets.filter(id=>id!=='king').every(id=>id.startsWith('second'))));
assert.equal(q.siegeVictory,undefined,'command initiation alone can never award a capture');
for(const r of defenders.slice(0,5))for(const id of r.members){s.people[id].hp=0;s.people[id].dead=true;}
assert(until(()=>q.defense.outcome==='defenders-broken'));
assert.equal(q.siegeVictory.flag,cit.id);
assert(until(()=>q.defense.released));
assert(!battleRegimentAttached(s,defenders[0]));
assert(events.some(e=>e.type==='war_plan.defenders_mustered'));
assert(events.some(e=>e.type==='war_plan.row_completed'));
assert(events.some(e=>e.type==='war_plan.defense_outcome'));
console.log('PASS: five existing defenders muster outside in 3-melee/2-ranged lanes, wait for first move, take part in combat, and first G dispatches every engine immediately; later G waits for row resolution.');
