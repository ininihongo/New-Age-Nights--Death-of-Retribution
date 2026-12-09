// Display-only visibility. Receives only records already allowed by the
// observer's ray / host. Losing a target fades its *last visible* pose, never
// tracking its concealed position or retaining it as an interaction target.
const sightEase=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const sampleAlpha=(q,t)=>q.startAlpha+(q.endAlpha-q.startAlpha)*sightEase((t-q.since)/q.duration);
export const sightLabel=status=>status==='seen'?'Seen':status==='noticed'?'Someone is suspicious':'Unseen';
export function createSightFades({appear=.42,leave=.60,limit=480}={}){
 const saved=new Map();
 let scope=null,last=null;
 return (identity,time,visible,{instant=false}={})=>{
  if(scope!==identity||last!==null&&time<last-.01){saved.clear();scope=identity;}
  last=time;
  if(instant){saved.clear();return visible.map(o=>({o,alpha:1,seen:true}));}
  const now=new Map();
  for(const item of visible){
   if(typeof item.id!=='string'||now.has(item.id)||!Number.isFinite(item.x+item.y))continue;
   // Some local simulation records mutate in place. Freeze the visible
   // presentation pose, even though this is only a client display cache.
   const o={...item,...(item.pack?{pack:{...item.pack}}:{})};
   now.set(o.id,o);
   let q=saved.get(o.id);
   if(!q){q={startAlpha:0,endAlpha:1,since:time,duration:appear,o};}
   else if(q.endAlpha===0){q={startAlpha:sampleAlpha(q,time),endAlpha:1,since:time,duration:appear,o};}
   else q.o=o;
   // LRU bounds long camera pans and never retain data implicitly.
   saved.delete(o.id);saved.set(o.id,q);
  }
  const out=[];
  for(let [id,q] of saved){
   const seen=now.has(id);
   if(!seen&&q.endAlpha!==0){
    q={startAlpha:sampleAlpha(q,time),endAlpha:0,since:time,duration:leave,o:q.o};
    saved.set(id,q);
   }
   const alpha=sampleAlpha(q,time);
   if(!seen&&alpha<=.001){saved.delete(id);continue;}
   if(alpha>.001)out.push({o:q.o,alpha,seen});
  }
  while(saved.size>limit)saved.delete(saved.keys().next().value);
  return out;
 };
}
export const sightViewKey=(s,p)=>[s.seed,s.realmId??'',p.role,p.id].join('/');
// Reuse one frequently refreshed player reading across both the HUD and
// renderer. Hosted readings are already cheap seat-specific projections.
const sightReadings=new WeakMap();
export function sampleSightStatus(surface,s,p,wallTime,read){
 if(s.sneakServerView)return read(s,p);
 const key=sightViewKey(s,p),have=sightReadings.get(surface);
 if(have?.realm===s&&have.key===key&&wallTime>=have.at&&wallTime-have.at<.14)return have.status;
 const status=read(s,p);
 sightReadings.set(surface,{realm:s,key,at:wallTime,status});return status;
}
export function drawSightEye(ctx,x,y,status,size=16){
 const h=size*.29,w=size*.5,seen=status==='seen',noticed=status==='noticed';
 const ink=seen?'#ff9d8c':noticed?'#f5cf72':'#b5c5d6';
 ctx.save();
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();ctx.ellipse(x,y,size*.65,size*.49,0,0,Math.PI*2);
 ctx.fillStyle='#19232de0';ctx.fill();
 ctx.beginPath();ctx.moveTo(x-w,y);
 ctx.quadraticCurveTo(x,y-h*1.65,x+w,y);
 ctx.quadraticCurveTo(x,y+h*1.65,x-w,y);
 ctx.strokeStyle=ink;ctx.lineWidth=1.35;ctx.stroke();
 ctx.beginPath();ctx.arc(x,y,seen||noticed?Math.max(1.4,size*.125):1.25,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill();
 if(!seen&&!noticed){
  ctx.beginPath();ctx.moveTo(x-w*.72,y+h);ctx.lineTo(x+w*.72,y-h);ctx.strokeStyle='#18212c';ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.stroke();
 }
 ctx.restore();
}
