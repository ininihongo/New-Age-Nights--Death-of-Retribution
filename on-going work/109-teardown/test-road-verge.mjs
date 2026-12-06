import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const base=resolve(process.argv[2]);
const R=await import(pathToFileURL(resolve(base,'sim.mjs')));
const W=await import(pathToFileURL(resolve(base,'world.mjs')));
function fixture(){
 const s=R.createRealm(123,5),d=R.enableDirector(s);s.localDialogue=true;assert(R.enableRetribution(s));
 W.setRealmOptions(s,{worldEvents:0,raidFrequency:0,townGrowth:0,diplomacy:0,expeditions:0,visitorRate:0,foundationTilt:.19});
 d.lastSurvey=d.nextEvolution=1e8;s.tileEarth={};s.voxelWater={};s.waters={};
 for(let y=-12;y<16;y++)for(let x=-12;x<17;x++){
  const k=W.cellKey(x,y);s.nodes[k]={kind:'clear',ready:0};
  s.tileEarth[k]=Math.round(10*(1.2-W.groundHeight(s,x+.5,y+.5)));
 }
 const p=s.players[2];Object.assign(p,{x:2,y:-1,hp:100,pack:{wood:10,stone:10}});
 s.people={};s.foes={};
 s.buildings.flag={x:2,y:-1,id:'flag',type:'flag',owner:2,flag:'flag',hp:100,radius:.72,stock:{}};
 for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)s.claims[W.cellKey(x,y)]='flag';
 return {s,p};
}
function action(s,a){const answer=R.applyRealm(s,2,a);assert(answer.ok,answer.message);return answer;}
function plan(s,p){
 action(s,{action:'road',flag:'flag',kind:'wood',tier:'town',sx:5.2,sy:4.4,x:5.8,y:4.6});
 const r=Object.values(s.roadJobs).at(-1);
 const {x,y}=R.workSite(s,r.id);Object.assign(p,{x,y,inside:null,rest:null});
 action(s,{action:'deliverConstruction',id:r.id});
 return r;
}
{
 const {s,p}=fixture(),key='5,4';
 s.roads[key]='dirt';s.roadTypes[key]='town';
 s.nodes[key]={kind:'stump',ready:0};
 s.nodes['5,5']={kind:'stone',ready:0,amount:2,cap:2};
 assert.equal(W.resourceAt(s,5,4),'stump');assert.equal(W.resourceAt(s,5,5),'stone');
 assert.equal(W.nodeAt(s,5,4),null);assert.equal(W.resourceNodeAt(s,5,5),null,'neighboring hidden deposit has no player-detectable resource');
 const r=plan(s,p);
 r.phase='Clear nearby resources before building';
 assert.equal(R.workSite(s,r.id).state,'Ready · stand at the site to build');
 R.advanceRealm(s,3.5,[2],true);
 assert.equal(r.phase,'complete','existing road and invisible procedural nodes cannot block a real upgrade');
 assert.equal(W.roadAt(s,5,4),'wood');
 assert.equal(W.resourceAt(s,5,4),'stump','the fix does not destroy hidden nodes as a shortcut');
 assert.equal(W.resourceAt(s,5,5),'stone');
 assert.equal(p.pack.wood,9,'only the one real construction material was consumed');
}
{
 const {s,p}=fixture();
 s.nodes['5,5']={kind:'stump',ready:0};
 assert.equal(W.nodeAt(s,5,5),'stump','a real, visible obstruction lies in the planned road verge');
 const r=plan(s,p);
 R.advanceRealm(s,.28,[2],true);
 assert.match(r.phase,/nearby stump at 5, 5/);
 assert.deepEqual(R.workSite(s,r.id).blocker,{x:5,y:5,kind:'stump'});
 assert.equal(r.work??0,0);
 action(s,{action:'gather',target:'5,5',mode:'uproot'});
 assert.equal(W.nodeAt(s,5,5),'clear');
 assert(!R.workSite(s,r.id).blocker,'stale blocker is dismissed immediately');
 R.advanceRealm(s,3.5,[2],true);
 assert.equal(r.phase,'complete','the project continues after the player clears the actual node');
}
console.log('PASS: existing road upgrades ignore hidden verge nodes, real stumps still block with their location, and clearing those stumps resumes construction.');
