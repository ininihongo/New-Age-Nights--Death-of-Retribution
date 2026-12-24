// Physical, consented Choir pair. Equipment stays in the donor's own paper
// doll; the minion borrows live game statistics, not another item or stack.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ref=(n,api)=>({id:n.id,life:api.life(n)});
const match=(n,r,api)=>!!n&&n.id===r?.id&&api.life(n)===r.life;
export function choirConsentValid(s,ally,thrall,api){
 const c=ally?.subclassChoirConsent,owner=api.owner(s,thrall);
 return !!c&&api.alive(owner)&&api.alive(ally)&&api.alive(thrall)&&match(thrall,c.thrall,api)&&match(owner,c.owner,api)&&c.until>s.time&&api.party(s,owner,ally)&&api.same(s,owner,ally)&&api.same(s,owner,thrall)&&gap(owner,ally)<=12&&gap(owner,thrall)<=12&&gap(ally,thrall)<=12;
}
export function choirConsent(s,ally,thrall,enabled,api){
 if(!thrall||thrall.golemId!=='class-thrall'||!api.alive(thrall)||!api.alive(ally)||!ally.role)return false;
 const owner=api.owner(s,thrall);if(!api.alive(owner)||owner===ally||!api.party(s,owner,ally)||gap(thrall,ally)>3||!api.same(s,thrall,ally)||!api.clear(s,thrall,ally))return false;
 if(enabled)ally.subclassChoirConsent={thrall:ref(thrall,api),owner:ref(owner,api),until:s.time+30*api.rate};
 else delete ally.subclassChoirConsent;
 return true;
}
export function chooseChoirPair(s,p,thralls,ops,api){
 const modes=new Set(ops.map(o=>o.mode));
 for(const thrall of thralls)for(const ally of Object.values(s.players??{})){
  if(ally===p||!choirConsentValid(s,ally,thrall,api)||api.owner(s,thrall)!==p)continue;
  if(modes.has('armor')&&!api.armor(ally)&&!api.shield(ally))continue;
  if(modes.has('weapon')&&!api.weapon(ally))continue;
  const swap=modes.has('swap')?api.swap(s,ally,thrall):null;if(modes.has('swap')&&!swap)continue;
  return {ally,thrall,swap,modes};
 }
 return null;
}
export function startChoirBorrow(s,p,row,api){
 const until=s.time+6*api.rate;
 let r=p.subclassChoirBorrow;
 if(!r||!match(row.ally,r.ally,api)||!match(row.thrall,r.thrall,api))r=p.subclassChoirBorrow={ally:ref(row.ally,api),thrall:ref(row.thrall,api),modes:{}};
 for(const m of row.modes)r.modes[m]=until;
 s.subclassChoirBorrowUntil=Math.max(s.subclassChoirBorrowUntil??0,until);
 if(row.swap)api.commitSwap(s,row.swap);
 return true;
}
export function choirBorrowPartner(s,n,mode,api){
 if(!(s.subclassChoirBorrowUntil>s.time)||!api.alive(n))return null;
 for(const owner of Object.values(s.players??{})){
  const r=owner.subclassChoirBorrow;if(!(r?.modes?.[mode]>s.time))continue;
  const donor=api.actor(s,r.ally.id),thrall=api.actor(s,r.thrall.id);
  if(!match(donor,r.ally,api)||!match(thrall,r.thrall,api)||!choirConsentValid(s,donor,thrall,api))continue;
  if(thrall===n)return donor;
  if(donor===n)return thrall;
 }
 return null;
}
