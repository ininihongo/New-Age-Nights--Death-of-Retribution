// A town's founding stock is a small historical balance, not a universal
// starter pack. This samples its woods, foraging grounds and road access
// exactly once; normal play takes over as soon as the town is materialized.
import {DAY,cellKey,hash,resourceNodeAt,resourceRegrowthDesign,realmCalendarTime,realmDayLength,realmLocalCoordinates,roadTier,terrain,sameRealmLand} from './world.mjs';
import {territoryAt} from './territory.mjs';
import {STUMP_MATERIAL} from './wildwood.mjs';
import {INDUSTRY_RECIPES} from './industry.mjs';

const historyBounds={hamlet:[18,12],village:[22,16],town:[26,24],city:[30,30]};
const historyRoute=k=>k==='major'||k==='town';
const historyScope=(s,t)=>realmLocalCoordinates(s,Math.floor(t.x),Math.floor(t.y));
function historyRoll(s,t,salt){
 const p=historyScope(s,t);return hash(p.seed,p.x,p.y,salt);
}
export function settlementHinterland(s,t){
 const radius=historyBounds[t.urbanProfile?.size]?.[0]??20;
 const report={version:1,woodSources:0,stoneSources:0,fiberSources:0,foodSources:0,
  freshWater:false,roadAccess:false,shore:0,upland:0,farmland:0};
 const cx=Math.floor(t.x),cy=Math.floor(t.y),shift=Math.floor(historyRoll(s,t,7711)*3);
 for(let dy=-radius+shift;dy<=radius;dy+=3)for(let dx=-radius+shift;dx<=radius;dx+=3){
  if(dx*dx+dy*dy>radius*radius)continue;
  const x=cx+dx,y=cy+dy;
  if(!sameRealmLand(s,t,{x,y}))continue;
  const ground=terrain(s,x,y);
  if(ground==='river'){if(dx*dx+dy*dy<=23**2)report.freshWater=true;report.shore++;continue;}
  if(ground==='ocean'){report.shore++;continue;}
  if(ground==='hill'||ground==='peak'||ground==='mountain')report.upland++;
  if(ground==='grass'||ground==='forest')report.farmland++;
  if(dx*dx+dy*dy>7**2&&roadTier(s,x,y)==='major')report.roadAccess=true;
  const q=resourceNodeAt(s,x,y);
  if(!q||q.amount<=0)continue;
  if(q.kind==='spring'){if(dx*dx+dy*dy<=22**2)report.freshWater=true;continue;}
  if(q.kind==='tree'||q.kind==='fallenTree'||q.kind==='deadTree')report.woodSources++;
  if(q.kind==='stone')report.stoneSources++;
  if(q.kind==='grass'||q.kind==='bush')report.fiberSources++;
  if(q.kind==='bush'&&q.food>0)report.foodSources++;
 }
 if(!report.roadAccess){
  for(let i=0;i<20;i++){
   const angle=i*Math.PI/10,length=radius-2,x=Math.floor(t.x+Math.cos(angle)*length),y=Math.floor(t.y+Math.sin(angle)*length);
   if(historyRoute(roadTier(s,x,y))){report.roadAccess=true;break;}
  }
 }
 return report;
}
export function foundingTownDepot(s,t,profile,index=0){
 const {woodSources=0,stoneSources=0,fiberSources=0,foodSources=0,freshWater=false,roadAccess=false,farmland=0,upland=0,shore=0}=profile??{};
 const pop=t.urbanProfile?.pop??8,opened=t.stage==='founding'?.70:t.stage==='flourishing'?1.18:1;
 const factor=salt=>opened*(.82+historyRoll(s,t,salt+index*101)*.39)*(index===0?1:.55);
 const units=(n,lo,hi,salt)=>Math.round(Math.max(lo,Math.min(hi,n*factor(salt))));
 // Small emergency stores are expected even when the geography is poor. It
 // takes regional abundance or trade to begin play with more than that.
 const stock={
  driedFruit:units(8+pop*1.18+Math.min(33,foodSources*2.2)+(roadAccess?8:0),4,108,7720),
  water:units(9+pop*1.34+(freshWater?23:0)+(roadAccess?9:0),5,130,7721),
  wood:units(8+pop*.48+Math.min(75,woodSources*2.8)+(roadAccess?6:0),3,114,7722),
  stone:units(3+pop*.28+Math.min(42,stoneSources*1.9)+(roadAccess?4:0),2,65,7723),
  gold:units(2+pop*.15+(roadAccess?pop*.24:0),1,35,7724)
 };
 if(fiberSources||roadAccess)stock.fiber=units(3+fiberSources*.95+(roadAccess?3:0),1,46,7725);
 if((foodSources>=3&&farmland>=18)||freshWater&&farmland>=18||roadAccess&&pop>=15)stock.grain=units(pop*.24+(roadAccess?4:0),2,18,7726);
 if(upland>8&&(stoneSources>3||roadAccess)&&pop>=12)stock.ore=units(upland*.26+stoneSources*.31,1,16,7727);
 if(shore>4&&pop>=12)stock.clay=units(shore*.36,1,10,7728);
 if(shore>10&&roadAccess&&pop>=15)stock.sand=units(shore*.31,1,10,7729);
 return stock;
}
export function seedTownHistoricalIndustry(s,t,buildings){
 const depot=buildings.find(b=>b.type==='store');
 if(!depot||t.stage==='founding')return;
 const stations=new Set(buildings.map(b=>b.type)),st=depot.stock;
 // A few actual recipe batches, charged from the same starting supplies.
 // No shop gets stock that didn't have materials and a building to make it.
 const days=t.stage==='flourishing'?2:1, pantry=Math.max(8,Math.ceil((t.urbanProfile?.pop??8)*.65));
 const basics={driedFruit:pantry,water:pantry,wood:8,fiber:3,grain:1};
 for(const k of ['plank','bark','yarn','cloth','charcoal','ironBloom','ironBar','brick','flour','meal','dough','bread','stew']){
  const recipe=INDUSTRY_RECIPES[k];
  if(!recipe||!stations.has(recipe.station))continue;
  const batches=days+Number(historyRoll(s,t,7731+k.length)>.77&&days===2);
  for(let i=0;i<batches;i++){
   const inputs=Object.entries(recipe.inputs);
   if(inputs.some(([key,n])=>(st[key]??0)-(basics[key]??0)<n))break;
   for(const [key,n] of inputs)st[key]-=n;
   st[k]=(st[k]??0)+recipe.count;
  }
 }
}
export function stampTownWorkingLandscape(s,t,buildings){
 if(t.workingLandscape===1||!t.urbanProfile)return 0;
 t.workingLandscape=1;
 const [reach,budget]=historyBounds[t.urbanProfile.size]??historyBounds.village;
 const ox=Math.floor(t.x),oy=Math.floor(t.y),calendar=realmCalendarTime(s),day=realmDayLength(s);
 const grounds=buildings.filter(b=>['gatherer','lumber','mine','farmstead'].includes(b.type));
 const patches=[t,...grounds],acted={tree:0,bush:0,grass:0,stone:0};
 const queues={tree:[],bush:[],grass:[],stone:[]};
 const a=historyScope(s,t),visitors=Object.values(s.players??{}).filter(p=>p.hp>0&&!p.offline);
 // Sparse locally clustered signs of work. Skip all saved edits and any
 // visible close-up view so a newly discovered settlement can't rewrite a
 // player's harvest, garden, roads or fresh observations.
 for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
  const x=ox+i,y=oy+j,k=cellKey(x,y),r2=i*i+j*j;
  if(r2>reach*reach||r2<20||Object.hasOwn(s.nodes,k)||
     hash(a.seed,x,y,7741)<.67||!sameRealmLand(s,t,{x,y})||
     visitors.some(p=>(p.x-x-.5)**2+(p.y-y-.5)**2<10**2))continue;
  const owner=territoryAt(s,x+.5,y+.5);
  if(owner&&owner!==t.flag||roadTier(s,x,y))continue;
  const nearest=Math.min(...patches.map(p=>(p.x-x-.5)**2+(p.y-y-.5)**2));
  if(nearest>21**2)continue;
  const q=resourceNodeAt(s,x,y);
  if(!q||!Object.hasOwn(queues,q.kind)||q.amount<1||
    (q.kind==='stone'&&(q.amount<=2||!grounds.some(b=>b.type==='mine'))))continue;
  const grade=hash(a.seed,Math.floor(x/4),Math.floor(y/4),7742);
  const score=nearest/21**2+grade*.83+hash(a.seed,x,y,7743)*.49;
  queues[q.kind].push({x,y,k,q,score});
 }
 const quot={tree:Math.round(budget*.38),bush:Math.round(budget*.26),grass:Math.round(budget*.27),stone:Math.round(budget*.16)};
 for(const [kind,list] of Object.entries(queues)){
  list.sort((p,q)=>p.score-q.score);
  for(const {x,y,k,q} of list.slice(0,quot[kind])){
   const root={offsetU:q.x-x,offsetV:q.y-y},roll=hash(a.seed,x,y,7744),design=resourceRegrowthDesign(s,x,y,q.design);
   const species=q.species?{species:q.species}:{};
   if(kind==='tree'){
    const interval=day*7,age=.06+roll*.68;
    s.nodes[k]={kind:'stump',...root,...species,...design,amount:STUMP_MATERIAL,cap:STUMP_MATERIAL,treeCap:q.cap,
     regrows:true,fellAt:s.time-age*interval,ready:s.time+(1-age)*interval,
     growthStart:calendar-age*7*DAY,growthEnd:calendar+(1-age)*7*DAY,
     fallX:Math.cos(roll*Math.PI*2),fallY:Math.sin(roll*Math.PI*2)};
   }else if(kind==='bush'){
    const duration=4*DAY,start=calendar-duration*(.28+roll*.22);
    s.nodes[k]={kind:'bushDormant',...root,...species,...design,amount:0,cap:q.cap,fiberReserve:q.fiberReserve,
     growthStart:start,growthEnd:start+duration};
   }else if(kind==='grass'){
    const duration=2*DAY,start=calendar-duration*(.05+roll*.30);
    s.nodes[k]={kind:'clear',...root,...design,amount:0,cap:q.cap,grassReroot:true,growthStart:start,growthEnd:start+duration};
   }else{
    s.nodes[k]={kind:'stone',...root,design:q.design,cap:q.cap,amount:Math.max(1,Math.floor(q.amount*(.25+roll*.40))),deposit:q.deposit??'stone'};
   }
   acted[kind]++;
  }
 }
 const applied=Object.values(acted).reduce((n,k)=>n+k,0);
 if(applied)s.mapRevision=(s.mapRevision??0)+1;
 return applied;
}
