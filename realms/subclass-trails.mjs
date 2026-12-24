// Bounded short-lived physical traces; no remote target coordinates are
// stored in the public projection. Prediction and authority have separate
// realm objects. Weak keys keep abandoned realms from retaining tracks.
const banks=new WeakMap(),sniffs=new WeakMap(),ectoplasm=new WeakMap(),samples=new WeakMap();
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mask=(s,n,k,api)=>n.subclassTrailMask?.life===api.ownerLife(n)&&n.subclassTrailMask[k]>s.time;
function bank(s){let b=banks.get(s);if(!b)banks.set(s,b=new Map());return b;}
export function trailMotion(s,n,x,y,api){
 if(!n.id||!live(n)||n.role===1||n.mount||n.livestockMount||n.chassisRide||n.subclassWingLift>.25||n.subclassRopeLift>.25||n.subclassVaultLift>.25||gap(n,{x,y})<.001)return;
 layEcto(s,n,x,y,api);
 const life=api.ownerLife(n),last=samples.get(n);
 if(last?.life===life&&last.inside===(n.inside??null)&&gap(last,{x,y})<.6)return;
 samples.set(n,{life,x,y,inside:n.inside??null});
 if(gap(n,{x,y})>1.6)return;
 const b=bank(s);let row=b.get(n.id);
 if(!row||row.life!==life){if(b.size>=160){const stale=[...b].find(([,q])=>!q.player);if(!stale)return;b.delete(stale[0]);}row={life,player:!!n.role,prints:[]};b.set(n.id,row);}
 // Sample at most once per half tile. Old locations, not current actor
 // positions, are deposited. Short teleports do not draw a fictitious line.
 const prev=row.prints.at(-1);
 if(prev&&prev.inside===(n.inside??null)&&gap(prev,{x,y})<.6)return;
 const print=!mask(s,n,'tracks',api),scent=!mask(s,n,'scent',api);
 if(!print&&!scent)return;
 if(n.subclassSwimUntil>s.time&&api.swim?.(s,n)>.05)return;
 if(api.water(s,x,y))return;
 row.prints.push({x,y,inside:n.inside??null,houseHeight:n.houseHeight??0,stone:!!api.stone(s,n,x,y),at:s.time,print,scent});
 if(row.prints.length>24)row.prints.shift();
}
export function canApplyTrail(ctx,o){return live(ctx.p);}
export function applyTrail(ctx,o){
 if(!canApplyTrail(ctx,o))return false;
 const {s,p,api}=ctx,until=s.time+(o.duration??60)*api.wallRate;
 if(o.action==='ectoTrail'){
  let b=ectoplasm.get(s);if(!b)ectoplasm.set(s,b=new Map());
  let r=b.get(p.id);if(!r||r.until<=s.time||r.life!==api.ownerLife(p)){if(b.size>=24)b.delete(b.keys().next().value);r={life:api.ownerLife(p),until,segments:[{x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0}],hit:new Set(),slow:false,pace:false,fire:false,necrotic:false,necroHit:new Set()};b.set(p.id,r);}
  r.until=until;r[o.mode]=true;return true;
 }
 if(o.action==='trailTrack'){
  const prior=p.subclassTrailSense?.life===api.ownerLife(p)?p.subclassTrailSense:{};
  p.subclassTrailSense={life:api.ownerLife(p),full:Math.max(prior.full??0,o.full?until:0),stone:Math.max(prior.stone??0,o.stone?until:0)};
  return true;
 }
 const recipients=o.party?[p,...api.near(s,p.x,p.y,4).filter(n=>n!==p&&live(n)&&api.partyAllied(s,p,n)&&api.sameSpace(s,p,n)&&!api.golemRuntime.cover(s,p,n))]:[p];
 for(const n of recipients){const life=api.ownerLife(n),prior=n.subclassTrailMask?.life===life?n.subclassTrailMask:{};
  n.subclassTrailMask={life,tracks:Math.max(prior.tracks??0,until),scent:Math.max(prior.scent??0,o.scent?until:0)};
  const row=bank(s).get(n.id);if(row?.life===life)for(const q of row.prints){q.print=false;if(o.scent)q.scent=false;}
 }
 return true;
}
function recent(s,p,api,{scent=false,stone=false,range=4}={}){
 const rows=[];
 for(const [id,r] of banks.get(s)??[]){
  if(id===p.id)continue;
  if(!r.prints.some(q=>s.time-q.at<=30*api.wallRate&&(scent?q.scent:q.print)&&sameLocal(p,q,range)))continue;
  const n=api.actor(s,id);
  if(!live(n)||r.life!==api.ownerLife(n)||!api.golemRuntime.hostile(s,p,n)||api.allied(s,p,n))continue;
  for(const q of r.prints){
   if(s.time-q.at>30*api.wallRate||!(scent?q.scent:q.print)||!scent&&q.stone&&!stone||!api.sameSpace(s,p,q)||!sameLocal(p,q,range))continue;
   if(api.golemRuntime.cover(s,p,q)&&!stone)continue;
   rows.push(q);
  }
 }
 return rows;
}
const sameLocal=(p,q,range)=>gap(p,q)<=range;
export function trailView(s,p,api){
 if(!live(p))return [];
 const sense=p.subclassTrailSense?.life===api.ownerLife(p)?p.subclassTrailSense:null,full=sense?.full>s.time,stone=sense?.stone>s.time;
 const glow=ectoView(s,p,api);
 if(!full&&!api.sneaking(s,p))return glow;
 return [...glow,...recent(s,p,api,{stone,range:4}).sort((a,b)=>b.at-a.at).slice(0,12).map(q=>({kind:'track',name:q.stone?'Stone impression':'Footprint',x:q.x,y:q.y,until:q.at+30*api.wallRate,stats:null}))];
}
// Wolves follow actual deposited scents, not the invisible actor itself.
// Only an unconsumed newer physical trace can advance their investigation.
export function trailScentGoal(s,p,api){
 if(!live(p)||p.wild!=='wolf')return null;
 const cached=sniffs.get(p);if(cached?.at>s.time-api.wallRate*.5){const q=cached.q;return q?.scent&&q.at>(p.subclassScentCursor??-1)&&gap(p,q)>.35?q:null;}
 const candidates=recent(s,p,api,{scent:true,range:6}).filter(q=>q.at>(p.subclassScentCursor??-1)&&gap(p,q)>.35);
 const q=candidates.sort((a,b)=>b.at-a.at||gap(p,a)-gap(p,b))[0];
 sniffs.set(p,{at:s.time,q});return q??null;
}

function layEcto(s,n,x,y,api){
 const r=ectoplasm.get(s)?.get(n.id);if(!r||r.until<=s.time||r.life!==api.ownerLife(n))return;
 const here={x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0},prev=r.segments.at(-1);
 if(gap(here,{x,y})>1.6)return; // no trace across instantaneous travel
 const a=prev&&api.sameSpace(s,prev,here)&&gap(prev,here)<1.2?prev:{x,y,inside:here.inside,houseHeight:here.houseHeight};
 if(gap(a,here)<.35)return;
 r.segments.push(here);if(r.segments.length>32)r.segments.shift();
}
function ectoView(s,p,api){
 const out=[];
 for(const [id,r]of ectoplasm.get(s)??[]){
  if(r.until<=s.time)continue;
  for(const q of r.segments)if(gap(p,q)<=8&&api.sameSpace(s,p,q)&&!api.golemRuntime.cover(s,p,q))out.push({kind:'ectoTrail',name:r.necrotic?'Dirge trace':'Ectoplasm',x:q.x,y:q.y,fire:r.fire,necrotic:!!r.necrotic,until:r.until});
 }
 return out.slice(0,48);
}
// A lease is refreshed only from actual contact with the physical trail.
// Each enemy crosses the same cast at most once for the damage receipt;
// slow is maintained only while crossing. No fictitious target or remote hit.
export function stepEctoTrails(s,api){
 const b=ectoplasm.get(s);if(!b?.size)return;
 for(const [id,r]of b){
  const p=api.actor(s,id);
  if(!live(p)||r.life!==api.ownerLife(p)||r.until<=s.time){b.delete(id);continue;}
  if((r.next??0)>s.time)continue;r.next=s.time+.15*api.wallRate;
  const head=r.segments[0];if(!head)continue;
  const radius=Math.max(...r.segments.map(q=>gap(head,q)))+.6;
  for(const n of api.near(s,head.x,head.y,radius)){
   if(!live(n))continue;
   const q=r.segments.find(q=>gap(n,q)<=.5&&api.sameSpace(s,n,q)&&!api.golemRuntime.cover(s,q,n));if(!q)continue;
   if(api.allied(s,p,n)){if(r.pace)api.ectoPace(s,n);continue;}
   if(!api.golemRuntime.hostile(s,p,n))continue;
   if(r.slow)api.ectoSlow(s,p,n);
   if(r.fire&&!r.hit.has(n.id)){r.hit.add(n.id);api.ectoFire(s,p,n);}
   if(r.necrotic&&r.segments.length>1&&!r.necroHit?.has(n.id)){(r.necroHit??=new Set()).add(n.id);api.ectoNecrotic(s,p,n);}
  }
 }
}
