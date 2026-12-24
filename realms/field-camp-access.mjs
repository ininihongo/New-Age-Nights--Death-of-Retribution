// Physical admission for RTS field camps. A grant operates the actual wall gate.
export const FIELD_CAMP_ENTRY_REASONS=Object.freeze({
 message:'Deliver a message',trade:'Trade goods',supplies:'Bring supplies',audience:'Request an audience',shelter:'Ask for shelter',
});
const accessDefaults={message:true,trade:false,supplies:true,audience:false,shelter:false};
const active=n=>n?.hp>0&&!n.ghost&&!n.offline&&!n.rescue;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const note=(ok,message)=>({ok,message});
const visitClock=new WeakMap(),npcVisits=new WeakMap();
const directional=(p,g)=>({along:(p.x-g.x)*g.dx+(p.y-g.y)*g.dy,across:Math.abs((p.x-g.x)*g.dy-(p.y-g.y)*g.dx)});
function leader(s,c){return s.players?.[c.owner];}
function manages(c,p){return active(p)&&p.role===c.owner;}
function namedCaptain(s,c){const n=s.people?.[c.security?.gateCaptain];return active(n)?n:null;}
function campGates(s,c){
 return Object.values(c.gates??{}).filter(g=>g.built&&s.walls?.[g.id]?.hp>0&&s.walls[g.id].warCamp===c.id&&s.walls[g.id].gate);
}
function guardFor(s,c,g,p){
 let best=null,dist=Infinity;
 for(const [id,post] of Object.entries(c.security?.posts??{})){
  if(post.gate!==g.id)continue;
  const n=s.people?.[id];
  if(!active(n)||n.inside||gap(n,g)>2.8)continue;
  const d=gap(n,p);
  if(d<3.15&&d<dist){dist=d;best=n;}
 }
 return best;
}
function nearCaptain(s,c,p,api){
 const n=namedCaptain(s,c);
 return manages(c,p)&&n&&(p.inside??null)===(n.inside??null)&&api.sameRoom(s,p,n)&&gap(p,n)<=2.5?n:null;
}
function accessFriend(s,c,p,api){const n=leader(s,c);return !!n&&(p.id===n.id||api.friend(s,n,p));}
function accessFoe(s,c,p,api){const n=leader(s,c);return !!n&&p.id!==n.id&&api.isEnemyOf(s,n,p);}
function accessRules(c){return {...accessDefaults,...c.security?.entry};}
function chooseGate(s,p,id,bodyGuard){
 let found=null;
 for(const c of Object.values(s.warCamps??{})){
  if(!c.army||!namedCaptain(s,c))continue;
  for(const g of campGates(s,c)){
   if((id==null||id===g.id)&&gap(g,p)<=bodyGuard&&(!found||gap(g,p)<gap(found.g,p)))found={c,g,w:s.walls[g.id]};
  }
 }
 return found;
}
function physicallySetGate(s,w,open,api){
 delete w.gate.closeStart;delete w.gate.closeAt;
 if(!!w.gate.open===open)return;
 w.gate.open=open;api.bumpMap(s);
}
function grant(s,c,g,w,api){
 const table=c.security.openUntil??={};
 table[g.id]=Math.max(table[g.id]??0,s.time+10*api.rate);
 physicallySetGate(s,w,true,api);
}
function pose(s,c,g,p,api){
 const inside=directional(p,g).along<-.02;
 const isLeader=manages(c,p);
 const enemy=accessFoe(s,c,p,api);
 return {inside,isLeader,enemy,guard:guardFor(s,c,g,p)};
}
export function fieldCampAccessView(s,p,api){
 if(!active(p))return null;
 const q=!p.inside?chooseGate(s,p,null,1.7):null;
 const gate=q&&{id:q.g.id,side:q.w.gate.side,open:!!q.w.gate.open,...pose(s,q.c,q.g,p,api)};
 // Do not send resident records, private camp state or staff locations.
 if(gate)gate.guard=!!gate.guard;
 let policy=null;
 for(const c of Object.values(s.warCamps??{})){
  if(!c.army)continue;
  const n=nearCaptain(s,c,p,api);
  if(n){policy={captain:n.id,rules:accessRules(c)};break;}
 }
 return gate||policy?{gate,policy,reasons:FIELD_CAMP_ENTRY_REASONS}:null;
}
// A Royal Seal requests the same lawful audience as any visitor. This
// read-only preflight shares the ordinary gate/guard/hostility decision;
// the actual grant still goes through fieldCampAccessAction below.
export function fieldCampSealPreview(s,p,api){
 const q=active(p)&&!p.inside?chooseGate(s,p,null,1.7):null;if(!q)return null;
 const {c,g}=q,{inside,isLeader,enemy,guard}=pose(s,c,g,p,api);
 const canPass=inside||isLeader||!!guard&&!enemy&&accessRules(c).audience===true;
 const reason=inside||isLeader?'You may leave or operate this gate.':enemy?'Hostile visitors are refused.':!guard?'No guard is here to hear the seal.':accessRules(c).audience?'The guard accepts an audience request.':'The leader has prohibited audience visitors.';
 return {id:g.id,canPass,reason};
}
export function fieldCampAccessAction(s,p,a,api){
 if(a.action==='fieldCampEntryPolicy'){
  for(const c of Object.values(s.warCamps??{})){
   if(!c.army||!nearCaptain(s,c,p,api)||a.id!==c.security.gateCaptain)continue;
   if(!Object.hasOwn(FIELD_CAMP_ENTRY_REASONS,a.reason)||typeof a.enabled!=='boolean')return note(false,'Choose a valid gate reason.');
   (c.security.entry??={})[a.reason]=a.enabled;
   return note(true,'Gate instructions updated.');
  }
  return note(false,'The war party leader must speak to the assigned gate captain in person.');
 }
 const w=s.walls?.[a.id];
 // Legacy/unmanaged camps and ordinary towns keep their existing gate controls.
 const c=w?.warCamp&&Object.values(s.warCamps??{}).find(v=>v.id===w.warCamp);
 if(!c?.army||!namedCaptain(s,c))return a.action==='warCampGate'?null:note(false,'This field camp has no gate captain.');
 const q=active(p)&&!p.inside&&chooseGate(s,p,a.id,1.7);
 if(!q)return note(false,'Stand beside the field camp gate.');
 const {g}=q,{inside,isLeader,enemy,guard}=pose(s,c,g,p,api);
 if(inside||isLeader){grant(s,c,g,w,api);return note(true,'The gate will stay open for ten seconds.');}
 if(!guard)return note(false,'There is no guard at this gate to hear your request.');
 if(enemy){
  api.speech(s,guard,'Stand back. You are not welcome here.','talk');
  return note(false,'The guard refuses to open for hostiles.');
 }
 if(a.action==='warCampGate'){
  api.speech(s,guard,'Halt! State your business!','talk');
  return note(true,'Choose a reason to request entry.');
 }
 const reason=Object.hasOwn(FIELD_CAMP_ENTRY_REASONS,a.reason)&&FIELD_CAMP_ENTRY_REASONS[a.reason];
 if(!reason)return note(false,'Choose a valid reason to request entry.');
 api.speech(s,p,reason+'.','talk');
 if(!accessRules(c)[a.reason]){
  api.speech(s,guard,'Entry denied. You will have to turn back.','talk',.55*api.rate);
  return note(false,'The guards are not accepting visitors for that reason.');
 }
 api.speech(s,guard,'Very well. Through the gate, then.','talk',.55*api.rate);
 grant(s,c,g,w,api);
 return note(true,'Entry approved. The gate will stay open for ten seconds.');
}
function npcGateTraffic(s,c,g,w,n,api){
 if(n.role||c.security.posts?.[n.id]||accessFoe(s,c,n,api))return false;
 const goal=n.goal??n.dest,n0=directional(n,g),d=goal&&Number.isFinite(goal.x)&&Number.isFinite(goal.y)?directional(goal,g):null;
 if(!d||n0.across>1.1||Math.abs(n0.along)>1.43||Math.abs(n0.along)<.14||Math.abs(d.along)<.42||Math.sign(d.along)===Math.sign(n0.along))return false;
 if(n0.along<0){grant(s,c,g,w,api);return true;}
 const reason=n.postalDuty||n.musterDuty?'message':n.traderCaravan||n.caravan?'trade':n.warTrapper?.supplyCarry?'supplies':null;
 const guard=reason&&guardFor(s,c,g,n);
 if(!guard)return false;
 const prior=npcVisits.get(n);
 if(!prior||prior.gate!==g.id||s.time>=prior.until){
  npcVisits.set(n,{gate:g.id,until:s.time+12*api.rate});
  api.speech(s,guard,'Halt! State your business!','talk');
  api.speech(s,n,FIELD_CAMP_ENTRY_REASONS[reason]+'.','talk',.65*api.rate);
  api.speech(s,guard,accessRules(c)[reason]?'Very well. Through the gate, then.':'Entry denied. You will have to turn back.','talk',1.28*api.rate);
  if(accessRules(c)[reason]){grant(s,c,g,w,api);return true;}
 }
 return false;
}
function gateObstructed(n,g){
 const {along,across}=directional(n,g);
 return Math.abs(along)<.47&&across<1.04;
}
export function stepFieldCampAccess(s,api){
 if(!s.warCamps||!Object.keys(s.warCamps).length)return;
 const last=visitClock.get(s);
 if(last!=null&&s.time>=last&&s.time-last<.25*api.rate)return;
 visitClock.set(s,s.time);
 const night=api.night(s);
 for(const c of Object.values(s.warCamps)){
  if(!c.army||!namedCaptain(s,c))continue;
  for(const g of campGates(s,c)){
   const w=s.walls[g.id],untils=c.security.openUntil??={};
   if(untils[g.id]>s.time)continue;
   if(untils[g.id]!=null)delete untils[g.id];
   const near=api.nearCombat(s,g.x,g.y,2.75).filter(n=>active(n)&&!n.inside&&gap(n,g)<=2.75);
   const challenged=near.some(n=>{
    const {along,across}=directional(n,g);
    return along>=-.04&&across<=1.05&&(!accessFriend(s,c,n,api)||accessFoe(s,c,n,api));
   });
   if((night||challenged)&&near.some(n=>npcGateTraffic(s,c,g,w,n,api)))continue;
   // Daytime is open for friendly traffic. An outside visitor approaching a
   // daytime gate closes it for the challenge instead of bypassing the guard.
   if(!night&&!challenged){physicallySetGate(s,w,true,api);continue;}
   if(w.gate.open&&!near.some(n=>gateObstructed(n,g)))physicallySetGate(s,w,false,api);
  }
 }
}
