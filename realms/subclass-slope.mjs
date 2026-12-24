// Terrain-based locomotion uses measured authoritative heights throughout.
// No client supplies elevations, a target ID, or a free destination.
import {groundHeight,gradeAllows,sameRealmLand} from './world.mjs';
import {hexCentersInRadius,hexKey,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {VOXEL_EDIT_MAX} from './voxels.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),live=p=>p&&p.hp>0&&!p.dead&&!p.ghost&&!p.offline&&!p.rescue;
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const h=(s,p)=>groundHeight(s,p.x,p.y);
function descent(s,p,to,api,steep=false){
 const d=gap(p,to),n=Math.ceil(d/.07);if(d<.25)return false;
 let old=p,z=h(s,p);for(let i=1;i<=n;i++){const q=lerp(p,to,i/n),next=h(s,q);
  if(next-z>.025||z-next>(steep?1.35:.52)*d/n+.02||!api.slopeGroundClear(s,p,q)||!steep&&!gradeAllows(s,old.x,old.y,q.x,q.y))return false;
  old=q;z=next;
 }return h(s,p)-z>=.18;
}
function downhill(s,p,api,v,steep){
 const start=h(s,p),choices=[];
 for(let i=0;i<24;i++){const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a);if(v&&dx*v.x+dy*v.y<.55)continue;
  for(const d of [2,1.5,1,.65]){const to={x:p.x+dx*d,y:p.y+dy*d};const drop=start-h(s,to);
   if(drop>=.18&&descent(s,p,to,api,steep))choices.push({to,drop,score:drop+(v?(dx*v.x+dy*v.y)*.06:0)});}
 }return choices.sort((a,b)=>b.score-a.score)[0];
}
const launches=new WeakSet();
function vault(s,p,v,api,aim,plunge=false,down=false,mesa=false){
 const start=h(s,p),d=aim?Math.min(3,gap(p,aim)):3;
 for(const len of [d,d*.85,d*.7,d*.5,.7,1.0,1.4,1.8,2.2].filter(x=>x<=d+1e-6)){if(len<.65)continue;const to={x:p.x+v.x*len,y:p.y+v.y*len},end=h(s,to);
  if((down?start-end<.27||start-end>1.6:end-start<.32||end-start>(mesa?3.4:2.5))||!api.pierVaultLanding(s,p,to,null))continue;
  const r={from:{x:p.x,y:p.y},to,start,end,height:down?.62:mesa?1.95:1.30,kind:'vault'};
  if(plunge){r.strike=api.aerialStrikePlan(s,p,to,v,8);if(!r.strike)continue;}
  if(vaultPath(s,p,r,api,0,1))return r;
 }return null;
}
const flight=(r,t)=>r.start+(r.end-r.start)*t+Math.sin(Math.PI*t)*r.height;
function vaultPath(s,p,r,api,a,b){
 const count=Math.max(1,Math.ceil(gap(r.from,r.to)*(b-a)/.07));for(let i=1;i<=count;i++){const t=a+(b-a)*i/count,q=lerp(r.from,r.to,t),z=flight(r,t);
  if(h(s,q)>z+.025||!api.slopeAirClear(s,p,q,z))return false;}
 return true;
}
function smoothPlan(ctx,at){
 const {s,p,api}=ctx,bank=s.fineEarth;if(!bank||at.inside)return null;
 const cells=[...hexCentersInRadius(at.x,at.y,.92,TERRAIN_HEX_RADIUS)];if(cells.length<3)return null;
 const allowed=cells.filter(q=>{const e=bank[hexKey(q.q,q.r)];return sameRealmLand(s,p,q)&&api.terrainAllowed(s,p,q.x,q.y)&&!e?.opened&&!e?.cuts&&!e?.fill&&!e?.pools&&!e?.wardLift&&!e?.graveDepth&&!e?.subclassChasm&&!e?.magicCut&&!e?.subclassRubble&&!e?.n&&api.slopeSmoothClear(s,q);});
 if(allowed.length<3||Object.keys(bank).length+allowed.filter(q=>!bank[hexKey(q.q,q.r)]).length>VOXEL_EDIT_MAX)return null;
 const heights=allowed.map(q=>h(s,q)),min=Math.min(...heights),max=Math.max(...heights),avg=heights.reduce((a,b)=>a+b,0)/heights.length;
 if(max-min<.23||max-min>3.4)return null;
 const rows=allowed.map((q,i)=>({q,key:hexKey(q.q,q.r),delta:(avg-heights[i])*.55}));
 if(rows.some(r=>Math.abs((bank[r.key]?.magicGrade??0)+r.delta)>4))return null;
 return rows;
}
function plan(ctx,o,at){
 const {s,p,n,api,v,cast}=ctx;
 if(o.action==='slopeKnock')return n&&api.slopeKnockAllowed(s,p,n)&&downhill(s,n,api,null,false);
 if(o.action==='slopeHigh')return n&&api.slopeFoe(s,p,n)&&api.slopeHigher(s,p,n)?{target:n}:null;
 if(o.action==='slopeSmooth')return smoothPlan(ctx,at);
 if(!api.slopeFootAllowed(s,p))return null;
 if(o.action==='slopeSlide'){const d=downhill(s,p,api,v,true);return d&&{...d,kind:'slide',from:{x:p.x,y:p.y}};}
 if(o.action==='contourVault'||o.action==='contourPlunge'){const fast=ctx.plan.ops.some(q=>q.action==='contourVault'),strike=ctx.plan.ops.some(q=>q.action==='contourPlunge');return vault(s,p,v,api,cast?.aim,strike,!fast,ctx.plan.ops.some(q=>q.action==='terrainRaise'));}
 return null;
}
const isContour=o=>o.action==='contourVault'||o.action==='contourPlunge';
export function canApplySlope(ctx,o,at){return isContour(o)&&launches.has(ctx.plan)||!!plan(ctx,o,at);}
export function applySlope(ctx,o,at){
 const {s,p,n,api}=ctx;if(isContour(o)&&launches.has(ctx.plan))return true;const r=plan(ctx,o,at);if(!r)return false;
 if(o.action==='slopeKnock')return api.slopeKnock(s,p,n,r.to);
 if(o.action==='slopeHigh')return api.slopeHighHit(s,p,n);
 if(o.action==='slopeSmooth'){for(const row of r){const e=s.fineEarth[row.key]??={};e.magicGrade=(e.magicGrade??0)+row.delta;}api.terrainChanged(s,r.map(row=>row.q));const active=s.subclassSlopeMoves?.[p.id];if(active?.kind==='vault'&&active.elapsed===0)active.end=h(s,active.to);return true;}
 const duration=r.kind==='vault'?.85:.65;
 (s.subclassSlopeMoves??={})[p.id]={...r,id:p.id,role:p.role,life:api.ownerLife(p),elapsed:0,duration};
 p.subclassPierVaultUntil=s.time+duration*(api.wallRate??.3);api.pierVaultStart(s,p,{vx:ctx.v.x,vy:ctx.v.y});if(isContour(o))launches.add(ctx.plan);return true;
}
export function stepSlopeMoves(s,api,dt){
 for(const r of Object.values(s.subclassSlopeMoves??{})){
  const p=s.players?.[r.role],identity=p&&api.ownerLife(p)===r.life,valid=live(p)&&identity;
  if(identity&&valid&&r.fall){
   const floor=h(s,p);r.velocity-=9.81*dt;r.z=Math.max(floor,r.z+r.velocity*dt);p.subclassRopeLift=Math.max(0,r.z-floor);
   if(r.z>floor+.005)continue;delete s.subclassSlopeMoves[r.id];delete p.subclassRopeLift;delete p.subclassPierVaultUntil;api.slopeFall(s,p,r.drop);api.pierVaultFinish(s,p,r,false);continue;
  }
  const a=r.elapsed/r.duration,b=Math.min(1,(r.elapsed+dt)/r.duration),q=lerp(r.from,r.to,b);
  let clear=valid&&api.slopeFootAllowed(s,p,true);
  if(clear&&r.kind==='vault')clear=vaultPath(s,p,r,api,a,b);
  if(clear&&r.kind==='slide'){const d=gap(p,q),z=h(s,p),next=h(s,q);clear=next-z<=.025&&z-next<=1.35*d+.025&&api.slopeGroundClear(s,p,q);}
  if(clear){const prior={x:p.x,y:p.y};p.x=q.x;p.y=q.y;r.elapsed=b*r.duration;if(r.kind==='vault')p.subclassRopeLift=Math.max(0,flight(r,b)-h(s,p));api.slopeMotion(s,p,prior);}
  if(valid&&!clear&&r.kind==='vault'&&(p.subclassRopeLift??0)>.05){r.fall=true;r.velocity=0;r.drop=p.subclassRopeLift;r.z=h(s,p)+r.drop;p.subclassPierVaultUntil=s.time+1.5*(api.wallRate??.3);continue;}
  if(!clear||b>=1){
   delete s.subclassSlopeMoves[r.id];if(identity){delete p.subclassPierVaultUntil;if(r.kind==='vault')delete p.subclassRopeLift;if(valid){api.pierVaultFinish(s,p,r,clear);if(clear&&r.strike&&b>=1)api.slopeStrike(s,p,r.strike);}}
  }
 }
 if(s.subclassSlopeMoves&&!Object.keys(s.subclassSlopeMoves).length)delete s.subclassSlopeMoves;
}
