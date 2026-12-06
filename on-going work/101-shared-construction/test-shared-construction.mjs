import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=k=>import(pathToFileURL(resolve(process.argv[2],k+'.mjs')));
const {createRealm,advanceRealm,enableDirector,enableRetribution,applyRealm,inspectStructurePlacement,buildingsOf}=await load('sim');
const {cellKey,wetPlacementTile,foundationWaterAt,setRealmOptions,terrain}=await load('world');
const {BUILD}=await load('rules');
const act=(s,a)=>{const r=applyRealm(s,2,a);assert(r.ok,r.message);return r;};
function fixture(){
 const s=createRealm(404,5),d=enableDirector(s,{combat:true});
 s.localDialogue=true;enableRetribution(s);s.foes={};s.people={};s.drops={};
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])d[k]=1e6;
 assert(setRealmOptions(s,{hunger:0,thirst:0,hazards:0,worldEvents:0,weatherIntensity:0,raidFrequency:0,visitorRate:0,
   townGrowth:0,diplomacy:0,expeditions:0,foundationTilt:.6,workSpeed:4,voxelDynamics:0}).ok);
 s.time=60;s.voxelWater={};s.waterPacking=80;
 for(let j=-35;j<=35;j++)for(let i=-35;i<=35;i++)s.nodes[cellKey(i,j)]={kind:'clear'};
 const p=s.players[2],flag={type:'flag',id:'town',x:7.5,y:7.5,radius:1,hp:100,owner:2,flag:'town',stock:{},queue:[],qualities:{},nextVisitor:1e6};
 s.buildings[flag.id]=flag;
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)s.claims[cellKey(i,j)]=flag.id;
 let at;
 for(let y=3;y<=11&&!at;y++)for(let x=3;x<=11;x++)if(inspectStructurePlacement(s,{...p,x,y},'tent',x+.5,y+.5).ok){at={x:x+.5,y:y+.5};break;}
 assert(at,'real valid foundation');
 Object.assign(p,at,{pack:{...BUILD.tent[1]}});
 const key=cellKey(Math.floor(at.x),Math.floor(at.y));
 return {s,p,at,key};
}
const stake=(s,at)=>{
 act(s,{action:'build',type:'tent',...at});
 return Object.values(s.construction).find(j=>j.type==='tent');
};
function builder(s,at){
 s.buildings.hut={id:'hut',type:'builder',flag:'town',owner:2,hp:100,x:at.x+16,y:at.y+2,radius:1,stock:{},queue:[],qualities:{}};
 const n={id:'builder',x:at.x+12,y:at.y+1,name:'Sable',hp:100,flag:'town',job:'hut',settled:true,pack:{},quality:{},food:100,water:100,buffs:{},mode:'resident'};
 s.people[n.id]=n;
 return n;
}
{
 const {s,p,at}=fixture(),j=stake(s,at),n=builder(s,at);
 const next={...j,id:'second',x:j.x+8,y:j.y+7,work:0,materials:{...j.required},seekAt:s.time+1.2};
 s.construction[next.id]=next;
 j.worker=n.id;n.workApproachId=j.id;n.workApproachAt=900;n.workApproach={x:j.x,y:j.y};
 j.materials={fiber:2};j.haul={courier:n.id,bag:{...j.required}};
 p.pack={...j.required};
 act(s,{action:'deliverConstruction',id:j.id});
 assert.equal(j.materials.fiber,j.required.fiber);
 assert.equal(p.pack.fiber,2,'never take more than the shortage');
 assert(!j.haul,'the runner is not holding a second set of supplies on our behalf');
 const recovered=Object.values(s.drops);
 assert.equal(recovered.length,1);assert.deepEqual(recovered[0].pack,j.required);
 assert.equal(recovered[0].ownerRole,2);assert(Math.hypot(recovered[0].x-n.x,recovered[0].y-n.y)<=3);
 j.work=j.labor-.35;
 advanceRealm(s,.2,[2]);
 assert(buildingsOf(s,'tent').length===1&&!s.construction[j.id]);
 assert(Math.hypot(n.x-at.x,n.y-at.y)>6,'builder does not teleport to last site');
 assert.notEqual(n.workApproachId,j.id);
 assert.equal(n.wages??0,0,'an en-route builder does not earn completion wages');
 advanceRealm(s,1.5,[2]);
 assert.equal(next.worker,n.id,'the released builder picks up the next site');
}
{
 const {s,at}=fixture(),j=stake(s,at),n=builder(s,at);
 j.worker=n.id;j.materials={...j.required};
 Object.assign(n,{x:at.x+.35,y:at.y});
 advanceRealm(s,.2,[2]);
 assert(j.work>1.5&&j.work<1.7,'the hero and on-site builder both contribute');
}
{
 const {s,p,at}=fixture(),n=builder(s,at);
 const x=Math.floor(at.x),y=Math.floor(at.y),id='r1';
 Object.assign(p,{x:x+.5,y:y+.5,inside:null});
 const r=s.roadJobs[id]={id,flag:'town',kind:'dirt',tier:'home',tiles:[{x,y}],phase:'Walking to the site',i:0,work:2.2,worker:n.id,material:{}};
 n.workApproachId=id;n.workApproachAt=900;n.workApproach={x:x+.5,y:y+.5};
 advanceRealm(s,.2,[2]);
 assert.equal(r.phase,'complete','an assigned en-route builder does not block hero road work');
 assert(!r.worker&&!n.workApproachId);
 assert.equal(s.roads[cellKey(x,y)],'dirt');
}
console.log('PASS: hand delivery overrides an en-route reservation without losing supplies, independent and shared labor, assignment cleanup and new task selection, and road work while a builder travels.');
