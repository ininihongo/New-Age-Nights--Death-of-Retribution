/* Tile ownership and road links remain authoritative. This recovers the
   continuous centerline of a rasterized road without joining unrelated streets. */
const TOLERANCE=.505, LIMIT=768;
const key=(x,y)=>x+','+y;
const point=(x,y)=>({x:x+.5,y:y+.5});
const same=(a,b)=>a.x===b.x&&a.y===b.y;
const cmp=(a,b)=>a.x-b.x||a.y-b.y;
function slide(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
 if(!den)return a;
 const u=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/den));
 return {x:a.x+dx*u,y:a.y+dy*u};
}
export function alignRoadRun(points,tolerance=TOLERANCE){
 if(points.length<3)return points.slice();
 const out=points.slice(),squared=tolerance*tolerance,stack=[[0,points.length-1]];
 while(stack.length){
  const [first,last]=stack.pop();
  if(last-first<2)continue;
  const a=points[first],b=points[last];
  let worst=squared,cut=-1;
  for(let i=first+1;i<last;i++){
   const p=points[i],q=slide(p,a,b),d=(p.x-q.x)**2+(p.y-q.y)**2;
   if(d>worst){worst=d;cut=i;}
  }
  if(cut>=0){stack.push([first,cut],[cut,last]);continue;}
  for(let i=first+1;i<last;i++)out[i]=slide(points[i],a,b);
 }
 return out;
}
export function createRoadAlignment({version,neighbours,fixed=()=>false}){
 const byRealm=new WeakMap();
 function memo(s){
  const signature=version(s);
  let m=byRealm.get(s);
  if(!m||m.signature!==signature){m={signature,centers:new Map(),adjacent:new Map()};byRealm.set(s,m);}
  if(m.centers.size>18000||m.adjacent.size>24000){m.centers.clear();m.adjacent.clear();}
  return m;
 }
 function adjacent(s,m,at){
  const k=key(at.x,at.y);
  if(!m.adjacent.has(k))m.adjacent.set(k,neighbours(s,at.x,at.y));
  return m.adjacent.get(k);
 }
 function trace(s,m,origin,first,partition){
  const run=[];let prior=origin,now=first;const seen=new Set();
  for(let n=0;n<LIMIT;n++){
   if(same(now,origin))return {run,loop:true};
   const id=key(now.x,now.y);
   if(seen.has(id))return {run,long:true};
   seen.add(id);run.push(now);
   if(fixed(s,now.x,now.y))return {run};
   if(partition&&(Math.floor(now.x/128)!==Math.floor(origin.x/128)||Math.floor(now.y/128)!==Math.floor(origin.y/128)))
    return {run};
   const opts=adjacent(s,m,now);
   if(opts.length!==2)return {run};
   const next=opts.find(p=>!same(p,prior));if(!next)return {run};
   prior=now;now=next;
  }
  return {run,long:true};
 }
 function center(s,m,x,y){
  const id=key(x,y),original=point(x,y);
  if(m.centers.has(id))return m.centers.get(id);
  const tile={x,y},opts=adjacent(s,m,tile);
  if(opts.length!==2||fixed(s,x,y)){m.centers.set(id,original);return original;}
  // An exceptionally long road is split at reproducible 128-tile seams.
  // Keep both sides of the seam centered, so the two regions cannot disagree.
  const seam=p=>Math.floor(p.x/128)!==Math.floor(x/128)||Math.floor(p.y/128)!==Math.floor(y/128);
  let a=trace(s,m,tile,opts[0],false),b=a.loop?a:trace(s,m,tile,opts[1],false);
  const bounded=a.long||b.long;
  if(bounded){
   if(opts.some(seam)){m.centers.set(id,original);return original;}
   a=trace(s,m,tile,opts[0],true);b=a.loop?a:trace(s,m,tile,opts[1],true);
  }
  if(a.long||b.long){m.centers.set(id,original);return original;}
  let run,positions;
  if(a.loop){
   const all=[tile,...a.run],first=all.reduce((i,p,j)=>cmp(p,all[i])<0?j:i,0);
   run=[...all.slice(first),...all.slice(0,first)];
   if(cmp(run[1],run.at(-1))>0)run=[run[0],...run.slice(1).reverse()];
   const middle=Math.floor(run.length/2),raw=run.map(p=>point(p.x,p.y));
   positions=[...alignRoadRun(raw.slice(0,middle+1)).slice(0,-1),...alignRoadRun([...raw.slice(middle),raw[0]]).slice(0,-1)];
  }else{
   run=[...a.run.reverse(),tile,...b.run];
   if(cmp(run[0],run.at(-1))>0)run.reverse();
   positions=alignRoadRun(run.map(p=>point(p.x,p.y)));
  }
  for(let i=0;i<run.length;i++){
   // Partition endpoints may also be queried from the other side.
   const p=run[i],k=key(p.x,p.y);
   if(!m.centers.has(k))m.centers.set(k,positions[i]);
  }
  return m.centers.get(id)??original;
 }
 return {at(s,x,y){
  const m=memo(s),a=center(s,m,x,y);
  const edges=adjacent(s,m,{x,y}).map(p=>{
   const b=center(s,m,p.x,p.y);
   return {dx:p.x-x,dy:p.y-y,x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
  });
  return {...a,edges};
 }};
}

// Clip the actual line to the work grid, without ever snapping its endpoints.
// Local coordinates survive atlas translations and tile displacement.
export function clipRoad(a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(!Number.isFinite(dx+dy)||Math.hypot(dx,dy)<.075||Math.hypot(dx,dy)>201)return [];
 const cuts=[0,1],axis=(p,d)=>{
  if(!d)return;
  for(let i=Math.floor(Math.min(p,p+d))+1;i<Math.max(p,p+d);i++){
   const t=(i-p)/d;if(t>1e-9&&t<1-1e-9)cuts.push(t);
  }
 };
 axis(a.x,dx);axis(a.y,dy);cuts.sort((u,v)=>u-v);
 const result=[],local=(n,base)=>Math.max(0,Math.min(1,n-base));
 for(let i=1;i<cuts.length;i++){
  const t=cuts[i-1],u=cuts[i];
  if(u-t<=1e-9)continue;
  const m=(t+u)*.5,x=Math.floor(a.x+dx*m),y=Math.floor(a.y+dy*m);
  result.push({x,y,line:[local(a.x+dx*t,x),local(a.y+dy*t,y),local(a.x+dx*u,x),local(a.y+dy*u,y)]});
 }
 return result;
}
export function roadLinePoints({x,y,line:[ax,ay,bx,by]}){
 return [{x:x+ax,y:y+ay},{x:x+bx,y:y+by}];
}
export function sameRoadLine(a,b){
 const near=(i,j)=>Math.abs(a[i]-b[j])<1e-7;
 return a.every((_,i)=>near(i,i))||[2,3,0,1].every((j,i)=>near(i,j));
}
export function segmentGap(p,a,b){const q=slide(p,a,b);return Math.hypot(q.x-p.x,q.y-p.y);}

// Road survey keeps the original dry approach and exit. Water cells from
// the wandering route are replaced with a single exactly clipped chord.
export function straightWaterCrossings(path,isWet){
 const out=[],append=t=>{
  const last=out.at(-1);
  if(last&&last.x===t.x&&last.y===t.y){
   if(t.bridges)(last.bridges??=[]).push(...t.bridges);
  }else out.push({...t});
 };
 for(let i=0;i<path.length;i++){
  const a=path[i];append(a);
  if(isWet(a)||!path[i+1]||!isWet(path[i+1]))continue;
  let j=i+1;while(j<path.length&&isWet(path[j]))j++;
  if(j>=path.length)continue;
  const b=path[j],from=point(a.x,a.y),to=point(b.x,b.y),chord=clipRoad(from,to);
  if(!chord.length)continue;
  for(let k=0;k<chord.length;k++){
   const t=chord[k];
   append({x:t.x,y:t.y,bridges:[{line:t.line,
    // Store the banks relative to this tile: annex translation is free.
    banks:[from.x-t.x,from.y-t.y,to.x-t.x,to.y-t.y],
    deck:k>0&&k<chord.length-1}]});
  }
  i=j-1;
 }
 return out;
}
