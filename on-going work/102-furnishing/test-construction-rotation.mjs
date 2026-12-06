import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const load=k=>import(pathToFileURL(resolve(process.argv[2],k+'.mjs')));
const {createRealm,advanceRealm,enableDirector,enableRetribution,applyRealm,inspectStructurePlacement,buildingsOf,workSite,doorPoint,roomLocal}=await load('sim');
const {cellKey,setRealmOptions,WALL_STEP}=await load('world');
const {BUILD}=await load('rules');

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
 for(let y=3;y<=11&&!at;y++)for(let x=3;x<=11;x++){
  const pt={x:x+.5,y:y+.5};
  if([0,Math.PI,.37].every(angle=>inspectStructurePlacement(s,{...p,...pt},'tent',pt.x,pt.y,angle).ok)){at=pt;break;}
 }
 assert(at,'fixture has a valid foundation and clear approaches');
 Object.assign(p,at,{pack:{...BUILD.tent[1]}});
 return {s,p,at};
}

{
 let {s,p,at}=fixture();
 const act=(type,more)=>{const r=applyRealm(s,2,{action:type,...more});assert(r.ok,r.message);};
 for(const angle of [null,'0.37',Number.NaN,Number.POSITIVE_INFINITY]){
  assert(!inspectStructurePlacement(s,p,'tent',at.x,at.y,angle).ok);
  assert(!applyRealm(s,2,{action:'build',type:'tent',...at,angle}).ok,'malformed rotation rejected by the authority');
 }
 assert.equal(Object.keys(s.construction??{}).length,0);
 const angle=.37;
 act('build',{type:'tent',...at,angle:2*Math.PI+angle});
 const [site]=Object.values(s.construction),id=site.id;
 assert(Math.abs(site.angle-angle)<1e-12);
 assert.equal(workSite(s,id).angle,site.angle);
 act('deliverConstruction',{id});
 site.work=site.labor-.1;
 s=JSON.parse(JSON.stringify(s));
 advanceRealm(s,.2,[2]);
 const [home]=buildingsOf(s,'tent');
 assert(home,'previously staked manual construction completes after loading');
 assert(!s.construction[id]);
 assert(Math.abs(home.angle-angle)<1e-12);
 const door=doorPoint(home);
 assert(Math.abs(Math.atan2(door.y-home.y,door.x-home.x)-angle)<1e-12,'built entrance follows the selected angle');
 assert(Math.abs(roomLocal(home,door.x,door.y).v)<1e-12,'rotated doorway remains on local centerline');
}
{
 const {s,p,at}=fixture(),here={...at,type:'tent',radius:BUILD.tent[2],angle:0};
 const door=doorPoint(here,.71);
 s.walls.entrance={a:{x:door.x,y:door.y-WALL_STEP/2},b:{x:door.x,y:door.y+WALL_STEP/2},kind:'wood',shifted:true};
 s.movedWalls=true;s.mapRevision++;
 assert(inspectStructurePlacement(s,p,'tent',at.x,at.y).ok,'the reserved lot is still clear');
 assert.match(inspectStructurePlacement(s,p,'tent',at.x,at.y,0).reason,/rotated entrance/);
 assert(!applyRealm(s,2,{action:'build',type:'tent',...at,angle:0}).ok,'blocked manual doorway cannot be staked');
 assert(inspectStructurePlacement(s,p,'tent',at.x,at.y,Math.PI).ok,'opposite entrance is legal');
 assert(applyRealm(s,2,{action:'build',type:'tent',...at}).ok,'unchanged default auto-frontage');
 const [site]=Object.values(s.construction);
 assert.equal(site.angle,undefined,'unrotated legacy placement retains an automatic frontage');
}
console.log('PASS construction rotation: validated doorway, unchanged footprint and auto-frontage, normalized angle persists across save and completion.');
