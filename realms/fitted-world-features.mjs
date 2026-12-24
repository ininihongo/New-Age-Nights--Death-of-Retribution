import {architectureBounds,architectureTentHeight} from './architecture.mjs';
import {addFittedTent} from './fitted-buildings.mjs';
import {fortWallBasis} from './fortifications.mjs';
import {jailLayout} from './jail.mjs';

const oak='#806047',dark='#574132',light='#b48a60',iron='#42494a',stone='#8b8575';
const mix=(a,b,t)=>a+(b-a)*t;
export const worldFeatureStage=(work,labor)=>labor>0&&Number.isFinite(work)?Math.max(0,Math.min(3,Math.ceil(4*work/labor)))*25:0;

function brush(mesh,o,ground){
 const yaw=o.angle??0,c=Math.cos(yaw),s=Math.sin(yaw);
 const xy=(u,v)=>[o.x+c*u-s*v,o.y+s*u+c*v];
 const floor=(u,v)=>ground(...xy(u,v));
 const at=(u,v,z)=>[...xy(u,v),z];
 return {at,floor,box:(u,v,z,w,d,h,ink,angle=0)=>mesh.box(...at(u,v,z),w,d,h,ink,yaw+angle)};
}
function beam(mesh,a,b,width,ink){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(len<.003)return;
 const n=[-(b[1]-a[1])*width/(len*2),(b[0]-a[0])*width/(len*2)];
 const near=(p,side,z)=>[p[0]+n[0]*side,p[1]+n[1]*side,p[2]+z];
 const lo=near(a,-1,0),hi=near(a,1,0),end=near(b,-1,0),far=near(b,1,0);
 const u=near(a,-1,width),v=near(a,1,width),w=near(b,-1,width),x=near(b,1,width);
 mesh.quad(u,w,x,v,ink);
 mesh.quad(lo,end,w,u,ink);mesh.quad(hi,v,x,far,ink);
 mesh.quad(lo,u,v,hi,ink);mesh.quad(end,far,x,w,ink);
}
export function addFittedStall(mesh,o,ground,stage=100){
 const {at,box,floor}=brush(mesh,o,ground);
 const feet=[[-.41,-.44],[-.41,.44],[.32,-.44],[.32,.44]];
 const base=Math.max(...feet.map(p=>floor(...p)));
 const cloth=o.role!=null?['#b88f60','#e2c798']:['#6f8d78','#c6bd92'];
 for(const [u,v] of feet){
  const bottom=floor(u,v)-.035;
  box(u,v,bottom,.065,.065,stage<50?.20:base-bottom+(stage===50?.86:u<0?1.14:1.02),oak);
 }
 if(stage<50){
  box(-.06,0,base,.36,.31,.094,light);return;
 }
 box(.105,0,base+.55,.40,.98,.065,oak);
 for(const v of [-.40,.40])box(.12,v,base+.19,.34,.07,.36,dark);
 if(stage===50)return;
 for(let i=0;i<7;i++){
  const v=mix(-.55,.55,i/7),w=mix(-.55,.55,(i+1)/7);
  if(stage===75&&i>3)break;
  mesh.quad(at(-.51,v,base+1.17),at(.46,v,base+1.02),at(.46,w,base+1.02),at(-.51,w,base+1.17),cloth[i%2]);
  mesh.quad(at(.46,v,base+1.02),at(.46,w,base+1.02),at(.46,w,base+.94),at(.46,v,base+.94),cloth[i%2]);
 }
 if(stage<100)return;
 for(const [i,v] of [-.33,-.11,.13,.34].entries()){
  box(.07,v,base+.615,.19,.18,.046,light);
  for(const u of [.02,.10])box(u,v,base+.66,.067,.065,i%2?.082:.058,['#a76045','#c39e56','#808451','#a4876b'][i],u*.5);
 }
}

export const fencedWorldFeature=w=>!!(w.civicPen||w.campPen||w.layer==='livestock-pen'||w.warCamp);
export function addFittedFence(mesh,o,ground,stage=100){
 const f=fortWallBasis(o);if(!f)return false;
 const {at,box,floor}=brush(mesh,{...f,angle:Math.atan2(f.uy,f.ux)},ground);
 const r=f.length*.5,gate=!!o.gate,palisade=!!o.warCamp&&!o.campPen&&!o.civicPen;
 const high=palisade?1.08:.68,post=palisade?.13:.10,count=Math.ceil(f.length/(palisade?.19:.77));
 const offsets=gate?[-r,r]:Array.from({length:count+1},(_,i)=>mix(-r,r,i/count));
 for(const [i,u] of offsets.entries()){
  const z=floor(u,0)-.036,h=stage<50?.18:high+(palisade?(i%3)*.043:0);
  box(u,0,z,post,post,h,i%2?oak:dark);
  if(stage>=50&&palisade){
   const a=post/2,tip=at(u,0,z+h+.11);
   const corners=[at(u-a,-a,z+h),at(u+a,-a,z+h),at(u+a,a,z+h),at(u-a,a,z+h)];
   for(let j=0;j<4;j++)mesh.tri(corners[j],corners[(j+1)%4],tip,j%2?oak:light);
  }
 }
 if(stage<75)return true;
 if(!gate){
  const courses=stage<100&&!palisade?[high*.32]:[high*.32,high*.73];
  for(let i=0;i<count;i++)for(const z of courses){
   const a=offsets[i],b=offsets[i+1],side=palisade?.053:0;
   beam(mesh,at(a,side,floor(a,side)+z),at(b,side,floor(b,side)+z),palisade?.055:.075,light);
  }
  return true;
 }
 const ends=o.gate.span==='double'?[-1,1]:[-1];
 const yaw=o.gate.open?(1-(o.gateClose??0))*Math.PI/2:0;
 const len=(2*r-post-.035)/ends.length,hingeZ=floor(0,0)+.06;
 if(len<=.02)return true;
 for(const sign of ends){
  const hinge=sign*(r-post*.5),angle=-sign*yaw;
  const leaf=(u,v,z)=>at(hinge-sign*Math.cos(yaw)*u-Math.sin(angle)*v,Math.sin(yaw)*u+Math.cos(angle)*v,hingeZ+z);
  for(const z of [.12,high*.72])beam(mesh,leaf(0,0,z),leaf(len,0,z),.065,oak);
  const slats=Math.max(2,Math.ceil(len/(palisade?.14:.27)));
  for(let i=0;i<slats;i++){
   if(stage<100&&i%2)continue;
   const [x,y,z]=leaf((i+.5)*len/slats,0,.04);
   mesh.box(x,y,z,len/slats*(palisade?.83:.27),.062,high*.82,i%2?light:oak,Math.atan2(f.uy,f.ux)+angle);
  }
  beam(mesh,leaf(.05,-.032,.15),leaf(len-.035,-.032,high*.73),.042,dark);
 }
 return true;
}

export function addPenTroughWork(mesh,o,ground,stage){
 const {box,floor}=brush(mesh,o,ground),z=floor(0,0);
 for(const u of [-.32,.32])box(u,0,z-.045,.12,.42,.19,dark);
 if(stage>=50)box(0,0,z+.13,.82,.36,.095,oak);
 if(stage>=75)for(const side of [-1,1])box(0,side*.18,z+.18,.85,.065,.15,light);
}

export function addCampWork(mesh,o,ground){
 if(o.kind!=='warSite')return false;
 const stage=worldFeatureStage(o.progress,o.labor);
 if(['warTent','warCommand'].includes(o.artKind)){
  const b={...o,type:o.artKind};
  const {w,h}=architectureBounds(b);
  const {at,floor}=brush(mesh,b,ground);
  const base=floor(0,0);
  addFittedTent(mesh,b,base,architectureTentHeight(b),stage||25);
  for(const v of [-h,h])beam(mesh,at(-w,v,floor(-w,v)-.02),at(w,v,floor(w,v)-.02),.045,dark);
  return true;
 }
 if((o.artKind==='wall'||o.artKind==='gate')&&o.a&&o.b)
  return addFittedFence(mesh,{...o,warCamp:true,gate:o.artKind==='gate'?{span:'single'}:null},ground,stage);
 if(o.artKind!=='campfire')return false;
 const {box,floor}=brush(mesh,o,ground);
 const n=stage<50?3:7;
 for(let i=0;i<n;i++){
  const a=i*Math.PI*2/7,u=.32*Math.cos(a),v=.32*Math.sin(a);
  box(u,v,floor(u,v)-.018,.15,.13,.115,stone,a);
 }
 if(stage>=75)for(const a of [-.7,.9])box(0,0,floor(0,0)+.045,.43,.09,.085,dark,a);
 return true;
}

export function addFittedGrave(mesh,o,ground){
 if(o.kind!=='grave')return false;
 const {at,floor,box}=brush(mesh,o,ground);
 const rim=[[-.105,-.173],[.107,-.173],[.141,-.12],[.141,.115],[.098,.175],[-.10,.175],[-.141,.115],[-.141,-.12]];
 const occupied=o.state==='occupied',collapsed=o.state==='collapsed',stage=o.stage??0;
 const edge=rim.map(([u,v])=>at(u,v,floor(u,v)+.024));
 const z=floor(0,0),center=at(0,0,z+(occupied?.092:collapsed?.03:.012));
 for(let i=0;i<rim.length;i++){
  const j=(i+1)%rim.length;
  if(o.state==='planned'&&i>=Math.max(2,Math.ceil(stage/12.5)))break;
  mesh.tri(center,edge[i],edge[j],(occupied||o.workMode==='fill')?(i%2?'#997050':'#a77e58'):i%2?'#48352b':'#5f4635');
 }
 if(occupied){
  const v=-.122,k=floor(0,v)+.036;
  box(0,v,k,.054,.047,.32,oak,.055);
  box(0,v,k+.204,.19,.053,.059,light,.055);
 }else if(o.workMode){
  const a=at(-.13,.12,floor(-.13,.12)+.008),b=at(.13,.12,floor(.13,.12)+.008);
  beam(mesh,a,b,.043,'#a47b50');
 }
 return true;
}

export function addFittedJailCells(mesh,b,base,stage=100){
 if(stage<50)return;
 const {box}=brush(mesh,{...b,angle:b.angle??(b.facing??0)*Math.PI/2},()=>base);
 for(const c of jailLayout(b)){
  const from=c.mid-c.half,to=c.mid+c.half;
  const frame=(a,z)=>{
   if(z-a<=.025)return;
   for(const v of [a+.022,z-.022])box(c.front,v,base+.018,.068,.046,1.19,dark);
   if(stage<75)return;
   for(const h of [.23,1.07])box(c.front,(a+z)/2,base+h,.051,z-a,.062,iron);
   const bars=Math.max(2,Math.ceil((z-a)/.14));
   for(let i=1;i<bars;i++)box(c.front,mix(a,z,i/bars),base+.03,.041,.041,1.11,iron);
  };
  if(c.hi===0)box((c.front+c.back)*.5,0,base+.011,c.front-c.back,.10,stage===50?.27:1.19,stone);
  frame(c.lo,from);frame(to,c.hi);
  if(stage<100)continue;
  const width=to-from-.05;
  const hinge=from+.023;
  const door=(u,z,w,d,h,ink)=>c.closed?
   box(c.front,hinge+u,base+z,w,d,h,ink):box(c.front+u,hinge,base+z,w,d,h,ink,-Math.PI/2);
  for(const z of [.23,1.07])door(width*.5,z,.056,width,.061,iron);
  for(let i=0;i<=4;i++)door(width*i/4,.041,.046,.04,1.10,iron);
  door(width*.82,.64,.079,.13,.12,c.closed?'#bc995b':dark);
 }
}
