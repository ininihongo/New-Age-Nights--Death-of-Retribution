import {architectureBounds,architectureOutline,architectureStyle,architectureTent,campTentProfile} from './architecture.mjs';
import {roadLinePoints} from './road-alignment.mjs';
import {FORT_DECK,FORT_WIDTH} from './fortifications.mjs';

const clamp=n=>Math.max(0,Math.min(1,n)),lerp=(a,b,t)=>a+(b-a)*t;
const wood='#bb8f5d',dark='#75533b',stake='#e1ba80',stone='#979081',mortar='#74695c',earth='#846b4d';
export function constructionQuarters(work,labor){
 const ratio=Number.isFinite(work)&&Number.isFinite(labor)&&labor>0?clamp(work/labor):0;
 return {ratio,frame:clamp(4*ratio),wall:clamp(4*ratio-1),roof:clamp(4*ratio-2),finish:clamp(4*ratio-3)};
}
export function constructionVisual(job,now){
 let work=job.work,limit=job.labor;
 if(job.tiles){
  limit=Number.isFinite(limit)&&limit>0?limit:job.kind==='stone'?4:2.5;
  // Old road saves keep a work-pose deadline instead of accumulated labor.
  if(!(work>0)&&job.phase?.startsWith('laying ')&&Number.isFinite(job.due)&&Number.isFinite(now))
   work=clamp(1-(job.due-now)/limit)*limit;
 }
 // Grade only at quarter milestones; static site geometry is reused between them.
 return Math.ceil(constructionQuarters(work,limit).ratio*4)/4;
}
export function siteArtStamp(job,phase,existing){
 return [job.id,phase,job.type,job.x,job.y,job.radius,job.angle,job.facing,job.roomDesign,job.roomVariant,job.roomLayout,
  job.campTent?.kind,job.campTent?.race,job.campTent?.variant,job.campTent?.legacy,existing?.hp>0,existing?.angle,existing?.facing].join('/');
}
export function linearArtStamp(job,tile,phase){
 return [job.id,phase,job.i,job.project,job.kind,job.wide,job.fort?.id,tile.x,tile.y,tile.line?.join(','),tile.a?.x,tile.a?.y,tile.b?.x,tile.b?.y].join('/');
}
function brush(mesh,x,y,ground,angle){
 const c=Math.cos(angle),s=Math.sin(angle),at=([u,v,h])=>[x+u*c-v*s,y+u*s+v*c,ground+h];
 const box=(u,v,z,w,d,h,color,yaw=0)=>{if(h>0)mesh.box(...at([u,v,z]),w,d,h,color,angle+yaw);};
 const face=(points,color)=>{
  for(let i=2;i<points.length;i++)mesh.tri(at(points[0]),at(points[i-1]),at(points[i]),color);
 };
 const rail=([a,b],[u,v],z,wide,h,color)=>{
  const length=Math.hypot(u-a,v-b);if(length>.01)box((a+u)*.5,(b+v)*.5,z,length,wide,h,color,Math.atan2(v-b,u-a));
 };
 return {box,face,rail};
}
function clipRoof(points,max){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],ai=a[0]<=max,bi=b[0]<=max;
  if(ai)out.push(a);
  if(ai!==bi){const q=(max-a[0])/(b[0]-a[0]);out.push([max,lerp(a[1],b[1],q),lerp(a[2],b[2],q)]);}
 }
 return out;
}
const hips=new Set(['pavilion','kiln','mill','buttress','turf','lowhip','halfhip']);
export function addConstructionArt(mesh,job,ground,fraction,existing=null){
 if(![job.x,job.y,ground].every(Number.isFinite))return;
 const {frame,wall,roof,finish}=constructionQuarters(fraction,1);
 const angle=Number.isFinite(job.angle)?job.angle:Number.isFinite(existing?.angle)?existing.angle:(job.facing??existing?.facing??0)*Math.PI/2;
 const {box,face,rail}=brush(mesh,job.x,job.y,ground,angle);
 if(job.type==='flag'){
  for(const u of [-1,1])box(u*.23,0,0,.065,.065,.16,stake);
  if(frame)box(0,0,.005,.11,.11,.79*frame,wood);
  if(wall)box(0,0,.77,.13,.13,.69*wall,dark);
  if(roof)face([[0,.008,1.42],[.55*roof,.030,1.34],[.52*roof,.04,1.03],[0,.008,1]],'#b37d55');
  if(finish)box(0,0,1.42,.16,.16,.09*finish,stake);
  return;
 }
 if(job.type==='well'){
  const r=job.roomDesign===1?.85:.57,n=10;
  const rim=(i,q,h)=>[Math.cos(i*2*Math.PI/n)*r*q,Math.sin(i*2*Math.PI/n)*r*q,h];
  for(let i=0;i<n;i++){
   const h=.045+.1*frame+.27*wall;
   face([rim(i,1,.012),rim(i+1,1,.012),rim(i+1,1,h),rim(i,1,h)],i%2?stone:mortar);
   face([rim(i,1,h),rim(i+1,1,h),rim(i+1,.68,h),rim(i,.68,h)],stone);
  }
  if(roof)for(const s of [-1,1])box(s*r*.80,0,.15,.10,.10,.91*roof,wood);
  if(roof>=.99)box(0,0,1.05,1.87*r,.10,.09,dark);
  if(finish){box(0,0,1.05-finish*.55,.031,.033,finish*.56,stake);box(0,0,.94-finish*.56,.16,.15,.15,dark);}
  return;
 }
 const tint=architectureStyle(job),tent=architectureTent(job),{w,h:d,gap}=architectureBounds(job);
 const upgrading=existing?.hp>0,p=architectureOutline(job,upgrading?.19:0),n=p.length;
 const peak=campTentProfile(job)?.height??(job.type==='warCommand'?1.53:1.21),top=1.91;
 const base=.045+.065*frame;
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n];
  rail(a,b,.008,.066,base,frame?mortar:stake);
  box(...a,0,.075,.075,.23,stake);
  if(upgrading){
   // Keep the existing structure usable and visible; stage only its scaffolds.
   const h=.23+frame*.85+wall*.73+roof*.58;
   box(...a,0,.11,.11,h,wood);
   if(wall)rail(a,b,wall*1.12,.22,.075,wood);
   if(roof)rail(a,b,h-.075,.29,.075,stake);
   if(finish)rail(a,b,.34,.075,.048,dark);
   continue;
  }
  if(frame){
   face([[0,0,base],[...a,base],[...b,base]],tent?earth:'#937354');
   box(...a,base,.096,.096,frame*(tent?.37:top)-base,wood);
   if(frame>.65&&!tent)rail(a,b,.66+1.18*frame,.082,.075,wood);
  }
  if(wall){
   const h=wall*(tent?.32:top-.11);
   if(i===0&&!tent){
    const g=Math.min(gap,Math.abs(a[1])*.80);
    rail(a,[a[0],-g],base,.12,h,tint.wall);
    rail([b[0],g],b,base,.12,h,tint.wall);
    if(wall>.72)rail([a[0],-g],[b[0],g],base+h*.92,.135,.085,dark);
   }else if(i!==0||!tent)rail(a,b,base,.12,h,tint.wall);
  }
 }
 if(upgrading)return;
 if(tent&&frame)for(const sign of [-1,1])box(sign*w*.86,0,0,.07,.07,peak*frame,wood);
 if(roof){
  const z=tent?.15:top+.05,u=w+.06,v=d+.06,raw=tent?peak:z+.62,bound=lerp(-u,u,roof);
  const panel=(points,ink=tint.tiles)=>face(clipRoof(points,bound),ink);
  const layer=(lo,hi)=>panel([[-u,-v,lo],[u,-v,lo],[u,v,hi],[-u,v,hi]]);
  if(!tent&&tint.roof==='crenel'){
   layer(z,z);for(const [x,y] of p)if(x<=bound)box(x,y,z,.22,.22,.26,stone);
  }else if(!tent&&['lean','shed'].includes(tint.roof))layer(z+.52,z);
  else if(hips.has(tint.roof)||tent&&tint.landmark==='bell'){
   for(let i=0;i<n;i++)panel([[...p[i],z],[...p[(i+1)%n],z],[0,0,raw]]);
  }else{
   const ridge=tent&&tint.landmark==='wedge'?raw*.55:raw;
   panel([[-u,0,ridge],[-u,-v,z],[u,-v,z],[u,0,raw]]);
   panel([[-u,v,z],[-u,0,ridge],[u,0,raw],[u,v,z]]);
   if(!tent)for(const sign of [-1,1])panel([[sign*u,-v,z],[sign*u,0,raw],[sign*u,v,z]],tint.wall);
  }
 }
 if(finish){
  box(-w*.59,d*.72,.02,.29,.20,.16,wood);
  box(-w*.59,d*.72,.18,.31,.22,.034,dark);
  if(!tent)for(const sign of [-1,1])box(w+.04,sign*Math.min(.47,d*.73),.03,.12,.095,finish*1.22,stake);
 }
}
export function linearConstructionEndpoints(job,tile){
 if(job.project==='wall')return [tile.a,tile.b];
 if(Array.isArray(tile.line)&&tile.line.length===4)return roadLinePoints(tile);
 return [{x:tile.x+.06,y:tile.y+.5},{x:tile.x+.94,y:tile.y+.5}];
}
export function addLinearConstructionArt(mesh,job,tile,ground,fraction){
 if(!tile||!Number.isFinite(ground))return;
 const wall=job.project==='wall',[a,b]=linearConstructionEndpoints(job,tile);
 if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return;
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 if(length<=.015)return;
 const {box}=brush(mesh,(a.x+b.x)*.5,(a.y+b.y)*.5,ground,Math.atan2(dy,dx));
 const q=constructionQuarters(fraction,1),rock=job.kind==='stone',l=length*.5;
 const w=wall?(job.wide||job.fort?FORT_WIDTH:rock?.36:.27):.69;
 for(const end of [-1,1])box(end*l,0,0,.06,.06,.20,stake);
 if(wall){
  const high=.08+(job.wide||job.fort?FORT_DECK:1)*q.wall;
  if(q.frame)box(0,0,.008,length,w,.09*q.frame,rock?mortar:dark);
  if(q.wall){
   const n=Math.min(14,Math.max(2,Math.round(length/.30)));
   for(let i=0;i<n;i++)box(-l+length*(i+.5)/n,0,.039,Math.max(.055,length/n-.024),w*.85,high,i%2?rock?stone:wood:rock?mortar:dark);
  }
  if(q.roof)box(-l+l*q.roof,0,high+.03,length*q.roof,w,.075,rock?stone:stake);
  if(q.finish)for(const end of [-1,1])box(end*l,0,high,.14,w,.16*q.finish,wood);
 }else{
  const coat=(coverage,wide,base,rise,ink)=>{if(coverage>0)box(-l+l*coverage,0,base,length*coverage,wide,rise,ink);};
  coat(q.frame,w*.95,.023,.038,earth);
  coat(q.wall,w*.9,.061,.048,rock?mortar:dark);
  coat(q.roof,w,.109,.025,rock?stone:job.kind==='wood'?wood:earth);
  if(q.finish)for(const side of [-1,1])box(0,side*w*.48,.11,length,.048,.025,stake);
 }
}
