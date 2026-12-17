import {FORT_WIDTH,fortWallBasis,fortSegmentGap,nearbyFortWalls,reinforceFortGate} from './fortifications.mjs';

// These gates belong to the civilian settlement, not siege camps or
// player-built walls. An occupied town's new owner controls its own gates.
export function npcSettlementGate(s,w){
 const f=s.buildings?.[w?.flag];
 return w?.settlementGate===true&&w.gate&&(w.hp==null||w.hp>0)&&w.owner==null&&f?.hp>0&&f.owner==null;
}
const gatePostPoint=(b,x,y)=>({x:b.x+x*b.ux+y*b.nx,y:b.y+x*b.uy+y*b.ny});
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;

// Each approach has a pair, standing past the door leaves toward the edges
// so cart and foot traffic can use the center. Try small deterministic
// adjustments for banks, cliffs and nearby walls without moving the gate.
export function settlementGatePosts(w,clear=()=>true){
 const b=fortWallBasis(w);if(!b)return [];
 const edge=Math.max(.76,b.length*.5-.08);
 const out=[];
 for(const side of [-1,1])for(const wing of [-1,1]){
  let found=null;
  for(const depth of [1.36,1.72,1.02,2.02,2.38]){
   for(const shift of [0,.26,-.18,.55,.86]){
    const q=gatePostPoint(b,wing*(edge+shift),side*depth);
    if(clear(q)&&out.every(p=>d2(p,q)>.54**2)){found=q;break;}
   }
   if(found)break;
  }
  if(found)out.push({...found,side,wing,faceX:b.nx*side,faceY:b.ny*side});
 }
 return out;
}
export const gateWatchOf=s=>s.director?.settlementGateWatch;
export function settlementGateDuty(s,n,eligible=()=>true){
 const q=gateWatchOf(s)?.posts?.[n.id];
 const w=q&&s.walls?.[q.gate];
 return w&&w.flag===n.flag&&npcSettlementGate(s,w)&&eligible(s,n)?q:null;
}
function measureGateWatch(s,npcs,h,prior,flag=null){
 const gates=Object.values(s.walls??{}).filter(w=>(flag==null||w.flag===flag)&&npcSettlementGate(s,w)).sort((a,b)=>a.id.localeCompare(b.id));
 const posts=Object.create(null),groups=new Map();
 const flags=new Set(gates.map(w=>w.flag));
 for(const n of npcs){
  if(!flags.has(n.flag)||!h.eligible(s,n))continue;
  let group=groups.get(n.flag);
  if(!group)groups.set(n.flag,group=[]);
  group.push(n);
 }
 const used=new Set(),takenPositions=new Map();
 // Rank neighboring guards before pulls from the civilian reserve. Unarmed
 // reserve hands work the gate and can raise the alarm, but aren't enlisted
 // as troops or given free gear.
 for(const w of gates){
  const pool=groups.get(w.flag)??[];
  const townPosts=takenPositions.get(w.flag)??[];
  takenPositions.set(w.flag,townPosts);
  for(const q of settlementGatePosts(w,p=>h.clear(s,p)&&townPosts.every(t=>d2(t,p)>.66**2))){
   const score=n=>{
    const old=prior?.posts?.[n.id];
    return (h.armed(n)?0:1e6)+(old?.gate===w.id&&old.side===q.side&&old.wing===q.wing?-40000:0)+
     (n.job?240:0)+d2(n,q);
   };
   const n=pool.filter(n=>!used.has(n.id)&&d2(n,q)<86**2).sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id))[0];
   if(n){used.add(n.id);townPosts.push(q);posts[n.id]={...q,gate:w.id};}
  }
 }
 return {gates:gates.map(w=>w.id),posts};
}
// These residents are not yet part of the running world. Seed a genuinely
// occupied gate in a generated town; later staffing changes always use walk().
export function stationNewSettlementWatch(s,flag,npcs,h){
 const d=s.director;if(!d)return;
 const next=measureGateWatch(s,npcs,h,null,flag);
 if(!next.gates.length)return;
 const prior=d.settlementGateWatch??={surveyAt:s.time+2.1,sweepAt:s.time,posts:{},gates:[]};
 Object.assign(prior.posts,next.posts);
 prior.gates=[...new Set([...prior.gates,...next.gates])];
 for(const n of npcs){
  const p=next.posts[n.id];if(p)Object.assign(n,{x:p.x,y:p.y,aimX:p.faceX,aimY:p.faceY,bed:false,inside:null});
 }
}
export function tickSettlementGates(s,npcs,h){
 if(s.fortifications!==1||!s.director)return;
 const d=s.director,old=d.settlementGateWatch;
 let q=old;
 if(!old||(old.surveyAt??0)<=s.time){
  // Re-check the roster on a slow cadence, not on every simulation step.
  q=d.settlementGateWatch={...measureGateWatch(s,npcs,h,old),surveyAt:s.time+(old?.gates?.length?3:1.4),sweepAt:old?.sweepAt??s.time};
 }
 if(q.sweepAt>s.time||!q.gates.length)return;
 const daylight=h.day(s);
 q.sweepAt=s.time+(daylight?.68:.36);
 for(const id of q.gates){
  const w=s.walls[id];if(!npcSettlementGate(s,w))continue;
  reinforceFortGate(w);
  if(daylight&&!h.underSiege?.(s,w)){
   w.gate.open=true;
   continue;
  }
  if(!w.gate.open||(w.gate.npcHoldUntil??0)>s.time)continue;
  // Never close on a character or their cart. An occupied gateway defers
  // opening/closing, rather than displacing anyone through the wall.
  if(h.near(s,w.x,w.y,4).some(n=>h.groundActor(n)&&
   (fortSegmentGap(w,n.x,n.y)<FORT_WIDTH*.5+.22||
    n.tradeCart&&cartInGate(s,w,n.tradeCart)||n.bodyCart&&cartInGate(s,w,n.bodyCart))))continue;
  w.gate.open=false;delete w.gate.npcHoldUntil;
 }
}
function cartInGate(s,w,id){
 const c=s.bodyCarts?.[id];
 return !!c&&fortSegmentGap(w,c.x,c.y)<FORT_WIDTH*.5+.28;
}
// For local road traffic only. The A* search can include a closed friendly
// gateway; only a genuine crossing at street level actually opens it.
export function requestSettlementGate(s,n,to,allows,h){
 if(!gateWatchOf(s)?.gates?.length||!allows||n.inside||n.fortWall)return;
 for(const w of nearbyFortWalls(s,n.x,n.y)){
  if(!allows(w))continue;
  const b=fortWallBasis(w);if(!b)continue;
  const x=n.x-b.x,y=n.y-b.y,dx=to.x-n.x,dy=to.y-n.y;
  const depth=x*b.nx+y*b.ny,step=dx*b.nx+dy*b.ny;
  if(Math.abs(depth)>1.48||Math.abs(depth+step)>.86||Math.abs(step)<.001)continue;
  const closing=Math.abs(depth+step)<Math.abs(depth)||Math.sign(depth+step)!==Math.sign(depth);
  if(!closing&&!w.gate.open)continue;
  const hit=x*b.ux+y*b.uy+Math.max(0,Math.min(1,-depth/step))*(dx*b.ux+dy*b.uy);
  if(Math.abs(hit)>b.length*.5-.16)continue;
  if(!w.gate.open&&h.danger(s,n,w))continue;
  if(!h.day(s)||h.underSiege?.(s,w))w.gate.npcHoldUntil=s.time+2.4;
  w.gate.open=true;
  return;
 }
}


// A settlement's two independent watch roles are staffed by real regiments.
// Keep this separate from the old civilian gate opening schedule.
export const SETTLEMENT_WATCH_SEATS=['guard','patrol'];
export function settlementWatchGates(s,t){
 return Object.values(s.walls??{}).filter(w=>w.flag===t.flag&&w.gate&&(w.hp??45)>0&&!w.warCamp&&(!w.gate.pairedWith||w.id<w.gate.pairedWith))
 .map(w=>{
  const basis=fortWallBasis(w);if(!basis)return null;
  const side=(t.x-w.x)*basis.nx+(t.y-w.y)*basis.ny>0?-1:1;
  return {...w,dx:basis.nx*side,dy:basis.ny*side};
 }).filter(Boolean).sort((a,b)=>d2(t,a)-d2(t,b)||a.id.localeCompare(b.id));
}
export function settlementInterior(s,t,a,walls=null){
 const border=walls??Object.values(s.walls??{}).filter(w=>w.flag===t.flag&&w.layer==='perimeter');
 if(!border.length)return null;
 let left=0,right=0;
 for(const w of border){
  const p=w.a,q=w.b;
  if(!p||!q||((p.y>a.y)===(q.y>a.y)))continue;
  const x=p.x+(q.x-p.x)*(a.y-p.y)/(q.y-p.y);
  if(x>a.x)right++;else left++;
 }
 return Boolean((left&1)&&(right&1));
}
const swLive=n=>n&&n.hp>0&&!n.dead&&!n.downed&&!n.ghost&&!n.offline&&!n.child;
const swGap=(a,b)=>Math.sqrt(d2(a,b));
const swAt=(p,g,dist,side=0)=>({x:p.x+g.dx*dist-g.dy*side,y:p.y+g.dy*dist+g.dx*side,inside:null});
export function settlementWatchRoster(s,t,h){
 const out=[];
 for(const r of Object.values(s.director?.royalRegiments??{})){
  const cap=s.people[r.captain];
  if(r.flag!==t.flag||!swLive(cap)||cap.role||cap.warPlan||cap.warDefense||cap.royalDuty||cap.royalDeployment||r.mission||h.claimed?.(s,r)||swGap(t,cap)>80)continue;
  const members=r.members.map(id=>s.people[id]).filter(n=>swLive(n)&&!n.warPlan&&!n.warDefense&&!n.royalDuty&&!n.royalDeployment&&!n.event&&!n.party&&(n.unit||n.watch));
  if(members.length>=2&&members.includes(cap))out.push({id:r.id,cap,members,kind:cap.unit?.kind??cap.watch?.kind??'melee'});
 }
 return out;
}
export function settlementWatchState(s,t,h,roster=settlementWatchRoster(s,t,h)){
 const state=t.civicWatch??={guard:null,patrol:null,posts:{},squads:{},scan:0};
 state.posts??={};state.squads??={};
 if(!state.manual&&(state.autoAt??0)<=s.time){
  state.autoAt=s.time+5;
  const sorted=roster.slice().sort((a,b)=>Number(b.kind==='melee')-Number(a.kind==='melee')||
   b.members.length-a.members.length||a.id.localeCompare(b.id));
  const gates=settlementWatchGates(s,t);
  if(!sorted.some(r=>r.id===state.guard)||!gates.length)state.guard=gates.length?sorted[0]?.id??null:null;
  if(!sorted.some(r=>r.id===state.patrol)||state.patrol===state.guard)
   state.patrol=sorted.find(r=>r.id!==state.guard)?.id??null;
 }
 return state;
}
export function assignSettlementWatch(s,t,value,h){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!SETTLEMENT_WATCH_SEATS.includes(k)))return null;
 const roster=settlementWatchRoster(s,t,h),guard=value.guard??null,patrol=value.patrol??null;
 if(guard&&guard===patrol||[guard,patrol].some(id=>id!==null&&(typeof id!=='string'||!roster.some(r=>r.id===id))))return null;
 const state=settlementWatchState(s,t,h,roster);
 Object.assign(state,{guard,patrol,manual:true,stamp:null});
 return state;
}
export function settlementWatchReserved(s,r){
 const f=s.buildings?.[r.flag];
 const t=f?.watchTown&&s.director?.towns?.[f.watchTown];
 return !!(f?.hp>0&&t?.civicWatch&&SETTLEMENT_WATCH_SEATS.some(k=>t.civicWatch[k]===r.id));
}
export function settlementWatchActor(s,n){
 const t=n?.settlementDuty&&s.director?.towns?.[n.settlementDuty];
 return !!(s.buildings?.[t?.flag]?.hp>0&&t?.civicWatch?.posts?.[n.id]&&!n.warPlan&&!n.warDefense&&!n.royalDuty&&!n.royalDeployment);
}
function swPosts(s,t,st,crew,gates,h){
 const previous=st.posts,posts={};
 const guards=crew.find(r=>r.id===st.guard),patrol=crew.find(r=>r.id===st.patrol);
 const positions=gates.map(g=>{
  const made=settlementGatePosts(g,p=>h.clear(s,p)),outside=made.filter(p=>(p.x-g.x)*g.dx+(p.y-g.y)*g.dy>.35);
  return outside.length?outside:[swAt(g,g,1.35,-.78),swAt(g,g,1.35,.78)].filter(p=>h.clear(s,p));
 });
 if(guards&&gates.length){
  const sorted=guards.members.slice().sort((a,b)=>Number(b===guards.cap)-Number(a===guards.cap)||a.id.localeCompare(b.id));
  const available=gates.map((g,i)=>({g,i})).filter(k=>positions[k.i].length);
  if(available.length)for(const [i,n] of sorted.entries()){
   const {g,i:index}=available[i%available.length],k=Math.floor(i/available.length),base=positions[index][k%positions[index].length];
   const post=k<2?base:[swAt(base,g,Math.floor(k/2)*.65),base].find(p=>h.clear(s,p));
   posts[n.id]={role:'guard',gate:g.id,post:{...post,inside:null},regiment:guards.id};
  }
 }
 if(patrol){
  const soldiers=patrol.members.slice().sort((a,b)=>Number(b===patrol.cap)-Number(a===patrol.cap)||a.id.localeCompare(b.id));
  const count=Math.max(1,Math.min(6,Math.floor(soldiers.length/2)));
  for(const [i,n] of soldiers.entries())posts[n.id]={role:'patrol',squad:i%count,rank:Math.floor(i/count),regiment:patrol.id};
 }
 for(const id of Object.keys(previous))if(!posts[id]&&s.people[id]?.settlementDuty===t.id)delete s.people[id].settlementDuty;
 for(const id of Object.keys(posts))s.people[id].settlementDuty=t.id;
 st.posts=posts;
}
function swHeard(s,t,st,source,target,h){
 const ruler=h.advisor(s,t),near=h.near(s,source.x,source.y,17).filter(n=>n!==source&&n.flag===t.flag&&swLive(n)&&!n.role&&!n.warDefense&&h.hears(s,n,source));
 if(ruler===source||ruler&&near.includes(ruler)){
  st.report={...st.report,phase:'reported',foe:target.id,at:s.time,until:s.time+40,to:ruler.id};
  h.report(s,t,ruler,target);
  return;
 }
 const listener=near.sort((a,b)=>Number(!st.posts[a.id])-Number(!st.posts[b.id])||swGap(a,source)-swGap(b,source))[0];
 if(listener)Object.assign(st.report,{phase:'delivering',courier:listener.id,heard:s.time});
}
function swRelay(s,t,st,dt,h){
 const r=st.report;if(!r)return;
 const source=s.people[r.source],target=h.actor(s,r.foe),advisor=h.advisor(s,t);
 if(r.until<=s.time||!swLive(target)||!advisor||!swLive(source)&&r.phase==='searching'){delete st.report;return;}
 if(r.phase==='searching'){
  if(h.walk(s,source,{x:advisor.x,y:advisor.y,inside:advisor.inside??null},dt,4.45)||h.hears(s,advisor,source)){
   h.shout(s,source,'Hostiles at the gate! Tell the advisor!');
   swHeard(s,t,st,source,target,h);
  }
 }else if(r.phase==='delivering'){
  const n=s.people[r.courier];
  if(!swLive(n)||n.warDefense){r.phase='searching';delete r.courier;return;}
  n.settlementCourier=t.id;
  const gap=swGap(n,advisor);
  if(gap<=2.05&&h.sameRoom(s,n,advisor)){
   delete n.settlementCourier;
   r.phase='reported';r.at=s.time;r.until=s.time+40;r.to=advisor.id;
   h.report(s,t,advisor,target);
  }else h.walk(s,n,{x:advisor.x,y:advisor.y,inside:advisor.inside??null},dt,4.2);
 }
}
export function settlementWatchCourier(s,n){
 const r=s.director?.towns?.[n.settlementCourier]?.civicWatch?.report;
 return r?.courier===n.id&&r.phase==='delivering';
}
export function stepSettlementWatch(s,dt,h){
 if(!s.director)return;
 const active=Object.values(s.players??{}).filter(p=>swLive(p)&&p.role>=2);
 for(const t of Object.values(s.director.towns)){
  const f=s.buildings[t.flag];
  if(t.siegeOccupation?.phase==='surrendered'||!swLive(f)||t.kind==='warcamp'||t.regionalBuild||!active.some(p=>swGap(p,t)<345)&&!t.civicWatch?.report)continue;
  f.watchTown=t.id;
  // The roster is consumed only by reassignment and post audits.
  // Orders and live sentry eligibility are still checked each update.
  const prior=t.civicWatch;
  const audit=(prior?.audit??0)<=s.time,reassign=!prior?.manual&&(prior?.autoAt??0)<=s.time;
  const crew=audit||reassign?h.crew(s,t):[],st=settlementWatchState(s,t,h,crew);
  const structure=h.fort(s,t),gates=structure.gates;
  if((st.audit??0)<=s.time){
   st.audit=s.time+1.05;
   const key=[st.guard,st.patrol,s.mapRevision,...crew.filter(r=>r.id===st.guard||r.id===st.patrol).flatMap(r=>r.members.map(n=>n.id))].join('|');
   if(st.stamp!==key){swPosts(s,t,st,crew,gates,h);st.stamp=key;}
  }
  swRelay(s,t,st,dt,h);
  if(!Object.keys(st.posts).length)continue;
  const check=st.scan<=s.time,interior=a=>settlementInterior(s,t,a,structure.border)??h.territory(s,t,a);
  if(check)st.scan=s.time+.48;
  for(const [id,o] of Object.entries(st.posts)){
   const n=s.people[id];if(!swLive(n)||n.warPlan||n.warDefense||settlementWatchCourier(s,n)||st.report?.source===id&&st.report.phase==='searching')continue;
   const g=o.gate&&structure.byGate.get(o.gate);
   if(!n.inside&&h.localDefense(s,n,dt))continue;
   if(o.role==='guard'){
    if(!g)continue;
    if(check&&!st.report&&swGap(n,o.post)<2.35){
     const foe=h.enemy(s,n,14,t);
     if(foe){
      h.shout(s,n,'Hostiles at the gate!');
      st.report={phase:'searching',source:id,foe:foe.id,gate:g.id,at:s.time,until:s.time+23};
      swHeard(s,t,st,n,foe,h);
      if(st.report.phase==='searching')continue;
     }
    }
    h.walk(s,n,o.post,dt,2.55);if(swGap(n,o.post)<.8)h.face(n,g.dx,g.dy);
   }else{
    const routes=h.routes(s,t,structure,interior);
    if(!routes.length)continue;
    const squad=st.squads[o.squad]??={i:o.squad*3,at:s.time,remaining:Infinity};
    const target=routes[squad.i%routes.length],prev={x:n.x,y:n.y,inside:n.inside};
    const lead=Object.keys(st.posts).find(k=>st.posts[k].role==='patrol'&&st.posts[k].squad===o.squad&&st.posts[k].rank===0);
    const first=s.people[lead],shadow=first&&first!==n&&interior(first)?{x:first.x-.70*(first.aimX??1),y:first.y-.70*(first.aimY??0)+(o.rank-.5)*.54,inside:null}:target;
    const at=interior(shadow)?shadow:target;
    h.walk(s,n,at,dt,2.45);
    if(interior(prev)&&!interior(n)){Object.assign(n,prev);n.route=null;}
    if(id===lead){
     const gap=swGap(n,target);
     if(gap<squad.remaining-.22){squad.remaining=gap;squad.at=s.time;}
     if(gap<.64||s.time-squad.at>7.4){squad.i++;squad.remaining=Infinity;squad.at=s.time;}
    }
   }
  }
 }
}

