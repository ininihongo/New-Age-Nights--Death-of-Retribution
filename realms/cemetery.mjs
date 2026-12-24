// Civic burial: bodies remain authoritative drops, never copied into a grave.
const BODY_LIMIT=10,PILE_COUNT=3,BATCH=10,MAX_PLOTS=270;
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o??{},k)?o[k]:undefined;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ground=d=>!!d?.corpse&&!d.carriedByRole&&!d.carriedByPerson&&!d.cartId&&!d.bodyBench&&!d.burial;
const humanoid=d=>d?.corpse?.person===true||d?.corpse?.shape==='person'&&!d.corpse.wild;
function burialBook(s){return s.cemeteries??={sites:{},claims:{},surveyAt:0};}
function axis(b,flag){
 const dx=b.x-(flag?.x??b.x-1),dy=b.y-(flag?.y??b.y),d=Math.hypot(dx,dy)||1;
 return {x:dx/d,y:dy/d};
}
function workPoint(b,out,side,depth){return {x:b.x+depth*out.x-side*out.y,y:b.y+depth*out.y+side*out.x};}
function makeSite(s,b,h){
 const out=axis(b,own(s.buildings,b.flag)),origin={x:b.x,y:b.y};
 const piles=[];
 for(let i=0;i<PILE_COUNT;i++){
  const side=(i-1)*2.0;let point=null;
  for(const d of [Math.max(3.4,(b.radius??2.5)+1.2),4.8,6.0,7.3]){
   for(const a of [side,side+(i===0?-.7:.7)]){const q=workPoint(b,out,a,d);
    if(h.pileClear(s,b,q)&&piles.every(p=>gap(p,q)>1.45)){point=q;break;}
   }if(point)break;
  }
  if(!point)return null;
  piles.push({...point,id:b.id+':pile:'+i,bodies:[]});
 }
 return {id:b.id,flag:b.flag,origin,out,piles,plots:{},jobs:{},nextRow:0,nextDig:0,started:false};
}
// Hostile processing stays outside the lodge, off the burial grid. Each
// marked bay holds only one base species / enemy troop type.
const hostileBays=t=>t.hostilePiles??=[];
const pileLoad=(t,p)=>p.bodies.length+Object.values(t.jobs).filter(j=>j.pile===p.id&&
 ['collectHostile','carryHostile'].includes(j.mode)).length;
function hostileBay(s,b,t,type,h){
 const bays=hostileBays(t),same=bays.find(p=>p.type===type&&pileLoad(t,p)<BODY_LIMIT);
 if(same)return same;
 const vacant=bays.find(p=>!pileLoad(t,p));
 if(vacant){vacant.type=type;return vacant;}
 if(bays.length>=20)return null;
 const all=t.piles.concat(bays);
 for(const depth of [3.8,5.7,7.6,9.5,11.4,13.3,15.2])for(const side of [-4.2,4.2,-6.1,6.1]){
  const q=workPoint(b,t.out,side,depth);
  if(all.some(p=>gap(p,q)<1.55)||Object.values(t.plots).some(g=>gap(g,q)<.9)||!h.pileClear(s,b,q))continue;
  const next={...q,id:b.id+':hostile:'+bays.length,type,bodies:[]};bays.push(next);return next;
 }
 return null;
}
function addGrid(s,b,t,state,h){
 const base=Math.max(8,(b.radius??2.5)+4);
 const [q0,r0]=h.hex(b.x,b.y),links=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
 // The lattice aligns with the nearest outward axial direction. Every grave
 // occupies one real terrain hex; rows remain parallel as the field expands.
 const angle=links.map(([dq,dr],i)=>{
  const p=h.center(q0+dq,r0+dr),c=h.center(q0,r0);
  return [i,(p.x-c.x)*t.out.x+(p.y-c.y)*t.out.y];
 }).sort((a,z)=>z[1]-a[1])[0][0];
 const forward=links[angle],side=links[(angle+1)%6],start=workPoint(b,t.out,0,base),[q,r]=h.hex(start.x,start.y);
 const used=Object.keys(t.plots).length;if(used>=MAX_PLOTS)return false;
 const find=[];
 for(let row=t.nextRow;row<t.nextRow+12&&find.length<BATCH;row++){
  for(const col of [0,-1,1,-2,2]){
   const x=q+row*forward[0]+col*side[0],y=r+row*forward[1]+col*side[1],key=x+','+y;
   const pt=h.center(x,y);
   const outward=(pt.x-b.x)*t.out.x+(pt.y-b.y)*t.out.y;
   if(outward<5||outward>91||own(state.claims,key)||find.some(o=>o.key===key)||
     hostileBays(t).some(p=>gap(p,pt)<.85)||!h.graveClear(s,b,pt))continue;
   find.push({...pt,q:x,r:y,key,row});if(find.length===BATCH)break;
  }
 }
 if(find.length<BATCH)return false;
 for(const g of find){state.claims[g.key]=t.id;t.plots[g.key]={...g,id:t.id+':grave:'+g.key,state:'planned',work:0};}
 t.nextRow=Math.max(...find.map(g=>g.row));t.started=true;return true;
}
function cleanup(s,t,n,job,h){
 const d=own(s.drops,job?.body);
 if(d&&job&&(d.cemeteryWorker===n?.id||d.cemeteryWorker===job.worker)){
  delete d.cemeteryWorker;if(d.reserved===job.worker)d.reserved=null;
  if(d.carriedByPerson===job.worker){h.land(s,d,n??d);delete d.carriedByPerson;}
 }
 if(n&&job?.body&&n.bodyCarry===job.body)delete n.bodyCarry;
 if(job?.plot&&own(t.plots,job.plot)?.worker===job.worker)delete t.plots[job.plot].worker;
 delete t.jobs[job?.worker];
}
function releaseSite(s,book,t,h){
 for(const j of Object.values(t.jobs))cleanup(s,t,own(s.people,j.worker),j,h);
 const rows=t.piles.concat(hostileBays(t)).flatMap(p=>p.bodies).concat(Object.values(t.plots).map(g=>g.body).filter(Boolean));
 for(const id of rows){
  const d=own(s.drops,id);if(!d?.corpse)continue;
  delete d.burial;h.land(s,d,d);d.corpse.fadesAt=Math.max(d.corpse.fadesAt??0,h.now(s)+h.day);
 }
 for(const g of Object.values(t.plots)){h.terrain(s,g,'filled');delete book.claims[g.key];}
 delete book.sites[t.id];h.changed(s);
}
export function updateCemeteries(s,h){
 if((s.cemeteryCheckAt??-1)>s.time)return;
 s.cemeteryCheckAt=s.time+.5;
 const active=Object.values(s.buildings).filter(b=>b.hp>0&&b.type==='cemetery'&&b.flag&&s.buildings[b.flag]?.hp>0&&!b.buried);
 if(!active.length&&!s.cemeteries)return;
 const book=burialBook(s),sites=new Set(active.map(b=>b.id)),clock=h.now(s);
 for(const t of Object.values(book.sites))if(!sites.has(t.id))releaseSite(s,book,t,h);
 for(const b of active){
  const t=own(book.sites,b.id)??makeSite(s,b,h);if(!t)continue;
  const live=own(book.sites,b.id);if(!live){book.sites[b.id]=t;h.changed(s);}
  t.flag=b.flag;
  for(const [id,job] of Object.entries(t.jobs)){
   const n=own(s.people,id),d=own(s.drops,job.body);
   if(!h.available(s,b,n)||job.until<=s.time||job.body&&!d?.corpse)cleanup(s,t,n,job,h);
  }
  for(const p of t.piles.concat(hostileBays(t)))p.bodies=p.bodies.filter(id=>own(s.drops,id)?.burial?.pile===p.id);
  for(const g of Object.values(t.plots)){
   const d=own(s.drops,g.body);
   if(g.state==='occupied'&&(!d?.corpse||h.collapse(s,d,clock))){
    g.state='collapsed';g.work=0;delete g.worker;h.terrain(s,g,'collapsed');h.changed(s);
   }
  }
  // A newly full pile orders one further grid, not a grid per update.
  for(const pile of t.piles){
   if(pile.bodies.length<BODY_LIMIT)delete pile.expansionRequested;
   else if(!pile.expansionRequested){pile.expansionRequested=true;t.pendingGrids=Math.min(PILE_COUNT,(t.pendingGrids??0)+1);}
  }
  const initial=(!t.started||!Object.keys(t.plots).length)&&t.piles.some(p=>p.bodies.length);
  if((initial||t.pendingGrids>0&&!Object.values(t.plots).some(g=>g.state==='planned'))&&t.nextDig<=s.time){
   t.nextDig=s.time+2;
   if(addGrid(s,b,t,book,h)){
    if(t.pendingGrids)t.pendingGrids--;
    h.changed(s);h.note(s,'cemetery.grave_grid_planned',{site:b.id,graves:BATCH});
   }
  }
 }
}
function chooseJob(s,t,b,n,h){
 const clock=h.now(s),plot=(predicate)=>Object.values(t.plots).filter(g=>!g.worker&&predicate(g)).sort((a,z)=>gap(a,n)-gap(z,n)||a.id.localeCompare(z.id,'en'))[0];
 const pile=t.piles.find(p=>p.bodies.some(id=>!Object.values(t.jobs).some(q=>q.body===id)));
 const clear=plot(g=>g.state==='collapsed'),empty=pile&&plot(g=>g.state==='empty');
 if(clear)return {mode:'clear',plot:clear.key};
 if(empty){
  const d=pile.bodies.find(id=>!Object.values(t.jobs).some(q=>q.body===id));
  return {mode:'fetch',body:d,pile:pile.id,plot:empty.key};
 }
 const dig=plot(g=>g.state==='planned');
 if(dig)return {mode:'dig',plot:dig.key};
 const returning=plot(g=>g.state==='empty'&&clock-(g.emptyAt??clock)>=h.day*3);
 if(returning)return {mode:'fill',plot:returning.key};
 const reserved=id=>Object.values(t.jobs).some(q=>q.body===id);
 const enemyPiles=hostileBays(t);
 const process=(p)=>p&&{mode:'process',body:p.bodies.find(id=>!reserved(id)),pile:p.id};
 const ready=enemyPiles.find(p=>p.bodies.length>=3&&p.bodies.some(id=>!reserved(id)));
 if(ready)return process(ready);
 const hostile=d=>h.hostileType?.(s,b,d);
 const d=h.nearestBody(s,b,n,d=>ground(d)&&!d.reserved&&!d.cemeteryWorker&&!!hostile(d));
 if(d){
  const bay=hostileBay(s,b,t,hostile(d),h);
  if(bay)return {mode:'collectHostile',body:d.id,pile:bay.id};
 }
 const room=t.piles.find(p=>p.bodies.length+Object.values(t.jobs).filter(q=>q.pile===p.id&&['collect','carry'].includes(q.mode)).length<BODY_LIMIT);
 const local=room&&h.nearestBody(s,b,n,d=>ground(d)&&humanoid(d)&&!d.reserved&&!d.cemeteryWorker&&!hostile(d));
 if(local)return {mode:'collect',body:local.id,pile:room.id};
 return process(enemyPiles.find(p=>p.bodies.some(id=>!reserved(id))))??null;
}
export function stepCemeteryWorker(s,b,n,dt,h){
 if(!h.available(s,b,n))return false;
 const t=own(s.cemeteries?.sites,b.id);if(!t)return false;
 let j=own(t.jobs,n.id);
 if(!j){
  if((n.cemeteryThink??0)>s.time)return false;
  const next=chooseJob(s,t,b,n,h);if(!next){n.cemeteryThink=s.time+1.25;return false;}
  j=t.jobs[n.id]={...next,worker:n.id,until:s.time+90,work:0};
  const g=own(t.plots,j.plot),d=own(s.drops,j.body);
  if(g)g.worker=n.id;
  if((j.mode==='collect'||j.mode==='collectHostile')&&d){d.cemeteryWorker=n.id;d.reserved=n.id;}
 }
 const g=own(t.plots,j.plot),d=own(s.drops,j.body),pile=t.piles.concat(hostileBays(t)).find(p=>p.id===j.pile);
 const reset=()=>cleanup(s,t,n,j,h);
 const move=(p,within=.75)=>h.approach(s,n,p,dt,within);
 const labor=(p,action,required)=>{if(!p||!move(p))return false;h.pose(s,n,p,action);j.work+=dt;return j.work>=required;};
 switch(j.mode){
 case 'collectHostile':
  if(!d?.corpse||!ground(d)||!pile||h.hostileType(s,b,d)!==pile.type||!h.ours(s,b,d)){reset();break;}
  if(labor(d,'clear',1.1)){
   if(!h.lift(s,n,d)){reset();break;}
   j.mode='carryHostile';j.until=s.time+90;j.work=0;
  }
  break;
 case 'carryHostile':
  if(!pile||!d?.corpse||d.carriedByPerson!==n.id||pile.bodies.length>=BODY_LIMIT){reset();break;}
  if(move(pile)){
   h.land(s,d,pile);d.burial={site:t.id,pile:pile.id,processing:true};pile.bodies.push(d.id);
   h.pose(s,n,pile,'set');h.changed(s);reset();
  }
  break;
 case 'process':
  if(!pile||d?.burial?.pile!==pile.id||!d.burial.processing){reset();break;}
  if(labor(pile,'process',4.2)){
   if(!h.spill(s,b,d,true)){j.work=0;break;}
   pile.bodies=pile.bodies.filter(id=>id!==d.id);
   delete s.drops[d.id];h.changed(s);
   h.note(s,'cemetery.hostile_processed',{site:b.id,type:pile.type});reset();
  }
  break;
 case 'collect':
  if(!d?.corpse||!ground(d)||!humanoid(d)||!h.ours(s,b,d)){reset();break;}
  if(labor(d,'clear',1.6)){
   if(!h.spill(s,b,d)){reset();break;}
   if(!h.lift(s,n,d)){reset();break;}
   j.mode='carry';j.until=s.time+90;j.work=0;
  }
  break;
 case 'carry':
  if(!pile||!d?.corpse||d.carriedByPerson!==n.id||pile.bodies.length>=BODY_LIMIT){reset();break;}
  if(move(pile)){
   h.land(s,d,pile);delete n.bodyCarry;d.burial={site:t.id,pile:pile.id};pile.bodies.push(d.id);
   h.pose(s,n,pile,'set');h.changed(s);reset();
  }break;
 case 'fetch':
  if(!pile||!d?.corpse||d.burial?.pile!==pile.id||!g||g.state!=='empty'){reset();break;}
  if(move(pile)&&h.lift(s,n,d)){
   delete d.burial;pile.bodies=pile.bodies.filter(i=>i!==d.id);d.cemeteryWorker=n.id;
   j.mode='bury';j.until=s.time+65;h.changed(s);
  }break;
 case 'bury':
  if(!g||g.state!=='empty'||!d?.corpse||d.carriedByPerson!==n.id){reset();break;}
  if(labor(g,'bury',2.6)){
   h.land(s,d,g);delete n.bodyCarry;d.burial={site:t.id,grave:g.key};
   g.body=d.id;g.state='occupied';g.buriedAt=h.now(s);delete g.emptyAt;h.terrain(s,g,'occupied');h.changed(s);
   h.note(s,'cemetery.buried',{site:b.id,body:d.id,hex:g.key});reset();
  }break;
 case 'dig':
  if(!g||g.state!=='planned'){reset();break;}
  if(labor(g,'dig',2.8)){g.state='empty';g.emptyAt=h.now(s);h.terrain(s,g,'empty');h.changed(s);reset();}break;
 case 'clear':
  if(!g||g.state!=='collapsed'){reset();break;}
  if(labor(g,'dig',2.4)){
   const corpse=own(s.drops,g.body);
   if(corpse?.corpse&&!h.spill(s,b,corpse)){reset();break;}
   if(corpse)delete s.drops[corpse.id];delete g.body;delete g.buriedAt;
   g.state='empty';g.emptyAt=h.now(s);h.terrain(s,g,'empty');h.changed(s);reset();
  }break;
 case 'fill':
  if(!g||g.state!=='empty'){reset();break;}
  if(labor(g,'fill',2.8)){h.terrain(s,g,'filled');delete t.plots[g.key];delete s.cemeteries.claims[g.key];t.nextRow=Math.min(t.nextRow,g.row??0);h.changed(s);reset();}break;
 default:reset();
 }
 return true;
}
export function cemeteryReserved(s,q,r){return !!own(s.cemeteries?.claims,q+','+r)||!!own(s.subclassFieldGraves,q+','+r);}
export function readCemeteryScene(s,eye,visible){
 if(!s.cemeteries)return [];
 const out=[];
 for(const site of Object.values(s.cemeteries.sites)){
  if(eye&&gap(site.origin,eye)>180)continue;
  for(const p of site.piles)if(!visible||visible(p))out.push({id:p.id,kind:'pile',x:p.x,y:p.y,count:p.bodies.length});
  for(const p of site.hostilePiles??[])if(p.bodies.length&&(!visible||visible(p)))
   out.push({id:p.id,kind:'pile',type:p.type,x:p.x,y:p.y,count:p.bodies.length});
  const angle=site.out?Math.atan2(site.out.y,site.out.x)+Math.PI/2:0;
  for(const g of Object.values(site.plots)){
   const job=own(site.jobs,g.worker);
   const labor=job?.mode==='clear'?2.4:job?.mode==='bury'?2.6:['dig','fill'].includes(job?.mode)?2.8:0;
   const work=labor>0&&job.work>0?job.work:0;
   if((g.state!=='planned'||work>0)&&(!visible||visible(g)))
    out.push({id:g.id,kind:'grave',x:g.x,y:g.y,state:g.state,angle,work,labor,workMode:work?job.mode:null});
  }
 }
 return out;
}
