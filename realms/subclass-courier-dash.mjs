// Actual bounded Courier dash; authority owns distance, phase eligibility,
// stamina, collision and completion. No input-supplied speed or hit target.
const STEP=.12,TIME=1.25;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function prepareCourierDash(s,p,ops,v,api){
 if(!api.allowed(s,p)||s.subclassCourierDashes?.[p.id])return null;
 const earth=ops.some(o=>o.mode==='evade'),air=ops.some(o=>o.mode==='phase'),fire=ops.some(o=>o.mode==='strike');
 if(fire&&!api.weapon(p))return null;
 const len=Math.hypot(v.x,v.y);if(!len)return null;
 const dir={x:v.x/len,y:v.y/len},range=air?7.5:2.5;
 let prior={x:p.x,y:p.y},open=0,safe=0;
 for(let d=STEP;d<=range+STEP;d+=STEP){
  const k=Math.min(d,range),at={x:p.x+dir.x*k,y:p.y+dir.y*k},contact=api.probe(s,p,prior,at,dir);
  if(contact&&!(air&&contact.kind==='actor'&&contact.hostile))break;
  if(!contact)safe=k;open=k;prior=at;if(k===range)break;
 }
 if(safe<.2)return null;
 return {earth,air,fire,dir,range:Math.min(open,safe),kit:fire?api.weapon(p):null};
}
export function startCourierDash(s,p,r,api){
 if(!r||!api.allowed(s,p)||!api.payStamina(s,p)||s.subclassCourierDashes?.[p.id])return false;
 const until=s.time+TIME*api.rate+.08;
 (s.subclassCourierDashes??={})[p.id]={...r,life:api.life(p),until,last:{x:p.x,y:p.y},moved:0,lastSafe:{x:p.x,y:p.y}};
 p.subclassBlitzUntil=until;api.begin(s,p,r.dir);return true;
}
export function stopCourierDash(s,p,api){
 const rows=s.subclassCourierDashes,r=rows?.[p?.id];if(!r)return false;
 delete rows[p.id];delete p.subclassBlitzUntil;delete p.subclassBlitzEvadeUntil;api.finish(s,p,r);
 if(!Object.keys(rows).length)delete s.subclassCourierDashes;return true;
}
export function stepCourierDashes(s,dt,api){
 const rows=s.subclassCourierDashes;if(!rows)return;
 for(const [id,r]of Object.entries(rows)){
  const p=api.actor(s,id);
  if(!p||r.life!==api.life(p)){delete rows[id];continue;}
  if(!api.allowed(s,p,true)||gap(p,r.last)>.11||r.until<s.time){stopCourierDash(s,p,api);continue;}
  let run=Math.min(r.range-r.moved,dt*(r.air?7.5:2.5)/TIME);
  while(run>1e-7){
   const step=Math.min(STEP,run),from={x:p.x,y:p.y},at={x:p.x+r.dir.x*step,y:p.y+r.dir.y*step};
   const contact=api.probe(s,p,from,at,r.dir);
   if(contact&&!(r.air&&contact.kind==='actor'&&contact.hostile)){stopCourierDash(s,p,api);break;}
   api.move(s,p,from,at,r);r.moved+=step;run-=step;r.last={x:p.x,y:p.y};
   if(!contact)r.lastSafe={x:p.x,y:p.y};
   if(!rows[id]||!api.allowed(s,p,true)){stopCourierDash(s,p,api);break;}
  }
  if(rows[id]&&r.moved>=r.range-1e-6)stopCourierDash(s,p,api);
 }
 if(!Object.keys(rows).length)delete s.subclassCourierDashes;
}
