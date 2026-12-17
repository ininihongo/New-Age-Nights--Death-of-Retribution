import {transferLivestockTroughFeed,livestockFeedItem} from './husbandry.mjs';
import {foodAmount} from './food-items.mjs';
import {LIVESTOCK,livestockButchery,livestockFavorite} from './husbandry.mjs';

const PEN_LIMIT=10, HEAD_LIMIT=9, FEED_TARGET=12, LEASH=1.65, TAU=Math.PI*2;
const outdoor=n=>!n?.inside&&!n?.inCart&&!n?.rider;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const good=n=>n&&!n.dead&&n.hp>0;
const pos=(x,y)=>({x,y});
const lerp=(a,b,u)=>pos(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u);
export const campPenOwner=id=>'camp:'+id;
const turn=key=>[...key].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))|0,0);
const campKind=t=>t?.kind==='warcamp'&&!['scouting','gathering','founding','cleared'].includes(t.stage)&&['Orc','Hobgoblin'].includes(t.warKind);
const phase=(j,name)=>{j.phase=name;delete j.ready;delete j.last;};
const contents=(s,p)=>Object.values(s.husbandry.animals).filter(n=>good(n)&&n.campPen===p.id&&n.owner===campPenOwner(p.id));
const available=(s,n)=>good(n)&&outdoor(n)&&!n.owner&&!n.campPen&&!n.campLeash&&!n.civicPen&&!n.civicLeash&&n.stage==='adult';
const wallStore=(s,p)=>p.walls?.every(id=>s.walls?.[id]?.campPen===p.id&&(s.walls[id].hp??35)>0);
const okay=(s,p,api)=>campKind(s.director?.towns?.[p.id])&&p.flag===s.director.towns[p.id].flag&&
 p.faction===s.director.towns[p.id].faction&&good(s.buildings[p.flag])&&(!p.built||wallStore(s,p)&&api.trough(s,p));
const stopPose=(n)=>{if(n){delete n.campHerdWork;delete n.campTravel;}};
const freeWild=(n)=>{if(n){
 delete n.campLeash;delete n.campPen;
 if(n.owner?.startsWith?.('camp:'))n.owner=null;
 if(n.group?.startsWith?.('camp:'))n.group=n.campWildGroup??('escaped:'+n.id);
 delete n.campWildGroup;delete n.shelter;delete n.pasture;delete n.followGoal;delete n.strideAt;
 n.homeX=n.x;n.homeY=n.y;n.task=null;n.evaluateAt=0;n.activity='Free of the camp enclosure';
 }};
function setGate(s,p,opened,api){
 const w=s.walls?.[p.gate];
 if(w?.gate&&w.gate.open!==opened){w.gate.open=opened;api.changed(s);}
}
function end(s,p,api,{release=false}={}){
 const j=p.job;if(!j)return;
 const n=s.husbandry.animals[j.animal],actor=s.foes?.[j.actor];
 if(release&&n?.campLeash===j.actor)freeWild(n);
 if(release&&j.animal&&!n?.owner)
  p.avoiding={...Object.fromEntries(Object.entries(p.avoiding??{}).filter(([,until])=>until>s.time).slice(-7)),[j.animal]:s.time+36};
 if(j.cargo)api.recoverCargo(s,actor??p,j.cargo,p.flag);
 stopPose(actor);delete p.job;delete p.crossing;setGate(s,p,false,api);
 p.readyAt=s.time+(release?6:.4);
}
export function interruptCampLivestock(s,actor,api){
 const p=s.husbandry?.campPens?.[actor.camp];
 if(p?.job?.actor===actor.id)end(s,p,api,{release:true});
}
function polygon(center,shape,angle){
 const corners=shape==='square'?4:10,r=shape==='square'?3.45:3.07;
 return Array.from({length:corners},(_,i)=>pos(center.x+Math.cos(angle+i*TAU/corners)*r,center.y+Math.sin(angle+i*TAU/corners)*r));
}
export function campPenContains(p,q,margin=.08){
 if(!q||!p?.corners||gap(p,q)>4)return false;
 return p.corners.every((a,i)=>{
  const b=p.corners[(i+1)%p.corners.length],dx=b.x-a.x,dy=b.y-a.y;
  return dx*(q.y-a.y)-dy*(q.x-a.x)>=margin*Math.hypot(dx,dy);
 });
}
function design(s,t,index,api){
 const seed=turn(t.id),shape=api.roll(s,seed,0,4391)<.5?'square':'circle';
 const direction=api.roll(s,seed,1,4391)*TAU+index*2.399963229728653;
 const d=[6.3,7.4,8.1,9.4][Math.floor(index/9)%4],center=pos(t.x+Math.cos(direction)*d,t.y+Math.sin(direction)*d);
 const corners=polygon(center,shape,direction+Math.PI/2),edges=corners.map((a,i)=>[a,corners[(i+1)%corners.length]]);
 const gateIndex=edges.reduce((which,[a,b],i)=>gap(lerp(a,b,.5),t)<gap(lerp(...edges[which],.5),t)?i:which,0);
 const gateAt=lerp(...edges[gateIndex],.5),inward=pos((center.x-gateAt.x)/gap(center,gateAt),(center.y-gateAt.y)/gap(center,gateAt));
 const inside=pos(gateAt.x+inward.x*1.1,gateAt.y+inward.y*1.1),outside=pos(gateAt.x-inward.x*1.3,gateAt.y-inward.y*1.3);
 const trough=pos(center.x+inward.x*.95,center.y+inward.y*.95);
 const samples=[center,gateAt,inside,outside,trough,...edges.flatMap(([a,b])=>[a,lerp(a,b,.25),lerp(a,b,.5),lerp(a,b,.75)])];
 if(!api.site(s,t,{...center,corners,shape},samples))return null;
 const prefix='pen:'+t.id+':',gate=prefix+'gate',wallRows=[];
 for(const [i,[a,b]] of edges.entries()){
  const length=gap(a,b),half=Math.min(.5,.99/length);
  const parts=i===gateIndex?
    [[a,lerp(a,b,.5-half),false],[lerp(a,b,.5-half),lerp(a,b,.5+half),true],[lerp(a,b,.5+half),b,false]]:
    [[a,b,false]];
  for(const [start,end,isGate] of parts){
   const span=gap(start,end);
   if(span<.1)continue;
   const count=isGate?1:Math.ceil(span/1.9);
   for(let j=0;j<count;j++){
    const a=lerp(start,end,j/count),b=lerp(start,end,(j+1)/count),id=isGate?gate:prefix+wallRows.length;
    wallRows.push({id,a,b,...lerp(a,b,.5),kind:'wood',flag:t.flag,campPen:t.id,layer:'livestock-pen',
     hp:42,shifted:true,...(isGate?{gate:{span:'single',open:false}}:{})});
   }
  }
 }
 if(!wallRows.some(w=>w.id===gate))return null;
 return {...center,corners,shape,gate,gateAt,inside,outside,troughAt:trough,trough:prefix+'trough',walls:wallRows.map(w=>w.id),wallRows,
  cost:{wood:Math.ceil(wallRows.length*.55)+2,fiber:3},samples};
}
const workerFree=(s,p,n,api)=>good(n)&&n.camp===p.id&&outdoor(n)&&!n.event&&!n.arriving&&!n.unit&&!n.chieftain&&!n.orcChallenge&&!n.watch&&
 !n.battleRetreat&&!n.frontierNeed&&!n.campDefensePost&&api.worker(s,n);
const preferred=(s,p,list,target,k,api)=>list.filter(n=>workerFree(s,p,n,api)&&(k!=='seek'||['Orc','Hobgoblin'].includes(api.kin(n))))
 .sort((a,b)=>Number(k!=='seek'&&a.militia)-Number(k!=='seek'&&b.militia)||gap(a,target)-gap(b,target)||a.id.localeCompare(b.id))[0];
const kinship=n=>new Set([n.id,...(n.parents??[]),...(n.ancestors??[])]);
function breedingPair(herd){
 const adult=herd.filter(n=>n.stage==='adult').sort((a,b)=>Number(!!a.parents?.length)-Number(!!b.parents?.length)||a.bornAt-b.bornAt||a.id.localeCompare(b.id));
 for(const f of adult.filter(n=>n.sex==='female')){
  const k=kinship(f),m=adult.find(n=>n.sex==='male'&&[...kinship(n)].every(id=>!k.has(id)));
  if(m)return [f.id,m.id];
 }
 return [];
}
export function campLivestockBreeder(s,n){
 const p=s.husbandry?.campPens?.[n.campPen];
 return !p?.built||breedingPair(contents(s,p).filter(q=>q.animal===n.animal)).includes(n.id);
}
function selector(pop,youngAdults){
 const by=new Map();
 for(const n of pop){if(!by.has(n.animal))by.set(n.animal,[]);by.get(n.animal).push(n);}
 for(const herd of by.values()){
  const adult=herd.filter(n=>n.stage==='adult'&&!n.birth&&!((n.nursingUntil??0)>youngAdults));
  const breed=herd.filter(n=>n.stage==='adult');
  const safe=n=>breed.filter(m=>m.sex===n.sex).length>=2&&breed.some(m=>m.sex!==n.sex);
  // Let the first offspring reach adulthood. Retain both sexes and leave
  // founding stock (and nursing or pregnant dams) alone until a replacement.
  const breeders=breedingPair(herd);if(!breeders.length)continue;
  const candidates=adult.filter(n=>safe(n)&&!breeders.includes(n.id)&&(n.parents?.length||adult.length>=4));
  if(candidates.length&&herd.length>=3)return candidates.sort((a,b)=>Number(!a.parents?.length)-Number(!b.parents?.length)||a.bornAt-b.bornAt)[0];
 }
 return null;
}
function quarry(s,p,pop,workers,api){
 if(pop.length>=HEAD_LIMIT-1)return null;
 const species=pop[0]?.animal;
 const need=new Set(pop.length?['female','male'].filter(sex=>!pop.some(n=>n.sex===sex&&n.stage==='adult')):[]);
 // Refresh unrelated founders before a crowded line loses mating diversity.
 const pairing=breedingPair(pop);
 if(pop.length>=4&&pairing.length)return null;
 const all=Object.values(s.husbandry.animals).filter(n=>available(s,n)&&!(p.avoiding?.[n.id]>s.time)&&gap(p,n)<=23&&(!species||n.animal===species)&&(!need.size||need.has(n.sex))&&
   (pairing.length||!pop.length||!pop.some(p=>p.sex!==n.sex)||pop.some(p=>p.sex!==n.sex&&[...kinship(n)].every(id=>!kinship(p).has(id))))&&
   api.neutral(s,n));
 const pairs=[];
 for(const actor of workers.filter(n=>workerFree(s,p,n,api)&&['Orc','Hobgoblin'].includes(api.kin(n)))){
  const n=all.filter(q=>gap(q,actor)<15&&api.land(s,actor,q)).sort((a,b)=>gap(a,actor)-gap(b,actor)||a.id.localeCompare(b.id))[0];
  if(n)pairs.push({actor:actor.id,animal:n.id,d:gap(actor,n)});
 }
 return pairs.sort((a,b)=>a.d-b.d)[0]??null;
}
function job(s,p,t,api,workers){
 if(s.time<(p.readyAt??0)||p.job)return;
 let next=null,at=p,actor=null;
 const depot=api.stock(s,t,p);
 if(!depot)return;
 if(!p.built){
  if(!p.corners){
   for(let i=0;i<4;i++){const d=design(s,t,(p.survey??0)%36,api);p.survey=(p.survey??0)+1;if(d){Object.assign(p,d);break;}}
   if(!p.corners){p.readyAt=s.time+8;return;}
  }
  if(!api.afford(s,depot,p.cost)){
   const found=Object.keys(p.cost).find(item=>api.stockAmount(s,depot,item)<p.cost[item]);
   if(found){actor=preferred(s,p,workers,p,'supply',api);const where=actor&&api.forage(s,actor,p,found);
    if(where)next={phase:'supply',item:found,where};}
  }else{next={phase:'build',depot:depot.id};at=depot.point;}
 }else{
  const pop=contents(s,p),trough=api.trough(s,p);
  const herd=pop.sort((a,b)=>a.id.localeCompare(b.id)),need=herd.length&&['water','food'].sort((a,b)=>trough[a]-trough[b]).find(item=>trough[item]<Math.min(FEED_TARGET,2+herd.length*2));
  const ready=selector(herd,api.calendar(s));
  if(ready){next={phase:'butcher',animal:ready.id};at=ready;}
  // One supply trip per refill. Fetch/haul real Food and Water. If camp
  // stores empty, gather the missing resource from the ordinary terrain.
  if(!next&&need){
   if(api.stockAmount(s,depot,need)>0){next={phase:'feedPickup',item:need,depot:depot.id};at=depot.point;}
   else {
    actor=preferred(s,p,workers,p,'supply',api);
    const where=actor&&api.forage(s,actor,p,need);if(where)next={phase:'supply',item:need,where};
   }
  }
  if(!next){
   const pair=quarry(s,p,herd,workers,api);
   if(pair)next={phase:'seek',actor:pair.actor,animal:pair.animal};
  }
  if(!next&&api.stockAmount(s,depot,'hide')>0){
   const ordered=workers.filter(n=>workerFree(s,p,n,api)).sort((a,b)=>gap(a,depot.point)-gap(b,depot.point));
   for(const n of ordered){
    const recipe=api.hideGear(s,n,depot);
    if(recipe){next={phase:'kit',depot:depot.id,...recipe};actor=n;break;}
   }
  }
 }
 if(next){
  actor=next.actor?s.foes[next.actor]:actor??preferred(s,p,workers,at,next.phase,api);
  if(actor){p.job={...next,actor:actor.id,until:s.time+47};actor.campHerdWork=p.id;delete actor.campTravel;}
 }
}
export function auditCampLivestock(s,api){
 const h=s.husbandry;if(h?.version!==1||!s.director?.towns)return;
 const pens=h.campPens??={};
 if(s.time<(h.campAuditAt??0))return;
 h.campAuditAt=s.time+1.15;
 for(const [id,p] of Object.entries(pens)){
  if(!okay(s,p,api)){
   end(s,p,api,{release:true});setGate(s,p,false,api);
   for(const n of contents(s,p))freeWild(n);
   if(p.built)api.decommission(s,p);
   delete pens[id];
   continue;
  }
  const j=p.job,n=j&&s.foes[j.actor];
  if(j&&(!good(n)||n.camp!==id||n.event||n.arriving||n.campDefensePost||n.battleRetreat||j.until<=s.time))
   end(s,p,api,{release:true});
  if(!p.job)setGate(s,p,false,api);
 }
 for(const n of Object.values(h.animals)){
  if(n.dead){delete n.campLeash;continue;}
  if(n.campPen&&(!pens[n.campPen]?.built||!campPenContains(pens[n.campPen],n,0)))freeWild(n);
  if(n.campLeash&&!Object.values(pens).some(p=>p.job?.animal===n.id&&p.job.actor===n.campLeash&&p.job.phase==='lead'))freeWild(n);
 }
 const towns=Object.values(s.director.towns).filter(t=>campKind(t)&&good(s.buildings[t.flag]));
 const max=Math.min(4,towns.length),start=(h.campCursor??0)%Math.max(1,towns.length);h.campCursor=(start+max)%Math.max(1,towns.length);
 for(let i=0;i<max;i++){
  const t=towns[(start+i)%towns.length],workers=(t.roster??[]).map(id=>s.foes[id]).filter(good);
  if(!workers.length)continue;
  let p=pens[t.id];
  if(!p){
   if(Object.keys(pens).length>=PEN_LIMIT)continue;
   p=pens[t.id]={id:t.id,flag:t.flag,faction:t.faction,x:t.x,y:t.y};
  }
  job(s,p,t,api,workers);
 }
}
function move(s,actor,target,tight,dt,api){
 if(gap(actor,target)<tight&&outdoor(actor)&&api.line(s,actor,target))return true;
 api.walk(s,actor,target,dt);return false;
}
function cross(s,p,actor,target,dt,api){
 const aimedIn=campPenContains(p,target,0),alreadyIn=campPenContains(p,actor,0);
 if(aimedIn!==alreadyIn||p.crossing){
  const start=aimedIn?p.outside:p.inside,end=aimedIn?p.inside:p.outside;
  if(!p.crossing&&gap(actor,start)>.48){setGate(s,p,false,api);move(s,actor,start,.38,dt,api);return false;}
  p.crossing=true;setGate(s,p,true,api);
  if(!move(s,actor,end,.32,dt,api))return false;
  delete p.crossing;setGate(s,p,false,api);
 }
 return move(s,actor,target,.48,dt,api);
}
function journey(s,p,j,actor,n,dt,api){
 if(j.phase==='seek'&&(campPenContains(p,actor,0)||p.crossing)){cross(s,p,actor,p.outside,dt,api);return;}
 if(!good(n)||!outdoor(n)){end(s,p,api,{release:true});return;}
 if(j.phase==='seek'){
  if(!available(s,n)||gap(n,p)>27||(!api.neutral(s,n)&&!n.campWildGroup)){end(s,p,api);return;}
  if(!move(s,actor,n,(LIVESTOCK[n.animal]?.r??.45)+.58,dt,api))return;
  n.campLeash=actor.id;n.campWildGroup??=n.group;n.follow=false;n.task=null;delete n.taming;delete n.guide;delete n.startledUntil;
  n.activity='Being led to a hostile camp';phase(j,'lead');j.until=s.time+52;j.leg='outside';j.path=[];
  api.event(s,'camp.livestock_leashed',{town:p.id,handler:actor.id,animal:n.id});return;
 }
 if(n.owner||n.campLeash!==actor.id){end(s,p,api,{release:true});return;}
 const goal=j.leg==='outside'?p.outside:p;
 if(j.leg!=='outside')setGate(s,p,true,api);
 const marks=j.path,dist=gap(n,actor);
 // Breadcrumbs are actual handler steps. The animal never jumps to the
 // handler; every move uses ordinary nav and solid wall collision.
 const mark=marks[0]??actor;
 if(gap(n,mark)>.24)api.leashedWalk(s,n,mark,dt);
 else if(marks.length){marks.shift();}
 if(dist<LEASH&&marks.length<13){
  const before=pos(actor.x,actor.y);api.walk(s,actor,goal,dt,1.8);
  if(gap(before,actor)>.009&&gap(marks.at(-1)??n,actor)>.34)marks.push(pos(actor.x,actor.y));
 }
 if(j.leg==='outside'&&gap(actor,p.outside)<.40&&gap(n,actor)<1.3){j.leg='inside';setGate(s,p,true,api);return;}
 if(j.leg==='inside'&&campPenContains(p,actor,.45)&&campPenContains(p,n,.45)){
  n.owner=campPenOwner(p.id);n.campPen=p.id;n.group=n.owner+':'+n.animal;
  n.homeX=p.x;n.homeY=p.y;n.pasture=null;n.task=null;n.evaluateAt=0;n.activity='Penned at a hostile camp';
  delete n.campLeash;delete n.startedFleeing;delete n.frightAt;delete n.followThreat;delete n.strideAt;
  phase(j,'exit');j.until=s.time+12;setGate(s,p,false,api);
  api.event(s,'camp.livestock_penned',{town:p.id,animal:n.id});
 }else if(dist>LEASH+2.2){end(s,p,api,{release:true});}
}
export function stepCampLivestock(s,actor,dt,api){
 const p=s.husbandry?.campPens?.[actor.camp],j=p?.job;
 if(j?.actor!==actor.id)return false;
 if(!workerFree(s,p,actor,api)||!okay(s,p,api)||j.until<=s.time){end(s,p,api,{release:true});delete p.crossing;return false;}
 const t=s.director.towns[p.id],n=s.husbandry.animals[j.animal],d=api.stock(s,t,p,j.depot),tr=()=>api.trough(s,p);
 const atStock=()=>d&&(p.built?cross(s,p,actor,d.point,dt,api):move(s,actor,d.point,.7,dt,api));
 switch(j.phase){
 case 'seek':case 'lead':journey(s,p,j,actor,n,dt,api);break;
 case 'exit':if(cross(s,p,actor,p.outside,dt,api))end(s,p,api);break;
 case 'build':{
  if(!j.cargo){
   if(!d||!api.afford(s,d,p.cost)){end(s,p,api);break;}
   if(!atStock())break;
   j.cargo=api.take(s,d,p.cost);if(!j.cargo)break;
  }
  if(!move(s,actor,p,.6,dt,api))break;
  if(!j.ready){j.ready=s.time+3;api.pose(s,actor,'chop',p,3);break;}
  if(s.time<j.ready)break;
  if(!api.site(s,t,p,p.samples)){end(s,p,api);for(const k of ['corners','wallRows','samples'])delete p[k];break;}
  api.build(s,p);p.built=true;delete j.cargo;delete p.wallRows;delete p.samples;
  api.event(s,'camp.livestock_pen_built',{town:p.id,shape:p.shape});phase(j,'exit');j.until=s.time+15;break;
 }
 case 'feedPickup':{
  if(!d||!tr()){end(s,p,api);break;}
  if(!atStock())break;
  const k=j.item,qty=Math.min(api.stockAmount(s,d,k),Math.max(0,FEED_TARGET-tr()[k]),8);
  j.cargo=qty?api.take(s,d,{[k]:qty}):null;
  if(j.cargo)phase(j,'feedDeliver');else end(s,p,api);
  break;
 }
 case 'feedDeliver':{
  const q=tr();
  if(!q){end(s,p,api);break;}
  if(!cross(s,p,actor,q,dt,api))break;
  const k=j.item,value=k==='food'?transferLivestockTroughFeed(q,j.cargo,FEED_TARGET-q.food):Math.min(FEED_TARGET-q.water,j.cargo?.water??0);
  if(value>0){if(k==='water'){q.water+=value;j.cargo.water-=value;}api.pose(s,actor,'drop',q,.6);}
  phase(j,'exit');break;
 }
 case 'supply':{
  if(!move(s,actor,j.where.at??j.where,.58,dt,api))break;
  const goods=api.gather(s,actor,j.item,j.where);
  if(!goods){end(s,p,api);break;}
  j.cargo=goods;phase(j,'deliver');break;
 }
 case 'deliver':if(atStock()&&api.deposit(s,d,j.cargo)){delete j.cargo;end(s,p,api);}break;
 case 'butcher':{
  if(!good(n)||n.campPen!==p.id||n.stage!=='adult'||!campPenContains(p,n,.08)){end(s,p,api);break;}
  if(!cross(s,p,actor,n,dt,api))break;
  if(!j.ready){j.ready=s.time+2;api.pose(s,actor,'butcher',n,2);break;}
  if(s.time<j.ready)break;
  const now=api.calendar(s),pop=contents(s,p),useful=selector(pop,now);
  if(!useful||useful.id!==n.id){end(s,p,api);break;}
  const [meat,hide,feather]=livestockButchery[n.animal];
  n.dead=true;n.hp=0;n.deadAt=now;n.activity='Butchered for the camp';n.task=null;delete n.campLeash;
  j.cargo={meat,...(hide?{hide}:{}),...(feather?{feather}:{})};
  api.event(s,'camp.livestock_butchered',{town:p.id,animal:n.id,...j.cargo});phase(j,'deliver');break;
 }
 case 'kit':{
  if(!d||!api.afford(s,d,j.cost)){end(s,p,api);break;}
  if(!atStock())break;
  if(!j.ready){j.ready=s.time+2.2;api.pose(s,actor,'chop',d.point,2.2);break;}
  if(s.time<j.ready)break;
  if(api.take(s,d,j.cost)){api.equip(actor,j.item);api.event(s,'camp.livestock_gear',{town:p.id,member:actor.id,item:j.item,cost:j.cost});}
  end(s,p,api);break;
 }
 }
 return true;
}
export function campLivestockSpace(s,n,q){
 const p=s.husbandry?.campPens?.[n.campPen];
 return !n.campPen||!!p?.built&&campPenContains(p,q,.22);
}
export function campLivestockCapacity(s,n){
 const p=s.husbandry?.campPens?.[n.campPen];
 return p?.built?{capacity:HEAD_LIMIT,occupancy:contents(s,p).length}:null;
}
