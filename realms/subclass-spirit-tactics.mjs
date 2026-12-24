// Identity-bound spirit tactics. Real owned thralls/eyes are required; the
// leases never create an extra minion or a second incoming contact.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ref=(n,api)=>({id:n.id,life:api.life(n)});
const match=(n,r,api)=>!!n&&n.id===r?.id&&api.life(n)===r.life;
function owned(s,p,n,kind,api,reach=3){return api.alive(p)&&api.alive(n)&&n.golemId===kind&&api.owner(s,n)===p&&api.same(s,p,n)&&gap(p,n)<=reach&&api.clear(s,p,n);}
function rowLive(s,p,r,kind,api,reach=6){
 const n=r&&api.actor(s,r.minion.id);
 return match(p,r?.owner,api)&&match(n,r?.minion,api)&&r.until>s.time&&owned(s,p,n,kind,api,reach)?n:null;
}
export function prepareVentriloquist(s,p,ops,first,api){
 const modes=new Set(ops.map(o=>o.mode)),enemy=modes.has('taunt')||modes.has('backlash')||modes.has('redirect');
 if(enemy&&(!api.alive(first)||!api.enemy(s,p,first)||modes.has('taunt')&&first.role))return null;
 const n=Object.values(s.elementalGolems??{}).filter(n=>owned(s,p,n,'class-thrall',api)&&(!enemy||api.same(s,n,first)&&gap(n,first)<=6&&api.clear(s,n,first))).sort((a,b)=>gap(a,p)-gap(b,p))[0];
 return n?{n,first:enemy?first:null,modes}:null;
}
export function startVentriloquist(s,p,row,api){
 const {n,first,modes}=row,until=s.time+6*api.rate;
 const r=p.subclassVentriloquist={owner:ref(p,api),minion:ref(n,api),enemy:first?ref(first,api):null,until,relay:modes.has('relay'),redirect:modes.has('redirect'),backlash:modes.has('backlash')};
 if(modes.has('taunt')){first.subclassTaunt={...ref(n,api),until};api.aim(first,n);}
 return r;
}
export function ventriloquistRelay(s,p,api){
 const r=p?.subclassVentriloquist,n=rowLive(s,p,r,'class-thrall',api);
 return r?.relay&&n?{r,n}:null;
}
export function ventriloquistRedirect(s,source,target,at,left,api){
 const p=target,r=p?.subclassVentriloquist,n=rowLive(s,p,r,'class-thrall',api);
 if(!r?.redirect||!n||!match(source,r.enemy,api)||!api.enemy(s,source,n)||!api.same(s,target,n)||gap(at,n)<.35||gap(at,n)+.18>left||!api.clear(s,at,n))return null;
 r.redirect=false;return n;
}
export function ventriloquistBacklash(s,target,source,api){
 if(target?.golemId!=='class-thrall')return false;
 const p=api.owner(s,target),r=p?.subclassVentriloquist;
 if(!r?.backlash||rowLive(s,p,r,'class-thrall',api)!==target||!match(source,r.enemy,api)||!api.alive(source)||gap(target,source)>6||!api.same(s,target,source)||!api.clear(s,target,source))return false;
 r.backlash=false;api.backlash(s,target,source,p);return true;
}
export function preparePoltergeist(s,p,first,ops,api){
 if(!api.alive(first)||!api.enemy(s,p,first))return null;
 const modes=new Set(ops.map(o=>o.mode));
 const spirit=Object.values(s.elementalGolems??{}).filter(n=>owned(s,p,n,'class-wick-eye',api,12)&&gap(n,first)<=12).sort((a,b)=>gap(a,first)-gap(b,first))[0];
 if(!spirit)return null;
 const f=api.facing(first),base={x:first.x-f.x*.85,y:first.y-f.y*.85};
 let landing=modes.has('behind')?base:null;
 if(landing&&(api.teleportAnchored?.(s,spirit)||!api.land(s,spirit,landing,first)))return null;
 if(!landing&&(modes.has('flank')||modes.has('intercept'))&&(gap(spirit,first)>1.5||!api.clear(s,spirit,first)))return null;
 return {spirit,first,modes,landing};
}
export function startPoltergeist(s,p,row,api){
 const until=s.time+6*api.rate,{spirit,first,modes,landing}=row;
 if(landing){Object.assign(spirit,landing);spirit.anchor={...landing};api.aim(spirit,first);}
 p.subclassPoltergeist={owner:ref(p,api),minion:ref(spirit,api),enemy:ref(first,api),until,flank:modes.has('flank'),intercept:modes.has('intercept')};
 s.subclassPoltergeistUntil=Math.max(s.subclassPoltergeistUntil??0,until);return true;
}
export function poltergeistFlank(s,attacker,target,api){
 if(!(s.subclassPoltergeistUntil>s.time)||!api.alive(attacker)||!api.alive(target))return 1;
 for(const p of Object.values(s.players??{})){
  const r=p.subclassPoltergeist,n=rowLive(s,p,r,'class-wick-eye',api,12);
  if(!r?.flank||!n||!match(target,r.enemy,api)||!api.party(s,p,attacker)||!api.same(s,attacker,n)||gap(n,target)>.95||!api.clear(s,n,target))continue;
  const ax=attacker.x-target.x,ay=attacker.y-target.y,bx=n.x-target.x,by=n.y-target.y,al=Math.hypot(ax,ay),bl=Math.hypot(bx,by);
  if(al>.25&&bl>.25&&al<2.5&&(ax*bx+ay*by)/(al*bl)<-.65)return 1.5;
 }
 return 1;
}
export function poltergeistOpportunity(s,enemy,target,contact,api){
 if(!(s.subclassPoltergeistUntil>s.time))return null;
 for(const p of Object.values(s.players??{})){
  const r=p.subclassPoltergeist,n=rowLive(s,p,r,'class-wick-eye',api,12);
  if(!r?.intercept||!n||!match(enemy,r.enemy,api)||!api.party(s,p,target)||!api.same(s,n,contact)||gap(n,contact)>1.25||!api.clear(s,n,contact)||!api.slide(s,n,contact))continue;
  r.intercept=false;n.anchor={x:n.x,y:n.y};return n;
 }
 return null;
}
