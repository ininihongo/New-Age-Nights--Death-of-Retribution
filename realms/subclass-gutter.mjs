// Gutter Run is a physically supported side-run, not a terrain-ignore buff.
// Exposed real fort/deck surfaces acquire traction from the realm's weather;
// the grip upgrade affects only those surfaces, never ordinary ground.
import {realmClimate} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=p=>p&&p.hp>0&&!p.dead&&!p.ghost&&!p.offline&&!p.rescue;
const weatherMemo=new WeakMap(),casts=new WeakSet(),dashReceipts=new WeakMap();
export const gutterDashProtected=(s,p)=>!!p&&(p.subclassGutterDashUntil>s.time||dashReceipts.get(p)===s.time);
export function gutterDeckSurface(s,w){
 if(!w?.walkable||w.hp===0||w.gate||w.towerId&&s.buildings?.[w.towerId]?.hp>0)return {pace:1,kind:'dry'};
 let memo=weatherMemo.get(s);if(memo?.time!==s.time){const c=realmClimate(s),frost=c.kind==='icefog'||c.temperature<1&&(c.rain>.05||c.hail>.02);
  const kind=frost?'ice':c.snow>.07||c.snowCover>.12?'snow':c.rain>.06||c.hail>.02?'wet':'dry';
  memo={time:s.time,row:{kind,pace:kind==='ice'?.52:kind==='snow'?.68:kind==='wet'?.82:1}};weatherMemo.set(s,memo);}
 return memo.row;
}
export function gutterDeckTraction(s,p,w){const q=gutterDeckSurface(s,w);return p.subclassGutterGripUntil>s.time?1:q.pace;}
function plan(ctx){
 const {s,p,api,plan,v}=ctx,ops=plan.ops.filter(o=>o.action==='gutterRun'),wall=ops.some(o=>o.mode==='wall'),dash=ops.some(o=>o.mode==='dash'),strike=ops.some(o=>o.mode==='strike'),grip=ops.some(o=>o.mode==='grip');
 if(!live(p)||s.subclassGutterRuns?.[p.id]||p.mount||p.tradeCart)return null;
 const move=wall||dash||strike,deck=p.fortWall?s.walls?.[p.fortWall]:null;
 if(!move)return grip&&api.gutterDeckAllowed(s,p)&&gutterDeckSurface(s,deck).pace<1?{grip,move:false}:null;
 if(deck?!api.gutterDeckAllowed(s,p):!api.pierVaultAllowed(s,p))return null;
 const from={x:p.x,y:p.y},d=dash?3:2.4,to={x:p.x+v.x*d,y:p.y+v.y*d},r={wall,dash,strike,grip,move,from,to,v:{x:v.x,y:v.y},deck:deck?.id??null};
 if(wall){if(deck)return null;const row=api.gutterWallPlan(s,p,r);if(!row)return null;Object.assign(r,row);}
 else if(deck){if(!api.gutterDeckPath(s,p,to,r))return null;}
 else if(!api.pierVaultPath(s,p,to,null)||!api.pierVaultLanding(s,p,to,null))return null;
 if(grip&&!(deck&&gutterDeckSurface(s,deck).pace<1||wall&&r.slick))return null;
 if(strike){r.target=api.gutterStrikePlan(s,p,r);if(!r.target)return null;}
 return r;
}
export function canApplyGutter(ctx){return casts.has(ctx.plan)||!!plan(ctx);}
export function applyGutter(ctx){
 if(casts.has(ctx.plan))return true;const r=plan(ctx);if(!r)return false;const {s,p,api}=ctx;
 if(r.grip)p.subclassGutterGripUntil=s.time+6*(api.wallRate??.3);
 if(r.move){
  const duration=r.dash?.58:1.0;
  (s.subclassGutterRuns??={})[p.id]={...r,id:p.id,role:p.role,life:api.ownerLife(p),duration,elapsed:0,safe:{x:p.x,y:p.y},safeHp:p.hp};
  p.subclassPierVaultUntil=s.time+5*(api.wallRate??.3);
  if(r.dash)p.subclassGutterDashUntil=p.subclassPierVaultUntil;
  api.pierVaultStart(s,p,{vx:r.v.x,vy:r.v.y});
 }
 casts.add(ctx.plan);return true;
}
function finish(s,p,r,api,completed){
 delete s.subclassGutterRuns[r.id];if(!p||api.ownerLife(p)!==r.life)return;
 delete p.subclassGutterDashUntil;delete p.subclassPierVaultUntil;
 if(!completed&&r.wall&&p.subclassRopeLift>.1){api.gutterFall(s,p,p.subclassRopeLift,r.safe);return;}
 delete p.subclassRopeLift;api.pierVaultFinish(s,p,r,completed);
}
export function stepGutterRuns(s,api,dt){
 for(const r of Object.values(s.subclassGutterRuns??{})){
  const p=s.players?.[r.role];
  if(!live(p)||api.ownerLife(p)!==r.life||(r.deck?!api.gutterDeckAllowed(s,p,true):!api.pierVaultAllowed(s,p,true))){finish(s,p,r,api,false);continue;}
  const wall=r.wall?api.gutterWallSupport(s,p,p,r):r.deck?s.walls?.[p.fortWall]:null;
  if(r.wall&&!wall){finish(s,p,r,api,false);continue;}
  r.elapsed=Math.min(r.duration,r.elapsed+dt*gutterDeckTraction(s,p,wall));
  const t=r.elapsed/r.duration,to={x:r.from.x+(r.to.x-r.from.x)*t,y:r.from.y+(r.to.y-r.from.y)*t};
  if(r.deck?!api.gutterDeckPath(s,p,to,r):r.wall?!api.gutterWallPath(s,p,to,r):!api.pierVaultPath(s,p,to,null)){finish(s,p,r,api,false);continue;}
  const old={x:p.x,y:p.y};p.x=to.x;p.y=to.y;if(r.dash&&gap(old,to)>.001)dashReceipts.set(p,s.time);
  if(r.deck){if(!api.gutterDeckSet(s,p,to)){Object.assign(p,old);finish(s,p,r,api,false);continue;}}
  if(r.wall){p.subclassRopeLift=Math.max(0,r.z-api.updraftGround(s,p.x,p.y));if(p.subclassRopeLift<.10&&api.pierVaultLanding(s,p,to,null))r.safe={...to};}
  if(r.strike&&!r.hit&&gap(r.from,to)>.1&&api.gutterStrike(s,p,r.target))r.hit=true;
  if(t>=1){if(r.wall&&!api.pierVaultLanding(s,p,to,null)){finish(s,p,r,api,false);continue;}finish(s,p,r,api,true);}
 }
 if(s.subclassGutterRuns&&!Object.keys(s.subclassGutterRuns).length)delete s.subclassGutterRuns;
}
