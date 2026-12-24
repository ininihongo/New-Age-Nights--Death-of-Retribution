// Furnace Charge is a bounded, authoritative ground route. No instantaneous
// destination correction, fabricated structure hit, or arbitrary fire circle.
// The host uses exactly the same step size as the solo simulation.
const STEP=.12, DURATION=1.25;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function prepareFurnaceCharge(s,p,ops,v,api){
 if(!api.allowed(s,p)||s.subclassFurnaceCharges?.[p.id])return null;
 const earth=ops.some(o=>o.mode==='breach'),air=ops.some(o=>o.mode==='speed'),fire=ops.some(o=>o.mode==='trail'),water=ops.some(o=>o.mode==='shield');
 const len=Math.hypot(v.x,v.y);if(!len)return null;
 const dir={x:v.x/len,y:v.y/len},range=air?5:2;
 let prior={x:p.x,y:p.y},contact=null,open=0;
 for(let d=STEP;d<=range+STEP;d+=STEP){
  const n=Math.min(range,d),at={x:p.x+dir.x*n,y:p.y+dir.y*n};
  contact=api.probe(s,p,prior,at,dir);
  if(contact)break;open=n;prior=at;if(n===range)break;
 }
 // Earth/Water by themselves need an actual reached hostile structure.
 // With other legal charge modes the ram remains conditional on contact.
 if((earth||water)&&!air&&!fire&&contact?.kind!=='structure')return null;
 if(open<.06&&contact?.kind!=='structure'&&!(fire&&contact?.kind==='actor'&&contact.hostile))return null;
 const source=fire?api.fireSource(s,p):null;if(fire&&!source)return null;
 return {earth,air,fire,water,source,range,dir};
}
export function startFurnaceCharge(s,p,r,api){
 if(!r||!api.allowed(s,p)||s.subclassFurnaceCharges?.[p.id])return false;
 if(r.fire&&!api.payFire(s,p,r.source))return false;
 if(!api.payStamina(s,p))return false;
 const until=s.time+DURATION*api.rate+.08;
 (s.subclassFurnaceCharges??={})[p.id]={...r,source:null,life:api.life(p),from:{x:p.x,y:p.y},last:{x:p.x,y:p.y},moved:0,trailAt:0,until};
 p.furnaceChargeUntil=until;api.begin(s,p,r.dir);return true;
}
export function stopFurnaceCharge(s,p,api){
 if(!s.subclassFurnaceCharges?.[p?.id])return false;
 delete s.subclassFurnaceCharges[p.id];delete p.furnaceChargeUntil;api.finish(s,p);
 if(!Object.keys(s.subclassFurnaceCharges).length)delete s.subclassFurnaceCharges;return true;
}
export function stepFurnaceCharges(s,dt,api){
 const rows=s.subclassFurnaceCharges;if(!rows)return;
 for(const [id,r]of Object.entries(rows)){
  const p=api.actor(s,id),stop=()=>{if(p){delete p.furnaceChargeUntil;api.finish(s,p);}delete rows[id];};
  if(!p||r.life!==api.life(p)||!api.allowed(s,p,true)||gap(p,r.last)>.11||r.until<s.time){stop();continue;}
  let run=Math.min(r.range-r.moved,dt*r.range/DURATION);
  while(run>1e-7){
   const step=Math.min(STEP,run),from={x:p.x,y:p.y},at={x:p.x+r.dir.x*step,y:p.y+r.dir.y*step};
   const contact=api.probe(s,p,from,at,r.dir);
   if(contact){
    if(contact.kind==='structure'&&(r.earth||r.water))api.breach(s,p,contact,r);
    if(contact.kind==='actor'&&r.fire&&contact.hostile)api.trample(s,p,contact,r);
    stop();break;
   }
   api.move(s,p,from,at,r.dir);
   r.moved+=step;run-=step;r.last={x:p.x,y:p.y};
   // Each ignition is a native, finite ground fire at a travelled footfall.
   if(r.fire&&r.moved-r.trailAt>=.55){r.trailAt=r.moved;api.trail(s,p,from,r);}
   if(!rows[id]||!api.allowed(s,p,true)){stop();break;}
  }
  if(rows[id]&&r.moved>=r.range-1e-6)stop();
 }
 if(!Object.keys(rows).length)delete s.subclassFurnaceCharges;
}
