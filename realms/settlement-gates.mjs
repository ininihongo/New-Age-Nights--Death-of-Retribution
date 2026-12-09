import {FORT_WIDTH,fortWallBasis,fortSegmentGap,nearbyFortWalls} from './fortifications.mjs';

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
  if(daylight){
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
  if(!h.day(s))w.gate.npcHoldUntil=s.time+2.4;
  w.gate.open=true;
  return;
 }
}

