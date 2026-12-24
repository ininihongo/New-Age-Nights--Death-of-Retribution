import {reinforceFortGate} from './fortifications.mjs';
import {BUILD} from './rules.mjs';
import {isEdibleFood} from './food-items.mjs';
import {resourcePositionAt} from './world.mjs';
import {timberKind,rootedTimber} from './wildwood.mjs';
import {buildingHasVacancy,buildingWorkerLimit} from './building-levels.mjs';
import {furnitureItem,architectureBounds,WAR_TENT_RADIUS} from './architecture.mjs';
import {cellKey,distance,hash,terrain,resourceAt,resourceNodeAt,wallRun,wallBlocks,wetPlacementFootprint,foundationFootprint,roadAt,realmCost} from './world.mjs';

export const WAR_CAMP_BUILD={
 warTent:BUILD.warTent,
 warCommand:['Command tent',{wood:5,fiber:4},1.22],
 trapperYard:['Trappers yard',{wood:8,stone:3,fiber:2},1.17]
};
export const WAR_SIEGE_KITS={
 furn_yard_warRam:{kind:'warRam',name:'Battering ram',crew:2,labor:9,radius:1.12,hp:125,range:2,impact:28,delay:2.8},
 furn_yard_warCatapult:{kind:'warCatapult',name:'Catapult',crew:3,labor:14,radius:1.24,hp:100,range:16,impact:26,delay:5.4},
 furn_yard_warTrebuchet:{kind:'warTrebuchet',name:'Trebuchet',crew:4,labor:20,radius:1.43,hp:108,range:26,impact:38,delay:7},
 furn_yard_musterBell:{kind:'musterBell',name:'Muster bell',crew:0,labor:6,radius:.57,hp:50}
};
const siegeKinds=Object.fromEntries(Object.values(WAR_SIEGE_KITS).map(o=>[o.kind,o]));
const campDirections={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
const campLive=n=>!!n&&n.hp>0&&!n.dead&&!n.buried;
const campHero=p=>campLive(p)&&p.role>0&&!p.downed&&!p.rescue&&!p.ghost&&!p.offline&&!p.rest;
const campNum=q=>Number.isFinite(q?.x)&&Number.isFinite(q.y)&&Math.abs(q.x)<1e8&&Math.abs(q.y)<1e8;
const campOk=message=>({ok:true,message});
const campNo=message=>({ok:false,message});
const campSeed=(s,x,y,k)=>hash(s.seed,Math.floor(x),Math.floor(y),k);
const campTrapper=n=>campLive(n)&&n.unit?.kind==='trapper';
const campBump=(s,api)=>api.bumpMap?api.bumpMap(s):s.mapRevision=(s.mapRevision??0)+1;
const campNote=(s,api,type,payload)=>api.noteWorld?.(s,type,payload);
const campDispose=(stock,k,n)=>{if(!n)return;const q=(stock[k]??0)+n;if(q>0)stock[k]=q;else delete stock[k];};
const campOwner=(s,p,owner,api)=>campHero(p)&&(p.role===owner||api?.canControl?.(s,p,owner)===true);
const campEntry=(s,kind)=>Object.values(s.warCamps??{}).find(c=>c.id===kind);
export const warCampForRole=(s,role)=>s.warCamps?.[role]??null;
export function warCampForActor(s,p,api){
 const own=warCampForRole(s,p?.role);
 if(own)return own;
 return Object.values(s.warCamps??{}).filter(c=>campOwner(s,p,c.owner,api))
 .sort((a,b)=>distance(a,p)-distance(b,p))[0]??null;
}

export function recruitWarTrapper(s,p,b,id,api){
 const n=s.people[id],owner=b&&s.buildings[b.flag]?.owner;
 if(b?.type!=='trapperYard'||b.hp<=0||!(p.role===owner||api.canGovern?.(s,p,s.buildings[b.flag]))||!campHero(p)||!n||n.flag!==b.flag)
  return 'Recruit Trappers at an authorized Trappers yard.';
 if(!campLive(n)||!n.settled||n.child||n.party||n.unit||n.watch||n.watchRecruit||n.royalDuty||n.event||n.messenger||n.advisor||n.construction||n.civicStall||
    s.buildings[n.job]?.claimedBy||Object.values(s.markets??{}).some(o=>o.runner===id||o.errands?.[id]))
  return 'Choose an available adult resident who is not already on duty.';
 if(api.armTrapper&&!api.armTrapper(s,n,b))return 'Trappers need an available melee weapon and mail at the settlement storehouse.';
 if(!buildingHasVacancy(s,b,n))return {ok:false,message:'All '+buildingWorkerLimit(b)+' crew slots are filled.'};
 api.releaseDuty?.(s,n);n.unit={kind:'trapper',base:b.id,camp:null,stage:'active',trapperOwner:p.role};n.fieldSapper=true;
 n.job=null;n.goal=null;n.bed=false;
 campNote(s,api,'war.trapper_recruited',{resident:id,town:b.flag,owner});
 return null;
}

function campTile(s,owner,x,y,r,api){
 if(!campNum({x,y})||wetPlacementFootprint(s,x,y,Math.max(.18,r*.72)))return false;
 if(terrain(s,Math.floor(x),Math.floor(y))==='peak'||!api.allowRoad&&roadAt(s,Math.floor(x),Math.floor(y)))return false;
 if(api.canGround&&!api.canGround(s,owner,x,y,r))return false;
 return !Object.values(s.buildings??{}).some(b=>campLive(b)&&distance(b,{x,y})<b.radius+r+.18)&&
  !Object.values(s.construction??{}).some(b=>distance(b,{x,y})<b.radius+r+.18)&&
  !Object.values(s.outdoorFurniture??{}).some(o=>campNum(o)&&distance(o,{x,y})<r+.45);
}
function campFootprint(s,owner,center,r,api){
 return campTile(s,owner,center.x,center.y,r,api)&&(!s.directed||foundationFootprint(s,center.x,center.y,r).flat);
}
function campPlanRing(s,p,center,r,api){
 const x0=Math.round(center.x/2)*2,y0=Math.round(center.y/2)*2,t=Math.ceil((r+4)/2);
 const disk=new Set,coords=(i,j)=>({x:x0+2*i,y:y0+2*j});
 for(let j=-t;j<=t;j++)for(let i=-t;i<=t;i++){
  const a=coords(i,j);
  if(Math.hypot(a.x+1-center.x,a.y+1-center.y)<=r)disk.add(cellKey(i,j));
 }
 const raw=[];
 for(const k of disk){
  const [i,j]=k.split(',').map(Number),{x,y}=coords(i,j);
  for(const [dx,dy,a,b] of [[0,-1,{x,y},{x:x+2,y}],[0,1,{x,y:y+2},{x:x+2,y:y+2}],[-1,0,{x,y},{x,y:y+2}],[1,0,{x:x+2,y},{x:x+2,y:y+2}]])
   if(!disk.has(cellKey(i+dx,j+dy)))raw.push({...wallRun(a,b)[0],dx,dy});
 }
 if(raw.length<16||raw.some(w=>s.walls?.[w.id]||![.12,.50,.88].every(f=>campTile(s,p,w.a.x+f*(w.b.x-w.a.x),w.a.y+f*(w.b.y-w.a.y),.20,api))))return null;
 const gates={};
 for(const [side,[dx,dy]] of Object.entries(campDirections)){
  const ranked=raw.filter(w=>w.dx===dx&&w.dy===dy).sort((a,b)=>
   (b.x-a.x)*dx+(b.y-a.y)*dy||Math.abs((a.x-center.x)*dy+(a.y-center.y)*dx)-Math.abs((b.x-center.x)*dy+(b.y-center.y)*dx));
  const q=ranked.find(w=>campTile(s,p,w.x+dx*.70,w.y+dy*.70,.35,api)&&campTile(s,p,w.x+dx*2.5,w.y+dy*2.5,.33,api));
  if(!q)return null;
  q.side=side;gates[side]={id:q.id,x:q.x,y:q.y,dx,dy,built:false};
 }
 return {raw,gates};
}
function campPositions(s,p,r,api){
 const center={x:p.x,y:p.y};
 const ring=campPlanRing(s,p,center,r,api);if(!ring)return null;
 const spots=[center];
 for(const d of [.65,1.25,1.75,2.35])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;spots.push({x:center.x+Math.cos(angle)*d,y:center.y+Math.sin(angle)*d});
 }
 const command=spots.find(q=>campFootprint(s,p,q,WAR_CAMP_BUILD.warCommand[2],api));
 if(!command)return null;
 const land=[{...command,radius:1.45}],fields=[];
 const roll=campSeed(s,center.x,center.y,9371),base=roll*2*Math.PI;
 // Keep an unoccupied work lane along the true stepped perimeter,
 // not just the survey circle. Trappers build from this side of the wall.
 const wallGap=(q,w)=>{
  const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y;
  const t=Math.max(0,Math.min(1,((q.x-w.a.x)*dx+(q.y-w.a.y)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(q.x-w.a.x-t*dx,q.y-w.a.y-t*dy);
 };
 const free=(q,radius)=>distance(q,center)+radius<r-.95&&land.every(b=>distance(b,q)>b.radius+radius+.30)&&
  ring.raw.every(w=>wallGap(q,w)>radius+1.10)&&campFootprint(s,p,q,radius,api);
 const offsets=[2.2,2.65,3.15];
 let bell=null,head=0;
 for(let i=0;i<8&&!bell;i++){
  const angle=base+i*Math.PI/4;
  const f={x:Math.cos(angle),y:Math.sin(angle)};
  const places=[[1.95,1.32],[1.95,-1.32],[2.25,1.47],[2.25,-1.47],...offsets.map(x=>[x,0])];
  for(const [front,side] of places){
   const q={x:command.x+f.x*front-f.y*side,y:command.y+f.y*front+f.x*side};
   if(free(q,.55)){bell=q;head=angle;land.push({...q,radius:.62});break;}
  }
 }
 if(!bell)return null;
 // Tents sit on the outer side of their fires, doors facing in.
 // Preserve the four gate approaches instead of filling the lanes with tents.
 const onLane=(q,radius)=>Object.values(ring.gates).some(g=>{
  const dx=q.x-g.x,dy=q.y-g.y;
  return dx*g.dx+dy*g.dy>-(r-2)&&Math.abs(dx*g.dy-dy*g.dx)<radius+1.04;
 });
 const rows=r>=12?4:r>=10?2:1,first=Math.floor(roll*4);
 for(let group=0;group<rows;group++){
  const sector=(first+Math.floor(group*4/rows))%4,axis=(sector+.5)*Math.PI/2;
  let best=null;
  for(const offset of [0,-.12,.12,-.22,.22])for(const inset of [5.4,5.8,6.2,5.0]){
   const angle=axis+offset,q={x:center.x+Math.cos(angle)*(r-inset),y:center.y+Math.sin(angle)*(r-inset)};
   if(onLane(q,.50)||!free(q,.50))continue;
   for(const span of [2.55,2.8,3.05])for(const angles of [[-.98,0,.98],[-1.15,-.30,.72],[-.72,.30,1.15],[-.61,.61]]){
    const draft=[];
    for(const twist of angles){
     const a=angle+twist,u={x:q.x+Math.cos(a)*span,y:q.y+Math.sin(a)*span};
     if(distance(u,center)<distance(q,center)+.65||onLane(u,WAR_TENT_RADIUS)||!free(u,WAR_TENT_RADIUS)||
        draft.some(b=>distance(b,u)<2*WAR_TENT_RADIUS+.30))continue;
     draft.push({...u,angle:Math.atan2(q.y-u.y,q.x-u.x),radius:WAR_TENT_RADIUS});
    }
    if(draft.length>=2&&(!best||draft.length>best.draft.length))best={q,draft};
    if(best?.draft.length===3)break;
   }
   if(best?.draft.length===3)break;
  }
  if(!best){if(r>=12)return null;continue;}
  const {q,draft}=best;land.push({...q,radius:.50},...draft);
  fields.push({kind:'campfire',...q,cost:{wood:1,stone:1},labor:2,group});
  for(const w of draft)fields.push({kind:'warTent',...w,cost:{...WAR_CAMP_BUILD.warTent[1]},labor:5,group});
 }
 if(!fields.length)return null;
 return {...ring,command:{...command,angle:head,radius:1.22},bell,fields};
}
function fieldCampLayout(s,p,r,tents,api){
 const fail=(code,count=0)=>{api.surveyRejected?.(code,r,count);return null;};
 const center={x:p.x,y:p.y},ring=campPlanRing(s,p,center,r,api);if(!ring)return fail('perimeter');
 const command={...center,radius:1.22,angle:Math.atan2(p.marchY??0,p.marchX??1)};
 if(!campFootprint(s,p,command,command.radius,api))return fail('command');
 const bell=[{x:p.x+2.4,y:p.y+1.55},{x:p.x-2.4,y:p.y-1.55},{x:p.x-2.4,y:p.y+1.55},{x:p.x+2.4,y:p.y-1.55}].find(q=>campFootprint(s,p,q,.55,api));
 if(!bell)return fail('bell');
 const lane=(q,safe)=>Object.values(ring.gates).some(g=>{
  const dx=q.x-g.x,dy=q.y-g.y;
  return dx*g.dx+dy*g.dy>-(r-2)&&Math.abs(dx*g.dy-dy*g.dx)<safe+1.05;
 });
 const occupied=[command,{...bell,radius:.62}],field=[],radius=WAR_TENT_RADIUS;
 const free=(q,size)=>distance(q,center)+size<=r-2.2&&!lane(q,size)&&
  occupied.every(v=>distance(v,q)>size+v.radius+.37)&&campFootprint(s,p,q,size,api);
 for(let d=r-radius-2.4;d>=5&&field.length<tents;d-=radius*2+1.08){
  const total=Math.max(6,Math.floor(2*Math.PI*d/(radius*2+.76)));
  for(let i=0;i<total&&field.length<tents;i++){
   const a=(i+.25+Math.floor(d)%2*.5)*2*Math.PI/total;
   const q={x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d,angle:a+Math.PI};
   if(!free(q,radius))continue;
   occupied.push({...q,radius});
   field.push({kind:'warTent',...q,radius,cost:{...WAR_CAMP_BUILD.warTent[1]},labor:5,berths:4});
  }
 }
 if(field.length!==tents)return fail('tents',field.length);
 const fires=[];
 for(let i=0;i<field.length;i+=4){
  const q=field[i],a=q.angle;
  const options=[2.05,2.5,3.05,3.7].flatMap(d=>[0,.4,-.4,.83,-.83].map(b=>({x:q.x+Math.cos(a+b)*d,y:q.y+Math.sin(a+b)*d})));
  const at=options.find(q=>free(q,.47));
  if(!at)return fail('fires',fires.length);
  occupied.push({...at,radius:.47});
  fires.push({kind:'campfire',...at,cost:{wood:2},labor:2,group:fires.length});
 }
 return {...ring,command,bell,fields:[...fires,...field]};
}
function campWorkSeed(s,p,r,layout,field=false){
 const camp={id:'warcamp'+(++s.serial),owner:p.role,x:p.x,y:p.y,radius:r,status:'building',supplies:{},
  command:{...layout.command},supplyAt:{...layout.bell},table:{x:layout.command.x,y:layout.command.y},bell:{...layout.bell,kind:'musterBell',built:false},gates:layout.gates,
  projects:[],fires:[],sightings:{},version:1};
 const free=s.freePlay===true;
 const add=(v)=>{camp.projects.push({...v,labor:free?0:v.labor,cost:free?{}:s.constructionCostVersion===1?realmCost(s,v.cost,'constructionCost'):{...v.cost},id:camp.id+':'+camp.projects.length,work:0,progress:'pending'});};
 // Delivery apprentices can start even while the perimeter stays unfinished.
 add({kind:'warCommand',...layout.command,cost:{...WAR_CAMP_BUILD.warCommand[1]},labor:8});
 if(!field)add({kind:'musterBell',...layout.bell,cost:{wood:1,ore:1},labor:5});
 for(const q of layout.raw.filter(w=>w.side))add({kind:'gate',...q,segment:q.id,cost:{wood:1},labor:2});
 for(const q of layout.fields)add(q);
 for(const q of layout.raw.filter(w=>!w.side))add({kind:'wall',...q,segment:q.id,cost:{wood:1},labor:1.6});
 return camp;
}
export function startWarCamp(s,p,api={},size=null){
 if(!campHero(p)||p.inside||!campNum(p)||api.canCommand&&!api.canCommand(s,p))return campNo('Only an authorized ruler or captain can survey a camp outdoors.');
 const existing=warCampForActor(s,p,api);
 if(existing)return campNo('Your war party already has a siege camp.');
 const workers=Object.values(s.people??{}).filter(n=>campTrapper(n)&&campOwner(s,p,n.unit.trapperOwner,api)&&distance(n,p)<=46);
 if(!workers.length)return campNo('Bring at least one Trapper within 46 tiles of the campsite.');
 if(Object.values(s.warCamps??{}).some(c=>distance(c,p)<c.radius+13))return campNo('Leave room outside the other siege camp perimeter.');
 const preferred=workers.length>=6?12:workers.length>=3?10:8;
 const requested=typeof size==='string'?{small:8,medium:10,large:12}[size]:null;
 if(requested&&requested>preferred)return campNo('Bring more Trappers to survey a camp of that size.');
 const desired=requested??preferred;
 let camp;
 for(let r=desired;r>=(requested??8)&&!camp;r-=2){
  const layout=campPositions(s,p,r,api);if(layout)camp=campWorkSeed(s,p,r,layout);
 }
 if(!camp)return campNo('Survey room for a dry camp, fitted tents, and four accessible gates. Avoid roads, walls, and existing buildings.');
 (s.warCamps??={})[p.role]=camp;
 for(const [i,n] of workers.entries()){n.warTrapper={camp:camp.id,clearance:i%2===0};n.goal=null;n.route=null;n.bed=false;}
 campNote(s,api,'war.camp_founded',{id:camp.id,owner:p.role,x:p.x,y:p.y,trappers:workers.length});
 if(s.freePlay===true){
  for(const q of camp.projects){
   if((q.kind==='musterBell'&&!camp.command.id)||!campSiteClear(s,camp,q,api))continue;
   if(campPackages(s,p,camp,q,api,{}))q.progress='built';
  }
  if(camp.projects.every(q=>q.progress==='built'))camp.status='ready';
  return {...campOk(camp.status==='ready'?'Siege camp built in Free Play.':'The clear sections are built. Trappers will remove remaining obstructions.'),camp};
 }
 return {...campOk('Trappers are clearing and building the siege camp.'),camp};
}

export function commandWarCrews(s,p,mode,api={}){
 if(!campHero(p)||p.inside||!api.canCommand?.(s,p)||!['follow','dismiss'].includes(mode))
  return campNo('Command crews outdoors as a ruler or captain.');
 const hands=Object.values(s.people??{}).filter(n=>campTrapper(n)&&campOwner(s,p,n.unit.trapperOwner,api)&&
   (mode==='dismiss'?n.warTrapper?.following===p.role:distance(p,n)<=46)&&!n.warTrapper?.supplyCarry);
 if(!hands.length)return campNo('No available Trappers are within calling distance.');
 for(const n of hands){
  const t=n.warTrapper??={};
  if(mode==='follow'&&!t.siege){t.following=p.role;n.goal=null;n.route=null;n.bed=false;}
  else if(mode==='dismiss'&&t.following===p.role)delete t.following;
 }
 return campOk(mode==='follow'?'Available Trappers are following your party.':'Trappers resume camp duties.');
}

export function surveyArmyFieldCamp(s,p,army,api={}){
 const beds=Math.ceil(army/4),base=Math.max(9,Math.ceil(Math.sqrt(beds)*2.48+3.5));
 for(const r of [base,base+2,base+4,base+6]){
  if(Object.values(s.warCamps??{}).some(c=>distance(c,p)<c.radius+r+1))continue;
  const plan=fieldCampLayout(s,p,r,beds,api);
  if(plan)return {radius:r,plan};
 }
 return null;
}
export function startArmyFieldCamp(s,p,field,escort,api={}){
 if(!campHero(p)||p.inside||!campNum(p)||api.canCommand&&!api.canCommand(s,p))return campNo('Stand outside on dry, open ground to order a field camp.');
 if(warCampForActor(s,p,api))return campNo('Your war party already has a field camp.');
 const valid=n=>campLive(n)&&!n.child&&!n.inside&&!n.rescue;
 const guards=escort.filter(valid).slice(0,50),companies=field.filter(valid);
 const retained=[...guards].sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,2);
 const guardWorkers=guards.filter(n=>!retained.includes(n)&&distance(n,p)<=46);
 const workers=companies.filter(n=>distance(n,p)<=46);
 if(workers.length<3)return campNo('Bring at least three soldiers close enough to set up camp.');
 if(!guardWorkers.length)return campNo('Bring your War Advisor and at least three of their guards close enough to build the command tent.');
 const army=companies.length+guards.length+1;
 const beds=Math.ceil(army/4),draft=surveyArmyFieldCamp(s,p,army,api);
 const camp=draft&&campWorkSeed(s,p,draft.radius,draft.plan,true);
 if(!camp)return campNo('The full army will not fit here. Try flat, dry ground away from existing roads, walls and claims.');
 camp.army={beds,total:army,range:Math.max(camp.radius+7,beds),escort:guardWorkers.map(n=>n.id),company:workers.map(n=>n.id)};
 (s.warCamps??={})[p.role]=camp;
 for(const [i,n] of [...guardWorkers,...workers].entries()){
  n.fieldCampDuty={camp:camp.id,command:guardWorkers.includes(n)};
  n.warTrapper={camp:camp.id,clearance:i%3===0};
  n.goal=null;n.route=null;n.bed=false;
 }
 campNote(s,api,'war.army_field_camp',{id:camp.id,owner:p.role,x:p.x,y:p.y,tents:beds,workers:workers.length+guardWorkers.length});
 return {...campOk('Field camp ordered: '+beds+' four-person tents, campfires, four gates and a command tent.'),camp};
}
// Reuse project readiness and a bounded active crew across all regiments.
const armyWorkMemo=new WeakMap();
function campWorkFrame(s,camp){
 let m=armyWorkMemo.get(camp);
 if(!m||m.time!==s.time){
  const units=camp.army.company.map(id=>s.people[id]).filter(n=>campLive(n)&&n.fieldCampDuty?.camp===camp.id);
  const running=units.filter(n=>n.warTrapper?.project||n.warTrapper?.target||n.warTrapper?.supplyCarry||n.warTrapper?.supplyPickup);
  const grouped=new Map();
  for(const n of units){const key=n.royalRegiment??n.id,list=grouped.get(key)??[];list.push(n);grouped.set(key,list);}
  const rows=[...grouped.values()],rotation=Math.floor(s.time/6),roster=[];
  for(let i=0;i<Math.max(0,...rows.map(r=>r.length));i++)for(const row of rows)
   if(i<row.length)roster.push(row[(i+rotation)%row.length]);
  const jobs=camp.projects.filter(q=>q.progress==='pending');
  const local=jobs.length<=16?jobs.flatMap(q=>units.slice().sort((a,b)=>distance(a,q)-distance(b,q)).slice(0,4)):[];
  const reserve=new Set([...new Set([...local,...running,...roster])].slice(0,Math.max(36,running.length+new Set(local).size)));
  m={time:s.time,reserve,checks:new Map(),near:new Map()};
  armyWorkMemo.set(camp,m);
 }
 return m;
}
function campWorkerProject(n,camp,q){
 return !n.fieldCampDuty||!camp.army||(q.kind==='warCommand'?!!n.fieldCampDuty.command:!n.fieldCampDuty.command||!!camp.command.id);
}
export function tickArmyCampWorker(s,n,dt,api){
 const d=n?.fieldCampDuty;if(!d)return false;
 const camp=campEntry(s,d.camp);
 if(!camp||!campLive(n)||camp.status==='ready'&&!n.warTrapper?.supplyCarry){
  delete n.fieldCampDuty;delete n.warTrapper;api.workCargo?.(s,n,null);return false;
 }
 const active=d.command||campWorkFrame(s,camp).reserve.has(n);
 if((active||n.warLastHostileHit>s.time-2)&&api.warTrapperFight?.(s,n,dt))return true;
 if(!active)return true;
 if(n.warTrapper.supplyCarry&&campGatherTick(s,n,camp,dt,api))return true;
 if(campBuildTick(s,n,camp,dt,api))return true;
 if(campGatherTick(s,n,camp,dt,api))return true;
 const i=camp.army.company.indexOf(n.id)+1,a=i*2.39996323,r=Math.min(camp.radius-3,3+Math.sqrt(Math.max(1,i))*.83);
 const post={x:camp.x+Math.cos(a)*r,y:camp.y+Math.sin(a)*r};
 if(distance(n,camp)>camp.radius+1&&distance(n,post)>1)api.walk(s,n,post,dt,2.8);
 return true;
}

export function orderSappers(s,p,mode,api={}){
 if(!campHero(p)||p.inside||!api.canCommand?.(s,p))return campNo('Give sapper orders outdoors as the war party leader.');
 const hands=Object.values(s.people??{}).filter(n=>campTrapper(n)&&n.fieldSapper&&campOwner(s,p,n.unit.trapperOwner,api)&&distance(n,p)<=46);
 if(!hands.length)return campNo('No dedicated sappers are close enough to receive the order. Recruit them at a Trappers yard.');
 const relay=phrase=>api.speech?.(s,hands[0],phrase,'shout');
 if(mode==='follow me'||mode==='stand down'||mode==='man the engines'){
  const following=mode==='follow me';
  for(const n of hands){
   const t=n.warTrapper??={};
   if(following){t.following=p.role;delete t.siege;}
   else{delete t.following;delete t.siege;}
   t.sapperMode=following?'follow':mode==='man the engines'?'crew':'idle';
  }
  relay(following?'Sappers, close up!':mode==='man the engines'?'Sappers, take your posts at the engines!':'Sappers, stand down!');
  return campOk(following?'The sapper team will follow you.':mode==='man the engines'?'Sappers are assigned to assemble and crew nearby siege engines.':'The sapper team is standing down.');
 }
 const engines=Object.values(s.warSiege??{}).filter(q=>campLive(q)&&q.progress>=q.labor&&campOwner(s,p,q.owner,api)&&distance(p,q)<=55);
 if(!engines.length)return campNo('Place and assemble a siege kit with your sappers first.');
 const found=mode==='attack the siege target'&&api.sapperTarget?.(s,p,p);
 const target=found&&campNum(found)&&distance(p,found)<110?found:null;
 if(mode==='attack the siege target'&&!target)return campNo('Approach a known hostile settlement before ordering the engines to attack it.');
 const x=p.marchX??1,y=p.marchY??0,a=Math.hypot(x,y)||1;
 for(const n of hands){const t=n.warTrapper??={};t.sapperMode='crew';delete t.following;}
 for(const q of engines){
  const destination=target?{x:target.x,y:target.y}:mode==='advance'?{x:q.x+x/a*10,y:q.y+y/a*10}:null;
  const heading=destination?{x:destination.x-q.x,y:destination.y-q.y}:{x:Math.cos(q.angle),y:Math.sin(q.angle)};
  orderWarSiege(s,p,q.id,{maneuver:mode==='hold'?'hold':'march',heading,destination},api);
  if(q.order)q.order.sapper=true;
 }
 relay(mode==='hold'?'Hold the engines here!':mode==='advance'?'Roll the engines forward!':'Advance the engines and attack!');
 return campOk('Siege order sent to '+engines.length+' assembled engine'+(engines.length===1?'':'s')+'.');
}
const restLayouts=new WeakMap(),restTraffic=new WeakMap();
// Let foot traffic start in waves instead of asking the navigator for a
// whole army's routes at once. Once admitted, a walker moves every sim step.
function campRestWalk(s,c,n,point,dt,speed,phase,api){
 let q=restTraffic.get(c);
 if(q?.phase!==phase||q.last>s.time){
  q={phase,last:s.time,active:new Map(),retry:new Map()};restTraffic.set(c,q);
 }
 if(q.last!==s.time){
  q.last=s.time;
  for(const [id,v] of q.active)if(v.last<s.time-.52)q.active.delete(id);
 }
 let trip=q.active.get(n.id);
 if(!trip){
  if((q.retry.get(n.id)??0)>s.time||q.active.size>=Math.min(26,Math.max(6,Math.ceil(c.army.company.length*.22))))return false;
  q.retry.delete(n.id);
  trip={x:n.x,y:n.y,progress:s.time,started:s.time,last:s.time};q.active.set(n.id,trip);
 }
 trip.last=s.time;
 if(Math.hypot(n.x-trip.x,n.y-trip.y)>=.36){trip.x=n.x;trip.y=n.y;trip.progress=s.time;}
 if(s.time-trip.progress>3.6||s.time-trip.started>17){
  q.active.delete(n.id);q.retry.set(n.id,s.time+1.1);return false;
 }
 const arrived=api.walk(s,n,point,dt,speed);
 if(arrived)q.active.delete(n.id);
 return arrived;
}
function finishRestTrip(c,phase,n){
 const r=restTraffic.get(c);
 if(r?.phase===phase){r.active.delete(n.id);r.retry.delete(n.id);}
}
function fieldRestLayout(s,c){
 const old=restLayouts.get(c);
 if(old?.revision===s.mapRevision)return old;
 const layout={revision:s.mapRevision,tents:c.projects.filter(q=>q.kind==='warTent'),fires:c.fires??[],places:new Map(),beds:new Map(),company:new Map(c.army.company.map((id,i)=>[id,i]))};
 restLayouts.set(c,layout);return layout;
}
export function socialAtArmyCamp(s,p,n,order,dt,api){
 const camp=warCampForActor(s,p,api);
 if(!camp?.army||camp.status!=='ready'||api.night?.(s)||camp.security?.alarm?.until>s.time||
  distance(n,camp)>camp.radius+3||!campNum(order)||distance(order,camp)>camp.radius+1)return false;
 const book=fieldRestLayout(s,camp),i=book.company.get(n.id),fires=book.fires;
 if(i==null||!fires.length)return false;
 const fire=fires[i%fires.length],row=Math.floor(i/fires.length);
 if(!book.places.has(i)){
  const a=row*2.39996323,d=1.05+Math.floor(row/8)*.82;
  const point={x:fire.x+Math.cos(a)*d,y:fire.y+Math.sin(a)*d,inside:null};
  book.places.set(i,api.blocked?.(s,point.x,point.y)?null:point);
 }
 const spot=book.places.get(i);if(!spot)return false;
 n.bed=false;delete n.fieldAsleep;
 if(distance(n,spot)>.53||n.inside)campRestWalk(s,camp,n,spot,dt,2.55,'social',api);
 else finishRestTrip(camp,'social',n);
 if(distance(n,spot)<=.53&&!n.inside&&(camp.nextFireTalk??0)<s.time&&row%4===0){
  const lines=['Good to get off my feet.','Save a place by the fire for the others.','Think we’ll get a quiet night?','I’ll put another log on.','Good work today.'];
  api.speech?.(s,n,lines[Math.floor(s.time*3+i)%lines.length],'talk');
  camp.nextFireTalk=s.time+3.6+(i%4)*.35;
 }
 return true;
}
export function restAtArmyCamp(s,p,n,dt,api){
 const camp=warCampForActor(s,p,api);
 if(!camp?.army||!api.night?.(s)||camp.security?.alarm?.until>s.time||distance(n,camp)>camp.radius+8||n.warLastHostileHit>s.time-3){
  if(n.fieldAsleep){n.bed=false;delete n.fieldAsleep;}
  return false;
 }
 const book=fieldRestLayout(s,camp),i=book.company.get(n.id);
 if(i==null)return false;
 const tent=book.tents[Math.floor(i/4)];
 const building=s.buildings[tent?.building];
 if(!campLive(building))return false;
 if(!book.beds.has(building.id))book.beds.set(building.id,api.fieldBeds?.(s,building)??[]);
 const cot=book.beds.get(building.id)[i%4];
 if(!cot)return false;
 if(n.inside===building.id&&distance(n,cot)<.16||campRestWalk(s,camp,n,cot,dt,2.5,'bed',api)&&n.inside===building.id){
  finishRestTrip(camp,'bed',n);n.bed=true;n.fieldAsleep=true;
 }
 return true;
}
function campClaimsSite(s,camp,x,y,api){
 const p=s.players?.[camp.owner];
 return (!api.canGround||api.canGround(s,p,x,y,.1))&&!roadAt(s,x,y)&&!wetPlacementFootprint(s,x+.5,y+.5,.16);
}
function campResourceAt(s,x,y){
 if(resourceAt(s,x,y)==='grass'){
  const n=resourceNodeAt(s,x,y);
  if(n&&n.amount>=1)return 'grass';
 }
 const q=resourceNodeAt(s,x,y,{raw:true});
 return (timberKind(q?.kind)||['stone','bush','spring'].includes(q?.kind))?q.kind:null;
}
function campTilesNear(at,r){
 const v=[];
 for(let y=Math.floor(at.y-r);y<=Math.floor(at.y+r);y++)for(let x=Math.floor(at.x-r);x<=Math.floor(at.x+r);x++){
  const d=distance({x:x+.5,y:y+.5},at);if(d<=r)v.push({x,y,d});
 }
 return v;
}
// Clear the exact blockers the building check sees. Otherwise a crew with
// sufficient supplies can spend its shift harvesting the center while an
// obstructed perimeter gate or tent is outside its local resource search.
function campBlockerTiles(q){
 if(q.kind==='wall'||q.kind==='gate')return [.28,.5,.72].map(t=>{const px=q.a.x+t*(q.b.x-q.a.x),py=q.a.y+t*(q.b.y-q.a.y);return {x:Math.floor(px),y:Math.floor(py),px,py};});
 return campTilesNear(q,campProjectRadius(q)+.31);
}
const campTileKind={wood:['tree','stump','sapling','deadTree','deadStump','fallenTree'],fiber:['bush','grass'],stone:['stone']};
function campChooseResource(s,n,camp,need,api){
 const taken=new Set(Object.values(s.people??{}).flatMap(w=>w!==n&&w.warTrapper?.camp===camp.id&&w.warTrapper?.target?[w.warTrapper.target]:[]));
 const eligible=camp.projects.filter(o=>o.progress==='pending'&&campWorkerProject(n,camp,o));
 const priority=camp.army?[...eligible].sort((a,b)=>{
  const weight=q=>q.kind==='warCommand'?-18:q.kind==='gate'?-8:q.kind==='wall'?3:0;
  return distance(n,a)-distance(n,b)+weight(a)-weight(b);
 }).slice(0,15):eligible.slice(0,11);
 const blockers=new Map();
 const workList=camp.army?[...priority,...eligible.filter(q=>!priority.includes(q)).sort((a,b)=>distance(n,a)-distance(n,b)).slice(0,30)]:priority;
 for(const [i,project] of workList.entries())for(const tile of campBlockerTiles(project)){
  const key=cellKey(tile.x,tile.y);
  const legal=()=>camp.army?!roadAt(s,tile.x,tile.y)&&!wetPlacementFootprint(s,tile.x+.5,tile.y+.5,.12):
   tile.px==null?campClaimsSite(s,camp,tile.x,tile.y,api):campTile(s,s.players?.[camp.owner],tile.px,tile.py,.10,api);
  if(blockers.has(key)||taken.has(key)||(camp.skip??={})[key]>s.time||!(camp.army&&(project.kind==='wall'||project.kind==='gate')?fieldWallResource(s,project,tile.x,tile.y):campResourceAt(s,tile.x,tile.y))||!legal())continue;
  blockers.set(key,distance(n,{x:tile.x+.5,y:tile.y+.5})+i*.32);
 }
 if(blockers.size)return [...blockers].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]))[0][0];
 const centerOf=priority[0]??camp;
 const required=Object.entries(need??{}).filter(([k,v])=>v>0&&campTileKind[k]).map(([k])=>k);
 if(!required.length)return null;
 const origin=campContains(camp,n,1)?n:centerOf;
 const rows=campTilesNear(origin,camp.army?10:12).sort((a,b)=>a.d-b.d);
 if(camp.army&&(camp.searchAt??0)<=s.time){
  const reach=(camp.searchBand??0)%2?camp.army.range:Math.min(21,camp.army.range);
  camp.searchBand=(camp.searchBand??0)+1;camp.searchAt=s.time+.16;
  rows.push(...campTilesNear(camp,reach).filter(q=>distance({x:q.x+.5,y:q.y+.5},origin)>10).map(q=>({...q,d:distance({x:q.x+.5,y:q.y+.5},n)})).sort((a,b)=>a.d-b.d));
 }
 let best=null;
 for(const q of rows){
  const key=cellKey(q.x,q.y);
  if(taken.has(key)||(camp.skip??={})[key]>s.time)continue;
  const kind=campResourceAt(s,q.x,q.y);if(!kind)continue;
  const onPlot=priority.some(v=>distance(v,{x:q.x+.5,y:q.y+.5})<=campProjectRadius(v)+.32);
  if(!onPlot&&required.length&&!required.some(k=>campTileKind[k].includes(kind)))continue;
  if(!campClaimsSite(s,camp,q.x,q.y,api))continue;
  const score=q.d+(onPlot?-5:0);
  if(!best||score<best.score)best={key,score};
  if(best&&q.d>=best.score+5)break;
 }
 return best?.key??null;
}
const campProjectRadius=q=>q.radius??(q.kind==='warCommand'?1.32:q.kind==='warTent'?WAR_TENT_RADIUS:q.kind==='wall'||q.kind==='gate'?1.01:.59);
const campContains=(camp,p,extra=0)=>distance(camp,p)<=camp.radius+extra;
const campCostGap=(camp,q)=>Object.fromEntries(Object.entries(q.cost).map(([k,v])=>[k,Math.max(0,v-(camp.supplies[k]??0))]).filter(([,v])=>v));
function fieldWallResource(s,q,x,y){
 const kind=campResourceAt(s,x,y);
 if(!kind)return false;
 const p=kind==='grass'?resourceNodeAt(s,x,y):resourcePositionAt(s,x,y);
 if(!campNum(p))return false;
 const ax=q.b.x-q.a.x,ay=q.b.y-q.a.y;
 const tt=((p.x-q.a.x)*ax+(p.y-q.a.y)*ay)/Math.max(.01,ax*ax+ay*ay);
 const t=Math.max(.03,Math.min(.97,tt));
 return Math.hypot(p.x-q.a.x-t*ax,p.y-q.a.y-t*ay)<(timberKind(kind)?.78:kind==='grass'?.50:.67);
}
function campSiteClear(s,camp,q,api){
 const wall=q.kind==='wall'||q.kind==='gate';
 if(wall){
  if(s.walls?.[q.segment])return false;
  if(q.labor===0&&[...Object.values(s.players??{}),...Object.values(s.people??{}),...Object.values(s.foes??{})].some(n=>{
   if(!campLive(n)||n.ghost||n.inside)return false;
   const dx=q.b.x-q.a.x,dy=q.b.y-q.a.y,t=Math.max(0,Math.min(1,((n.x-q.a.x)*dx+(n.y-q.a.y)*dy)/Math.max(.01,dx*dx+dy*dy)));
   return Math.hypot(n.x-q.a.x-t*dx,n.y-q.a.y-t*dy)<.48;
  }))return false;
  for(const t of [.28,.5,.72]){
   const x=q.a.x+t*(q.b.x-q.a.x),y=q.a.y+t*(q.b.y-q.a.y);
   const ground=camp.army&&api.perimeterGround?{...api,canGround:(s,p,x,y,r)=>api.perimeterGround(s,p,x,y,r,camp,q)}:api;
   if(!campTile(s,s.players?.[camp.owner],x,y,.10,ground))return false;
   if(camp.army?fieldWallResource(s,q,Math.floor(x),Math.floor(y)):campResourceAt(s,Math.floor(x),Math.floor(y)))return false;
  }
  return true;
 }
 const r=campProjectRadius(q);
 return campFootprint(s,s.players?.[camp.owner],q,r,api)&&campTilesNear(q,r+.31).every(t=>{
  const kind=campResourceAt(s,t.x,t.y);
  if(!kind)return true;
  if(!camp.army)return false;
  const at=kind==='grass'?resourceNodeAt(s,t.x,t.y):resourcePositionAt(s,t.x,t.y);
  return !campNum(at)||distance(at,q)>r+.06;
 });
}
function campPackages(s,person,camp,q,api,cost){
 if(q.kind==='warCommand'||q.kind==='warTent'){
  const def=WAR_CAMP_BUILD[q.kind],id='wb'+(++s.serial),obj={id,type:q.kind,x:q.x,y:q.y,angle:q.angle??0,radius:q.kind==='warTent'?q.radius??def[2]:def[2],
   hp:100,flag:null,owner:camp.owner,...(camp.army?{fieldCamp:true,fieldBerths:q.berths??0}:{}),stock:{},queue:[],qualities:{},builtCost:{...q.cost},warCamp:camp.id,...(s.captainTentsVersion===1?{openTent:true}:{door:{hp:35,open:true,locked:false}})};
  if(api.clearForBuilding&&!api.clearForBuilding(s,obj))return false;
  s.buildings[id]=obj;
  if(q.kind==='warCommand'){
   camp.command.id=id;
   const bounds=architectureBounds(obj),a=obj.angle;
   camp.table={x:obj.x+Math.cos(a)*bounds.w*.08,y:obj.y+Math.sin(a)*bounds.w*.08};
  }
  q.building=id;
 }else if(q.kind==='wall'||q.kind==='gate'){
  const piece={id:q.segment,a:q.a,b:q.b,x:q.x,y:q.y,kind:'wood',flag:null,owner:camp.owner,hp:45,warCamp:camp.id};
  if(q.kind==='gate'){
   piece.gate={span:'single',open:true,side:q.side,dx:q.dx,dy:q.dy};
   camp.gates[q.side].built=true;
  }
  (s.walls??={})[piece.id]=piece;
 }else if(q.kind==='musterBell')camp.bell={...camp.bell,built:true};
 else if(q.kind==='campfire')camp.fires.push({id:q.id,kind:'warFire',x:q.x,y:q.y,group:q.group});
 for(const [k,n] of Object.entries(cost))campDispose(camp.supplies,k,-n);
 campBump(s,api);campNote(s,api,'war.camp_built',{camp:camp.id,component:q.kind,project:q.id,x:q.x,y:q.y});
 return true;
}
function campBuildTick(s,n,camp,dt,api){
 const t=n.warTrapper;
 // A stale claimant cannot prevent another Trapper finishing a project.
 const candidates=camp.projects.filter(q=>q.progress==='pending'&&campWorkerProject(n,camp,q)&&!(q.retries?.[n.id]>s.time)&&(!q.worker||q.worker===n.id||!campLive(s.people[q.worker])||q.holdUntil<=s.time));
 let q=candidates.find(o=>o.id===t.project),checked=0;
 if(!q&&camp.army)candidates.sort((a,b)=>Number(b.kind==='warCommand')-Number(a.kind==='warCommand')+ (a.kind==='warCommand'||b.kind==='warCommand'?0:Math.sign(distance(n,a)-distance(n,b))));
 const ready=project=>{
  if(Object.keys(campCostGap(camp,project)).length||project.kind==='musterBell'&&!camp.command.id)return false;
  if(camp.army&&project.kind==='wall'&&Object.values(camp.gates).some(g=>!g.built))return false;
  if(!camp.army)return campSiteClear(s,camp,project,api);
  const checks=campWorkFrame(s,camp).checks,old=checks.get(project.id);
  if(old?.revision===s.mapRevision&&old!==undefined)return old.clear;
  let clear=campSiteClear(s,camp,project,api);
  if(clear&&project.kind==='wall'){
   // Leave a short access gap beside uncleared solid roots/stone, rather
   // than hemming the gatherer in between two nearly joined segments.
   const endsTurn=v=>(Math.abs(project.a.x-project.b.x)<.01)!==(Math.abs(v.a.x-v.b.x)<.01);
   clear=!camp.projects.some(v=>v.kind==='wall'&&v!==project&&v.progress==='pending'&&distance(v,project)<2.9&&endsTurn(v)&&
    campBlockerTiles(v).some(t=>campResourceAt(s,t.x,t.y)!=='grass'&&fieldWallResource(s,v,t.x,t.y)));
  }
  checks.set(project.id,{revision:s.mapRevision,clear});return clear;
 };
 if(q&&!ready(q))q=null;
 if(!q)for(const candidate of candidates){
  if(checked++>=(camp.army?38:14))break;
  if(ready(candidate)){q=candidate;break;}
 }
 if(!q){delete t.project;return false;}
 t.project=q.id;q.worker=n.id;q.holdUntil=s.time+4;
 const rampart=q.kind==='wall'||q.kind==='gate',range=rampart?1.38:campProjectRadius(q)+.53;
 const at=rampart?{x:q.x-q.dx*.85,y:q.y-q.dy*.85}:q;
 if(camp.army){
  const gap=distance(n,at);
  if(t.workTry?.id!==q.id||gap<t.workTry.gap-.2)t.workTry={id:q.id,gap,until:s.time+9};
  if(t.workTry.until<s.time&&gap>range){
   delete t.workTry;delete t.project;delete q.worker;q.holdUntil=s.time;
   (q.retries??={})[n.id]=s.time+15;
   return false;
  }
 }
 if(distance(n,q)>range&&!api.walk(s,n,at,dt,2.8))return true;
 if(rampart&&distance(n,q)<.46&&!api.walk(s,n,at,dt,2.18))return true;
 api.workLoopPose?.(s,n,'hammer',q);
 q.work+=Math.min(dt,.35);
 if(q.work+1e-6<q.labor)return true;
 if(!campPackages(s,n,camp,q,api,q.cost)){q.holdUntil=s.time;delete t.project;return true;}
 delete t.project;delete q.worker;delete q.holdUntil;q.progress='built';q.work=q.labor;
 if(camp.projects.every(o=>o.progress==='built'))camp.status='ready';
 return true;
}
export function supplyWarCamp(s,p,a,api={}){
 const c=warCampForActor(s,p,api);
 if(!c||!campHero(p)||distance(p,c.supplyAt??c)>3.0)return campNo('Stand at your siege camp’s supply point.');
 if(!(isEdibleFood(a.item)||['wood','stone','ore','fiber','water'].includes(a.item))||!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>300)
  return campNo('Choose 1–300 camp supplies.');
 if((p.pack?.[a.item]??0)<a.quantity)return campNo('You do not have that much in your pack.');
 if((c.supplies[a.item]??0)+a.quantity>(s.expandedStorage===1?2000:1000))return campNo('The camp cannot stack any more of that supply.');
 campDispose(p.pack,a.item,-a.quantity);campDispose(c.supplies,a.item,a.quantity);
 return campOk(a.quantity+' '+a.item+' delivered to the siege camp.');
}
function campLoadCargo(n,pack){
 n.pack??={};const cargo=(n.warTrapper.supplyCarry??={});
 for(const [k,v] of Object.entries(pack)){
  campDispose(n.pack,k,v);campDispose(cargo,k,v);
 }
}
function campStoreErrand(s,n,camp,need,dt,api){
 if(!api.buildingsOf||!api.freeAt)return false;
 const t=n.warTrapper,base=s.buildings[n.unit?.base??n.flag];
 const other=Object.values(s.people??{}).filter(w=>w!==n&&campTrapper(w)&&w.warTrapper?.camp===camp.id);
 const incoming=(item,planned=true)=>other.reduce((sum,w)=>{
  const a=w.warTrapper,job=a.supplyPickup;
  return sum+(a.supplyCarry?.[item]??0)+(planned&&job?.item===item&&job.until>s.time?job.count:0);
 },0);
 let pickup=t.supplyPickup;const store=pickup&&s.buildings[pickup.store];
 if(pickup&&(!campLive(store)||pickup.until<=s.time||!need[pickup.item])){
  delete t.supplyPickup;pickup=null;t.supplyAfter=s.time+3;
 }
 if(!pickup){
  if(!campLive(base)||(t.supplyAfter??0)>s.time)return false;
  // Do not seize caravan reservations or borrow from another town. A
  // distant field camp still depends on prepared kits and delivered cargo.
  const choices=api.buildingsOf(s,'store',base.flag).filter(b=>distance(b,camp)<=48&&campLive(b));
  const pick=Object.entries(need).map(([item,count])=>[item,Math.min(6,count-incoming(item))]).filter(([,v])=>v>0)
   .flatMap(([item,count])=>choices.filter(b=>api.freeAt(s,b,item)>.9)
   .map(b=>({item,count,store:b.id,gap:distance(b,n)}))).sort((a,b)=>a.gap-b.gap)[0];
  if(!pick){t.supplyAfter=s.time+4;return false;}
  pickup=t.supplyPickup={...pick,until:s.time+28};
 }
 const depot=s.buildings[pickup.store],at=api.atBuilding?.(depot)??depot;
 if(distance(n,at)>.72&&!api.walk(s,n,at,dt,2.8))return true;
 const k=pickup.item,v=Math.min(6,need[k]-incoming(k,false),Math.floor(api.freeAt(s,depot,k)));
 if(v>0){campDispose(depot.stock,k,-v);campLoadCargo(n,{[k]:v});api.workCargo?.(s,n,k);api.startWorkPose?.(s,n,'pickup',.33,at,k);}
 delete t.supplyPickup;t.supplyAfter=s.time+2;
 return true;
}
function campGatherTick(s,n,camp,dt,api){
 const t=n.warTrapper;
 if(api.gatheringBusy?.(s,n)||t.supplyCarry&&n.workPose?.kind==='pickup'&&n.workPose.until>s.time)return true;
 const loaded=Object.values(t.supplyCarry??{}).reduce((a,b)=>a+b,0);
 if(t.supplyCarry&&(!camp.army||camp.status==='ready'||t.returnCargo||loaded>=12||(t.handfuls??0)>=4)){
  const to=camp.supplyAt??camp,cargo=Object.keys(t.supplyCarry)[0];api.workCargo?.(s,n,cargo);
  if(distance(n,to)>1.15&&!api.walk(s,n,to,dt,2.8))return true;
  for(const [k,count] of Object.entries(t.supplyCarry)){
   const loaded=Math.min(count,n.pack?.[k]??0);
   if(loaded){campDispose(n.pack,k,-loaded);campDispose(camp.supplies,k,loaded);}
  }
  delete t.supplyCarry;delete t.returnCargo;delete t.handfuls;api.workCargo?.(s,n,null);if(cargo)api.startWorkPose?.(s,n,'drop',.28,to,cargo);return true;
 }
 if((t.nextGather??0)>s.time&&!t.target)return false;
 if(t.target&&!t.arriveBy)t.arriveBy=s.time+16;
 if(t.target&&t.arriveBy<=s.time){
  const key=t.target;camp.skip[key]=s.time+(camp.army?4:18);
  if(camp.army){t.failedAccess={key,count:t.failedAccess?.key===key?t.failedAccess.count+1:1};delete t.approach;}
  delete t.target;delete t.arriveBy;
 }
 if(!t.target){
  const next=camp.projects.find(q=>q.progress==='pending'&&q.kind!=='musterBell'&&campWorkerProject(n,camp,q))??camp.projects.find(q=>q.progress==='pending'&&campWorkerProject(n,camp,q));
  if(!next){if(loaded){t.returnCargo=true;return true;}return false;}
  const fallbackNeed=campCostGap(camp,next),bell=camp.command.id&&camp.projects.find(q=>q.progress==='pending'&&q.kind==='musterBell');
  const need=bell?{...fallbackNeed,...campCostGap(camp,bell)}:fallbackNeed;
  if(camp.army){
   const bills={};
   for(const q of camp.projects.filter(q=>q.progress==='pending'&&campWorkerProject(n,camp,q)).slice(0,18))
    for(const [k,v] of Object.entries(q.cost))bills[k]=(bills[k]??0)+v;
   for(const [k,v] of Object.entries(bills))need[k]=Math.max(need[k]??0,v-(camp.supplies[k]??0));
  }
  if(t.supplyPickup&&campStoreErrand(s,n,camp,need,dt,api))return true;
  t.target=campChooseResource(s,n,camp,need,api);
  if(!t.target){
   if(loaded){t.returnCargo=true;return true;}
   if(campStoreErrand(s,n,camp,need,dt,api))return true;
   t.nextGather=s.time+(camp.army?1.7+(n.id.length%7)*.15:1.5);return false;
  }
  const [x,y]=t.target.split(',').map(Number);
  t.arriveBy=s.time+(camp.army?Math.max(16,Math.min(39,distance(n,{x,y})*.55+11)):16);
 }
 const [x,y]=t.target.split(',').map(Number),kind=campResourceAt(s,x,y);
 const at=(kind==='grass'?resourceNodeAt(s,x,y):null)??resourcePositionAt(s,x,y);
 if(!kind){
  delete t.target;delete t.arriveBy;return false;
 }
 if(distance(n,at)>1.47){
  let dest=at;
  if(camp.army){
   if(t.approach?.key!==t.target){
    const heading=Math.atan2(n.y-at.y,n.x-at.x);
    const choices=[1.12,1.37,.82].flatMap(d=>[0,.62,-.62,1.24,-1.24,1.9,-1.9,Math.PI].map(a=>({
     x:at.x+Math.cos(a+heading)*d,y:at.y+Math.sin(a+heading)*d
    }))).filter(q=>!api.blocked?.(s,q.x,q.y)&&!wetPlacementFootprint(s,q.x,q.y,.10));
    const misses=t.failedAccess?.key===t.target?t.failedAccess.count:0;
    const point=choices.sort((a,b)=>distance(n,a)-distance(n,b))[misses%Math.max(1,choices.length)];
    t.approach={key:t.target,point};
   }
   dest=t.approach.point??at;
  }
  if(!api.walk(s,n,dest,dt,2.92))return true;
 }
 if((t.gatherUntil??0)>s.time)return true;
 const pocket={...n,role:null,pack:{},quality:{}};
 const mode=kind==='tree'&&camp.army?'cut':rootedTimber(kind)||kind==='sapling'?'uproot':kind==='stone'?'haul':kind==='spring'?'cap':'cut';
 const err=api.harvest?.(s,pocket,t.target,mode,true,null,.57,n);
 if(err&&kind==='grass'&&distance(n,at)<=1.47&&err!=='Walk within reach first.'&&camp.projects.some(o=>o.progress==='pending'&&campBlockerTiles(o).some(v=>cellKey(v.x,v.y)===t.target))){
  // Save older terrain revisions where fenced or shadowed grass is not
  // harvestable through the ordinary cursor; clearing it earns nothing.
  s.nodes[t.target]={kind:'clear',ready:0};campBump(s,api);delete t.target;delete t.arriveBy;
 }
 if(!err&&Object.keys(pocket.pack).length){
  campLoadCargo(n,pocket.pack);
  if(camp.army){t.handfuls=(t.handfuls??0)+1;api.workCargo?.(s,n,Object.keys(t.supplyCarry)[0]);}
  delete t.target;delete t.arriveBy;delete t.failedAccess;
 }
 if(camp.army&&err&&t.target){
  const k=t.target;
  if(t.failedHarvest?.key!==k)t.failedHarvest={key:k,count:0};
  if(++t.failedHarvest.count>=2){
   (camp.skip??={})[k]=s.time+6;
   delete t.target;delete t.arriveBy;delete t.approach;delete t.failedHarvest;
  }
 }else delete t.failedHarvest;
 t.gatherUntil=s.time+.57;if(t.target&&!err)t.arriveBy=s.time+16;
 return true;
}

function campTableActive(s,c){
 return campLive(s.buildings?.[c?.command?.id]);
}
export function warCampStation(s,p,kind,api={}){
 const c=warCampForActor(s,p,api);
 if(!c||!campHero(p)||!campTableActive(s,c))return null;
 if(kind==='table')return p.inside===c.command.id&&distance(p,c.table)<1.25?c:null;
 if(kind==='bell')return c.bell.built&&!p.inside&&distance(p,c.bell)<1.8?c:null;
 return null;
}
export function warCampView(s,p,api={}){
 const c=warCampForActor(s,p,api);if(!c)return null;
 const gates=Object.fromEntries(Object.entries(c.gates).map(([k,v])=>[k,{...v,built:v.built&&!!s.walls?.[v.id],open:s.walls?.[v.id]?.gate?.open??false}]));
 const next=c.projects.find(o=>o.progress==='pending');
 return {id:c.id,owner:c.owner,x:c.x,y:c.y,radius:c.radius,status:c.status,
  command:c.command,table:c.table,bell:c.bell,supplyAt:c.supplyAt??{x:c.x,y:c.y},gates,
  nearSupply:!p.inside&&distance(p,c.supplyAt??c)<3,nearTable:!!warCampStation(s,p,'table',api),nearBell:!!warCampStation(s,p,'bell',api),
  ...(c.army?{army:{beds:c.army.beds,total:c.army.total}}:{}),
  work:{done:c.projects.filter(o=>o.progress==='built').length,total:c.projects.length,next:next?.kind??null,missing:next?campCostGap(c,next):{}},
  supplies:c.supplies,siege:warSiegeView(s,p,api),...(api.overview?{}:{map:campMapView(s,p,c,api)})};
}
export function warCampObjects(s){
 if(Array.isArray(s.warCampObjectsView))return s.warCampObjectsView;
 if(Array.isArray(s.warObjects))return s.warObjects;
 return [...Object.values(s.warCamps??{}).flatMap(c=>[
  ...c.fires,
  ...c.projects.filter(o=>o.progress==='pending'&&(o.worker||o.work>0)).map(o=>({
   id:o.id,kind:'warSite',artKind:o.kind,x:o.x,y:o.y,angle:o.angle,a:o.a,b:o.b,
   radius:o.radius??campProjectRadius(o),progress:o.work,labor:o.labor
  })),
  ...(c.bell.built?[{...c.bell,id:c.id+':bell'}]:[])
 ]),...Object.values(s.warSiege??{}).filter(campLive)];
}
export function warNearestGate(s,p){
 if(!campHero(p)||p.inside)return null;
 return Object.values(s.walls??{}).filter(w=>w.gate&&distance(w,p)<1.65).sort((a,b)=>distance(a,p)-distance(b,p))[0]??null;
}
export function toggleWarGate(s,p,a,api={}){
 const gate=s.walls?.[typeof a==='string'?a:a?.id];if(!gate?.gate||!campHero(p)||p.inside||distance(gate,p)>1.7)return campNo('Stand outside beside the gate to use it.');
 if(!campOwner(s,p,gate.owner,api))return campNo('Only this gate’s faction may operate it.');
 const linked=[gate,...Object.values(s.walls).filter(w=>w.gate?.pairedWith===gate.id||w.id===gate.gate.pairedWith)];
 const open=!gate.gate.open;
 if(!open&&linked.some(w=>[...Object.values(s.players??{}),...Object.values(s.people??{}),...Object.values(s.foes??{})].some(n=>campLive(n)&&distance(n,w)<.53)))
  return campNo('Someone is in the gateway.');
 for(const w of linked)w.gate.open=open;
 campBump(s,api);return campOk(open?'Gate opened.':'Gate closed.');
}
export const warGateMaterials=(s,span)=>s.freePlay===true?{}:s.constructionCostVersion===1?realmCost(s,{wood:span==='single'?3:7},'constructionCost'):{wood:span==='single'?3:7};
export function replaceWarGate(s,p,a,api={}){
 const w=s.walls?.[a.id],owner=w?.owner??s.buildings?.[w?.flag]?.owner;
 if(!campOwner(s,p,owner,api)||p.inside||!w||w.gate||distance(w,p)>4.5)return campNo('Stand beside a wall section you are authorized to replace.');
 if(!['single','double'].includes(a.span))return campNo('Choose a single or double gate.');
 const charge=warGateMaterials(s,a.span).wood??0;
 if((p.pack?.wood??0)<charge)return campNo('You need '+charge+' wood in your pack.');
 const dx=w.b.x!==w.a.x?0:1,dy=dx?0:1;
 let second=null;
 if(a.span==='double'){
  const offset=[2,-2].find(step=>!Object.values(s.walls).some(q=>q.id!==w.id&&distance(q,{x:w.x+step*dx,y:w.y+step*dy})<1.05)&&campTile(s,p,w.x+step*dx,w.y+step*dy,1.0,api));
  if(offset===undefined)return campNo('A double gate needs clear land for its inner door.');
  const x=w.x+offset*dx,y=w.y+offset*dy,a={x:w.a.x+offset*dx,y:w.a.y+offset*dy},b={x:w.b.x+offset*dx,y:w.b.y+offset*dy};
  const [seg]=wallRun(a,b);if(!seg||s.walls[seg.id])return campNo('The inner doorway overlaps a wall.');
  const [left,right]=[wallRun(w.a,a)[0],wallRun(w.b,b)[0]];
  if(!left||!right||s.walls[left.id]||s.walls[right.id]||[left,right].some(q=>!campTile(s,p,q.x,q.y,.26,api)))return campNo('The gatehouse needs clear flanks.');
  for(const side of [left,right])s.walls[side.id]={...side,kind:'wood',hp:65,flag:w.flag,owner,warCamp:w.warCamp};
  second={...seg,x,y,kind:'wood',hp:65,flag:w.flag,owner,warCamp:w.warCamp,gate:{span:'double',open:false,pairedWith:w.id,dx,dy}};
  reinforceFortGate(second);
  s.walls[second.id]=second;
 }
 w.owner=owner;w.hp=Math.max(w.hp??45,65);w.gate={span:a.span,open:false,dx,dy,...(second?{pairedWith:second.id}:{})};
 reinforceFortGate(w);
 if(charge)campDispose(p.pack,'wood',-charge);campBump(s,api);
 return campOk(a.span==='double'?'Built a two-door gatehouse.':'Replaced the wall section with a gate.');
}

const campMapCache=new WeakMap();
function campMapView(s,p,c,api){
 if(!campTableActive(s,c)||!warCampStation(s,p,'table',api)&&!(api.planAccess===true&&p.inside===c.command.id))return null;
 const radius=30,size=3,key=[c.id,s.mapRevision??0].join('/');
 let cache=campMapCache.get(s);
 if(cache?.key!==key){
  const tiles=[];const center={x:c.x,y:c.y};
  for(let y=-radius;y<radius;y+=size)for(let x=-radius;x<radius;x+=size){
   const i=Math.floor(x+c.x),j=Math.floor(y+c.y);
   const raw=terrain(s,i+1,j+1);
   const kind=roadAt(s,i+1,j+1)?'road':['deep','water','ocean','river','sea'].includes(raw)?'water':raw==='forest'?'forest':
    ['peak','mountain','cliff','rock'].includes(raw)?'rock':['sand','desert','coast'].includes(raw)?'sand':['snow','tundra','ice'].includes(raw)?'snow':'grass';
   tiles.push({x:c.x+x,y:c.y+y,size,kind});
  }
  cache={key,tiles,center,radius};campMapCache.set(s,cache);
 }
 const marks=Object.values(c.sightings??{}).filter(o=>o.until>s.time).map(({x,y,name})=>({x,y,name,kind:'hostile'}));
 for(const t of Object.values(s.director?.towns??{})){
  const b=s.buildings?.[t.flag];if(!campLive(b)||distance(c,b)>cache.radius)continue;
  const status=api.knownSettlement?.(s,p,t,b);
  if(status==='friendly'||status==='hostile')marks.push({x:b.x,y:b.y,name:t.name??'Settlement',kind:status==='friendly'?'friendlySettlement':'hostileSettlement'});
 }
 for(const n of Object.values(s.people??{})){
  if(!campLive(n)||!campContains(c,n)||!(n.warTrapper?.camp===c.id||api.friendlyGuard?.(s,p,n)))continue;
  if(marks.length<28)marks.push({x:n.x,y:n.y,name:n.name??'Camp defender',kind:'friendly'});
 }
 return {center:cache.center,radius:cache.radius,tiles:cache.tiles,marks};
}
function campSightCheck(s,n,c,api){
 if((c.nextSight??0)>s.time)return;
 c.nextSight=s.time+.5;
 for(const [id,o] of Object.entries(c.sightings??{}))if(o.until<s.time)delete c.sightings[id];
 if(!api.findWarThreat)return;
 const hostile=api.findWarThreat(s,n,10);
 if(hostile&&campContains(c,hostile,18)){
  c.sightings[hostile.id]={x:hostile.x,y:hostile.y,name:hostile.name??'Hostile sighting',until:s.time+50};
  if(Object.keys(c.sightings).length>14)delete c.sightings[Object.keys(c.sightings)[0]];
 }
}

export function inspectWarSiegePlacement(s,p,a,api={}){
 const spec=Object.hasOwn(WAR_SIEGE_KITS,a.item)?WAR_SIEGE_KITS[a.item]:null,at={x:a.x,y:a.y};
 const fixture=spec?{...at,kind:spec.kind,yardKind:spec.kind,item:a.item,w:furnitureItem(a.item)?.w??spec.radius*2,d:furnitureItem(a.item)?.d??spec.radius*2,angle:Number.isFinite(a.angle)?a.angle%(2*Math.PI):0}:null;
 const reject=reason=>({ok:false,reason,fixture,outdoor:true});
 if(!spec||!campHero(p)||p.inside||!campNum(at)||distance(p,at)>4.5||api.canCommand&&!api.canCommand(s,p))
  return reject('Place siege furniture within reach and outdoors as a ruler or captain.');
 const camp=warCampForActor(s,p,api);
 if(spec.kind==='musterBell'&&(!camp||distance(camp.command,at)>4||camp.bell.built))
  return reject('The muster bell belongs next to your camp’s command tent, one per camp.');
 if((p.pack?.[a.item]??0)<1)return reject('Craft the siege kit at a joinery first.');
 if(!campFootprint(s,p,at,spec.radius,api)||wallBlocks(s,at.x,at.y,spec.radius+.3)||
  campTilesNear(at,spec.radius+.15).some(q=>campResourceAt(s,q.x,q.y))||
  warCampObjects(s).some(q=>distance(q,at)<(siegeKinds[q.kind]?.radius??.55)+spec.radius+.4)||
  Object.values(s.warCamps??{}).some(c=>c.projects.some(q=>q.progress==='pending'&&!(c===camp&&spec.kind==='musterBell'&&q.kind==='musterBell')&&distance(q,at)<spec.radius+campProjectRadius(q)+.35))||
  Object.values(s.warSiege??{}).filter(q=>q.owner===p.role&&campLive(q)).length>=10)
   return reject('Choose clear, level ground away from walls, camp projects and machinery; at most ten kits per commander.');
 return {ok:true,fixture,outdoor:true,spec,camp};
}
export function placeWarSiege(s,p,a,api={}){
 const fit=inspectWarSiegePlacement(s,p,a,api);if(!fit.ok)return campNo(fit.reason);
 const {spec,camp}=fit,at={x:a.x,y:a.y},free=s.freePlay===true;
 if(spec.kind==='musterBell'){
  const job=camp.projects.find(q=>q.kind==='musterBell'&&q.progress==='pending');if(!job)return campNo('There is already a camp bell here.');
  if(free&&!campSiteClear(s,camp,{...job,...at},api))return campNo('Clear the bell footprint first.');
  Object.assign(camp.bell,at);
  Object.assign(job,at,{cost:{},work:free?job.labor:0});
  if(free&&campPackages(s,p,camp,job,api,{})){
   delete job.worker;delete job.holdUntil;job.progress='built';
   if(camp.projects.every(o=>o.progress==='built'))camp.status='ready';
  }
 }else{
  const id='siege'+(++s.serial);
  (s.warSiege??={})[id]={id,...at,owner:p.role,kind:spec.kind,item:a.item,name:spec.name,radius:spec.radius,hp:spec.hp,hpMax:spec.hp,
   angle:Number.isFinite(a.angle)?a.angle%(2*Math.PI):0,fieldPlan:api.siegeFieldPlan?.(s,p,at)??null,labor:spec.labor,progress:free?spec.labor:0,crew:[],needCrew:spec.crew,order:null,placed:s.time};
 }
 campDispose(p.pack,a.item,-1);campBump(s,api);
 return campOk(free?spec.name+' placed in Free Play.':spec.name+' site staked. Sappers will assemble and man it.');
}
export function warSiegeView(s,p,api={}){
 return Object.values(s.warSiege??{}).filter(q=>campLive(q)&&campOwner(s,p,q.owner,api)&&distance(p,q)<85)
  .map(({id,kind,x,y,owner,name,crew,needCrew,progress,labor,hp,hpMax,order})=>({id,kind,x,y,owner,name,crew,needCrew,progress,labor,hp,hpMax,order}));
}
export function orderWarSiege(s,p,id,order,api={}){
 const q=s.warSiege?.[id];
 if(!campLive(q)||!campOwner(s,p,q.owner,api)||q.progress<q.labor)return campNo('Select an assembled siege machine you command.');
 const spec=typeof order==='string'?{maneuver:order}:order;
 if(!spec||!['march','charge','hold','fallBack','retreat','fall back'].includes(spec.maneuver))return campNo('Choose a recognized siege order.');
 if(!p)return campNo('No commanding ruler was found.');
 const raw=spec.heading??{x:Math.cos(q.angle),y:Math.sin(q.angle)},len=Math.hypot(raw.x,raw.y)||1;
 const heading=campNum(raw)?{x:raw.x/len,y:raw.y/len}:{x:1,y:0};
 q.order={maneuver:spec.maneuver,heading,origin:{x:q.x,y:q.y},king:p.role,at:s.time};
 if(typeof spec.behavior==='string')q.order.behavior=spec.behavior.slice(0,32);
 if(campNum(spec.destination))q.order.destination={x:spec.destination.x,y:spec.destination.y};
 if(typeof spec.fieldPlan==='string'&&q.fieldPlan===spec.fieldPlan)q.order.fieldPlan=spec.fieldPlan;
 return campOk('Siege order relayed.');
}
function campLaunchSiege(s,q,target,spec,api){
 if(q.kind==='warRam')return api.siegeHit?.(s,q,target,spec.impact)??false;
 const shots=s.warSiegeShots??=[];
 if(shots.length>=64||!campNum(target))return false;
 const meters=distance(q,target),delay=Math.max(.35,Math.min(1.8,meters/(q.kind==='warTrebuchet'?22:19)));
 const id='siege-shot'+(++s.serial),landAt=s.time+delay,where=s.buildings?.[target.id]===target?'building':s.walls?.[target.id]===target?'wall':'actor';
 const flight=api.siegeFlightStart?.(s,q,target);
 shots.push({id,kind:q.kind,owner:q.owner,x:q.x,y:q.y,tx:target.x,ty:target.y,born:s.time,at:landAt,where,target:target.id,impact:spec.impact,...(flight?{flight,travel:0}:null)});
 const trace={k:'trace',ref:id,x:q.x,y:q.y,tx:target.x,ty:target.y,t:landAt,born:s.time,line:'ranged',siege:q.kind,arc:Math.min(2.9,.48+meters*.09),...(flight?{flight}:null)};
 (s.fx??=[]).push(trace);if(s.fx.length>45)s.fx.shift();
 return true;
}
export function tickWarSiegeShots(s,api={}){
 const queue=s.warSiegeShots;
 if(!queue?.length)return;
 s.warSiegeShots=queue.filter(q=>{
  if(q.flight&&api.siegeFlight)return api.siegeFlight(s,q);
  if(q.at>s.time)return true;
  const target=q.where==='building'?s.buildings?.[q.target]:q.where==='wall'?s.walls?.[q.target]:
   s.people?.[q.target]??s.foes?.[q.target]??Object.values(s.players??{}).find(o=>o.id===q.target);
  const point={x:q.tx,y:q.ty};
  if((q.where==='wall'?target&&(target.hp??1)>0:campLive(target))&&!target.inside&&distance(target,point)<(q.where==='actor'?.86:target.radius??.90))
   api.siegeHit?.(s,{...q,x:q.tx,y:q.ty},target,q.impact);
  else api.siegeMiss?.(s,q);
  return false;
 });
}
function campSiegeList(s,n,api){
 return Object.values(s.warSiege??{}).filter(q=>campLive(q)&&distance(n,q)<=35&&
  (q.owner===n.unit.trapperOwner||api.canControl?.(s,s.players?.[q.owner],n.unit.trapperOwner)));
}
const campCrewAt=(q,i)=>{const d=q.radius+.38,a=q.angle+Math.PI+(i-1.5)*.64;return {x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d};};
function campSiegeTick(s,n,dt,api){
 const t=n.warTrapper,siege=campSiegeList(s,n,api),ready=q=>q.progress>=q.labor;
 for(const q of siege)q.crew=q.crew.filter(id=>campTrapper(s.people[id])&&s.people[id].warTrapper?.siege===q.id);
 let q=siege.find(o=>o.id===t.siege&&o.crew.includes(n.id));
 // Fill out each engine before allocating any crew to the next one.
 if(!q)q=siege.filter(o=>o.crew.length<(ready(o)?o.needCrew:Math.max(2,o.needCrew))).sort((a,b)=>
  Number(b.crew.length>0)-Number(a.crew.length>0)||Number(ready(a))-Number(ready(b))||distance(a,n)-distance(b,n))[0];
 if(!q){delete t.siege;return false;}
 if(!q.crew.includes(n.id))q.crew.push(n.id);
 t.siege=q.id;
 const i=q.crew.indexOf(n.id),at=campCrewAt(q,i);
 if(distance(n,at)>.58){api.walk(s,n,at,dt,2.7);return true;}
 if(!ready(q)){
  api.workLoopPose?.(s,n,'hammer',q);
  q.progress=Math.min(q.labor,q.progress+Math.min(dt,.35));
  if(ready(q)){
   campNote(s,api,'war.siege_assembled',{id:q.id,kind:q.kind,owner:q.owner,x:q.x,y:q.y});
   campBump(s,api);
  }
  return true;
 }
 n.aimX=Math.cos(q.angle);n.aimY=Math.sin(q.angle);
 if(i!==0||q.crew.length<q.needCrew||q.crew.some((id,i)=>distance(s.people[id],campCrewAt(q,i))>1.13))return true;
 const order=q.order,spec=siegeKinds[q.kind];
 if(!order)return true;
 const maneuver=order.maneuver??order.order;
 const destination=order.destination;
 const gap=destination?distance(q,destination):Infinity;
 const mo=gap>1.5&&destination?{x:destination.x-q.x,y:destination.y-q.y}:order.heading;
 const reverse=maneuver==='fallBack'||maneuver==='fall back'||maneuver==='retreat';
 if(mo&&Number.isFinite(mo.x+mo.y)&&Math.hypot(mo.x,mo.y)>.2&&!reverse&&maneuver!=='hold')q.angle=Math.atan2(mo.y,mo.x);
 const target=api.siegeTarget?.(s,q,spec.range,order);
 if(target&&['hold','march','charge','fallBack','fall back'].includes(maneuver)&&(q.nextFire??0)<=s.time){
  if(campLaunchSiege(s,q,target,spec,api)){
   q.nextFire=s.time+spec.delay;
   q.lastFired=s.time;
   return true;
  }
 }
 if(!mo||!['charge','march','retreat','fallBack','fall back'].includes(maneuver)||gap<=1.5)return true;
 if(target&&destination&&!reverse&&q.kind!=='warRam')return true;
 const pace=(maneuver==='charge'?1.11:maneuver==='march'?.76:.86)*Math.min(dt,.25),k=reverse?-1:1;
 const to={x:q.x+Math.cos(q.angle)*pace*k,y:q.y+Math.sin(q.angle)*pace*k};
 const rolling=order.fieldPlan||order.sapper?{...api,allowRoad:true,canGround:api.siegeRollGround}:api;
 if(!campTile(s,s.players?.[q.owner],to.x,to.y,q.radius*.72,rolling)||wallBlocks(s,to.x,to.y,q.radius*.72)||
   campTilesNear(to,q.radius*.68).some(c=>['tree','stone'].includes(campResourceAt(s,c.x,c.y)))||
   Object.values(s.warSiege).some(o=>o!==q&&campLive(o)&&distance(o,to)<o.radius*.80+q.radius*.80))return true;
 q.x=to.x;q.y=to.y;
 return true;
}
function campPatrol(s,n,c,dt,api){
 const t=n.warTrapper,i=(t.patrol??Math.floor(campSeed(s,n.x,n.y,9387)*8))%8;
 const a=i*Math.PI/4,r=c.radius*.65,q={x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r};
 if(distance(n,q)<.8)t.patrol=i+1;
 else api.walk(s,n,q,dt,2.18);
}
export function tickWarTrapper(s,n,dt,api){
 if(!campTrapper(n))return false;
 const t=n.warTrapper??={};
 let c=campEntry(s,t.camp);
 if(!c){
  c=warCampForRole(s,n.unit.trapperOwner);
  if(c&&distance(c,n)<50)t.camp=c.id;
 }
 if(c&&t.camp&&!(c.army&&n.fieldSapper&&t.sapperMode)){
  campSightCheck(s,n,c,api);
  if(api.warTrapperFight?.(s,n,dt))return true;
  if((t.supplyCarry||c.status==='building'&&t.clearance)&&campGatherTick(s,n,c,dt,api))return true;
  if(c.status==='building'&&campBuildTick(s,n,c,dt,api))return true;
  if(c.status==='building'&&!t.clearance&&campGatherTick(s,n,c,dt,api))return true;
 }
 if(t.sapperMode!=='follow'&&t.sapperMode!=='idle'&&campSiegeTick(s,n,dt,api))return true;
 if(t.following){
  const p=s.players?.[t.following];
  if(campHero(p)&&campOwner(s,p,n.unit.trapperOwner,api)){
   const a=(campSeed(s,n.id.length,n.id.split('').reduce((n,v,i)=>n+v.charCodeAt(0)*(i+1),0),9377)*2-1)*Math.PI;
   const d=2.3+Math.abs(Math.sin(a*3))*2.1,at={x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d};
   if(distance(n,at)>1.4)api.walk(s,n,at,dt,4.5);
   return true;
  }
  delete t.following;
 }
 if(c&&t.camp)campPatrol(s,n,c,dt,api);
 else{
  const home=s.buildings?.[n.unit.base];if(campLive(home))api.walk(s,n,api.atBuilding?.(home)??home,dt,2.18);
 }
 return true;
}
