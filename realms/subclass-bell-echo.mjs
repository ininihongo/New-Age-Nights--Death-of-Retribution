// Bounded physical acoustic jobs. Only actual swept ray/wall and radial
// contacts can create receipts; no target enumeration at release.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const STEP=.12;
const lifeKey=(api,n)=>api.life(n);
export function startBellWave(s,p,mode,ops,v,api){
 const len=Math.hypot(v.x,v.y)||1,dir={x:v.x/len,y:v.y/len};
 const id='bellwave:'+ (++s.serial),radius=mode==='cat'?6:3;
 const rows=(s.subclassBellWaves??=[]).filter(r=>r.until>s.time).slice(-23);
 rows.push({id,owner:p.id,life:api.life(p),mode,x:p.x,y:p.y,origin:{x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0},dir,
  radius,run:0,until:s.time+1.8*api.rate,seen:{},bounce:0,double:ops.some(o=>o.op==='echoWave'&&o.mode==='double'),statuses:ops.filter(o=>o.op==='status').map(o=>({id:o.id,duration:o.duration,magnitude:o.magnitude})),intrinsic:mode==='cat'&&!ops.some(o=>o.op==='status')});
 s.subclassBellWaves=rows;return true;
}
export function stepBellWaves(s,dt,api){
 const rows=s.subclassBellWaves;if(!rows?.length)return;
 const live=[];
 for(const r of rows){
  const p=api.actor(s,r.owner);if(!p||!api.alive(p)||api.life(p)!==r.life||r.until<=s.time)continue;
  if(r.mode!=='echo'){
   const before=r.run;r.run=Math.min(r.radius,r.run+dt*r.radius/.65);
   for(const n of api.near(s,r.origin.x,r.origin.y,r.run+.3)){
    if(!api.valid(s,p,n,r.origin)||r.seen[lifeKey(api,n)])continue;
    const d=r.mode==='cat'?api.sphereDistance(s,r.origin,n):gap(r.origin,n);
    if(d>r.run+.09||d<before-.3||r.mode==='seismic'&&!api.grounded(s,n)||api.cover(s,r.origin,n))continue;
    r.seen[lifeKey(api,n)]=1;api.radialHit(s,p,n,r);
   }
   api.radialCue(s,p,r);
   if(r.run<r.radius-.01)live.push(r);continue;
  }
  let run=Math.min(9-r.run,dt*7.5),ended=false;
  while(run>1e-6&&!ended){
   const d=Math.min(STEP,run),a={...r.origin,x:r.x,y:r.y},b={...a,x:r.x+r.dir.x*d,y:r.y+r.dir.y*d};
   const hit=api.wall(s,a,b,r.dir);
   if(hit){
    if(!r.bounce&&hit.normal){
     const dot=r.dir.x*hit.normal.x+r.dir.y*hit.normal.y;
     r.dir={x:r.dir.x-2*dot*hit.normal.x,y:r.dir.y-2*dot*hit.normal.y};r.bounce=1;
     r.x-=hit.incoming.x*.08;r.y-=hit.incoming.y*.08;api.bounceCue(s,p,r);r.run+=d;run-=d;continue;
    }
    ended=true;break;
   }
   for(const n of api.near(s,(a.x+b.x)*.5,(a.y+b.y)*.5,.7)){
    if(!api.valid(s,p,n,a)&&n!==p||!api.sameSpace(s,a,n)||!api.contact(s,a,b,n)||api.cover(s,a,n))continue;
    const key=lifeKey(api,n),prior=r.seen[key];
    if(n===p&&!r.bounce)continue;
    if(prior!=null&&(!r.double||!r.bounce||prior!==0||!api.corner(s,n)))continue;
    r.seen[key]=r.bounce;api.echoHit(s,p,n,r);
   }
   r.x=b.x;r.y=b.y;r.run+=d;run-=d;api.waveCue(s,p,a,b,r);
  }
  if(!ended&&r.run<9-.01)live.push(r);
 }
 s.subclassBellWaves=live;
}
export function bellRingContact(s,from,to,source,api){
 const dx=to.x-from.x,dy=to.y-from.y,a=dx*dx+dy*dy;if(a<1e-9)return null;
 let best=null;
 for(const r of s.subclassEchoRings??[]){
  const owner=api.actor(s,r.owner),n=api.actor(s,source);
  if(r.until<=s.time||!api.alive(owner)||api.life(owner)!==r.life||!api.alive(n)||!api.hostile(s,owner,n)||!api.sameSpace(s,from,r)||r.held>=16)continue;
  const ox=from.x-r.x,oy=from.y-r.y,b=2*(ox*dx+oy*dy),c=ox*ox+oy*oy-r.radius*r.radius,disc=b*b-4*a*c;
  if(disc<0)continue;
  const roots=[(-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a)].filter(t=>t>=0&&t<=1);
  const t=roots[0];if(t==null||best&&best.t<=t)continue;
  const at={...from,x:from.x+dx*t,y:from.y+dy*t};if(api.cover(s,from,at))continue;
  best={...at,t,ring:r};
 }
 if(best)best.ring.held++;return best;
}
