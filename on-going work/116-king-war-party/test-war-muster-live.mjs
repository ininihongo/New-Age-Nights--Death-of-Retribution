import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {seedCommandFixture} from './war-command-fixture.mjs';
const load=n=>import(pathToFileURL(resolve(process.argv[2],n+'.mjs')));
const [S,W]=await Promise.all([load('sim'),load('world')]);
let s=S.createRealm(8686,3);S.enableDirector(s,{combat:true});seedCommandFixture(S,W,s);
for(let y=-52;y<=18;y++)for(let x=-15;x<=15;x++){
 s.nodes[x+','+y]={kind:'clear'};s.tileEarth[x+','+y]=-10*W.groundHeight(s,x+.5,y+.5);
}
s.mapRevision++;
let camp=()=>s.warCamps[2],king=()=>s.players[2],q=()=>s.battlePlans.plans[2];
const row={orders:[{id:'regiment',formation:'line',tactic:'captain',spread:'normal',maneuver:'march'}]};
const act=(action,extra={})=>S.applyRealm(s,2,{action,...extra});
const ok=x=>assert(x.ok,x.message),step=()=>S.advanceRealm(s,.1,[]);
function until(condition,limit,message){
 for(let i=0;i<limit&&!condition();i++)step();
 assert(condition(),message);
}
ok(act('warPlanSave',{confirm:true,rows:[row],gate:'north'}));
assert(!s.people.captain.warPlanPapers?.length);
until(()=>q().units.regiment.dispatch?.leg==='deliver',100,'runner walked inside the command tent to collect orders');
assert.equal(s.people.soldier.inside,camp().command.id);
s=JSON.parse(JSON.stringify(s));
until(()=>!q().units.regiment.dispatch,100,'runner delivered the briefing to the real captain after reload');
assert(s.people.captain.warPlanPapers.includes(q().paper));
s.walls[camp().gates.north.id].gate.open=false;s.mapRevision++;
Object.assign(king(),{x:camp().bell.x,y:camp().bell.y,inside:null});
ok(act('warPlanMuster'));
until(()=>q().units.regiment.gathered,160,'beside the bell units form up in camp');
for(let i=0;i<12;i++)step();
assert(!q().capAsked,'king must physically take their place outside the chosen gate');
assert(!s.walls[camp().gates.north.id].gate.open);
Object.assign(king(),{x:camp().gates.north.x,y:camp().gates.north.y-2,inside:null});
let biggest=0,prev={...s.people.soldier};
for(let i=0;i<480&&q().phase!=='mustered';i++){
 step();biggest=Math.max(biggest,W.distance(s.people.soldier,prev));prev={...s.people.soldier};
}
assert.equal(q().phase,'mustered');
assert(s.walls[camp().gates.north.id].gate.open);
assert(s.people.soldier.y<camp().gates.north.y-8,'regiment physically moved past the gate and reached a muster slot');
assert(biggest<1.2,'no actor was teleported out of the camp');
console.log('PASS: real command tent, physical courier with save/reload, closed gate opens, king waits outside, and all troops walk to muster.');
