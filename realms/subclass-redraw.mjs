// Redraw is a real spatial operation, not a rewind of inventories or life.
// Every exchange/reset is validated as an atomic positional transaction.
import {sameRealmLand} from './world.mjs';
const done=new WeakSet(),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.rescue&&!n.offline;
const modeOk=m=>m==='swap'||m==='reset';
const position=n=>({x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0});
const party=(s,p,n,api)=>n===p||api.redrawParty(s,p,n);
const inGrid=(s,n,at,api)=>live(n)&&Math.abs(n.x-at.x)<=2&&Math.abs(n.y-at.y)<=2&&api.sameSpace(s,n,at)&&sameRealmLand(s,n,at);
export function redrawConsent(s,n,p,mode,enabled,api){
 if(!modeOk(mode)||typeof enabled!=='boolean')return false;
 if(!enabled){if(n.subclassRedrawConsent?.[mode]?.caster===p?.id||!p)delete n.subclassRedrawConsent?.[mode];return true;}
 if(!live(n)||!live(p)||n===p||!n.role||gap(n,p)>6||!party(s,p,n,api)||!api.sameSpace(s,p,n)||!api.redrawLearned(p,mode))return false;
 (n.subclassRedrawConsent??={})[mode]={caster:p.id,casterLife:api.ownerLife(p),life:api.ownerLife(n),until:s.time+60*(api.wallRate??.3)};return true;
}
function willing(s,p,n,mode,api){
 if(n===p)return true;
 if(!n.role)return mode==='swap'&&party(s,p,n,api)&&api.redrawUnits(s,p,n);
 const r=n.subclassRedrawConsent?.[mode];return !!r&&r.caster===p.id&&r.casterLife===api.ownerLife(p)&&r.life===api.ownerLife(n)&&r.until>s.time&&party(s,p,n,api);
}
export function redrawConsentView(s,p,api){
 if(!live(p))return [];
 return Object.values(s.players??{}).filter(n=>n!==p&&live(n)&&party(s,n,p,api)&&api.sameSpace(s,n,p)&&gap(n,p)<=6).flatMap(n=>['swap','reset'].filter(m=>api.redrawLearned(n,m)).map(mode=>({role:n.role,name:n.name,mode,consented:willing(s,n,p,mode,api)})));
}
export function redrawMark(s,p,api){
 if(!api.redrawLearned(p,'reset')||!api.redrawEligible(s,p)||!api.redrawGround(s,p))return false;
 const members=[p,...api.near(s,p.x,p.y,4)].filter((n,i,all)=>all.indexOf(n)===i&&live(n)&&party(s,p,n,api)&&willing(s,p,n,'reset',api)&&gap(p,n)<=4&&api.sameSpace(s,p,n)&&sameRealmLand(s,p,n)&&api.redrawEligible(s,n)&&api.redrawGround(s,n)&&api.redrawVisible(s,p,n));
 if(!members.length||members.length>128)return false;
 p.subclassRedrawRecord={life:api.ownerLife(p),at:position(p),until:s.time+30*(api.wallRate??.3),members:members.map(n=>({id:n.id,life:api.ownerLife(n),at:position(n)}))};return true;
}
export function redrawRecordView(s,p,api){const r=p.subclassRedrawRecord;return r?.until>s.time&&r.life===api.ownerLife(p)?{until:r.until,count:r.members.length}:null;}
function validMoves(s,moves,api,positions=new Map()){
 if(!moves.length)return true;const ids=new Set(moves.map(a=>a.n.id));
 for(const a of moves){
  if(!api.redrawPath(s,a.n,a.from,a.to))return false;
  for(const b of moves)if(a!==b&&gap(a.to,b.to)<.36&&api.sameSpace(s,a.to,b.to))return false;
  const nearby=[...api.near(s,a.to.x,a.to.y,.5),...positions.keys()].map(b=>typeof b==='string'?api.actor(s,b):b);
  if(nearby.some(b=>live(b)&&!ids.has(b.id)&&api.sameSpace(s,a.to,positions.get(b.id)??b)&&gap(a.to,positions.get(b.id)??b)<.36))return false;
 }return true;
}
function makePlan(ctx,at){
 const {s,p,api,plan}=ctx,has=m=>plan.ops.some(o=>o.action==='redrawReality'&&o.mode===m);
 if(!api.sameSpace(s,p,at)||!sameRealmLand(s,p,at)||api.golemRuntime.cover(s,p,at))return null;
 const near=[p,...api.near(s,at.x,at.y,3)].filter((n,i,all)=>all.indexOf(n)===i&&inGrid(s,n,at,api)&&api.redrawVisible(s,p,n));
 const foes=near.filter(n=>n!==p&&api.golemRuntime.hostile(s,p,n));
 let swap=[],reset=[],positions=new Map(),record=null;
 if(has('swap')){
  const eligible=near.filter(n=>api.redrawEligible(s,n)&&api.redrawGround(s,n)&&(n===p||party(s,p,n,api)&&willing(s,p,n,'swap',api)||!n.role&&api.golemRuntime.hostile(s,p,n)))
   .sort((a,b)=>Math.atan2(a.y-at.y,a.x-at.x)-Math.atan2(b.y-at.y,b.x-at.x)||String(a.id).localeCompare(String(b.id)));
  if(eligible.length<2||eligible.length>128)return null;
  swap=eligible.map((n,i)=>({n,from:position(n),to:position(eligible[(i+1)%eligible.length])}));
  if(!validMoves(s,swap,api))return null;
  positions=new Map(swap.map(a=>[a.n.id,a.to]));
 }
 if(has('reset')){
  record=p.subclassRedrawRecord;
  if(!record||record.life!==api.ownerLife(p)||record.until<=s.time||gap(record.at,p)>6||!sameRealmLand(s,p,record.at)||!api.sameSpace(s,p,record.at))return null;
  for(const r of record.members){
   const n=api.actor(s,r.id);if(!live(n)||api.ownerLife(n)!==r.life||!party(s,p,n,api)||!willing(s,p,n,'reset',api))continue;
   const from=positions.get(n.id)??position(n);
   if(!api.redrawEligible(s,n)||gap(from,p)>6||gap(from,r.at)>6||!api.sameSpace(s,from,r.at)||!sameRealmLand(s,from,r.at))return null;
   reset.push({n,from,to:r.at});
  }
  if(!reset.some(a=>a.n===p)||!reset.some(a=>gap(a.from,a.to)>.12)||!validMoves(s,reset,api,positions))return null;
 }
 return {foes,swap,reset,record,stun:has('stun'),rupture:has('rupture')};
}
export function canApplyRedraw(ctx,at){return done.has(ctx.plan)||!!makePlan(ctx,at);}
export function applyRedraw(ctx,at){
 if(done.has(ctx.plan))return true;const r=makePlan(ctx,at);if(!r)return false;
 const {s,p,api}=ctx;
 if(r.swap.length)api.redrawCommit(s,r.swap);
 if(r.reset.length){api.redrawCommit(s,r.reset);delete p.subclassRedrawRecord;for(const a of r.reset)api.redrawShield(s,p,a.n);}
 for(const n of r.foes)if(live(n)&&inGrid(s,n,at,api)&&api.redrawVisible(s,p,n)){
  if(r.stun)api.redrawStun(s,p,n);if(r.rupture&&live(n))api.redrawRupture(s,p,n);
 }
 const id='redraw-grid-'+(s.subclassRedrawSerial=(s.subclassRedrawSerial??0)+1);
 (s.subclassRedrawGrids??={})[id]={id,kind:'redrawGrid',...position(at),radius:2,until:s.time+6*(api.wallRate??.3)};
 api.cue(s,{...position(at),mode:'impact',radius:2,color:'#c8b1df',lifetime:.65,name:'Redrawn grid'});
 done.add(ctx.plan);return true;
}
export function redrawGridView(s,p,api){return Object.values(s.subclassRedrawGrids??{}).filter(r=>r.until>s.time&&api.sameSpace(s,p,r)&&sameRealmLand(s,p,r)&&gap(r,p)<=26);}
export function stepRedraw(s){if(s.subclassRedrawGrids)for(const [k,r]of Object.entries(s.subclassRedrawGrids))if(r.until<=s.time)delete s.subclassRedrawGrids[k];if(s.subclassRedrawGrids&&!Object.keys(s.subclassRedrawGrids).length)delete s.subclassRedrawGrids;}
