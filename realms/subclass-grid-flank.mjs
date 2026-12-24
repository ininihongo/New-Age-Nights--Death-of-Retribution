import {sameRealmLand} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pos=a=>({x:a.x,y:a.y});
const direction=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1;return {x:x/d,y:y/d};};
const dot=(a,b)=>a.x*b.x+a.y*b.y;
// Grid orders are offers, never motion of another player until that
// player explicitly accepts a current authoritative, visible route.
function flankTarget(s,leader,r,api){
 const n=r&&api.actor(s,r.target);
 return r?.until>s.time&&api.alive(leader)&&api.life(leader)===r.leaderLife&&api.alive(n)&&api.life(n)===r.life&&api.hostile(s,leader,n)&&api.same(s,leader,n)&&gap(n,r.center)<.50?n:null;
}
function eligible(s,leader,ally,n,api){
 return leader!==ally&&ally?.role>=2&&s.players[ally.role]===ally&&api.alive(leader)&&api.alive(n)&&api.ready(s,ally)&&api.party(s,leader,ally)&&api.same(s,leader,ally)&&api.same(s,ally,n)&&gap(ally,n)<=2.05&&gap(ally,leader)<=4.1&&api.visible(s,ally,n)&&api.clear(s,ally,n)&&sameRealmLand(s,ally,n);
}
function line(s,actor,a,b,api){
 const d=gap(a,b),steps=Math.max(1,Math.ceil(d/.10));let old=a;
 for(let i=1;i<=steps;i++){
  const p={x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps};
  if(!api.point(s,actor,old,p))return false;
  old=p;
 }
 return true;
}
function plan(s,leader,ally,n,api){
 if(!eligible(s,leader,ally,n,api))return null;
 const dir=direction(n,leader),start=pos(ally),theta=Math.atan2(dir.y,dir.x)+Math.PI;
 const dests=[];
 for(const r of [1.05,1.3])for(const off of [0,.35,-.35,.65,-.65]){
  const t=theta+off,p={x:n.x+Math.cos(t)*r,y:n.y+Math.sin(t)*r};
  if(gap(start,p)>.40&&gap(start,p)<3.2&&dot(direction(n,p),dir)<-.5)dests.push(p);
 }
 let best=null;
 const record=(arr)=>{const length=arr.reduce((d,q,i)=>d+gap(i?arr[i-1]:start,q),0);if(length>3.5||best&&length>=best.length)return;best={waypoints:arr,length};};
 for(const d of dests){
  if(line(s,ally,start,d,api)){record([d]);continue;}
  for(const r of [1.15,1.45,1.75])for(let i=0;i<12;i++){
   const t=i*Math.PI/6,w={x:n.x+Math.cos(t)*r,y:n.y+Math.sin(t)*r};
   if(gap(w,start)<.24||gap(w,d)<.24||gap(start,w)+gap(w,d)>3.5||!line(s,ally,start,w,api)||!line(s,ally,w,d,api))continue;
   record([w,d]);
  }
 }
 return best;
}
export function prepareGridFlank(s,p,n,api){
 if(!api.alive(p)||!api.alive(n)||!api.hostile(s,p,n)||!api.same(s,p,n)||gap(p,n)>2.5||!api.visible(s,p,n)||!api.clear(s,p,n))return null;
 const offers={};
 for(const a of Object.values(s.players??{})){
  if(Object.keys(offers).length>=8)break;
  const r=plan(s,p,a,n,api);if(r)offers[a.id]={life:api.life(a),used:false};
 }
 return Object.keys(offers).length?{leaderLife:api.life(p),target:n.id,life:api.life(n),center:pos(n),until:s.time+12*api.rate,offers}:null;
}
export function armGridFlank(s,p,n,api){
 const r=prepareGridFlank(s,p,n,api);if(!r)return false;p.subclassGridFlank=r;s.subclassGridFlankUntil=Math.max(s.subclassGridFlankUntil??0,r.until);
 return true;
}
const matchingGoal=(p,r)=>p.goal&&gap(p.goal,r.waypoints[r.index])<.01;
export function cancelGridFlank(p){
 const r=p.subclassGridFlankMove;if(!r)return false;
 if(matchingGoal(p,r))p.goal=null;delete p.subclassGridFlankMove;return true;
}
export function acceptGridFlank(s,p,leader,api){
 const r=leader?.subclassGridFlank,n=flankTarget(s,leader,r,api),offer=r?.offers?.[p.id];
 if(!n||!offer||offer.used||offer.life!==api.life(p)||p.subclassGridFlankMove||p.goal||p.task)return false;
 const route=plan(s,leader,p,n,api);if(!route)return false;
 offer.used=true;p.subclassGridFlankMove={leader:leader.id,leaderLife:r.leaderLife,target:n.id,life:r.life,center:{...r.center},until:Math.min(r.until,s.time+6*api.rate),waypoints:route.waypoints,index:0};
 // Ordinary walk destination (not teleport, generic forced movement or
 // attacking on the ally's behalf). The accepting player may cancel/input.
 p.goal={...route.waypoints[0]};s.subclassGridFlankMovesActive=true;return true;
}
export function stepGridFlanks(s,api){
 if(!(s.subclassGridFlankUntil>s.time)&&!s.subclassGridFlankMovesActive)return;
 let active=false;
 for(const p of Object.values(s.players??{})){
  const request=p.subclassGridFlank;if(request&&request.until<=s.time)delete p.subclassGridFlank;
  const r=p.subclassGridFlankMove;if(!r)continue;
  const leader=api.actor(s,r.leader),n=api.actor(s,r.target);
  if(r.until<=s.time||!api.ready(s,p)||!api.alive(leader)||api.life(leader)!==r.leaderLife||!api.alive(n)||api.life(n)!==r.life||!api.party(s,leader,p)||!api.hostile(s,leader,n)||!api.same(s,p,n)||gap(n,r.center)>.5){cancelGridFlank(p);continue;}
  const to=r.waypoints[r.index];
  if(gap(p,to)<.18){
   if(p.goal&&!matchingGoal(p,r)){delete p.subclassGridFlankMove;continue;}
   if(++r.index>=r.waypoints.length){p.goal=null;delete p.subclassGridFlankMove;continue;}
   p.goal={...r.waypoints[r.index]};
  }else if(!matchingGoal(p,r)){delete p.subclassGridFlankMove;continue;}
  if(!line(s,p,p,r.waypoints[r.index],api)){cancelGridFlank(p);continue;}
  active=true;
 }
 s.subclassGridFlankMovesActive=active;
}
export function gridFlankView(s,p,api){
 if(!api.alive(p)||p.role<2||!(s.subclassGridFlankUntil>s.time)&&!p.subclassGridFlankMove)return [];
 const rows=[];
 for(const leader of Object.values(s.players??{})){
  if(leader===p)continue;const r=leader.subclassGridFlank,n=flankTarget(s,leader,r,api),offer=r?.offers?.[p.id];
  if(!n||!offer||offer.used||offer.life!==api.life(p)||!eligible(s,leader,p,n,api))continue;
  rows.push({role:leader.role,name:leader.name??'Party ally',until:r.until,x:n.x,y:n.y,offered:true});
 }
 if(p.subclassGridFlankMove)rows.push({active:true,until:p.subclassGridFlankMove.until});
 return rows.slice(0,8);
}
