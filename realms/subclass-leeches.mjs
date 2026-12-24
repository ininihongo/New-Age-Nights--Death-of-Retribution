// One finite, authoritative swarm per owner and target. Bleed uses the same
// actual wound status as all ordinary bleed, so cleanse and armor still work.
import {applyElementalStatus} from './elemental-effects.mjs';
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline&&!n.rescue;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rows=s=>s.subclassLeeches??{};
const life=(api,n)=>api.ownerLife(n);
const owned=(s,r,api)=>{const p=api.actor(s,r.ownerId);return live(p)&&life(api,p)===r.ownerLife?p:null;};
const target=(s,r,api)=>{const n=api.actor(s,r.targetId);return n&&life(api,n)===r.targetLife?n:null;};
const good=(s,p,n,api)=>live(n)&&api.golemRuntime.hostile(s,p,n)&&api.sameSpace(s,p,n)&&!api.golemRuntime.cover(s,p,n)&&(!api.golemRuntime.sight||api.golemRuntime.sight(s,p,n));
const active=(s,n,api)=>Object.values(rows(s)).find(r=>r.until>s.time&&r.targetId===n.id&&r.targetLife===life(api,n));
const casts=new WeakSet();
function detach(r,n){const b=n?.subclassBuffs?.moveFlat;if(b?.leechId===r.id)delete n.subclassBuffs.moveFlat;}
function attach(s,r,p,n,api){
 r.targetId=n.id;r.targetLife=life(api,n);r.x=n.x;r.y=n.y;r.inside=n.inside??null;r.houseHeight=n.houseHeight??0;
 delete r.dead;
 if(r.slow){const b=n.subclassBuffs??={},old=b.moveFlat;if(!old||old.until<=s.time||old.amount>=-15/9)b.moveFlat={amount:-15/9,until:r.until,leechId:r.id};}
 if(r.bleed)applyElementalStatus(s,n,{id:'bleed',duration:Math.max(.1,(r.until-s.time)/(api.wallRate??.3)),magnitude:1,dice:[1,6],interval:6,classStatus:true},p,api.golemRuntime);
 pulse(s,r,n,api);
}
function pulse(s,r,n,api){api.cue?.(s,{x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0,ownerId:r.ownerId,mode:'impact',color:'#8c3c50',radius:.35,lifetime:.52,name:'Leech swarm'});r.nextCue=s.time+1*(api.wallRate??.3);}
export function canApplyLeech(ctx,o){
 const {s,p,n,api}=ctx;if(casts.has(ctx.plan))return true;
 if(!good(s,p,n,api))return false;
 const prior=active(s,n,api);return !prior||prior.ownerId===p.id&&prior.ownerLife===life(api,p);
}
export function applyLeech(ctx,o){
 if(casts.has(ctx.plan))return true;
 if(!canApplyLeech(ctx,o))return false;
 const {s,p,n,api}=ctx,ops=ctx.plan.ops.filter(q=>q.action==='leech'),bank=s.subclassLeeches??={};
 for(const [id,r]of Object.entries(bank))if(r.ownerId===p.id&&r.ownerLife===life(api,p)||r.until<=s.time){detach(r,target(s,r,api));delete bank[id];}
 if(Object.keys(bank).length>=32)return false;
 const id='leech-'+(s.subclassLeechSerial=(s.subclassLeechSerial??0)+1),r={id,ownerId:p.id,ownerLife:life(api,p),until:s.time+18*(api.wallRate??.3),
  slow:ops.some(q=>q.upgrade==='slow'),jump:ops.some(q=>q.upgrade==='jump'),bleed:ops.some(q=>q.upgrade==='bleed'),heal:ops.some(q=>q.upgrade==='heal'),visited:[n.id],nextCue:s.time};
 bank[id]=r;attach(s,r,p,n,api);casts.add(ctx.plan);return true;
}
export function noteLeechDeath(s,n,api){
 if(!s.subclassLeeches)return;
 const r=active(s,n,api);if(r){r.dead=true;r.x=n.x;r.y=n.y;r.inside=n.inside??null;r.houseHeight=n.houseHeight??0;}
}
export function stepLeechSwarm(s,api){
 const bank=s.subclassLeeches;if(!bank)return;
 for(const [id,r]of Object.entries(bank)){
  const p=owned(s,r,api),n=target(s,r,api);
  if(!p||r.until<=s.time){detach(r,n);delete bank[id];continue;}
  if(n?.hp<=0||n?.dead||r.dead){
   detach(r,n);
   const q=r.jump&&(api.near?.(s,r.x,r.y,3)??[]).filter(v=>!r.visited.includes(v.id)&&good(s,p,v,api)&&api.sameSpace(s,r,v)&&gap(r,v)<=3&&!active(s,v,api))
    .sort((a,b)=>gap(a,r)-gap(b,r)||a.id.localeCompare(b.id))[0];
   if(q&&r.visited.length<12){r.visited.push(q.id);attach(s,r,p,q,api);continue;}
   delete bank[id];continue;
  }
  // Missing/despawned targets are never considered kills. Don't emit
  // tracking pings when the caster cannot actually see the current victim.
  if(!live(n)||!api.golemRuntime.hostile(s,p,n)||gap(p,n)>26){detach(r,n);delete bank[id];continue;}
  r.x=n.x;r.y=n.y;r.inside=n.inside??null;r.houseHeight=n.houseHeight??0;
  if(r.nextCue<=s.time&&good(s,p,n,api))pulse(s,r,n,api);
 }
 if(!Object.keys(bank).length)delete s.subclassLeeches;
}
export function leechBleedReceipt(s,victim,source,amount,api){
 if(!(amount>0)||!s.subclassLeeches)return 0;
 const r=active(s,victim,api),owner=r?.heal&&owned(s,r,api);
 if(!owner||!source||!api.allied(s,owner,source)||!api.sameSpace(s,owner,victim)||gap(owner,victim)>26)return 0;
 const cap=n=>api.golemRuntime.maxHp?.(s,n)??n.maxHp??100,
  candidates=[owner,...(api.near?.(s,owner.x,owner.y,6)??[])].filter((n,i,a)=>a.indexOf(n)===i&&live(n)&&!n.golemId&&api.allied(s,owner,n)&&api.sameSpace(s,owner,n)&&gap(owner,n)<=6&&n.hp<cap(n));
 candidates.sort((a,b)=>(cap(b)-b.hp)-(cap(a)-a.hp)||a.id.localeCompare(b.id));
 let budget=amount,healed=0;
 for(const n of candidates){if(budget<=0)break;const offer=Math.min(budget,cap(n)-n.hp);const paid=Math.max(0,Math.min(offer,api.golemRuntime.heal(s,owner,n,offer,{cap:offer})??0));healed+=paid;budget-=paid;}
 return healed;
}
