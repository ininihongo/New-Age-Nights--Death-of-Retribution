
import {hexCentersInRadius,hexKey,terrainHex,TERRAIN_HEX_RADIUS,neighbors,hexCenter,hexCorners} from './hex-grid.mjs';
import {groundHeight,sameRealmLand} from './world.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dot=(a,b,v)=>(b.x-a.x)*v.x+(b.y-a.y)*v.y;
const away=(a,b,v)=>{const d=dist(a,b);return d>.21?{x:(b.x-a.x)/d,y:(b.y-a.y)/d}:v;};
const key=(x,y)=>hexKey(...terrainHex(x,y));
const xy=(a,v,d)=>({...a,x:a.x+v.x*d,y:a.y+v.y*d});
const world=s=>s.elementalWorld??={version:1,fires:{},wards:[],flights:[],nextFire:0};
const FIRE_TICK=.42,FIRE_LIMIT=150,FIRE_SPREAD_LIMIT=32;
const space=(a,b)=>(a.inside??null)===(b.inside??null)&&(!a.inside||Math.round(a.houseHeight??0)===Math.round(b.houseHeight??0));
const precise=(s,a,b)=>space(a,b)&&sameRealmLand(s,a,b);
const near=(s,a,r)=>[...hexCentersInRadius(a.x,a.y,r,TERRAIN_HEX_RADIUS)].filter(h=>sameRealmLand(s,a,h));
const color={E:'#a68862',A:'#cbf5ff',F:'#ff6126',W:'#37cbee'};
export const physicalElements=s=>s.fineWaterVersion===1;
export const elementalMaterialStrength=(c,tier)=>clamp(tier*.7+Math.sqrt(Math.max(0,c.seconds??c.fundedSeconds??0))*.48,.55,7);

function materialCells(s,at,r){
 return near(s,at,r).sort((a,b)=>dist(a,at)-dist(b,at)||a.q-b.q||a.r-b.r);
}
function spill(s,at,n,r,api){
 if(n<1)return 0;
 const contact=at;at=at.inside?api.drain(s,at):at;
 if(!at)return 0;
 const tiles=materialCells(s,at,r).sort((a,b)=>dist(a,at)-dist(b,at));let remaining=n;
 for(const h of tiles){
  if(remaining<1)break;
  const take=Math.min(remaining,Math.max(1,Math.ceil(n/Math.max(1,tiles.length*.68))));
  if(api.water(s,h.x,h.y,take)){remaining-=take;continue;}
  if(take>1&&api.water(s,h.x,h.y,1))remaining--;
 }
 const placed=n-remaining;
 if(placed)quenchMaterialFire(s,contact,placed,r,api);
 return placed;
}
export function elementalGroundFireNear(s,a,r,clear=()=>true){
 return Object.values(s.elementalWorld?.fires??{}).some(f=>f.heat>=.7&&f.until>s.time&&precise(s,a,f)&&dist(a,f)<=r&&clear(f));
}
export function elementalGroundFires(s,a,r){
 return Object.values(s.elementalWorld?.fires??{}).filter(f=>f.until>s.time&&precise(s,a,f)&&dist(a,f)<=r);
}
const fireKey=at=>(at.inside??'field')+':'+(at.inside?Math.round(at.houseHeight??0):0)+':'+key(at.x,at.y);
function fuelAt(s,at,owner,api){
 const fuel=api.fuel(s,at,owner);
 return fuel===true?12:Number.isFinite(fuel)?clamp(fuel,0,180):0;
}
function ignite(s,at,heat,fuel,owner,api,force=false){
 if(api.wet(s,at))return false;
 const dry=fuelAt(s,at,owner,api);
 if(!force&&!dry)return false;
 const w=world(s),k=fireKey(at);let f=w.fires[k];
 if(!f){
  if(Object.keys(w.fires).length>=FIRE_LIMIT)return false;
  // A patch can live on its transient spell energy or the real dry local
  // fuel. Its own flame never qualifies as new fuel.
  f=w.fires[k]={id:k,x:at.x,y:at.y,inside:at.inside??null,houseHeight:at.houseHeight??0,heat:0,fuel:0,until:s.time,owner,scorch:0,stage:0,nextSpread:0};
  f.fuel=Math.max(fuel,dry);
 }else {
  // Spread/contact never resets the fuel budget of an active patch.
  if(force)f.fuel=Math.max(f.fuel,fuel);
 }
 f.heat=Math.max(f.heat,clamp(heat,.35,5.5));f.until=Math.max(f.until,s.time+f.fuel*api.rate);
 return true;
}
// Burning actors can ignite actual fuel by contact. The ordinary fire grid
// owns the new flame; there are no separate per-frame explosion effects.
export function igniteContactFire(s,at,heat,owner,api){
 if(!physicalElements(s))return false;
 const w=s.elementalWorld;if(w?.fires?.[fireKey(at)])return false;
 return ignite(s,at,Math.max(.7,Math.min(2.3,heat)),1.5,owner,api);
}
export function quenchMaterialFire(s,at,packets,r,api){
 let water=Math.max(0,Math.floor(packets));if(!water)return 0;
 const range=Math.min(3.5,Math.max(.65,r));
 const w=s.elementalWorld;
 for(const f of Object.values(w?.fires??{}).filter(f=>precise(s,at,f)&&dist(at,f)<=range&&api.clear(s,at,f)).sort((a,b)=>dist(a,at)-dist(b,at)||String(a.id).localeCompare(String(b.id)))){
  if(water<=0)break;
  const n=Math.min(water,Math.max(1,Math.ceil(f.heat/.9)));
  water-=n;f.heat-=n*.9;f.fuel=Math.max(0,f.fuel-n*2);
  if(f.heat<=.24||f.fuel<=0)delete w.fires[f.id];
  else f.until=Math.min(f.until,s.time+f.fuel*api.rate);
 }
 // The same funded water passes over nearby burning bodies before landing.
 // It does not depend on faction or whether water spells can target allies.
 if(water>0)for(const n of api.targets(s,at,range).filter(n=>precise(s,at,n)&&n.elementalStatuses?.burn?.until>s.time&&api.clear(s,at,n)).sort((a,b)=>dist(at,a)-dist(at,b)||String(a.id).localeCompare(String(b.id)))){
  if(water<=0)break;
  if(api.quenchActor?.(s,n))water--;
 }
 if(water<packets){api.light?.(s,at,range);api.cue?.(s,{...at,mode:'field',name:'Steam',color:'#d6e8e9',radius:range,lifetime:.45});}
 return packets-water;
}
// A finite game fire field emitted only by an actually paid class footfall.
export function igniteFurnaceFootfall(s,p,at,api){
 if(!physicalElements(s)||at.inside)return false;
 return ignite(s,at,1.12,1.8,p.id,api,true);
}

const edgesByBank=new WeakMap();
function crackRows(s,viewer,visible){
 const bank=s.fineEarth;if(!bank||!s.elementalSeams||viewer?.inside)return [];
 let index=edgesByBank.get(bank);
 if(!index||index.revision!==s.mapRevision){
  const bins=new Map();
  for(const [k,row] of Object.entries(bank)){
   if(!row.magicSeams)continue;
   const [q,r]=k.split(',').map(Number),corners=hexCorners(q,r,TERRAIN_HEX_RADIUS);
   const p=hexCenter(q,r,TERRAIN_HEX_RADIUS),bin=Math.floor(p.x/4)+','+Math.floor(p.y/4);
   const list=bins.get(bin)??[];bins.set(bin,list);
   for(let i=0;i<6;i++)if(row.magicSeams&(1<<i)){
    const a=corners[i],b=corners[(i+1)%6];
    list.push({id:'earth-seam:'+k+':'+i,mode:'earthSeam',x:a.x,y:a.y,tx:b.x,ty:b.y});
   }
  }
  index={revision:s.mapRevision,bins};edgesByBank.set(bank,index);
 }
 const out=[];
 const take=list=>{for(const e of list??[]){if(out.length>=20)return;if(visible(e))out.push(e);}};
 if(!viewer){for(const list of index.bins.values()){take(list);if(out.length>=20)break;}return out;}
 const u=Math.floor(viewer.x/4),v=Math.floor(viewer.y/4);
 for(let j=v-3;j<=v+3;j++)for(let i=u-3;i<=u+3;i++)take(index.bins.get(i+','+j));
 return out;
}


function toss(s,c,at,v,power,r,api,fits,opts={}){
 const w=world(s),moved=c.moved??=[];
 const available=48-w.flights.length;if(available<=0)return;
 const naturalRemaining=3-(c.naturalMoved??0);
 const bag=api.movable(s,at,r,c,opts).filter(q=>!opts.propsOnly||q.kind!=='actor'&&q.kind!=='animal');
 if(opts.element&&naturalRemaining>0&&(c.naturalProbes??0)<6&&!at.inside){
  c.naturalProbes=(c.naturalProbes??0)+1;
  for(const q of api.natural?.(s,c,at,r,power,opts.element)??[])bag.push(q);
 }
 if(opts.element==='E'&&!c.earthSourceDebris){
  c.earthSourceDebris=true;
  for(const [index,point] of (c.materials?.sources?.E??[]).slice(0,2).entries())if(point.looseVolume>0&&dist(at,point)<6){
   const id='earth-chunk:'+c.id+':'+index;
   bag.push({id,kind:'debris',entity:{...point,id},weight:4,node:{type:'earthChunk',size:.44,volume:point.looseVolume}});
  }
 }
 const picks=bag.filter(q=>!moved.includes(q.id)&&!w.flights.some(f=>f.id===q.id)&&precise(s,at,q.entity)&&
  (q.node?.type==='earthChunk'||dist(q.entity,at)<=r&&(!fits||fits(q.entity))&&api.clear(s,at,q.entity)))
  .sort((a,b)=>dist(a.entity,at)-dist(b.entity,at)||String(a.id).localeCompare(String(b.id)));
 let accepted=0;
 for(const q of picks){
  if(accepted>=available||moved.length>=14)break;
  const strength=power*(q.kind==='actor'&&['A','W'].includes(opts.element)?1-(api.flowResist?.(s,q.entity)??0):1);
  if(q.entity.id===c.sourceId||strength<q.weight*.55||q.kind==='debris'&&(c.naturalMoved??0)>=3)continue;
  const n=q.kind==='debris'?api.lift?.(s,q,c):q.entity;
  if(!n)continue;
  const dir=q.node?.type==='earthChunk'?v:away(at,n,v);
  const range=clamp((strength-q.weight*.35)*.84,.25,5.2);
  const natural=q.kind==='debris',height=natural?Math.min(2.0,.38+strength*.17):Math.min(1.2,.30+strength*.13);
  const flight={id:q.id,kind:q.kind,ref:n.id,x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0,
   dx:dir.x,dy:dir.y,range,d:0,base:groundHeight(s,n.x,n.y),time:0,span:.23+range*.085,force:strength,weight:q.weight,
   height,sourceId:c.sourceId,...(natural?{type:n.debrisKind,size:n.size,source:c.actor}:{}),element:opts.element??'A'};
  w.flights.push(flight);n.elementalRise={from:s.time,to:s.time+flight.span*api.rate,height};
  if(natural)c.naturalMoved=(c.naturalMoved??0)+1;
  moved.push(q.id);accepted++;api.tossed(s,n,q.kind);
 }
}

const TERRAIN_WEAR={A:'scuffed',F:'charred',W:'silt'};
const MAX_WEATHER_GRADE=.52;
const weatherSoft=m=>['dirt','sand','gravel','clay','wetDirt'].includes(m);
function weatherGround(s,c,e,at,v,{strong=false,span=.9}={},api){
 if(at.inside||at.fortWall||!api.weatherGround)return;
 const bank=s.fineEarth??={},state=(c.materialTerrain??={}),ledger=(state[e]??={count:0});
 const max=strong&&e==='A'?3:1;
 if(ledger.count>=max||ledger.last&&dist(at,ledger.last)<1.10)return;
 const width=strong?e==='W'?.93:e==='A'?1.12:1.18:.40;
 const length=strong?e==='W'?clamp(span,1.5,2.6):e==='A'?1.52:1.08:.57;
 const offset=e==='W'&&strong?.63:0;
 const around=xy(at,v,offset);
 const list=materialCells(s,around,Math.hypot(length,width));
 const candidates=[];
 const cap=strong?24:4;
 let occupied=Object.keys(bank).length;
 for(const h of list){
  const u=dot(around,h,v),w=(h.x-around.x)*(-v.y)+(h.y-around.y)*v.x;
  const k=hexKey(h.q,h.r),old=bank[k];
  const radial=(u/length)**2+(w/width)**2;
  if(radial>1||strong&&c.origin&&dist(c.origin,h)<.55||old?.opened||old?.pools||old?.cuts||old?.magicFault||old?.wardLift||!old&&occupied>=VOXEL_EDIT_MAX)continue;
  const kind=api.weatherGround(s,c,e,at,h,strong);
  if(!kind)continue;
  candidates.push({h,k,old,u,w,kind,radial,delta:0});
  if(candidates.length>=cap)break;
 }
 if(!candidates.length)return;
 ledger.count++;ledger.last={x:at.x,y:at.y};
 const depth=clamp(.15+((c.tier??4)-4)*.065+Math.max(0,(c.seconds??0)-10)*.003,.15,.34);
 if(strong&&e==='F'){
  for(const p of candidates)if(weatherSoft(p.kind))p.delta=-depth*.70*(1-p.radial)**1.4;
 }else if(strong){
  // Shift loose substrate rather than creating solid material. Wind moves
  // soil downwind into low drifts; water deposits its scour along both banks.
  const cuts=[],piles=[];
  for(const p of candidates){
   if(!weatherSoft(p.kind))continue;
   const shift=e==='A'?p.u:p.w;
   const prior=p.old?.weatherGrade??0;
   if(e==='A'?shift<-.05:Math.abs(shift)<.38){
    const n=Math.min(MAX_WEATHER_GRADE+prior,depth*(1-p.radial)**.7*(e==='A'?1:.91));
    if(n>.004)cuts.push([p,n]);
   }else if(e==='A'?shift>.20:Math.abs(shift)>.48){
    const n=Math.min(MAX_WEATHER_GRADE-prior,depth*.7*(1-p.radial)**.55);
    if(n>.004)piles.push([p,n]);
   }
  }
  const take=cuts.reduce((n,[,q])=>n+q,0),give=piles.reduce((n,[,q])=>n+q,0),volume=Math.min(take,give);
  if(volume>.025){
   for(const [p,n] of cuts)p.delta=-n*volume/take;
   for(const [p,n] of piles)p.delta=n*volume/give;
  }
 }
 const changed=[];
 for(const p of candidates){
  const prev=p.old??{};
  if(!p.old&&occupied>=VOXEL_EDIT_MAX)continue;
  const prior=prev.weatherGrade??0,delta=clamp(prior+p.delta,-MAX_WEATHER_GRADE,MAX_WEATHER_GRADE)-prior;
  const wear=TERRAIN_WEAR[e];
  if(delta===0&&prev.surfaceWear===wear)continue;
  const row={...prev,surfaceWear:wear};
  if(delta){row.weatherGrade=prior+delta;row.magicGrade=(row.magicGrade??0)+delta;}
  bank[p.k]=row;
  changed.push({...p.h,grade:delta!==0});
  if(!p.old)occupied++;
 }
 if(changed.length)api.weatherChanged?.(s,changed);
}

export function materialImpact(s,c,phase,at,v,api,fits=null){
 if(!physicalElements(s)||!c.elements?.length||!Number.isFinite(at?.x+at?.y))return;
 const t=c.tier??1,apex=!c.interrupted&&(c.seconds??0)>=99,f=elementalMaterialStrength(c,t),r=clamp(phase.radius??.8,.58,apex?5:2.9),bits=c.materialDone??={};
 const weight=e=>c.elements.filter(k=>k===e).length/c.elements.length;
 const area=(phase.mode==='line'||phase.mode==='cone');
 const origin=area?xy(at,v,.22):at;
 const strong=t>=5&&(c.seconds??0)>=20&&!c.interrupted;
 const effectPoint=(range,ratio)=>area?xy(origin,v,Math.min(range,(phase.range??r)*ratio)):origin;
 if(c.elements.includes('A')){
  if(strong)toss(s,c,origin,v,(f+.65)*(apex?1.4:1)*(.55+.45*weight('A')),area?Math.min(phase.range??r,apex?13:8):r,api,fits,{element:'A'});
  weatherGround(s,c,'A',effectPoint(strong?2.0:.8,.44),v,{strong},api);
 }
 if(c.elements.includes('W')&&!bits.W){
  bits.W=true;{
   const where=area?xy(origin,v,Math.min(2.6,phase.range*.5)):origin;
   const placed=spill(s,where,c.materials?.waterPackets??Math.round((5+f*6+(c.seconds??0)*1.15)*weight('W')),.56+f*.15,api);
   if(placed>0)weatherGround(s,c,'W',where,v,{strong:strong&&placed>=12,span:1.5+Math.min(1.1,placed*.024)},api);
   if(strong&&placed>=12)toss(s,c,where,v,f+.68,clamp(.72+placed*.018,.72,3.3),api,null,{element:'W',propsOnly:true});
  }
 }
 if(c.elements.includes('F')&&!bits.F){
  bits.F=true;
  const where=area?xy(origin,v,Math.min(2,phase.range*.45)):origin,heat=(.56+f*.53)*(.65+.35*weight('F'));
  if(ignite(s,where,heat,2+f*.85,c.sourceId,api,true)){
   weatherGround(s,c,'F',where,v,{strong},api);
   if(strong)toss(s,c,where,v,f*.90,clamp(r,.78,2.2),api,null,{element:'F',propsOnly:true});
  }
  if(!where.inside)for(const h of materialCells(s,where,Math.min(r,apex?2.9:1.48)).slice(0,apex?42:22)){
   if(api.clear(s,where,h))ignite(s,h,heat*.90,3+f,c.sourceId,api);
  }
 }
 if(strong&&c.elements.includes('E'))toss(s,c,effectPoint(2, .36),v,f+.80,clamp(r,1.1,apex?5:3.0),api,fits,{element:'E',propsOnly:true});
}
function wardGeometry(a,r,all,angle){
 const out=[],extent=all?Math.PI*2:Math.PI*.91,count=all?24:13;
 for(let i=0;i<count;i++){
  const rad=angle-extent*.5+extent*i/(count-(all?0:1));
  out.push(xy(a,{x:Math.cos(rad),y:Math.sin(rad)},r));
 }
 return out;
}
export function materialWard(s,p,c,o,api){
 if(!physicalElements(s)||!c.elements?.length)return;
 const earthOnly=c.elements.every(q=>q==='E');
 const w=world(s),r=earthOnly?(o.allDirections?1.06:.84):o.allDirections?1.72:1.34,all=o.allDirections===true,angle=Math.atan2(c.dir.y,c.dir.x);
 const f=elementalMaterialStrength(c,o.tier),a={...c.origin,inside:p.inside??null,houseHeight:p.houseHeight??0};
 const points=wardGeometry(a,r,all,angle);
 // After a recast, the old column of water still falls instead of vanishing.
 const prior=w.wards.find(j=>j.owner===p.id&&j.until>s.time);
 if(prior)prior.until=s.time;
 const cells=[];
 if(o.tier>=4&&(c.fundedSeconds??0)>=20&&c.elements.includes('E')&&!p.inside&&!p.fortWall){
  for(const q of earthOnly?points:wardGeometry(a,all?1.06:.84,all,angle)){
   const [u,v]=terrainHex(q.x,q.y),h={...hexCenter(u,v,TERRAIN_HEX_RADIUS),q:u,r:v};
   if(cells.some(o=>o.q===u&&o.r===v)||!sameRealmLand(s,a,h)||!api.wardGround(s,p,h))continue;
   cells.push(h);
  }
 }
 if(w.wards.length>=24)return;
 const row={...a,id:'material-ward:'+p.id+':'+c.id,owner:p.id,letters:[...new Set(c.elements)],r,angle,all,
  until:p.elementalWard.until,force:f,tier:o.tier,seconds:c.fundedSeconds,mana:c.manaSpent,cells,water:c.elements.includes('W')?(c.materials?.waterPackets??Math.round(8+f*5+c.fundedSeconds)):0,
  nextFire:s.time,nextWind:s.time,steps:0};
 w.wards.push(row);
 rearrangeWardGround(s,api);
}
function rearrangeWardGround(s,api){
 const w=world(s),bank=s.fineEarth??={},cells=new Map();
 for(const j of w.wards)if(j.until>s.time)for(const h of j.cells){
  const k=hexKey(h.q,h.r),old=cells.get(k);
  cells.set(k,{...h,lift:Math.max(old?.lift??0,.41+j.force*.14)});
 }
 const edited=[],old=w.wallCells??={};let slots=VOXEL_EDIT_MAX-Object.keys(bank).length;
 for(const [k,h] of cells){
  if(!bank[k]&&slots<=0)continue;
  if(!bank[k])slots--;
  const row=bank[k]??={};if(row.wardLift===h.lift)continue;
  row.wardLift=h.lift;edited.push(h);
 }
 for(const [k,h] of Object.entries(old)){
  if(cells.has(k)||!bank[k])continue;
  const row=bank[k];delete row.wardLift;if(!Object.keys(row).length)delete bank[k];edited.push(h);
 }
 w.wallCells=Object.fromEntries(cells);w.solidWard=cells.size>0;
 if(edited.length)api.terrainChanged(s,edited);
}
// Dispel only the actual solid Earth portion of one active magical ward.
// Other elemental contents (water, wind or fire) remain and still follow
// the existing release/expiry physics for a mixed ward.
export function dispelMaterialEarthWall(s,ward,api){
 const w=s.elementalWorld;
 if(!w?.wards?.includes(ward)||ward.until<=s.time||!ward.letters?.includes('E')||!ward.cells?.length)return null;
 const remaining=Math.max(0,Math.min(1,(ward.until-s.time)/Math.max(.1,(2+(ward.tier??1))*(api.wallRate??api.rate??.3))));
 const energy=Math.floor(Math.max(0,ward.mana??0)*remaining/ward.letters.length);
 ward.cells=[];ward.letters=ward.letters.filter(e=>e!=='E');
 if(!ward.letters.length){
  ward.until=s.time;
  const actor=api.actor?.(s,ward.owner);
  if(actor?.elementalWard&&actor.elementalWard.until>s.time)actor.elementalWard.until=s.time;
 }
 rearrangeWardGround(s,api);return {energy};
}
export function materialProjectileContact(s,from,to,force,source,api){
 if(!s.elementalWorld?.wards?.length||!(force>0))return null;
 const dx=to.x-from.x,dy=to.y-from.y,a=dx*dx+dy*dy;if(a<1e-12)return null;
 let best=null;
 for(const w of s.elementalWorld.wards){
  if(w.until<=s.time||w.owner===source||!w.letters.some(e=>e==='A'||e==='W')||!precise(s,from,w))continue;
  const ox=from.x-w.x,oy=from.y-w.y,b=2*(dx*ox+dy*oy),c=ox*ox+oy*oy-w.r*w.r,d=b*b-4*a*c;
  if(d<0||b>=0||c<0)continue;
  const t=(-b-Math.sqrt(d))/(2*a);
  if(t<-.000001||t>1||best&&t>=best.t)continue;
  const x=from.x+dx*t,y=from.y+dy*t,angle=Math.atan2(y-w.y,x-w.x);
  if(!w.all&&Math.cos(angle-w.angle)<.14)continue;
  const type=w.letters.includes('W')?'W':force<=12+w.force*5?'A':null;
  if(type)best={x,y,t,type,inside:w.inside,houseHeight:w.houseHeight,turn:angle};
 }
 if(best)api?.cue(s,{...best,mode:'impact',color:color[best.type],radius:.43,lifetime:.39});
 return best;
}

function stepFlights(s,w,dt,api){
 for(const j of w.flights){
  const n=api.object(s,j.kind,j.ref);if(!n){j.done=true;continue;}
  j.time+=dt;const f=Math.min(1,j.time/j.span),want=j.range*(1-(1-f)**(j.rolling?1.75:1.2));
  let crash=false;
  for(let i=j.d;i<want-1e-7;){
   const k=Math.min(want,i+.13),next={x:j.x+j.dx*k,y:j.y+j.dy*k};
   if(!api.flightStep(s,n,next,j)){crash=true;break;}
   n.x=next.x;n.y=next.y;i=k;j.d=k;
  }
  if(j.rolling&&j.d-(j.lastSweep??-.6)>=.27){
   j.lastSweep=j.d;api.debrisHits?.(s,n,n,j,Math.max(2,j.force*(1-f)*.56),.42+j.size*.48);
  }
  if(f>=1||crash){
   delete n.elementalRise;
   const fall=Math.max(0,j.base-groundHeight(s,n.x,n.y)),force=Math.max(0,j.force-1)*3.3+j.d*2+fall*18+(crash?5:0);
   if(j.kind==='debris'&&!j.rolling&&!crash&&(j.type==='boulder'||j.type==='earthChunk')&&j.d>.34){
    api.debrisHits?.(s,n,n,j,Math.min(31,force*.80),.42+j.size*.56);
    const range=Math.min(2.7,.62+j.d*.35+fall*.38);
    Object.assign(j,{rolling:true,x:n.x,y:n.y,base:groundHeight(s,n.x,n.y),d:0,range,time:0,span:.32+range*.20,force:force*.46});
    continue;
   }
   j.done=true;
   api.landed(s,n,j.kind,force,j);
  }
 }
 w.flights=w.flights.filter(j=>!j.done);
}

function stepFires(s,w,api){
 if(w.nextFire>s.time||!Object.keys(w.fires).length)return;
 w.nextFire=s.time+FIRE_TICK*api.rate;
 const burning=Object.entries(w.fires),spread=[],queued=new Set();
 for(const [k,f] of burning){
  if(f.until<=s.time||api.wet(s,f)){delete w.fires[k];continue;}
  let dry=fuelAt(s,f,f.owner,api);
  f.fuel=Math.max(0,(f.fuel??0)-FIRE_TICK);
  // Fuel sustains and gradually heats a young fire. Once the real fuel is
  // consumed its embers cool quickly rather than lasting until an arbitrary
  // long timber/building timeout. No unbounded fire-life renewal.
  if(dry)f.heat=Math.max(0,f.heat+(2.35-f.heat)*.095);
  else {f.heat=Math.max(0,f.heat-.31);f.fuel=Math.min(f.fuel,2.1);}
  if(f.heat<.24||f.fuel<=0){delete w.fires[k];continue;}
  f.until=s.time+f.fuel*api.rate;
  f.scorch=(f.scorch??0)+f.heat*FIRE_TICK;
  for(const n of api.targets(s,f,.72)){
   if(!precise(s,n,f)||dist(n,f)>=.72||api.wet(s,n)||!api.clear(s,f,n))continue;
   // Contact catches living bodies on fire; their own burn status follows
   // them when they run away. Direct heat contact still hurts a body if it
   // cannot take a new burn (stone construct, wet or recently quenched).
   const lit=api.igniteActor?.(s,n,f);
   if(!lit&&!(n.elementalStatuses?.burn?.until>s.time)&&!api.actorWet?.(s,n))
    api.damage(s,n,Math.max(.25,f.heat*.65),'Wildfire',f);
  }
  if(f.scorch>=1.3){
   const outcome=api.burnNode(s,f,f.scorch,f.stage);
   if(outcome==='fallen'){
    f.scorch=0;f.stage=1;
    // Once an actual tree fell its newly exposed stump is a separate
    // finite source, not a magic replenishment of the old canopy.
    f.fuel=Math.max(f.fuel,fuelAt(s,f,f.owner,api));
    f.until=s.time+f.fuel*api.rate;
   }
  }
  if(f.heat>=.82&&spread.length<FIRE_SPREAD_LIMIT&&f.scorch>.85&&(f.nextSpread??0)<=s.time){
   f.nextSpread=s.time+1.18*api.rate;
   const [q,r]=terrainHex(f.x,f.y),floor={inside:f.inside??null,houseHeight:f.houseHeight??0};
   const rotate=((q*3+r*5+Math.floor(f.scorch*2))%6+6)%6;
   const choices=Array.from({length:6},(_,i)=>neighbors[(i+rotate)%6]).map(([u,v])=>({...hexCenter(q+u,r+v,TERRAIN_HEX_RADIUS),...floor}));
   for(const h of api.firePassages?.(s,f)??[])choices.push(h);
   let accepted=0;
   for(const h of choices){
    const id=fireKey(h);
    if(w.fires[id]||queued.has(id)||!sameRealmLand(s,h,f)||api.wet(s,h)||!fuelAt(s,h,f.owner,api))continue;
    if(!api.clear(s,f,h)&&!h.firePassage)continue;
    spread.push([h,f]);queued.add(id);accepted++;
    if(accepted>=2||spread.length>=FIRE_SPREAD_LIMIT)break;
   }
  }
 }
 for(const [h,f] of spread)ignite(s,h,Math.max(.65,f.heat*.7),1.75,f.owner,api);
}
export function stepMaterialElements(s,dt,api){
 const w=s.elementalWorld;if(!w)return;
 if(w.flights.length)stepFlights(s,w,dt,api);
 for(const j of w.wards){
  if(j.until<=s.time){
   if(j.water){
    const p=api.object(s,'actor',j.owner),at=p&&precise(s,p,j)&&dist(p,j)<=4?p:j;
    j.water-=spill(s,at,j.water,1.6+(j.steps??0)*.4,api);
    j.steps=(j.steps??0)+1;
   }
   continue;
  }
  if(j.letters.includes('F')&&j.nextFire<=s.time){
   j.nextFire=s.time+.56*api.rate;
   for(const a of wardGeometry(j,j.r,j.all,j.angle))if(api.clear(s,j,a))ignite(s,a,1.55+j.force*.45,1.25,j.owner,api,true);
  }
  if(j.letters.includes('A')&&j.nextWind<=s.time){
   j.nextWind=s.time+.78*api.rate;
   const dir={x:Math.cos(j.angle),y:Math.sin(j.angle)};
   if(j.steps<4&&j.seconds>=20){
    const cast={sourceId:j.owner,moved:j.moved??=[],naturalMoved:j.naturalMoved??0,naturalProbes:j.naturalProbes??0};
    toss(s,cast,j,dir,Math.max(.6,j.force*.88),j.r+.75,api,e=>dist(e,j)>.63&&(j.all||dot(j,e,dir)>0),{element:'A'});
    j.naturalMoved=cast.naturalMoved;j.naturalProbes=cast.naturalProbes;
   }
   j.steps++;
  }
 }
 if(w.wards.some(j=>j.until<=s.time&&j.cells.length)||Object.keys(w.wallCells??{}).length&&!w.wards.length)rearrangeWardGround(s,api);
 w.wards=w.wards.filter(j=>j.until>s.time||j.water&&j.steps<12);
 stepFires(s,w,api);
}
export function materialElementRows(s,viewer,api){
 const w=s.elementalWorld;
 const visible=a=>!viewer||dist(a,viewer)<30&&precise(s,viewer,a)&&api.visible?.(s,viewer,a)!==false;
 const rows=[];
 for(const f of Object.values(w?.fires??{})){
  if(f.until>s.time&&visible(f))rows.push({id:f.id,x:f.x,y:f.y,inside:f.inside,houseHeight:f.houseHeight,heat:f.heat,mode:'worldFlame',color:color.F,radius:.22+f.heat*.08});
 }
 for(const id of s.elementalEffects?.actors??[]){
  const a=api.statusActor?.(s,id)??api.actor?.(s,id),burn=a?.elementalStatuses?.burn;
  if(burn?.until>s.time&&a.hp>0&&!a.dead&&visible(a))rows.unshift({id:'body-flame:'+id,x:a.x,y:a.y,inside:a.inside??null,houseHeight:a.houseHeight??0,heat:Math.min(2.6,burn.magnitude??1),mode:'worldFlame',color:color.F,radius:.29});
 }
 for(const j of w?.wards??[])if(j.until>s.time&&visible(j)){
  for(const kind of j.letters.filter(x=>x==='A'||x==='W')){
   rows.push({id:j.id+kind,x:j.x,y:j.y,inside:j.inside,houseHeight:j.houseHeight,angle:j.angle,all:j.all,mode:kind==='W'?'waterWall':'airWall',radius:j.r,color:color[kind],tier:j.tier,mana:j.mana,opacity:Math.min(1,(j.until-s.time)/.16)});
  }
 }
 for(const j of w?.flights??[]){
  const q=xy(j,{x:j.dx,y:j.dy},j.d);
  if(visible(q)){
   const lift=j.rolling?0:Math.sin(Math.PI*Math.min(1,j.time/j.span))*(j.height??Math.min(1.2,.30+j.force*.13));
   if(j.kind==='debris')rows.unshift({...q,id:'toss:'+j.id,mode:'worldDebris',debrisKind:j.type,radius:.30,size:j.size,lift,
    spin:Math.atan2(j.dy,j.dx)+j.d*(j.rolling?3.2:j.type==='timber'?.29:1.3)});
   else rows.push({...q,id:'toss:'+j.id,mode:'airLift',color:color[j.element]??color.A,radius:.28,lift});
  }
 }
 return [...rows.slice(0,52),...crackRows(s,viewer,visible)].slice(0,72);
}


// Wind can fan a real, already burning ground flame into one actual adjacent
// patch of dry fuel. It cannot ignite a new fire from an empty point.
export function fanGroundFirePlan(s,p,v,api,allowed){
 const sources=elementalGroundFires(s,p,2.5).filter(f=>!f.inside&&f.heat>=.40&&f.fuel>0&&api.clear(s,p,f)).sort((a,b)=>dist(p,a)-dist(p,b));
 for(const f of sources){
  const [q,r]=terrainHex(f.x,f.y),choices=neighbors.map(([u,w])=>hexCenter(q+u,r+w,TERRAIN_HEX_RADIUS)).filter(h=>dot(f,h,v)>.05&&sameRealmLand(s,f,h)&&api.clear(s,f,h)&&api.fuel(s,h,f.owner)&&!api.wet(s,h)&&allowed(h)&&!world(s).fires[fireKey(h)]).sort((a,b)=>dot(f,b,v)-dot(f,a,v));
  if(choices.length)return {source:f.id,at:choices[0]};
 }return null;
}
export function fanGroundFire(s,p,plan,api){
 const f=s.elementalWorld?.fires?.[plan.source],at=plan.at;
 if(!f||f.until<=s.time||!api.fuel(s,at,f.owner)||api.wet(s,at)||!api.clear(s,f,at))return false;
 // The normal wildfire simulator now consumes actual vegetation and
 // spreads this same flame; the source heat is shared rather than duplicated.
 const heat=Math.max(.4,f.heat*.65);
 if(!ignite(s,at,heat,Math.max(1,Math.min(3,f.fuel*.5)),f.owner,api))return false;
 f.heat=Math.max(.24,f.heat*.75);return true;
}
