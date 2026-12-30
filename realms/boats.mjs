import {terrainHex} from './hex-grid.mjs';
import {fineWaterCell} from './fine-water.mjs';
import {groundHeight,waterSurfaceLevel} from './world.mjs';
export const BOATS=Object.freeze({
 dinghy:{name:'Rowing dinghy',length:1.55,width:.82,seats:1,draft:.17,speed:3.0,turn:1.8,cost:{boatHull:1,boatBench:1,boatOars:1}},
 skiff:{name:'River skiff',length:2.55,width:1.14,seats:3,draft:.25,speed:2.65,turn:1.35,cost:{boatHull:2,boatBench:3,boatOars:1}},
 longboat:{name:'Longboat',length:3.8,width:1.6,seats:6,draft:.35,speed:2.3,turn:1.02,cost:{boatHull:4,boatBench:6,boatOars:2}}
});
export const BOAT_PARTS=Object.freeze([
 ['boatHull','Boat hull section',9,'joinery','Shape and caulk a hull section',{plank:4,fiber:2},1,9],
 ['boatBench','Boat bench',3,'joinery','Make a boat bench',{plank:1},1,4],
 ['boatOars','Pair of oars',5,'joinery','Carve a pair of oars',{wood:1,plank:1},1,6]
]);
export const boatSpec=b=>Object.hasOwn(BOATS,b?.kind)?BOATS[b.kind]:null;
const valid=(p)=>Number.isFinite(p?.x+p?.y);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function waterHead(s,x,y){
 if(!Number.isFinite(x+y))return null;
 if(s.fineWaterVersion===1){const c=fineWaterCell(s,...terrainHex(x,y));return c&&!c.ice&&Number.isFinite(c.head)?c.head:null;}
 return waterSurfaceLevel(s,Math.floor(x),Math.floor(y));
}
export function boatLocal(b,p){
 const dx=p.x-b.x,dy=p.y-b.y,c=Math.cos(b.angle),n=Math.sin(b.angle);
 return {u:dx*c+dy*n,v:-dx*n+dy*c};
}
export function boatPoint(b,u,v){
 const c=Math.cos(b.angle),n=Math.sin(b.angle);return {x:b.x+u*c-v*n,y:b.y+u*n+v*c};
}
export function boatContains(b,p,margin=0){
 const d=boatSpec(b);if(!d)return false;const {u,v}=boatLocal(b,p);
 return Math.abs(u)<=d.length*.5+margin&&Math.abs(v)<=d.width*.5+margin&&Math.abs(v)<=d.width*.5*(1-.45*Math.pow(Math.abs(u)/(d.length*.5+margin||1),3))+margin;
}
export function seatPoint(b,i){
 const d=boatSpec(b);return boatPoint(b,d.seats===1?0:(i/(d.seats-1)-.5)*d.length*.72,0);
}
export function boatDeckZ(s,b){
 if(!boatSpec(b))return null;
 const head=waterHead(s,b.x,b.y),bed=groundHeight(s,b.x,b.y);
 return Math.max(bed+.065,Number.isFinite(head)?head+.045:bed+.065);
}
export function actorBoat(s,p){
 const b=p?.boatId&&Object.hasOwn(s.boats??{},p.boatId)?s.boats[p.boatId]:null;return boatSpec(b)&&boatContains(b,p,.22)?b:null;
}
export function boatActorLift(s,p){
 const b=actorBoat(s,p);return b?Math.max(0,boatDeckZ(s,b)-groundHeight(s,p.x,p.y)):0;
}
function hullOverlap(a,b){
 const da=boatSpec(a),db=boatSpec(b);if(!da||!db||gap(a,b)>(da.length+db.length)*.5+.1)return false;
 const ring=(q,d)=>[[-.5,0],[-.32,-.45],[.30,-.45],[.5,0],[.30,.45],[-.32,.45]].map(([u,v])=>boatPoint(q,u*d.length,v*d.width));
 const aa=ring(a,da),bb=ring(b,db);for(const poly of [aa,bb])for(let i=0;i<poly.length;i++){const u=poly[i],v=poly[(i+1)%poly.length],nx=v.y-u.y,ny=u.x-v.x,project=pts=>pts.map(q=>q.x*nx+q.y*ny);const pa=project(aa),pb=project(bb);if(Math.max(...pa)<=Math.min(...pb)||Math.max(...pb)<=Math.min(...pa))return false;}return true;
}
export function boatFit(s,b,api,except=null){
 const d=boatSpec(b);if(!d||!valid(b))return false;
 const points=[[0,0],[-.43,0],[.43,0],[-.26,-.39],[-.26,.39],[.26,-.39],[.26,.39]];
 let lo=Infinity,hi=-Infinity;
 for(const [u,v] of points){
  const q=boatPoint(b,u*d.length,v*d.width),head=waterHead(s,q.x,q.y),bed=groundHeight(s,q.x,q.y);
  if(!Number.isFinite(head)||head-bed<d.draft||api.blocked(s,q.x,q.y))return false;
  lo=Math.min(lo,head);hi=Math.max(hi,head);
 }
 if(hi-lo>.38)return false;
 for(const q of Object.values(s.boats??{}))if(q.id!==except&&hullOverlap(b,q))return false;
 return true;
}
const riders=(s,b)=>Object.values(s.players??{}).filter(p=>p.boatId===b.id&&p.hp>0&&!p.offline&&!p.ghost);
const rememberDeck=(b,p)=>{const l=boatLocal(b,p);p.boatU=l.u;p.boatV=l.v;};
const deckOffset=(b,p)=>Number.isFinite(p.boatU+p.boatV)?{u:p.boatU,v:p.boatV}:boatLocal(b,p);
export function releaseBoat(p){delete p.boatId;delete p.boatSeat;delete p.boatU;delete p.boatV;delete p.seatPose;}
export function maintainBoats(s){
 for(const p of Object.values(s.players??{})){
  if(p.boatCarry&&(!(p.hp>0)||p.ghost||p.rescue)){const id='boat-dropped-'+(++s.serial);(s.boats??={})[id]={id,kind:p.boatCarry,x:p.x,y:p.y,angle:Math.atan2(p.aimY??0,p.aimX??1),ownerRole:p.role};delete p.boatCarry;}
  if(!p.boatId)continue;
  if(!actorBoat(s,p)||!(p.hp>0)||p.ghost||p.offline||p.inside||p.rescue){releaseBoat(p);continue;}
  const b=s.boats[p.boatId],d=boatSpec(b);
  if(Number.isInteger(p.boatSeat)&&p.boatSeat>=0&&p.boatSeat<d.seats){
   Object.assign(p,seatPoint(b,p.boatSeat));rememberDeck(b,p);p.seatPose=.28;
  }else{delete p.boatSeat;delete p.seatPose;const local=deckOffset(b,p),at=boatPoint(b,local.u,local.v);if(gap(at,p)>.28){releaseBoat(p);continue;}Object.assign(p,at);rememberDeck(b,p);}
 }
}
export function boatAction(s,p,a,api){
 const bad=message=>({ok:false,message}),ok=message=>({ok:true,message});
 if(!(p?.hp>0)||p.ghost||p.offline||p.rescue||p.rest||p.inside||p.fortWall||p.livestockMount||p.chassisRide||p.bodyCart||p.bodyCarry||p.carryingPlayerRole||p.carryIce||api.locked(s,p))return bad('Finish your current action and stand outdoors first.');
 if(a.op==='assemble'){
  const d=Object.hasOwn(BOATS,a.kind)?BOATS[a.kind]:null;if(!d||p.boatCarry||p.boatId||!api.handsFree(p)||(Number.isFinite(waterHead(s,p.x,p.y))&&waterHead(s,p.x,p.y)-groundHeight(s,p.x,p.y)>.55))return bad('Choose a boat and free both hands.');
  if(!api.spend(s,p,d.cost))return bad('You need the listed boat parts to assemble it.');
  p.boatCarry=a.kind;return ok(d.name+' lifted overhead. Face nearby water and press E to launch.');
 }
 if(a.op==='setDown'){
  const d=boatSpec({kind:p.boatCarry});if(!d)return bad('You are not carrying a boat.');
  const angle=Math.atan2(p.aimY??0,p.aimX??1),b={kind:p.boatCarry,x:p.x+Math.cos(angle)*(d.length*.5+.55),y:p.y+Math.sin(angle)*(d.length*.5+.55),angle,ownerRole:p.role,id:api.id(s)};
  if(![[0,0],[-.42,-.32],[-.42,.32],[.42,-.32],[.42,.32]].every(([u,v])=>{const q=boatPoint(b,u*d.length,v*d.width);return !api.blocked(s,q.x,q.y)&&api.canPlace(s,p,q);})||Object.values(s.boats??{}).some(q=>hullOverlap(b,q)))return bad('Choose clear ground for the whole boat.');
  (s.boats??={})[b.id]=b;delete p.boatCarry;return ok('Boat set down. Lift it again to launch.');
 }
 if(a.op==='launch'){
  const d=Object.hasOwn(BOATS,p.boatCarry)?BOATS[p.boatCarry]:null;if(!d||p.boatId)return bad('You are not carrying a boat.');
  if(!valid(a)||gap(p,a)>d.length*.5+2.25||!api.canPlace(s,p,a))return bad('Choose nearby water you are allowed to use.');
  const angle=Number.isFinite(a.angle)?a.angle:Math.atan2(p.aimY??0,p.aimX??1),b={kind:p.boatCarry,x:a.x,y:a.y,angle,ownerRole:p.role,id:api.id(s)};
  if(!boatFit(s,b,api)||![-.43,.43].every(u=>[-.34,.34].every(v=>api.canPlace(s,p,boatPoint(b,u*d.length,v*d.width)))))return bad('The whole hull needs clear, deep enough water and placement permission.');
  (s.boats??={})[b.id]=b;delete p.boatCarry;return ok('Boat launched. Face it and press E to board.');
 }
 if(a.op==='stand'){
  if(!actorBoat(s,p)||!Number.isInteger(p.boatSeat))return bad('You are not seated on a boat.');
  delete p.boatSeat;delete p.seatPose;return ok('Standing on the deck.');
 }
 if(a.op==='leave'){
  const b=actorBoat(s,p);if(!b)return bad('You are not aboard.');
  const d=boatSpec(b),q=boatPoint(b,0,d.width*.5+.38);
  if(api.blocked(s,q.x,q.y))return bad('That side is blocked. Walk off the deck instead.');
  releaseBoat(p);Object.assign(p,q);return ok('You step off the boat.');
 }
 const b=typeof a.id==='string'&&Object.hasOwn(s.boats??{},a.id)?s.boats[a.id]:null,d=boatSpec(b);
 if(!d||gap(p,b)>d.length*.5+1.3||!api.canSee(s,p,b))return bad('Move within reach of the boat.');
 if(a.op==='carry'){
  if(p.boatCarry||!api.handsFree(p)||riders(s,b).length||!api.owns(p,b))return bad('Only your empty boat can be lifted with both hands.');
  p.boatCarry=b.kind;delete s.boats[b.id];return ok(d.name+' lifted overhead.');
 }
 if(p.boatCarry||p.boatId&&p.boatId!==b.id)return bad('Set down your boat or leave the other boat first.');
 if(a.op==='board'){
  const occupied=riders(s,b),entry=[0,.23,-.23,.38,-.38].flatMap(u=>[.28,-.28,0].map(v=>boatPoint(b,u*d.length,v*d.width))).filter(q=>boatContains(b,q)).find(q=>occupied.every(o=>o===p||gap(o,q)>.25));
  if(!entry||[.25,.5,.75].some(t=>api.blocked(s,p.x+(entry.x-p.x)*t,p.y+(entry.y-p.y)*t)))return bad('There is no unobstructed room to stand on the deck.');
  p.boatId=b.id;delete p.boatSeat;delete p.seatPose;Object.assign(p,entry);rememberDeck(b,p);p.goal=null;p.task=null;return ok('Aboard. Take a seat to row or stand on deck.');
 }
 if(a.op==='seat'){
  if(!actorBoat(s,p))return bad('Board the boat first.');
  const i=Number(a.seat);
  if(!Number.isInteger(i)||i<0||i>=d.seats||riders(s,b).some(q=>q!==p&&q.boatSeat===i))return bad('That seat is not available.');
  p.boatSeat=i;p.seatPose=.28;Object.assign(p,seatPoint(b,i));rememberDeck(b,p);p.goal=null;p.task=null;return ok('Seated. W/S row and A/D turn when no other passenger is rowing.');
 }
 return bad('Unknown boat action.');
}
// Movement is authoritative through the same replay path used for feet.
// A standing passenger stores deck-local coordinates, and the boat carries
// everyone rigidly through both translation and rotation.
export function boatStep(s,p,dx,dy,dt,api){
 const b=actorBoat(s,p);if(!b)return false;
 const d=boatSpec(b);
 if(Number.isInteger(p.boatSeat)){
  if((b.rowUntil??0)>s.time&&b.rower!==p.role||!boatFit(s,b,api,b.id))return true;
  b.rower=p.role;b.rowUntil=s.time+.22;p.boatRowUntil=s.time+.22;
  const angle=b.angle+clamp(dx,-1,1)*d.turn*dt;
  const speed=-clamp(dy,-1,1)*d.speed*dt;
  const next={...b,x:b.x+Math.cos(angle)*speed,y:b.y+Math.sin(angle)*speed,angle};
  if(!boatFit(s,next,api,b.id))return true;
  const people=riders(s,b).map(q=>[q,deckOffset(b,q)]);
  Object.assign(b,next);
  for(const [q,l] of people){Object.assign(q,boatPoint(b,l.u,l.v));if(Number.isInteger(q.boatSeat)){Object.assign(q,seatPoint(b,q.boatSeat));if(q===p){q.aimX=Math.cos(b.angle);q.aimY=Math.sin(b.angle);}}}
  return true;
 }
 const l=Math.hypot(dx,dy);if(l<=1e-7)return true;
 const q={x:p.x+dx/l*Math.min(.22,dt*(p.sneaking?1.1:2.1)),y:p.y+dy/l*Math.min(.22,dt*(p.sneaking?1.1:2.1))};
 if(api.blocked(s,q.x,q.y))return true;
 if(boatContains(b,q,.02)){if(riders(s,b).some(n=>n!==p&&gap(n,q)<.22))return true;Object.assign(p,q);rememberDeck(b,p);return true;}
 releaseBoat(p);Object.assign(p,q);return true;
}
