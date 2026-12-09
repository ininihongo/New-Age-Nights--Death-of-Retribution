import {resourcePositionAt} from './world.mjs';
import {timberKind,rootedTimber} from './wildwood.mjs';
import {buildingHasVacancy,buildingWorkerLimit} from './building-levels.mjs';
import {furnitureItem,architectureBounds} from './architecture.mjs';
import {cellKey,distance,hash,terrain,resourceAt,resourceNodeAt,wallRun,wallBlocks,wetPlacementFootprint,foundationFootprint,roadAt,realmCost} from './world.mjs';

export const WAR_CAMP_BUILD={
 warTent:['War tent',{wood:3,fiber:2},.9,1],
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
 api.releaseDuty?.(s,n);n.unit={kind:'trapper',base:b.id,camp:null,stage:'active',trapperOwner:p.role};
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
 const free=(q,radius)=>campFootprint(s,p,q,radius,api)&&distance(q,center)+radius<r-.95&&land.every(b=>distance(b,q)>b.radius+radius+.30);
 const offsets=[2.2,2.65,3.15];
 let bell=null,head=0;
 for(let i=0;i<8&&!bell;i++){
  const angle=base+i*Math.PI/4;
  for(const offset of offsets){
   const q={x:command.x+Math.cos(angle)*offset,y:command.y+Math.sin(angle)*offset};
   if(free(q,.55)){bell=q;head=angle;land.push({...q,radius:.62});break;}
  }
 }
 if(!bell)return null;
 let groupCount=0;
 const candidates=Array.from({length:16},(_,i)=>base+i*Math.PI/8);
 for(const angle of candidates) {
  const q={x:center.x+Math.cos(angle)*(r-3.05),y:center.y+Math.sin(angle)*(r-3.05)};
  if(!free(q,.47))continue;
  const count=2+Math.floor(campSeed(s,q.x,q.y,9372)*3),draft=[];
  for(let i=0;i<count;i++){
   const a=angle+Math.PI+(i-(count-1)/2)*.85,u={x:q.x+Math.cos(a)*2.48,y:q.y+Math.sin(a)*2.48};
   if(free(u,.95)&&distance(u,q)>2.35&&draft.every(b=>distance(b,u)>2.17))
    draft.push({...u,angle:Math.atan2(q.y-u.y,q.x-u.x),radius:.95});
  }
  if(draft.length<2)continue;
  land.push({...q,radius:.48},...draft);
  fields.push({kind:'campfire',...q,cost:{wood:1,stone:1},labor:2,group:groupCount});
  for(const w of draft)fields.push({kind:'warTent',...w,cost:{...WAR_CAMP_BUILD.warTent[1]},labor:5,group:groupCount});
  if(++groupCount>=(roll>.48?2:1))break;
 }
 if(!groupCount)return null;
 return {...ring,command:{...command,angle:head,radius:1.22},bell,fields};
}
function campWorkSeed(s,p,r,layout){
 const camp={id:'warcamp'+(++s.serial),owner:p.role,x:p.x,y:p.y,radius:r,status:'building',supplies:{},
  command:{...layout.command},supplyAt:{...layout.bell},table:{x:layout.command.x,y:layout.command.y},bell:{...layout.bell,kind:'musterBell',built:false},gates:layout.gates,
  projects:[],fires:[],sightings:{},version:1};
 const add=(v)=>{camp.projects.push({...v,cost:s.constructionCostVersion===1?realmCost(s,v.cost,'constructionCost'):{...v.cost},id:camp.id+':'+camp.projects.length,work:0,progress:'pending'});};
 // Delivery apprentices can start even while the perimeter stays unfinished.
 add({kind:'warCommand',...layout.command,cost:{...WAR_CAMP_BUILD.warCommand[1]},labor:8});
 add({kind:'musterBell',...layout.bell,cost:{wood:1,ore:1},labor:5});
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

function campClaimsSite(s,camp,x,y,api){
 const p=s.players?.[camp.owner];
 return (!api.canGround||api.canGround(s,p,x,y,.1))&&!roadAt(s,x,y)&&!wetPlacementFootprint(s,x+.5,y+.5,.16);
}
function campResourceAt(s,x,y){
 if(resourceAt(s,x,y)==='grass')return 'grass';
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
const campTileKind={wood:['tree','stump','sapling','deadTree','deadStump','fallenTree'],fiber:['bush','grass'],stone:['stone']};
function campChooseResource(s,n,camp,need,api){
 const taken=new Set(Object.values(s.people??{}).flatMap(w=>w!==n&&w.warTrapper?.camp===camp.id&&w.warTrapper?.target?[w.warTrapper.target]:[]));
 const priority=camp.projects.filter(o=>o.progress==='pending').slice(0,11);
 const centerOf=priority[0]??camp;
 const required=Object.entries(need??{}).filter(([k,v])=>v>0&&campTileKind[k]).map(([k])=>k);
 const origin=campContains(camp,n,1)?n:centerOf;
 const r=required.length?12:5,rows=campTilesNear(origin,r).sort((a,b)=>a.d-b.d);
 let best=null;
 for(const q of rows){
  const key=cellKey(q.x,q.y);
  if(taken.has(key)||(camp.skip??={})[key]>s.time||!campClaimsSite(s,camp,q.x,q.y,api))continue;
  const kind=campResourceAt(s,q.x,q.y);if(!kind)continue;
  const onPlot=priority.some(v=>distance(v,{x:q.x+.5,y:q.y+.5})<=campProjectRadius(v)+.32);
  if(!onPlot&&required.length&&!required.some(k=>campTileKind[k].includes(kind)))continue;
  if(!onPlot&&!required.length&&!campContains(camp,{x:q.x+.5,y:q.y+.5},-.70))continue;
  const score=q.d+(onPlot?-5:0);
  if(!best||score<best.score)best={key,score};
 }
 return best?.key??null;
}
const campProjectRadius=q=>q.radius??(q.kind==='warCommand'?1.32:q.kind==='warTent'?.98:q.kind==='wall'||q.kind==='gate'?1.01:.59);
const campContains=(camp,p,extra=0)=>distance(camp,p)<=camp.radius+extra;
const campCostGap=(camp,q)=>Object.fromEntries(Object.entries(q.cost).map(([k,v])=>[k,Math.max(0,v-(camp.supplies[k]??0))]).filter(([,v])=>v));
function campSiteClear(s,camp,q,api){
 const wall=q.kind==='wall'||q.kind==='gate';
 if(wall){
  if(s.walls?.[q.segment])return false;
  for(const t of [.28,.5,.72]){
   const x=q.a.x+t*(q.b.x-q.a.x),y=q.a.y+t*(q.b.y-q.a.y);
   if(!campTile(s,s.players?.[camp.owner],x,y,.10,api))return false;
   if(campResourceAt(s,Math.floor(x),Math.floor(y)))return false;
  }
  return true;
 }
 const r=campProjectRadius(q);
 return campFootprint(s,s.players?.[camp.owner],q,r,api)&&campTilesNear(q,r+.31).every(t=>!campResourceAt(s,t.x,t.y));
}
function campPackages(s,person,camp,q,api,cost){
 if(q.kind==='warCommand'||q.kind==='warTent'){
  const def=WAR_CAMP_BUILD[q.kind],id='wb'+(++s.serial),obj={id,type:q.kind,x:q.x,y:q.y,angle:q.angle??0,radius:def[2],
   hp:100,flag:null,owner:camp.owner,stock:{},queue:[],qualities:{},builtCost:{...q.cost},warCamp:camp.id,...(s.captainTentsVersion===1?{openTent:true}:{door:{hp:35,open:true,locked:false}})};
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
 else if(q.kind==='campfire')camp.fires.push({id:q.id,kind:'warFire',x:q.x,y:q.y});
 for(const [k,n] of Object.entries(cost))campDispose(camp.supplies,k,-n);
 campBump(s,api);campNote(s,api,'war.camp_built',{camp:camp.id,component:q.kind,project:q.id,x:q.x,y:q.y});
 return true;
}
function campBuildTick(s,n,camp,dt,api){
 const t=n.warTrapper;
 // A stale claimant cannot prevent another Trapper finishing a project.
 const candidates=camp.projects.filter(q=>q.progress==='pending'&&(!q.worker||q.worker===n.id||!campTrapper(s.people[q.worker])||q.holdUntil<=s.time));
 let q=candidates.find(o=>o.id===t.project),checked=0;
 const ready=project=>Object.keys(campCostGap(camp,project)).length===0&&
  (project.kind!=='musterBell'||camp.command.id)&&campSiteClear(s,camp,project,api);
 if(q&&!ready(q))q=null;
 if(!q)for(const candidate of candidates){
  if(checked++>=14)break;
  if(ready(candidate)){q=candidate;break;}
 }
 if(!q){delete t.project;return false;}
 t.project=q.id;q.worker=n.id;q.holdUntil=s.time+4;
 const rampart=q.kind==='wall'||q.kind==='gate',range=rampart?1.38:campProjectRadius(q)+.53;
 const at=rampart?{x:q.x-q.dx*.85,y:q.y-q.dy*.85}:q;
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
 if(!['wood','stone','ore','fiber','food','water'].includes(a.item)||!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>300)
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
 const t=n.warTrapper,base=s.buildings[n.unit.base];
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
 if(t.supplyCarry){
  const to=camp.supplyAt??camp,cargo=Object.keys(t.supplyCarry)[0];api.workCargo?.(s,n,cargo);
  if(distance(n,to)>1.15&&!api.walk(s,n,to,dt,2.8))return true;
  for(const [k,count] of Object.entries(t.supplyCarry)){
   const loaded=Math.min(count,n.pack?.[k]??0);
   if(loaded){campDispose(n.pack,k,-loaded);campDispose(camp.supplies,k,loaded);}
  }
  delete t.supplyCarry;api.workCargo?.(s,n,null);if(cargo)api.startWorkPose?.(s,n,'drop',.28,to,cargo);return true;
 }
 if((t.nextGather??0)>s.time&&!t.target)return false;
 if(t.target&&!t.arriveBy)t.arriveBy=s.time+16;
 if(t.target&&t.arriveBy<=s.time){
  camp.skip[t.target]=s.time+18;delete t.target;delete t.arriveBy;
 }
 if(!t.target){
  const next=camp.projects.find(q=>q.progress==='pending'&&q.kind!=='musterBell')??camp.projects.find(q=>q.progress==='pending');
  if(!next)return false;
  const fallbackNeed=campCostGap(camp,next),bell=camp.command.id&&camp.projects.find(q=>q.progress==='pending'&&q.kind==='musterBell');
  const need=bell?{...fallbackNeed,...campCostGap(camp,bell)}:fallbackNeed;
  if(t.supplyPickup&&campStoreErrand(s,n,camp,need,dt,api))return true;
  t.target=campChooseResource(s,n,camp,need,api);
  if(!t.target){
   if(campStoreErrand(s,n,camp,need,dt,api))return true;
   t.nextGather=s.time+1.5;return false;
  }
  t.arriveBy=s.time+16;
 }
 const [x,y]=t.target.split(',').map(Number),at=resourcePositionAt(s,x,y);
 const kind=campResourceAt(s,x,y);
 if(!kind){
  delete t.target;delete t.arriveBy;return false;
 }
 if(distance(n,at)>1.47&&!api.walk(s,n,at,dt,2.92))return true;
 if((t.gatherUntil??0)>s.time)return true;
 const pocket={...n,role:null,pack:{},quality:{}};
 const mode=rootedTimber(kind)||kind==='sapling'?'uproot':kind==='stone'?'haul':kind==='spring'?'cap':'cut';
 const err=api.harvest?.(s,pocket,t.target,mode,true,null,.57,n);
 if(err&&kind==='grass'&&s.nodes?.[t.target]?.kind==='grass'){
  // Save older terrain revisions where fenced or shadowed grass is not
  // harvestable through the ordinary cursor; clearing it earns nothing.
  s.nodes[t.target]={kind:'clear',ready:0};campBump(s,api);
 }
 if(!err&&Object.keys(pocket.pack).length){
  campLoadCargo(n,pocket.pack);delete t.target;delete t.arriveBy;
 }
 t.gatherUntil=s.time+.57;t.arriveBy=s.time+16;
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
  work:{done:c.projects.filter(o=>o.progress==='built').length,total:c.projects.length,next:next?.kind??null,missing:next?campCostGap(c,next):{}},
  supplies:c.supplies,siege:warSiegeView(s,p,api),...(api.overview?{}:{map:campMapView(s,p,c,api)})};
}
export function warCampObjects(s){
 if(Array.isArray(s.warCampObjectsView))return s.warCampObjectsView;
 if(Array.isArray(s.warObjects))return s.warObjects;
 return [...Object.values(s.warCamps??{}).flatMap(c=>[
  ...c.fires,
  ...c.projects.filter(o=>o.progress==='pending'&&o.worker).map(o=>({kind:'warSite',x:o.x,y:o.y,radius:campProjectRadius(o),progress:o.work,labor:o.labor})),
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
export const warGateMaterials=(s,span)=>s.constructionCostVersion===1?realmCost(s,{wood:span==='single'?3:7},'constructionCost'):{wood:span==='single'?3:7};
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
  s.walls[second.id]=second;
 }
 w.owner=owner;w.hp=Math.max(w.hp??45,65);w.gate={span:a.span,open:false,dx,dy,...(second?{pairedWith:second.id}:{})};
 campDispose(p.pack,'wood',-charge);campBump(s,api);
 return campOk(a.span==='double'?'Built a two-door gatehouse.':'Replaced the wall section with a gate.');
}

const campMapCache=new WeakMap();
function campMapView(s,p,c,api){
 if(!campTableActive(s,c)||!warCampStation(s,p,'table',api))return null;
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
 const {spec,camp}=fit,at={x:a.x,y:a.y};
 if(spec.kind==='musterBell'){
  const job=camp.projects.find(q=>q.kind==='musterBell'&&q.progress==='pending');if(!job)return campNo('There is already a camp bell here.');
  Object.assign(camp.bell,at);
  Object.assign(job,at,{cost:{},work:0});
 }else{
  const id='siege'+(++s.serial);
  (s.warSiege??={})[id]={id,...at,owner:p.role,kind:spec.kind,item:a.item,name:spec.name,radius:spec.radius,hp:spec.hp,hpMax:spec.hp,
   angle:Number.isFinite(a.angle)?a.angle%(2*Math.PI):0,fieldPlan:api.siegeFieldPlan?.(s,p,at)??null,labor:spec.labor,progress:0,crew:[],needCrew:spec.crew,order:null,placed:s.time};
 }
 campDispose(p.pack,a.item,-1);campBump(s,api);
 return campOk(spec.name+' site staked. Trappers will assemble and man it.');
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
 shots.push({id,kind:q.kind,owner:q.owner,x:q.x,y:q.y,tx:target.x,ty:target.y,at:landAt,where,target:target.id,impact:spec.impact});
 const trace={k:'trace',ref:id,x:q.x,y:q.y,tx:target.x,ty:target.y,t:landAt,born:s.time,line:'ranged',siege:q.kind,arc:Math.min(2.9,.48+meters*.09)};
 (s.fx??=[]).push(trace);if(s.fx.length>45)s.fx.shift();
 return true;
}
export function tickWarSiegeShots(s,api={}){
 const queue=s.warSiegeShots;
 if(!queue?.length)return;
 s.warSiegeShots=queue.filter(q=>{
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
 const rolling=order.fieldPlan?{...api,allowRoad:true,canGround:api.siegeRollGround}:api;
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
 if(c&&t.camp){
  campSightCheck(s,n,c,api);
  if(api.warTrapperFight?.(s,n,dt))return true;
  if((t.supplyCarry||c.status==='building'&&t.clearance)&&campGatherTick(s,n,c,dt,api))return true;
  if(c.status==='building'&&campBuildTick(s,n,c,dt,api))return true;
  if(c.status==='building'&&!t.clearance&&campGatherTick(s,n,c,dt,api))return true;
 }
 if(campSiegeTick(s,n,dt,api))return true;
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
