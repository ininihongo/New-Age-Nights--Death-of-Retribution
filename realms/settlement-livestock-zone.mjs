import {transferLivestockTroughFeed,livestockFeedItem,LIVESTOCK,closeLivestockSale,livestockFitForMarket} from './husbandry.mjs';
import {foodAmount} from './food-items.mjs';

const MAX_PENS=12,MAX_VERTICES=12,MAX_SPAN=15,MAX_ROAD_GAP=9,WIDTH=1.78;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(x,y)=>({x,y});
const interpolate=(a,b,t)=>point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
const orientation=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const segments=poly=>poly.map((a,i)=>[a,poly[(i+1)%poly.length]]);
const active=n=>!!n&&!n.dead&&n.hp>0;
const own=(o,id)=>typeof id==='string'&&o&&Object.hasOwn(o,id)?o[id]:null;
const nearSegment=(p,a,b)=>{
 const dx=b.x-a.x,dy=b.y-a.y,span=dx*dx+dy*dy;
 return near(p,interpolate(a,b,span?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/span)):0));
};
const intersections=(a,b,c,d)=>orientation(a,b,c)*orientation(a,b,d)<0&&orientation(c,d,a)*orientation(c,d,b)<0||
 nearSegment(a,c,d)<1e-7||nearSegment(b,c,d)<1e-7||nearSegment(c,a,b)<1e-7||nearSegment(d,a,b)<1e-7;
export function civicPenContains(plot,q,margin=0){
 const pts=plot?.points;if(!pts?.length||!Number.isFinite(q?.x+q?.y))return false;
 let inside=false;
 for(let j=pts.length-1,i=0;i<pts.length;j=i++){
  const a=pts[j],b=pts[i],gap=nearSegment(q,a,b);
  if(gap<1e-7)return margin<=0;
  if(margin>0&&gap<margin)return false;
  if((a.y>q.y)!==(b.y>q.y)&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
function clash(a,b){
 return a.points.some(q=>civicPenContains(b,q))||b.points.some(q=>civicPenContains(a,q))||
  segments(a.points).some(([v,w])=>segments(b.points).some(([x,y])=>intersections(v,w,x,y)));
}
const validPlot=(s,p)=>!!p?.built&&p.rows.every(r=>r.kind==='trough'?s.outdoorFurniture?.[r.id]?.civicPen===p.id:
 s.walls?.[r.id]?.civicPen===p.id&&(s.walls[r.id].hp??40)>0);
const qty=b=>Object.values(b??{}).reduce((sum,n)=>sum+n,0);
const add=(b,k,n)=>{if(n>0)b[k]=(b[k]??0)+n;};
const sum=(rows)=>{const b={};for(const r of rows)for(const [k,n] of Object.entries(r.cost))add(b,k,n);return b;};
const canPay=(b,cost)=>Object.entries(cost).every(([k,n])=>(b?.[k]??0)>=n);
const owner=flag=>'civic-livestock:'+flag;
const animals=s=>Object.values(s.husbandry.animals);
const herd=(s,plot)=>plot?animals(s).filter(n=>active(n)&&n.civicPen===plot.id):[];
const totalHerd=(s,z)=>herd(s,z.current).length+herd(s,z.replacement).length;
const zones=s=>s.husbandry?.version===1?s.husbandry.civicPens:null;
export function civicPenConstructionRows(s){
 const rows=[];
 for(const z of Object.values(zones(s)??{})){
  const job=z.job;
  if(job?.kind!=='build'||!Number.isFinite(job.ready))continue;
  const plot=[z.replacement,z.current].find(p=>p?.id===job.plot);
  const row=plot?.rows.find(r=>!r.done);
  if(!row)continue;
  rows.push({...row,civicPen:plot.id,labor:.68,work:Math.max(0,.68-(job.ready-s.time)),
   angle:Math.atan2(plot.outside.y-plot.inside.y,plot.outside.x-plot.inside.x)});
 }
 return rows;
}
const findPlot=(s,id)=>{
 for(const z of Object.values(zones(s)??{}))for(const q of [z.current,z.replacement,z.retiring])if(q?.id===id)return {z,q};
 return null;
};
const jobStatus=(z,phase,status)=>{z.phase=phase;z.status=status;};
const sameOutline=(plot,input)=>Array.isArray(input)&&input.length===plot.points.length&&plot.points.some((_,start)=>
 [1,-1].some(dir=>input.every((raw,i)=>{
  const p=plot.points[(start+dir*i+input.length)%input.length];
  return typeof raw?.x==='number'&&typeof raw?.y==='number'&&Math.round(raw.x*1000)/1000===p.x&&Math.round(raw.y*1000)/1000===p.y;
 })));
const markLocked=z=>z?.retiring?z.retiringUnfinished?'Builders are clearing the unfinished fence. The new site is already marked.':
 'Builders are removing the old fence. Wait for them to finish before moving the pen again.':
 z?.replacement?.built?z.current?'The new fence is built. Wait for the herd to move before marking another site.':
 'The first fence is built. Wait a moment for workers to finish handing it over.':null;
const tradeEnabled=(f,z)=>z.tradeEnabled??(!!f?.generated&&f.owner==null&&!f.occupation);
export function civicLivestockTradeControl(s,p,flag,enabled,api){
 const f=own(s.buildings,flag),z=own(zones(s),flag);
 if(typeof enabled!=='boolean'||!z||!api.canTradeEdit(s,p,f))return {ok:false,message:'Stand by your settlement flag with Jobs and Building permissions to set livestock trade.'};
 z.tradeEnabled=enabled;
 if(!enabled){
  if(z.job?.kind==='sellMarket'||z.job?.kind==='buyMarket')endJob(s,z,api);
  for(const n of herd(s,z.current))if(n.sale?.civic)closeLivestockSale(n);
 }
 z.tradeAt=s.time;
 refresh(s,z);
 return {ok:true,message:enabled?'Town herders may buy and sell livestock at markets using public bank funds.':'New town livestock trades are paused.'};
}
function refresh(s,z){
 const f=own(s.buildings,z.flag);if(!f)return;
 const current=z.current??z.replacement,pending=z.current&&z.replacement;
 if(!current){delete f.livestockZone;return;}
 const gate=q=>q?{id:q.gate,...q.gateAt,inside:q.inside,outside:q.outside,open:!!s.walls?.[q.gate]?.gate?.open}:null;
 const plan=pending||current,builtParts=plan.rows.filter(r=>r.done).length,lock=markLocked(z);
 const change=lock?null:z.replacement?(builtParts?'resite':'redraw'):'move';
 const view={points:current.points,status:z.status,phase:z.phase,herd:totalHerd(s,z),capacity:current.capacity,gate:gate(current),road:current.road,
  change,lock,builtParts,totalParts:plan.rows.length,cost:sum(plan.rows.filter(o=>!o.done)),tradeEnabled:tradeEnabled(f,z),
  ...(pending?{pending:{points:pending.points,gate:gate(pending),road:pending.road}}:{})};
 if(!f.livestockZone||JSON.stringify(f.livestockZone)!==JSON.stringify(view))f.livestockZone=view;
}
function design(s,f,input,api,existing){
 const no=error=>({error});
 if(!Array.isArray(input)||input.length<3||input.length>MAX_VERTICES)return no('Mark 3 to 12 enclosure corners in perimeter order.');
 let points=[];
 for(const raw of input){
  if(!raw||typeof raw.x!=='number'||typeof raw.y!=='number'||!Number.isFinite(raw.x+raw.y)||Math.abs(raw.x)>1e8||Math.abs(raw.y)>1e8)
   return no('Choose valid enclosure flag positions.');
  const p=point(Math.round(raw.x*1000)/1000,Math.round(raw.y*1000)/1000);
  if(near(f,p)>24||points.some(q=>near(p,q)<.85))return no('Keep the corners separated and within 24 tiles of this settlement flag.');
  points.push(p);
 }
 let edges=segments(points),area=edges.reduce((a,[p,q])=>a+p.x*q.y-q.x*p.y,0)*.5;
 if(area<0){points.reverse();area=-area;edges=segments(points);}
 const minX=Math.min(...points.map(q=>q.x)),minY=Math.min(...points.map(q=>q.y)),maxX=Math.max(...points.map(q=>q.x)),maxY=Math.max(...points.map(q=>q.y));
 if(area<11||area>140||maxX-minX>MAX_SPAN||maxY-minY>MAX_SPAN)return no('Mark 11 to 140 square tiles, at most 15 tiles wide or long.');
 if(edges.some(([a,b],i)=>edges.some(([c,d],j)=>j>i+1&&!(i===0&&j===edges.length-1)&&intersections(a,b,c,d))))
  return no('The enclosure boundary crosses itself.');
 const outline={points};
 if(existing.some(q=>clash(outline,q)))return no('Keep the new outline clear of existing pens, including the one being replaced.');
 if(f.marketZone?.points&&clash(outline,f.marketZone))return no('Keep the livestock pen clear of the market area.');
 const capacity=Math.max(3,Math.min(12,Math.floor(area/4.5)));
 const samples=edges.flatMap(([a,b])=>{const count=Math.ceil(near(a,b)/.26);return Array.from({length:count+1},(_,i)=>interpolate(a,b,i/count));});
 for(let y=minY;y<maxY+.001;y+=.42)for(let x=minX;x<maxX+.001;x+=.42){
  const q=point(x,y);if(civicPenContains(outline,q))samples.push(q);
 }
 if(samples.some(q=>!api.site(s,f,q)))return no('Keep the whole pen on clear, dry claimed ground, away from buildings, worksites, fences and roads.');
 const inset=samples.filter(q=>civicPenContains(outline,q,.76));
 if(!inset.length)return no('Give the herd more room inside the fence.');
 const roads=api.roads(s,{minX,minY,maxX,maxY},MAX_ROAD_GAP);
 const choices=[];
 for(const [i,[a,b]] of edges.entries()){
  const length=near(a,b);if(length<WIDTH+.40)continue;
  const nx=-(b.y-a.y)/length,ny=(b.x-a.x)/length;
  for(const t of [.5,.34,.66,.24,.76]){
   const half=WIDTH/(2*length);if(t-half<.07||t+half>.93)continue;
   const at=interpolate(a,b,t),inside=point(at.x+nx*1.12,at.y+ny*1.12),outside=point(at.x-nx*1.16,at.y-ny*1.16);
   if(!civicPenContains(outline,inside,.38)||civicPenContains(outline,outside)||!api.apron(s,f,inside)||!api.apron(s,f,outside)||
       !api.line(s,inside,outside))continue;
   const path=roads.filter(q=>near(q,at)<=MAX_ROAD_GAP&&(q.x-at.x)*nx+(q.y-at.y)*ny<-.65)
    .map(q=>({q,d:near(q,at)})).sort((a,b)=>a.d-b.d).slice(0,14);
   const road=path.find(row=>api.roadAccess(s,f,outside,row.q,outline))?.q;
   if(road)choices.push({i,t,half,at,inside,outside,road,score:near(at,road)});
  }
 }
 choices.sort((a,b)=>a.score-b.score);
 const g=choices[0];if(!g)return no('Make room for a gate with a clear approach to a usable road within nine tiles outside the fence.');
 const mid=point(points.reduce((v,p)=>v+p.x,0)/points.length,points.reduce((v,p)=>v+p.y,0)/points.length);
 const center=inset.filter(q=>api.line(s,g.inside,q)).sort((a,b)=>near(a,mid)-near(b,mid))[0];
 if(!center)return no('The gate needs a clear path into the pen.');
 const draft=[];let gate=null;
 for(const [i,[a,b]] of edges.entries()){
  const parts=i===g.i?[[a,interpolate(a,b,g.t-g.half),false],[interpolate(a,b,g.t-g.half),interpolate(a,b,g.t+g.half),true],[interpolate(a,b,g.t+g.half),b,false]]:[[a,b,false]];
  for(const [u,v,isGate]of parts){
   const d=near(u,v),take=isGate?1:Math.ceil(d/1.8);if(d<.08)continue;
   const nx=(v.y-u.y)/d,ny=-(v.x-u.x)/d;
   for(let k=0;k<take;k++){
    const a=interpolate(u,v,k/take),b=interpolate(u,v,(k+1)/take),mid=interpolate(a,b,.5);
    const stance=isGate?g.outside:[.57,.77,.96].map(x=>point(mid.x+nx*x,mid.y+ny*x))
      .find(q=>!civicPenContains(outline,q)&&api.apron(s,f,q)&&api.line(s,q,mid));
    if(!stance)return no('Leave a clear working strip outside every fence edge.');
    const row={kind:isGate?'gate':'fence',a,b,...mid,stance,cost:isGate?{wood:2,fiber:2}:{wood:1}};
    if(isGate)gate=row;else draft.push(row);
   }
  }
 }
 if(!gate||draft.length>45)return no('The fence has too many segments.');
 const trough=[g.inside,interpolate(g.inside,center,.24),interpolate(g.inside,center,.45),center].find(q=>civicPenContains(outline,q,.70)&&api.site(s,f,q));
 if(!trough)return no('Leave room beside the gate for the feed trough.');
 const id=api.id(s),rows=[{kind:'trough',...trough,stance:trough,cost:{wood:2}},...draft,gate];
 rows.forEach((r,i)=>r.id=id+':'+i);
 return {id,flag:f.id,points,capacity,...center,gate:gate.id,gateAt:g.at,inside:g.inside,outside:g.outside,road:g.road,trough:rows[0].id,rows};
}
export function defineCivicLivestockZone(s,p,flag,input,api){
 const f=own(s.buildings,flag);
 if(s.husbandry?.version!==1)return {ok:false,message:'Turn on Animal husbandry before marking a livestock enclosure.'};
 if(!api.canEdit(s,p,f))return {ok:false,message:'Stand by your settlement flag with Building permission to mark an enclosure.'};
 const seen=zones(s)??{},z=own(seen,flag);
 const previous=z?.replacement;
 // A second click or retry of the same outline must never restart a Builder's job.
 if(previous&&sameOutline(previous,input))return {ok:true,message:'This livestock zone is already marked. '+z.status};
 const lock=markLocked(z);if(lock)return {ok:false,message:lock};
 if(!z&&Object.keys(seen).length>=MAX_PENS)return {ok:false,message:'This realm has reached its settlement enclosure limit.'};
 const started=previous&&previous.rows.some(r=>api.present(s,previous,r));
 const existing=Object.values(seen).flatMap(row=>[row.current,row.replacement,row.retiring].filter(q=>q&&(q!==previous||started)));
 // Unbuilt stakes have no collision. Physical pieces must be salvaged before work can move.
 if(started&&Array.isArray(input)&&input.length>=3&&input.length<=MAX_VERTICES&&
    input.every(p=>typeof p?.x==='number'&&typeof p?.y==='number'&&Number.isFinite(p.x+p.y))&&clash({points:input},previous))
  return {ok:false,message:'Choose a different site clear of the unfinished fence. Builders will take its pieces down first.'};
 const proposal=design(s,f,input,api,existing);
 if(proposal.error)return {ok:false,message:proposal.error};
 if(z&&herd(s,z.current).length>proposal.capacity)return {ok:false,message:'Mark a larger replacement enclosure that can hold the current herd.'};
 const row=z??{flag:f.id,tryAt:0};
 if(row.job)endJob(s,row,api);
 for(const n of herd(s,row.current))if(n.sale?.civic)closeLivestockSale(n);
 row.replacement=proposal;row.tryAt=0;
 if(started){row.retiring=previous;row.retiringUnfinished=true;}
 (s.husbandry.civicPens??={})[f.id]=row;
 if(started)jobStatus(row,'salvaging','New site marked. Builders will take down the unfinished fence before rebuilding.');
 else jobStatus(row,'building',row.current?'Replacement marked. The old fence stays up until the herd is moved.':
  previous?'Updated livestock zone marked. A Builder will fetch materials.':'Enclosure marked. A Builder will fetch materials.');
 refresh(s,row);
 return {ok:true,message:row.status};
}
function setGate(s,p,open,api,manual=false){
 const w=s.walls?.[p.gate];if(!w?.gate||w.civicPen!==p.id)return false;
 if(w.gate.open===open)return true;
 if(!open&&!api.clearGate(s,w))return false;
 w.gate.open=open;api.changed(s);if(manual)p.manualGate=!!open;return true;
}
export function civicLivestockZoneGate(s,p,id,api){
 const w=own(s.walls,id),found=w?.gate&&findPlot(s,w.civicPen);
 if(!found||!found.q.built||!api.canGate(s,p,s.buildings[found.z.flag],w))return {ok:false,message:'Stand beside a completed enclosure gate with interaction or Building permission.'};
 if(found.z.job&&['lead','seek','move','exit','feed','sellMarket','buyMarket'].includes(found.z.job.kind))
  return {ok:false,message:'The herder is using the enclosure gates.'};
 const open=!w.gate.open;
 if(!setGate(s,found.q,open,api,true))return {ok:false,message:'Wait until everyone is clear of the gateway.'};
 refresh(s,found.z);return {ok:true,message:open?'Enclosure gate opened.':'Enclosure gate closed.'};
}
export function civicLivestockSpace(s,n,q){
 if(!n.civicPen||n.civicLeash)return true;
 if(n.sale?.civic&&n.sale.at)return near(n.sale.at,q)<=2.15;
 const f=findPlot(s,n.civicPen);
 return !f||civicPenContains(f.q,q,.34);
}
export function civicLivestockCapacity(s,n){
 const found=n.civicPen&&findPlot(s,n.civicPen);
 if(!found||!validPlot(s,found.q)||n.sale?.civic)return null;
 const {z,q}=found;
 return z.replacement?.built?{capacity:Math.min(q.capacity,z.replacement.capacity),occupancy:totalHerd(s,z)}:
  {capacity:q.capacity,occupancy:herd(s,q).length};
}
function clearLeash(n){delete n.civicLeash;n.task=null;n.evaluateAt=0;delete n.strideAt;}
function endJob(s,z,api){
 const j=z.job;if(!j)return;
 const n=s.husbandry.animals[j.animal],worker=s.people[j.worker];
 if(n?.civicLeash===j.worker){clearLeash(n);n.activity=n.civicPen?'Waiting for a settlement herder':'Free of the lead';}
 if(worker)api.cargo(s,worker,null);
 if(qty(j.cargo))api.recover(s,z,worker??z.current??z.replacement??z.retiring,j.cargo);
 delete z.job;z.tryAt=s.time+.75;
 for(const p of [z.current,z.replacement,z.retiring])if(p&&!p.manualGate)setGate(s,p,false,api);
}
const nearest=(list,where)=>list.sort((a,b)=>near(a,where)-near(b,where)||a.id.localeCompare(b.id))[0];
function schedule(s,z,api,npcs){
 const plot=z.replacement&&!validPlot(s,z.replacement)?z.replacement:z.current&&!validPlot(s,z.current)?z.current:null;
 const request=(kind,q,where=q,extra={})=>{
  const type=kind==='build'||kind==='salvage'?'builder':'herder';
  const a=nearest(npcs.filter(n=>api.worker(s,n,z.flag,type)&&near(n,where)<35),where);
  if(!a){jobStatus(z,kind==='salvage'?'salvaging':type==='builder'?'building':'herding','Waiting for an employed '+(type==='builder'?'Builder.':'Herder assigned at a Farmstead.'));return false;}
  z.job={kind,plot:q.id,worker:a.id,...extra,until:s.time+125,cargo:{}};return true;
 };
 if(z.retiringUnfinished){
  const old=z.retiring;
  if(old?.rows.some(r=>api.present(s,old,r))){
   if(request('salvage',old,old.outside))jobStatus(z,'salvaging','Taking down the unfinished fence before building on the new site.');
   return;
  }
  delete z.retiring;delete z.retiringUnfinished;
 }
 if(plot){
  plot.built=false;
  for(const part of plot.rows)if(part.done&&!api.present(s,plot,part))part.done=false;
  const remain=plot.rows.filter(r=>!r.done);
  if(!remain.length){plot.built=true;return;}
  const dep=api.store(s,z.flag,plot,remain[0].cost);
  if(!dep){jobStatus(z,'building','Waiting for Wood and Fiber in a settlement storehouse.');return;}
  if(request('build',plot,dep,{depot:dep.id}))jobStatus(z,'building',z.current&&plot===z.replacement?'Building the replacement fence.':'Building the enclosure.');
  return;
 }
 if(z.replacement?.built){
  const n=herd(s,z.current).sort((a,b)=>a.id.localeCompare(b.id))[0];
  if(n){
   if(request('move',z.replacement,n,{other:z.current.id,animal:n.id}))jobStatus(z,'moving','Herding livestock into the new enclosure.');
   return;
  }
  z.retiring=z.current;z.current=z.replacement;delete z.replacement;
 }
 if(z.retiring){
  if(!z.retiring.rows.some(r=>api.present(s,z.retiring,r))){delete z.retiring;jobStatus(z,'ready','New enclosure ready.');}
  else if(request('salvage',z.retiring,z.retiring.outside))jobStatus(z,'salvaging','Taking down the old fence and recovering usable supplies.');
  if(z.retiring)return;
 }
 const q=z.current;
 if(!q?.built)return;
 const stock=api.trough(s,q),current=herd(s,q);
 const wanted=current.length&&stock&&['food','water'].sort((a,b)=>stock[a]-stock[b]).find(k=>stock[k]<Math.min(12,2+2*current.length));
 if(wanted){
  const dep=api.store(s,z.flag,q,{[wanted]:1});
  if(dep&&request('feed',q,dep,{item:wanted,depot:dep.id}))return;
 }
 // A displaced animal remains settlement-owned, even if a route or worker
 // failed. Recover it before claiming more head of stock.
 const escaped=current.find(n=>!n.sale&&!civicPenContains(q,n,.25)&&(!n.recoverCivicAt||n.recoverCivicAt<=s.time));
 if(escaped){
  if(request('move',q,escaped,{animal:escaped.id}))jobStatus(z,'herding','Recovering one of the settlement’s animals.');
  return;
 }
 if(tradeEnabled(s.buildings[z.flag],z)&&!z.replacement&&!z.retiring&&s.time>=(z.tradeAt??0)){
  z.tradeAt=s.time+2.2;
  const job=api.marketWork(s,z,q,current);
  if(job&&request(job.kind,q,job.kind==='sellMarket'?job.animal:q,{animal:job.animal.id,market:job.market.id,quote:job.quote})){
   jobStatus(z,'trading',job.kind==='sellMarket'?'A herder is taking surplus livestock to market.':'A herder is going to buy livestock at the market.');
   return;
  }
 }
 if(current.length<Math.max(2,q.capacity-1)){
  const kind=current[0]?.animal,need=kind&&!current.some(n=>n.sex==='male')?'male':kind&&!current.some(n=>n.sex==='female')?'female':null;
  const found=animals(s).filter(n=>api.quarry(s,n,z.flag)&&near(q,n)<20&&(!kind||kind===n.animal)&&(!need||need===n.sex)&&!(z.avoiding?.[n.id]>s.time));
  const a=nearest(found,q);
  if(a){
   if(request('seek',q,a,{animal:a.id}))jobStatus(z,'herding','A herder is approaching a wild animal.');
   return;
  }
 }
 jobStatus(z,'ready',current.length?'Herd settled.':'Fence ready. Looking for wild livestock.');
}
export function auditCivicLivestockZones(s,api,npcs){
 const pens=zones(s);if(!pens||s.time<(s.husbandry.civicPenAudit??0))return;
 s.husbandry.civicPenAudit=s.time+.45;
 for(const z of Object.values(pens)){
  const f=own(s.buildings,z.flag),j=z.job;
  if(!active(f)||f.type!=='flag'){
   endJob(s,z,api);jobStatus(z,'paused','Waiting for the settlement flag to be restored.');refresh(s,z);continue;
  }
  if(j){
   const q=findPlot(s,j.plot)?.q,type=['build','salvage'].includes(j.kind)?'builder':'herder';
   if(!q||j.until<=s.time||!api.worker(s,s.people[j.worker],z.flag,type)||
     j.animal&&!active(s.husbandry.animals[j.animal]))endJob(s,z,api);
  }
  if(!z.job){
   for(const p of [z.current,z.replacement,z.retiring])if(p&&!p.manualGate)setGate(s,p,false,api);
   z.avoiding=Object.fromEntries(Object.entries(z.avoiding??{}).filter(([,until])=>until>s.time).slice(-12));
   if(z.tryAt<=s.time){z.tryAt=s.time+.85;schedule(s,z,api,npcs);}
  }
  refresh(s,z);
 }
}
function reach(s,who,target,dt,api,range=.65){
 if(!who.inside&&near(who,target)<=range&&api.line(s,who,target))return true;
 api.walk(s,who,target,dt);return false;
}
function cross(s,actor,q,goal,j,dt,api){
 const dst=civicPenContains(q,goal),src=civicPenContains(q,actor);
 if(dst!==src||j.through===q.id){
  const at=dst?q.outside:q.inside,across=dst?q.inside:q.outside;
  if(!j.through&&!reach(s,actor,at,dt,api,.37))return false;
  j.through=q.id;setGate(s,q,true,api);
  if(!reach(s,actor,across,dt,api,.38))return false;
  delete j.through;if(!q.manualGate)setGate(s,q,false,api);
 }
 return reach(s,actor,goal,dt,api);
}
function leashedStep(s,a,n,j,target,dt,api){
 const marks=j.path??=[],next=marks[0]??a;
 if(near(n,next)>.20)api.leashWalk(s,n,next,dt);
 else if(marks.length)marks.shift();
 if(near(a,n)<1.48&&marks.length<12&&!reach(s,a,target,dt,api,.32)&&near(marks.at(-1)??n,a)>.30)
  marks.push(point(a.x,a.y));
 return near(a,target)<.46&&near(a,n)<1.30;
}
function leadAnimal(s,z,j,actor,target,old,n,dt,api){
 if(!active(n)||n.inside||n.inCart||n.rider){endJob(s,z,api);return;}
 if(j.kind!=='lead'){
  const owed=n.civicPen&&(n.civicPen===old?.id||n.civicPen===target.id)&&n.owner===owner(z.flag);
  if(!owed&&!api.quarry(s,n,z.flag)){endJob(s,z,api);return;}
  for(const q of new Set([old,target]))if(q&&validPlot(s,q)&&
      (j.through===q.id||civicPenContains(q,actor)!==civicPenContains(q,n))){
   cross(s,actor,q,civicPenContains(q,n)?q.inside:q.outside,j,dt,api);return;
  }
  if(!reach(s,actor,n,dt,api,(LIVESTOCK[n.animal]?.r??.4)+.58))return;
  n.civicLeash=actor.id;n.follow=false;n.task=null;delete n.taming;delete n.guide;delete n.startledUntil;
  n.activity=owed?'Being moved to the new enclosure':'Being led by a settlement herder';
  j.kind='lead';j.leg=old&&old!==target&&(civicPenContains(old,n)||civicPenContains(old,actor))?'oldInside':'outside';
  j.path=[];jobStatus(z,owed?'moving':'herding',n.activity+'.');return;
 }
 if(n.civicLeash!==actor.id||n.owner&&n.owner!==owner(z.flag)){endJob(s,z,api);return;}
 if(j.leg==='oldInside'){
  if(leashedStep(s,actor,n,j,old.inside,dt,api))j.leg='oldOutside';
 }else if(j.leg==='oldOutside'){
  setGate(s,old,true,api);
  leashedStep(s,actor,n,j,old.outside,dt,api);
  if(!civicPenContains(old,actor)&&!civicPenContains(old,n)&&near(actor,old.outside)<.5){
   if(!old.manualGate)setGate(s,old,false,api);j.leg='outside';
  }
 }else if(j.leg==='outside'){
  // An escaped member may be on the inside half of the destination gate.
  if(civicPenContains(target,actor)||civicPenContains(target,n))setGate(s,target,true,api);
  if(leashedStep(s,actor,n,j,target.outside,dt,api))j.leg='inside';
 }else if(j.leg==='inside'){
  setGate(s,target,true,api);
  leashedStep(s,actor,n,j,target,dt,api);
  if(civicPenContains(target,actor,.48)&&civicPenContains(target,n,.52)){
   n.owner=owner(z.flag);n.civicPen=target.id;n.group=n.owner+':'+n.animal;n.homeX=target.x;n.homeY=target.y;
   n.shelter=null;n.pasture=null;n.activity='Settled in a livestock enclosure';clearLeash(n);
   delete n.startedFleeing;delete n.frightAt;delete n.followThreat;
   if(!target.manualGate)setGate(s,target,false,api);
   j.kind='exit';j.until=s.time+16;jobStatus(z,'ready','A member of the herd is safely inside.');
  }
 }
 if(j.kind==='lead'&&near(n,actor)>4.2){
  (z.avoiding??={})[n.id]=s.time+28;n.recoverCivicAt=s.time+7;endJob(s,z,api);
 }
}
function livestockMarketStep(s,z,j,actor,q,dt,api){
 const n=s.husbandry.animals[j.animal],market=api.marketById(s,j.market);
 if(!tradeEnabled(s.buildings[z.flag],z)||z.replacement||!market||!livestockFitForMarket(n)||n.followThreat){
  endJob(s,z,api);return;
 }
 if(j.kind==='sellMarket'){
  if(n.sale||n.owner!==owner(z.flag)||n.civicPen!==q.id||market.flag!==z.flag||!api.marketFunds(s,z.flag,q,0)){
   endJob(s,z,api);return;
  }
  if(!j.leg){
   if(!civicPenContains(q,n)){endJob(s,z,api);return;}
   if(!cross(s,actor,q,n,j,dt,api)||!reach(s,actor,n,dt,api,.96))return;
   n.civicLeash=actor.id;n.follow=false;n.task=null;delete n.guide;
   n.activity='Being led to the market';j.leg='gateInside';j.path=[];
  }
  if(n.civicLeash!==actor.id||near(actor,n)>4.2){endJob(s,z,api);return;}
  if(j.leg==='gateInside'){
   if(leashedStep(s,actor,n,j,q.inside,dt,api))j.leg='gateOutside';
   return;
  }
  if(j.leg==='gateOutside'){
   setGate(s,q,true,api);
   leashedStep(s,actor,n,j,q.outside,dt,api);
   if(!civicPenContains(q,actor)&&!civicPenContains(q,n)&&near(actor,q.outside)<.55){
    if(q.manualGate||setGate(s,q,false,api))j.leg='counter';
   }
   return;
  }
  const at=api.marketApron(s,market,q);
  if(!at){endJob(s,z,api);return;}
  const arrived=leashedStep(s,actor,n,j,at,dt,api);
  if(arrived&&api.atMarket(s,actor,n,market.id)){
   clearLeash(n);
   if(api.listAtMarket(s,actor,n,market)){z.tradeAt=s.time+11;jobStatus(z,'ready','Surplus livestock listed at the market.');}
   endJob(s,z,api);
  }
  return;
 }
 const offer=n.sale;
 if(!offer||offer.id!==j.quote||offer.market!==j.market||offer.owner===owner(z.flag)||!api.marketFunds(s,z.flag,q,offer.price)){
  endJob(s,z,api);return;
 }
 if(civicPenContains(q,actor)||j.through===q.id){
  cross(s,actor,q,q.outside,j,dt,api);return;
 }
 if(!api.atMarket(s,actor,n,market.id)){
  // Approach a usable stance, not an animal's exact centre behind the door jamb.
  if(!j.stance||s.time>=(j.stanceRefresh??0)){
   j.stance=api.buyerStance(s,market,n,actor);j.stanceRefresh=s.time+2;
  }
  if(!j.stance){endJob(s,z,api);return;}
  reach(s,actor,j.stance,dt,api,.25);return;
 }
 if(!api.buyAtMarket(s,actor,z,q,n,market,offer)){endJob(s,z,api);return;}
 n.civicPen=q.id;n.civicLeash=actor.id;n.activity='Being led home from the market';n.homeX=q.x;n.homeY=q.y;
 j.kind='lead';j.leg='outside';j.path=[];j.until=s.time+125;z.tradeAt=s.time+11;
 jobStatus(z,'herding','A herder is leading the purchased animal home.');
}
export function stepCivicLivestockZone(s,n,dt,api){
 const z=own(zones(s),n.flag),j=z?.job;if(j?.worker!==n.id)return false;
 const q=findPlot(s,j.plot)?.q,f=s.buildings[z.flag];
 if(!active(f)||!q||!api.worker(s,n,z.flag,['build','salvage'].includes(j.kind)?'builder':'herder')){endJob(s,z,api);return false;}
 const wait=(target,kind='hammer')=>{
  if(!j.ready){j.ready=s.time+.68;api.pose(s,n,kind,target,.68);return false;}
  return s.time>=j.ready;
 };
 if(j.kind==='build'){
  const todo=q.rows.filter(r=>!r.done),r=todo[0];
  if(!r){q.built=true;endJob(s,z,api);refresh(s,z);return true;}
  if(!canPay(j.cargo,r.cost)){
   const d=api.stockById(s,z.flag,j.depot);
   if(!d||!api.available(s,d,r.cost)){endJob(s,z,api);return false;}
   if(!api.atStock(s,n,d,dt))return true;
   api.take(s,d,j,sum(todo.slice(0,5)));api.cargo(s,n,j.cargo,z.flag);return true;
  }
  if(!reach(s,n,r.stance,dt,api,.52)||!wait(r))return true;
  if(!api.canPlace(s,f,q,r)){
   jobStatus(z,'blocked','A new obstruction blocks fence construction. Clear the marked area.');
   endJob(s,z,api);refresh(s,z);return true;
  }
  api.place(s,q,r);api.consume(j,r.cost);r.done=true;r.paid=true;delete j.ready;api.cargo(s,n,j.cargo,z.flag);
  if(q.rows.every(x=>x.done)){q.built=true;endJob(s,z,api);refresh(s,z);}
  return true;
 }
 if(j.kind==='salvage'){
  if(herd(s,q).length){endJob(s,z,api);return false;}
  const parts=q.rows.filter(r=>api.present(s,q,r)).sort((a,b)=>Number(a.kind==='trough')-Number(b.kind==='trough')),r=parts[0];
  if(!r||qty(j.cargo)>=8){
   const d=api.store(s,z.flag,q,{});
   if(!d||!api.availableRoom(s,d,j.cargo)){endJob(s,z,api);return true;}
   if(!api.atStock(s,n,d,dt))return true;
   api.deposit(s,d,j);endJob(s,z,api);refresh(s,z);return true;
  }
  if(!reach(s,n,r.stance,dt,api,.54)||!wait(r))return true;
  const scrap=api.remove(s,q,r);
  if(r.paid){
   if(r.kind==='gate'){add(j.cargo,'wood',1);add(j.cargo,'fiber',1);}
   else if(r.kind==='trough')add(j.cargo,'wood',1);
   else if((q.rows.indexOf(r)%2)===0)add(j.cargo,'wood',1);
  }
  for(const[k,v]of Object.entries(scrap??{}))add(j.cargo,k,v);
  delete j.ready;api.cargo(s,n,j.cargo,z.flag);return true;
 }
 if(!validPlot(s,q)){endJob(s,z,api);return false;}
 if(j.kind==='sellMarket'||j.kind==='buyMarket'){livestockMarketStep(s,z,j,n,q,dt,api);return true;}
 if(j.kind==='exit'){
  if(cross(s,n,q,q.outside,j,dt,api)){endJob(s,z,api);refresh(s,z);}return true;
 }
 if(j.kind==='feed'){
  const t=api.trough(s,q),k=j.item,d=api.stockById(s,z.flag,j.depot);
  if(!t||!d){endJob(s,z,api);return false;}
  const carrying=()=>k==='food'?foodAmount(j.cargo,livestockFeedItem):j.cargo.water??0;
  if(!carrying()){
   if(civicPenContains(q,n)){cross(s,n,q,q.outside,j,dt,api);return true;}
   if(!api.atStock(s,n,d,dt))return true;
   api.take(s,d,j,{[k]:Math.min(8,Math.max(0,14-t[k]))});
   if(!carrying()){endJob(s,z,api);return true;}
   api.cargo(s,n,j.cargo,z.flag);return true;
  }
  if(!cross(s,n,q,t,j,dt,api)||!wait(t,'drop'))return true;
  if(k==='food')transferLivestockTroughFeed(t,j.cargo,Math.max(0,20-t.food));
  else{const dose=Math.min(j.cargo.water??0,Math.max(0,20-t.water));t.water+=dose;api.consume(j,{water:dose});}
  j.kind='exit';j.until=s.time+18;return true;
 }
 if(['seek','move','lead'].includes(j.kind)){
  leadAnimal(s,z,j,n,q,findPlot(s,j.other)?.q,s.husbandry.animals[j.animal],dt,api);
  return true;
 }
 endJob(s,z,api);return false;
}
