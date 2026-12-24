// Physical winged-graft aviation. Paid graft identity and installed wing are
// prerequisites; all trajectories and passenger consent are server-resolved.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const at=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const height=t=>2.4*Math.sin(Math.PI*Math.max(0,Math.min(1,t)));
export function wingFrame(s,g){return s.subclassWingFlights?.[g?.id]??null;}
export function wingCarryConsent(s,p,g,enabled,api){
 const owner=api.owner(s,g);
 if(!api.alive(p)||!g||g.golemId!=='class-graft'||!g.graftParts?.includes('wing')||!api.alive(g)||!api.alive(owner)||owner===p||!api.party(s,p,owner)||gap(p,g)>3||!api.same(s,p,g)||!api.clear(s,p,g))return false;
 if(enabled)p.subclassWingConsent={graft:g.id,life:api.life(g),owner:owner.id,ownerLife:api.life(owner),until:s.time+30*api.rate};
 else {delete p.subclassWingConsent;const f=wingFrame(s,g);if(f?.passenger===p.id)f.abort=true;}
 return true;
}
export function wingConsentValid(s,p,g,api){
 const c=p?.subclassWingConsent,o=api.owner(s,g);return !!c&&api.alive(p)&&api.alive(o)&&c.graft===g.id&&c.life===api.life(g)&&c.owner===o.id&&c.ownerLife===api.life(o)&&c.until>s.time&&api.party(s,p,o);
}
function route(s,g,row,api,t0,t1){
 const steps=Math.max(1,Math.ceil(gap(row.from,row.to)*(t1-t0)/.12));
 for(let i=1;i<=steps;i++){
  const t=t0+(t1-t0)*i/steps,q=at(row.from,row.to,t),h=height(t);
  if(!api.path(s,g,q,h,row.passenger))return false;
  if(row.passTo){
   const passenger=api.actor(s,row.passenger),pos=at(row.passFrom,row.passTo,t);
   if(!passenger||!api.path(s,passenger,pos,Math.max(0,h-.55),g.id))return false;
  }
 }
 return true;
}
export function prepareWingFlight(s,p,g,ops,v,cast,api){
 const mode=m=>ops.some(o=>o.mode===m),flight=mode('flight'),dive=mode('dive'),carry=mode('carry');
 if(!g||g.golemId!=='class-graft'||!g.graftParts?.includes('wing')||wingFrame(s,g)||!api.ready(s,g))return null;
 if(!flight&&!dive&&!carry)return {evasion:true};
 const from={x:g.x,y:g.y},reach=flight?8:dive?2.5:3;
 let dir=v,to={x:g.x+v.x*reach,y:g.y+v.y*reach},target=null;
 if(dive){
  target=api.foe(s,g,v,reach);if(!target)return null;
  const d=gap(g,target);if(d<.7||d>reach)return null;
  dir={x:(target.x-g.x)/d,y:(target.y-g.y)/d};
  to={x:target.x-dir.x*.65,y:target.y-dir.y*.65};
 }else if(Number.isFinite(cast?.aim?.x)&&Number.isFinite(cast?.aim?.y)){
  const d=gap(g,cast.aim);if(d>.55){dir={x:(cast.aim.x-g.x)/d,y:(cast.aim.y-g.y)/d};const len=Math.min(reach,d);to={x:g.x+dir.x*len,y:g.y+dir.y*len};}
 }
 const passenger=carry?api.passenger(s,p,g):null;if(carry&&!passenger)return null;
 const row={id:g.id,life:api.life(g),owner:p.id,ownerLife:api.life(p),from,to,elapsed:0,duration:Math.max(.8,gap(from,to)/(flight?8/6:1.2)),evasion:mode('evasion'),flyby:flight,dive,
  ...(target?{target:target.id,targetLife:api.life(target)}:null)};
 if(passenger){
  row.passenger=passenger.id;row.passLife=api.life(passenger);row.passFrom={x:passenger.x,y:passenger.y};row.passTo={x:to.x-dir.y*.70,y:to.y+dir.x*.70};
 }
 if(!api.land(s,g,to,row.passenger)||passenger&&!api.land(s,passenger,row.passTo,g.id)||!route(s,g,row,api,0,1))return null;
 row.safe={...from};if(passenger)row.passSafe={...row.passFrom};return row;
}
export function startWingFlight(s,p,g,row,api){
 if(row.evasion)g.subclassWingEvasionUntil=s.time+6*api.rate;
 if(!row.from)return true;
 (s.subclassWingFlights??={})[g.id]=row;
 g.subclassWingFlying=true;g.subclassWingLift=0;g.subclassWingFlyby=row.flyby;g.abilityCue={signature:'Winged graft flight',until:s.time+row.duration*api.rate};
 if(row.passenger){const passenger=api.actor(s,row.passenger);passenger.subclassWingCarrier=g.id;passenger.subclassWingLift=0;api.stop(s,passenger);}
 return true;
}
function safeLanding(s,n,preferred,fallback,other,api){
 if(!n)return preferred;
 const points=[preferred,fallback].filter(Boolean);
 for(const origin of [...points])for(const radius of [.42,.8,1.2])for(let j=0;j<8;j++)points.push({x:origin.x+radius*Math.cos(j*Math.PI/4),y:origin.y+radius*Math.sin(j*Math.PI/4)});
 return points.find(q=>api.land(s,n,q,other))??preferred;
}
export function finishWingFlight(s,id,api,complete=false){
 const row=s.subclassWingFlights?.[id];if(!row)return false;
 delete s.subclassWingFlights[id];const g=api.actor(s,id),p=api.actor(s,row.passenger);
 if(g&&api.life(g)===row.life){
  if(!complete){Object.assign(g,safeLanding(s,g,row.safe,row.from,row.passenger,api));}
  delete g.subclassWingFlying;delete g.subclassWingLift;delete g.subclassWingFlyby;
 }
 if(p&&api.life(p)===row.passLife){
  if(!complete)Object.assign(p,safeLanding(s,p,row.passSafe,row.passFrom,null,api));
  delete p.subclassWingCarrier;delete p.subclassWingLift;delete p.subclassWingConsent;api.stop(s,p);
 }
 if(complete&&row.dive&&api.alive(g)){const target=api.actor(s,row.target);if(api.alive(target)&&api.life(target)===row.targetLife)api.dive(s,g,target);}
 return true;
}
export function stepWingFlights(s,api,dt){
 for(const row of Object.values(s.subclassWingFlights??{})){
  const g=api.actor(s,row.id),owner=api.actor(s,row.owner),p=api.actor(s,row.passenger);
  if(row.abort||!api.alive(g)||api.life(g)!==row.life||!api.alive(owner)||api.life(owner)!==row.ownerLife||!api.ready(s,g,true)||row.passenger&&(!api.alive(p)||api.life(p)!==row.passLife||!wingConsentValid(s,p,g,api)||!api.passReady(s,p,true))){finishWingFlight(s,row.id,api);continue;}
  const old=row.elapsed/row.duration;row.elapsed=Math.min(row.duration,row.elapsed+Math.max(0,dt));const t=row.elapsed/row.duration;
  if(!route(s,g,row,api,old,t)){finishWingFlight(s,row.id,api);continue;}
  const q=at(row.from,row.to,t);Object.assign(g,q);g.subclassWingLift=height(t);g.movedAt=s.time;g.golemWalking=true;
  if(p){Object.assign(p,at(row.passFrom,row.passTo,t));p.subclassWingLift=Math.max(0,height(t)-.55);api.stop(s,p);}
  if(api.land(s,g,g,row.passenger)&&(!p||api.land(s,p,p,g.id))){row.safe={...q};if(p)row.passSafe={x:p.x,y:p.y};}
  if(t>=1)finishWingFlight(s,row.id,api,api.land(s,g,g,row.passenger)&&(!p||api.land(s,p,p,g.id)));
 }
}
