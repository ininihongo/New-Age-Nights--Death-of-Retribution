// Continuous fields in world coordinates. Every generator version keeps
// its profile and cache separate so revisiting an old seed keeps its coast.
const STRATA_SEA=.38, STRATA_HEADWATER_REGION=156, STRATA_MAX_REACH=219, STRATA_RIVER_BIN=16;
const strSat=x=>Math.max(0,Math.min(1,x));
const strLerp=(a,b,t)=>a+(b-a)*t;
const strEase=x=>{const t=strSat(x);return t*t*(3-2*t);};
function strHash(seed,x,y,ch) {
 let h=(seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(ch,0xc2b2ae3d))>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
const strVectors=[[1,0],[0,1],[-1,0],[0,-1],[Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,-Math.SQRT1_2],[Math.SQRT1_2,-Math.SQRT1_2]];
const strFade=t=>t*t*t*(t*(t*6-15)+10);
const strFadeD=t=>30*t*t*(t-1)*(t-1);
const strWorlds=new Map();
function strWorld(seed,ox,oy,gen=7){
 const k=seed+'/'+ox+'/'+oy+'/'+gen;
 let m=strWorlds.get(k);
 if(!m){
  if(strWorlds.size>=24)strWorlds.delete(strWorlds.keys().next().value);
  m={seed,ox,oy,gen,phases:new Map(),heads:new Map(),bins:new Map(),heights:new Map()};
  strWorlds.set(k,m);
 }
 return m;
}
function strPhases(m,ch){
 let list=m.phases.get(ch);
 if(!list){
  list=Array.from({length:8},(_,i)=>{
   const salt=ch*31+i*199,
    dx=(strHash(m.seed,i,ch,929)-.5)*8192,
    dy=(strHash(m.seed,i,ch,971)-.5)*8192;
   return {salt,dx,dy};
  });
  m.phases.set(ch,list);
 }
 return list;
}
// Signed gradient noise and its analytic first derivative in lattice space.
// The derivative is taken before the detail octaves are added.
function strGradient(h){
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return strVectors[(h^(h>>>16))>>>29];
}
function strNoise(seed,x,y,salt,slope=null){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
 const base=seed^Math.imul(salt,0xc2b2ae3d);
 const x0=Math.imul(i,0x9e3779b1),x1=Math.imul(i+1,0x9e3779b1);
 const y0=base^Math.imul(j,0x85ebca77),y1=base^Math.imul(j+1,0x85ebca77);
 const a=strGradient(x0^y0),b=strGradient(x1^y0),c=strGradient(x0^y1),d=strGradient(x1^y1);
 const A=a[0]*u+a[1]*v,B=b[0]*(u-1)+b[1]*v,C=c[0]*u+c[1]*(v-1),D=d[0]*(u-1)+d[1]*(v-1);
 const f=strFade(u),g=strFade(v),p=strLerp(A,B,f),q=strLerp(C,D,f);
 if(slope){
  slope[0]=1.36*(strLerp(strLerp(a[0],b[0],f),strLerp(c[0],d[0],f),g)+strLerp(B-A,D-C,g)*strFadeD(u));
  slope[1]=1.36*(strLerp(strLerp(a[1],b[1],f),strLerp(c[1],d[1],f),g)+(q-p)*strFadeD(v));
 }
 return 1.36*strLerp(p,q,g);
}
function strField(m,x,y,span,ch,octaves=4,{ridge=false,slope=null,persistence=.5}={}){
 const phases=strPhases(m,ch);
 let sum=0,amp=1,total=0,f=1/span;
 // Rotate the lattice, including its derivatives, to avoid north/east bias.
 const u=.8944271909999159*x+.4472135954999579*y,v=.8944271909999159*y-.4472135954999579*x;
 const dv=slope?[0,0]:null;
 if(slope)slope[0]=slope[1]=0;
 for(let i=0;i<octaves;i++){
  const p=phases[i],n=strNoise(m.seed,u*f+p.dx,v*f+p.dy,p.salt,dv);
  sum+=amp*(ridge?(1-Math.min(1,Math.abs(n)))**2:n);
  if(slope){
   slope[0]+=amp*f*(.8944271909999159*dv[0]-.4472135954999579*dv[1]);
   slope[1]+=amp*f*(.4472135954999579*dv[0]+.8944271909999159*dv[1]);
  }
  total+=amp;amp*=persistence;f*=2;
 }
 if(slope){slope[0]/=total;slope[1]/=total;}
 return sum/total;
}
export function strataFractal(seed,x,y,span,ch,octaves=5,options){
 return strField(strWorld(seed,0,0),x,y,span,ch,Math.max(1,Math.min(8,octaves|0)),options);
}
function strClimateAt(m,x,y,h){
 const humidity=strSat(.51+.81*strField(m,x+m.ox*.24,y+m.oy*.24,1050,119,5)+.12*strField(m,x,y,116,127,4));
 let moisture=humidity;
 if(m.gen>=11&&h>.38){
  // Prevailing maritime air rises on the exposed flank. A lee-side
  // humidity deficit persists downwind of the regional divide.
  const i=Math.floor(x/64)*64,j=Math.floor(y/64)*64;
  const u=strEase((x-i)/64),v=strEase((y-j)/64);
  const slopes=m.climateSlopes??=new Map();
  const slope=(a,b)=>{
   const key=a+','+b,hit=slopes.get(key);if(hit!==undefined)return hit;
   const n=strAltitude(m,a+64,b)-strAltitude(m,a-64,b);
   strRetain(slopes,2048,128);slopes.set(key,n);return n;
  };
  const lift=Math.tanh(5*strLerp(strLerp(slope(i,j),slope(i+64,j),u),
   strLerp(slope(i,j+64),slope(i+64,j+64),u),v))*.105;
  moisture=strSat(humidity+lift*strEase((h-.38)/.17)*strEase((Math.hypot(x,y)-30)/60));
 }
 const latitude=.5-.30*Math.tanh(y/5200);
 const temperature=strSat(latitude+.36*strField(m,x,y,1440,131,4)-.43*strEase((h-.51)/.28));
 return {humidity:moisture,temperature};
}
// Drainage-scale negative relief. Width follows the local contour
// gradient; shoulder and floor masks share a centerline across chunks.
function strIncision(m,x,y,h){
 if(h<.406||x*x+y*y<32*32)return h;
 const gain=strEase((h-.406)/.096)*strEase((Math.hypot(x,y)-32)/48);
 const warp=strField(m,x,y,59,811,3);
 const a=x+warp*8,b=y+strField(m,x,y,67,812,3)*8;
 const wall=strField(m,a,b,43,813,4);
 const catchment=strEase((strField(m,a,b,162,815,3)+.09)/.32);
 const valley=1-strEase(Math.abs(wall)/.125);
 const gorge=1-strEase(Math.abs(wall)/.043);
 const strata=strField(m,a,b,13,819,3);
 const ridge=strEase((h-.53)/.22)*(1-Math.abs(wall));
 const karst=strEase((strField(m,x,y,31,823,3)-.13)/.18);
 const sink=karst?karst*strEase((strField(m,x,y,8,827,3)-.21)/.20):0;
 const erosion=catchment*(.031*valley+.047*gorge)+.086*sink;
 const talus=.011*catchment*valley*(1-gorge);
 const relief=.019*strata+.041*ridge*(.45+strata)+talus-erosion;
 return h+gain*Math.max(-.78*(h-.394),relief);
}

function strTerrainAt(m,x,y){
 const a=x+m.ox,b=y+m.oy;
 const marine=m.gen>=8;
 const warpSpan=marine?3200:4900,warpWidth=marine?710:530;
 const u=a+warpWidth*strField(m,a,b,warpSpan,101,4),v=b+warpWidth*strField(m,a,b,warpSpan,103,4);
 const continental=strField(m,u,v,marine?4300:11000,107,5,{persistence:marine?.44:.5});
 const sb=[0,0],land=strField(m,u,v,610,109,4,{slope:sb});
 const damp=1/(1+Math.hypot(...sb)*880);
 // A biased, long-wave continent mask carves larger contiguous sea basins.
 // Shorter fields break the dry coasts into shoulders and headlands rather
 // than turning the open sea into isolated shallow ponds.
 const profile=marine?.347+1.13*continental+.074*land+.083*strField(m,u,v,1840,111,3):.508+1.04*continental+.12*land;
 let h=profile;
 if(profile>STRATA_SEA){
  const broad=strSat((profile-STRATA_SEA)/.56),valley=.56*(.72*broad+.28*broad**2.5);
  const mountain=strEase((profile-.535)/.257)*strEase((.43+strField(m,u,v,490,113,4))/.55);
  const edge=strField(m,u,v,136,115,5,{ridge:true,persistence:.48});
  h=STRATA_SEA+valley+.34*mountain*edge**2;
  h+=.030*damp*strEase((profile-STRATA_SEA)/.075)*strField(m,u,v,36,117,4);
 }
 // The initial surveyed province remains suitable for starting on foot.
 const d=Math.hypot(x,y),anchor=1-strEase((d-28)/56);
 if(m.gen>=11)h=strIncision(m,x,y,h);
 if(anchor===0)return h+0;
 return strLerp(h,.55+.047*strField(m,x,y,28,137,4),anchor);
}
function strRetain(map,cap,drop){
 if(map.size>=cap){let i=0;for(const k of map.keys()){map.delete(k);if(++i>=drop)break;}}
}
function strAltitude(m,x,y){
 // Exact quarter-lattice samples include cell centres and terrain probes.
 // No rounding: continuous physical terrain remains unchanged.
 const grid=m.gen>=11?4:1;
 if(!Number.isSafeInteger(x*grid)||!Number.isSafeInteger(y*grid))return strTerrainAt(m,x,y);
 const k=x+','+y;
 if(m.heights.has(k))return m.heights.get(k);
 const h=strTerrainAt(m,x,y);
 strRetain(m.heights,m.gen>=11?98304:16384,4096);
 m.heights.set(k,h);return h;
}
function strShelf(h,coastal=false){
 const z=(h-STRATA_SEA)*6,d=Math.abs(z);
 const shelf=z-Math.sign(z)*.15*d/(d+.24)*(1-strEase((d-.23)/.51));
 // Keep the ocean datum and deep floor. Feather only the near-shore shelf
 // so fresh coasts meet the water without raised banks.
 return coastal?shelf*(.62+.38*strEase(d/.27)):shelf;
}
// Generate a finite downhill drainage trace for a deterministic headwater.
// Independent traces terminate at the sea or an actual depression; no route
// pumps water across a saddle. A loose spiral extends the downhill search
// only if the local gradient is weak. Candidate probes are world-relative.
function strHeadwater(m,i,j){
 const k=i+','+j;if(m.heads.has(k))return m.heads.get(k);
 let winner=null,max=-Infinity;
 for(let n=0;n<7;n++){
  const local=!i&&!j,offset=local?11:14,span=local?59:STRATA_HEADWATER_REGION-28;
  const x=i*STRATA_HEADWATER_REGION+offset+Math.floor(strHash(m.seed,i,j,n*13+301)*span),
   y=j*STRATA_HEADWATER_REGION+offset+Math.floor(strHash(m.seed,i,j,n*13+313)*span);
  const h=strAltitude(m,x,y);
  if(h<.45||Math.hypot(x,y)<26)continue;
  const {humidity}=strClimateAt(m,x,y,h);
  const score=humidity*.53+Math.min(.80,h)*.47;
  if(score>max){max=score;winner={x,y,h,humidity};}
 }
 const out=[];
 if(winner&&(max>.48||i===0&&j===0)){
  let p=winner,prior=null,travel=0;
  for(let n=0;n<31&&p.h>STRATA_SEA-.015&&travel<STRATA_MAX_REACH-1e-8;n++){
   let best=null,rank=-Infinity;
   // Route against the uncut continuous topography. Modest turn cost
   // avoids aliasing onto fixed horizontal/vertical probe directions.
   const phase=strHash(m.seed,p.x,p.y,337)*Math.PI*2;
   for(const radius of [7,14,21]){
    if(travel+radius>STRATA_MAX_REACH)break;
    for(let a=0;a<8;a++){
     const angle=phase+a*Math.PI/4,x=p.x+Math.round(Math.cos(angle)*radius),y=p.y+Math.round(Math.sin(angle)*radius);
     const len=Math.hypot(x-p.x,y-p.y);if(!len||travel+len>STRATA_MAX_REACH||Math.hypot(x,y)<13)continue;
     const h=strAltitude(m,x,y);if(h>=p.h-.0013)continue;
     const mid=strAltitude(m,(x+p.x)/2,(y+p.y)/2);
     if(mid>p.h+.006)continue;
     const turn=prior?((x-p.x)*(p.x-prior.x)+(y-p.y)*(p.y-prior.y))/(len*Math.hypot(p.x-prior.x,p.y-prior.y)):0;
     const score=(p.h-h)/len+.00045*turn;
     if(score>rank){rank=score;best={x,y,h,len};}
    }
    if(best&&rank>.00032)break;
   }
   if(!best)break;
   const width=.95+.55*strEase(travel/46)+.48*winner.humidity;
   const surface=t=>Math.max(0,strShelf(t)-.095);
   out.push({a:{x:p.x,y:p.y,z:surface(p.h)},b:{x:best.x,y:best.y,z:surface(best.h)},width,
    start:travel,dist:best.len});
   travel+=best.len;prior=p;p=best;
  }
 }
 if(m.heads.size>=1024)m.heads.delete(m.heads.keys().next().value);
 m.heads.set(k,out);return out;
}
function strReach(m,x,y){
 const i=Math.floor(x/STRATA_RIVER_BIN),j=Math.floor(y/STRATA_RIVER_BIN),key=i+','+j;
 if(m.bins.has(key))return m.bins.get(key);
 const left=i*STRATA_RIVER_BIN,right=left+STRATA_RIVER_BIN,top=j*STRATA_RIVER_BIN,bottom=top+STRATA_RIVER_BIN,range=STRATA_MAX_REACH+4.5;
 const nearby=[];
 for(let v=Math.floor((top-range)/STRATA_HEADWATER_REGION);v<=Math.floor((bottom+range)/STRATA_HEADWATER_REGION);v++)
  for(let u=Math.floor((left-range)/STRATA_HEADWATER_REGION);u<=Math.floor((right+range)/STRATA_HEADWATER_REGION);u++)
   for(const r of strHeadwater(m,u,v))
    if(Math.min(r.a.x,r.b.x)-5<right&&Math.max(r.a.x,r.b.x)+5>left&&
      Math.min(r.a.y,r.b.y)-5<bottom&&Math.max(r.a.y,r.b.y)+5>top)nearby.push(r);
 if(m.bins.size>=8192)m.bins.clear();
 m.bins.set(key,nearby);return nearby;
}
function strRiverAt(m,x,y,height){
 if(Math.hypot(x,y)<12)return null;
 let total=0,surfaceSum=0,depthSum=0,xSum=0,ySum=0,carved=height,best=null,gap=Infinity,wet=false;
 for(const r of strReach(m,x,y)){
  const dx=r.b.x-r.a.x,dy=r.b.y-r.a.y,t=strSat(((x-r.a.x)*dx+(y-r.a.y)*dy)/(r.dist*r.dist));
  const distance=Math.hypot(x-r.a.x-dx*t,y-r.a.y-dy*t),width=r.width;
  const reach=distance/width,bank=strEase((2.35-reach)/1.35);
  if(bank<=0)continue;
  const source=strEase((r.start+t*r.dist)/8),taper=1-strEase((reach-.09)/1.04);
  const surface=strLerp(r.a.z,r.b.z,t),depth=(.055+.365*taper)*source;
  // Use a continuous minimum of every bank profile for the cut: switching
  // the nearest route at a crossing can't leave a step in the terrain.
  carved=Math.min(carved,strLerp(height,Math.min(height,surface-depth),bank*source));
  const weight=bank*source*(1-strEase(reach/2.35))**4;
  if(weight<=0)continue;
  total+=weight;
  surfaceSum+=surface*weight;depthSum+=depth*weight;
  xSum+=dx/r.dist*weight;ySum+=dy/r.dist*weight;
  wet||=reach<1&&source>.29;
  if(reach<gap){gap=reach;best={distance,width,bank,source,centre:reach<.26};}
 }
 if(!best)return null;
 return {...best,surface:surfaceSum/total,depth:depthSum/total,wet,downX:xSum/total,downY:ySum/total,carved};
}
// Strata 9: the uncut geography still supplies the coast. Inland water
// samples an independent, deterministic drainage graph on a wide hex lattice.
// The grid is only for routing: actual banks are continuous curved profiles.
const strWsSpacing=16,strWsRow=16*Math.sqrt(3)/2,strWsBinSize=16;
const strWsDirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
const strWsKinds=[
 {span:11,steps:12,limit:186,salt:7801,width:1.15},
 {span:29,steps:59,limit:925,salt:8101,width:2.24}
];
function strWsSet(map,k,v,limit){
 strRetain(map,limit,Math.max(16,Math.floor(limit/12)));
 map.set(k,v);return v;
}
function strWsCache(m){
 return m.drain??={nodes:new Map(),sources:new Map(),paths:new Map(),bins:new Map()};
}
function strWsNode(m,q,r){
 const cache=strWsCache(m).nodes,k=q+','+r,old=cache.get(k);if(old)return old;
 const x=strWsSpacing*(q+r*.5)+(strHash(m.seed,q,r,7181)-.5)*2.8;
 const y=strWsRow*r+(strHash(m.seed,q,r,7183)-.5)*2.8;
 const h=strTerrainAt(m,x,y);
 return strWsSet(cache,k,{k,q,r,x,y,h},36000);
}
function strWsPotential(m,p){
 if(p.potential!==undefined)return p.potential;
 let mean=0;for(const [dq,dr] of strWsDirs)mean+=strWsNode(m,p.q+dq,p.r+dr).h;
 // Remove short hills from route choice, not from terrain. The carved
 // thalweg then has one monotone reference height even through a fold.
 return p.potential=.22*p.h+.78*mean/6;
}
function strWsHead(m,p){
 return p.h<=STRATA_SEA?0:Math.max(0,strShelf(strWsPotential(m,p))-.16);
}
function strWsDown(m,p){
 if(p.down!==undefined)return p.down;
 if(p.h<STRATA_SEA||Math.hypot(p.x,p.y)<19)return p.down=null;
 const z=strWsPotential(m,p);
 let best=null,rank=-Infinity;
 for(const [dq,dr] of strWsDirs){
  const n=strWsNode(m,p.q+dq,p.r+dr),len=Math.hypot(n.x-p.x,n.y-p.y);
  // Stay out of the protected start; a touched coast is the true outlet.
  if(Math.hypot(n.x,n.y)<19)continue;
  const h=strWsPotential(m,n),drop=z-h;
  if(n.h>=STRATA_SEA&&drop<.00018)continue;
  if(n.h>=STRATA_SEA&&n.h>p.h+.045)continue;
  const score=n.h<STRATA_SEA?.1+(STRATA_SEA-n.h)*.18:drop/len;
  if(score>rank){rank=score;best=n;}
 }
 return p.down=best??null;
}
function strWsSource(m,kind,i,j){
 const cache=strWsCache(m).sources,id=kind.salt+'/'+i+','+j;
 if(cache.has(id))return cache.get(id);
 let best=null,rank=-1;
 for(let n=0;n<5;n++){
  const q=i*kind.span+2+Math.floor(strHash(m.seed,i,j,kind.salt+13*n)*(kind.span-3));
  const r=j*kind.span+2+Math.floor(strHash(m.seed,i,j,kind.salt+13*n+6)*(kind.span-3));
  const p=strWsNode(m,q,r);
  if(p.h<(kind.steps>20?.452:.427)||Math.hypot(p.x,p.y)<27)continue;
  const {humidity}=strClimateAt(m,p.x,p.y,p.h),quality=.48*humidity+.52*Math.min(.8,p.h);
  if(quality>rank){best=p;rank=quality;}
 }
 return strWsSet(cache,id,best&&rank>.38?best:null,512);
}
function strWsCurve(a,b,next,style=null){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
 let ux=dx/d,uy=dy/d;
 if(next){
  const x=next.x-b.x,y=next.y-b.y,len=Math.hypot(x,y);
  // Soften the last approach into the shared downstream direction. A
  // hairpin stays short enough to remain inside its drainage corridor.
  ux=.63*x/len+.37*ux;uy=.63*y/len+.37*uy;
 }
 const cx=b.x-ux*d*.26,cy=b.y-uy*d*.26;
 const out=[{x:a.x,y:a.y,t:0}];
 const steps=style?7:5;
 for(let i=1;i<=steps;i++){
  const t=i/steps,u=1-t;
  // A zero-slope envelope joins the original nodes without shifting a
  // source, junction or terminal basin. Each reach can be a bow or an S.
  const bend=style?d*style.bend*16*t*t*u*u*(1-style.sweep+style.sweep*Math.sin(2*Math.PI*t)):0;
  out.push({x:u*u*u*a.x+3*u*u*t*(a.x+dx*.33)+3*u*t*t*cx+t*t*t*b.x-dy/d*bend,
   y:u*u*u*a.y+3*u*u*t*(a.y+dy*.33)+3*u*t*t*cy+t*t*t*b.y+dx/d*bend,t});
 }

 return out;
}
function strWsTrace(m,kind,i,j){
 const cache=strWsCache(m).paths,id=kind.salt+'/'+i+','+j;
 if(cache.has(id))return cache.get(id);
 const head=strWsSource(m,kind,i,j),edges=[];
 if(!head)return strWsSet(cache,id,{edges,bowl:null},384);
 const nodes=[head];let length=0,tail=null;
 for(let n=0;n<kind.steps;n++){
  const a=nodes.at(-1),b=strWsDown(m,a);
  if(!b){tail=a;break;}
  const dist=Math.hypot(b.x-a.x,b.y-a.y);
  if(length+dist>kind.limit)break;
  nodes.push(b);length+=dist;
  if(b.h<STRATA_SEA)break;
 }
 const ocean=nodes.at(-1).h<STRATA_SEA,last=nodes.at(-1);
 const realBasin=tail===last&&nodes.length>=3&&tail.h>.416&&Math.hypot(tail.x,tail.y)>31;
 let bowl=null,used=0;
 if(realBasin){
  const major=kind.steps>20,radius=(major?12:3.9)+strHash(m.seed,last.q,last.r,9443)*(major?11:4);
  const head=strWsHead(m,last);
  // A terminal basin is only cut around this actual receiving low point.
  // Two scales make catchment-sized lakes and small spring-fed mill ponds.
  if(head>.022)bowl={id:last.k,x:last.x,y:last.y,z:head,rx:radius,ry:radius*(.60+.36*strHash(m.seed,last.q,last.r,9445)),
   angle:strHash(m.seed,last.q,last.r,9447)*2*Math.PI,phase:strHash(m.seed,last.q,last.r,9449)*2*Math.PI,
   depth:major?.58:.31,kind:major?'lake':'pond',major};
 }
 for(let n=1;n<nodes.length;n++){
  const a=nodes[n-1],b=nodes[n],dist=Math.hypot(b.x-a.x,b.y-a.y);
  const width=(u)=>kind.width*(.87+.65*strEase(u/(kind.steps>20?190:83)));
  const source=(u)=>strEase(u/13);
  const end=(u)=>ocean||bowl?1:1-strEase((u-length+25)/25);
  const chain=strWsCurve(a,b,nodes[n+1]??strWsDown(m,b));
  const z0=strWsHead(m,a),z1=strWsHead(m,b);
  edges.push({id:a.k,chain,z0,z1,w0:width(used),w1:width(used+dist),
   s0:source(used)*end(used),s1:source(used+dist)*end(used+dist),major:kind.steps>20});
  used+=dist;
 }
 return strWsSet(cache,id,{edges,bowl},384);
}

// Strata 10. Start at the sea and seek low coastal valleys inward. The
// shallow head falls slightly AWAY from the coast, so the live tide can
// feed channels through open hex sides rather than filling uphill.
const strCoastKinds=[
 {span:10,steps:13,limit:205,salt:10801,width:1.35},
 {span:22,steps:45,limit:710,salt:10901,width:2.65}
];
function strCoastSource(m,kind,i,j){
 const cache=strWsCache(m).sources,id=kind.salt+'/'+i+','+j;
 if(cache.has(id))return cache.get(id);
 const q0=i*kind.span,r0=j*kind.span,n=kind.span-1;
 const probes=[[0,0],[n,0],[0,n],[n,n],[n>>1,n>>1]].map(([q,r])=>strWsNode(m,q+q0,r+r0));
 const low=Math.min(...probes.map(p=>p.h)),high=Math.max(...probes.map(p=>p.h));
 // Interior blocks can't contain an inlet. A small margin retains coves
 // that sit between the five widely spaced probes.
 if(low>STRATA_SEA+.052||high<STRATA_SEA-.044)return strWsSet(cache,id,null,512);
 let best=null,rank=-Infinity;
 const stride=kind.span===10?2:3;
 for(let r=0;r<kind.span;r+=stride)for(let q=0;q<kind.span;q+=stride){
  const land=strWsNode(m,q+q0,r+r0);
  if(land.h<STRATA_SEA||land.h>STRATA_SEA+.062||Math.hypot(land.x,land.y)<32)continue;
  for(const [dq,dr] of strWsDirs){
   const shore=strWsNode(m,land.q+dq,land.r+dr);
   if(shore.h>=STRATA_SEA)continue;
   const sea=strWsNode(m,land.q+2*dq,land.r+2*dr);
   const open=strWsNode(m,land.q+4*dq,land.r+4*dr);
   // Require the inlet to extend into the marine shelf, not just touch
   // an isolated damp hex. Generated lakes don't qualify as ocean.
   if(sea.h>=STRATA_SEA||open.h>=STRATA_SEA-.003)continue;
   const score=.2*strHash(m.seed,land.q,land.r,kind.salt)-2*Math.abs(land.h-.39)+.7*(STRATA_SEA-open.h);
   if(score>rank){rank=score;best={x:land.x,y:land.y,land,sea:[sea,shore]};}
  }
 }
 return strWsSet(cache,id,best,512);
}
function strCoastTrace(m,kind,i,j){
 const cache=strWsCache(m).paths,id=kind.salt+'/'+i+','+j;
 if(cache.has(id))return cache.get(id);
 const head=strCoastSource(m,kind,i,j),edges=[];
 if(!head)return strWsSet(cache,id,{edges,bowl:null},384);
 const nodes=[...head.sea,head.land],seen=new Set(nodes.map(p=>p.k));
 let used=0;
 const major=kind.steps>20,maxGrade=major?.493:.459;
 for(let k=0;k<kind.steps;k++){
  const a=nodes.at(-1),previous=nodes.at(-2),len=Math.hypot(a.x-previous.x,a.y-previous.y);
  let best=null,bestDistance=0,score=-Infinity;
  for(const [dq,dr] of strWsDirs){
   const b=strWsNode(m,a.q+dq,a.r+dr),dist=Math.hypot(b.x-a.x,b.y-a.y);
   if(seen.has(b.k)||b.h<STRATA_SEA||b.h>maxGrade||Math.hypot(b.x,b.y)<28||used+dist>kind.limit)continue;
   const turn=((a.x-previous.x)*(b.x-a.x)+(a.y-previous.y)*(b.y-a.y))/(dist*len);
   const sea=Math.hypot(b.x-head.sea[0].x,b.y-head.sea[0].y);
   // Smooth and stay inland, without preferring a mountain over a valley.
   const val=.37*turn+(1-strSat((strWsPotential(m,b)-STRATA_SEA)/.14))*.51+
    .15*strHash(m.seed,b.q,b.r,kind.salt+12)+.12*strSat(sea/75);
   if(val>score){score=val;best=b;bestDistance=dist;}
  }
  if(!best)break;
  nodes.push(best);seen.add(best.k);used+=bestDistance;
 }
 if(nodes.length<5)return strWsSet(cache,id,{edges,bowl:null},384);
 const sourceId=head.sea[0].k;
 const datum=d=>-.026-.064*strEase(d/(major?320:117));
 // Distinct streams have a consistent identity, but their reaches can
 // constrict at rapids and swell at pools. The distance profile is shared
 // by both edges at a node and is evaluated only while tracing.
 const shaped=m.gen>=12,source=head.sea[0],random=salt=>strHash(m.seed,source.q,source.r,kind.salt+salt);
 const scale=shaped?.79+random(81)*.78:1,phase=shaped?random(82)*2*Math.PI:0;
 const span=shaped?36+random(83)*(major?110:40):90;
 const width=d=>{
  const base=kind.width*(1+.31*strEase(d/(major?220:90)));
  if(!shaped)return base;
  const wave=.38*Math.sin(2*Math.PI*d/span+phase)+.16*Math.sin(2*Math.PI*d/(span*.43)-phase*.73);
  return Math.max(major?1.38:.85,base*scale*(1+wave));
 };

 let distance=0;
 for(let n=1;n<nodes.length;n++){
  const a=nodes[n-1],b=nodes[n],len=Math.hypot(a.x-b.x,a.y-b.y),to=distance+len;
  const style=shaped?{bend:(strHash(m.seed,a.q,a.r,11084)-.5)*.56,
   sweep:strHash(m.seed,b.q,b.r,11085)<.48?.84:.14}:null;
  edges.push({id:sourceId+'/'+a.k+'/'+b.k,sourceId,chain:strWsCurve(a,b,shaped?null:nodes[n+1],style),z0:datum(distance),z1:datum(to),
   w0:width(distance),w1:width(to),s0:1,s1:1,major});
  distance=to;
 }
 const last=nodes.at(-1),radius=(major?13:4.7)+strHash(m.seed,last.q,last.r,kind.salt+25)*(major?9:3.5);
 const bowl={id:sourceId+'/'+last.k,sourceId,x:last.x,y:last.y,z:datum(distance),rx:radius,ry:radius*(.68+.23*strHash(m.seed,last.q,last.r,9445)),
   angle:strHash(m.seed,last.q,last.r,9447)*2*Math.PI,phase:strHash(m.seed,last.q,last.r,9449)*2*Math.PI,
   depth:major?.74:.47,kind:major?'lake':'pond',major};
 if(shaped){
  // A wider variety of elongation, peninsulas and coves while keeping the
  // receiving point deep and the whole standing basin on the same datum.
  bowl.ry=radius*(.48+.59*strHash(m.seed,last.q,last.r,kind.salt+86));
  bowl.shape=[.06+.09*random(87),.08+.10*random(88),.10+.10*random(89),.045+.055*random(90),.018+.045*random(91)];
  bowl.phase2=random(92)*2*Math.PI;
  bowl.cos=Math.cos(bowl.angle);bowl.sin=Math.sin(bowl.angle);
  bowl.outer=1.36*(1+bowl.shape.reduce((a,v)=>a+v,0))*Math.max(bowl.rx,bowl.ry);
 }
 return strWsSet(cache,id,{edges,bowl},384);
}

function strWsBounds(bin){
 const left=bin[0]*strWsBinSize,top=bin[1]*strWsBinSize;
 return [left,top,left+strWsBinSize,top+strWsBinSize];
}
function strWsExtentHit(left,top,right,bottom,x,y,pad){
 return x+pad>=left&&x-pad<=right&&y+pad>=top&&y-pad<=bottom;
}
function strWsBin(m,x,y){
 const bx=Math.floor(x/strWsBinSize),by=Math.floor(y/strWsBinSize),id=bx+','+by;
 const cache=strWsCache(m).bins,known=cache.get(id);if(known)return known;
 const [left,top,right,bottom]=strWsBounds([bx,by]),edgeMap=new Map(),bowlMap=new Map();
 const coastal=m.gen>=10;
 for(const kind of (coastal?strCoastKinds:strWsKinds)){
  const pad=kind.limit+(coastal?80:34);
  const q0=left/strWsSpacing-bottom/(2*strWsRow),q1=right/strWsSpacing-top/(2*strWsRow);
  const qr=kind.steps+(coastal?7:4),j0=Math.floor((top/strWsRow-qr)/kind.span),j1=Math.floor((bottom/strWsRow+qr)/kind.span);
  for(let j=j0;j<=j1;j++)for(let i=Math.floor((q0-qr)/kind.span);i<=Math.floor((q1+qr)/kind.span);i++){
   // No sampled source can lie outside its lattice block (plus node jitter).
   // Skip blocks that cannot pass the existing Euclidean reach test.
   const q=i*kind.span,r=j*kind.span,n=kind.span-1;
   const minX=strWsSpacing*(q+r*.5)-1.4000001,maxX=strWsSpacing*(q+n+(r+n)*.5)+1.4000001;
   const minY=strWsRow*r-1.4000001,maxY=strWsRow*(r+n)+1.4000001;
   if(Math.hypot(Math.max(0,left-maxX,minX-right),Math.max(0,top-maxY,minY-bottom))>pad+1e-7)continue;
   const head=(coastal?strCoastSource:strWsSource)(m,kind,i,j);
   if(!head||!strWsExtentHit(left,top,right,bottom,head.x,head.y,pad))continue;
   if(Math.hypot(Math.max(0,left-head.x,head.x-right),Math.max(0,top-head.y,head.y-bottom))>pad)continue;
   const trace=(coastal?strCoastTrace:strWsTrace)(m,kind,i,j);
   const bowl=trace.bowl;
   if(bowl&&strWsExtentHit(left,top,right,bottom,bowl.x,bowl.y,(bowl.outer??Math.max(bowl.rx,bowl.ry)*(coastal?1.62:1.38)))){
    const old=bowlMap.get(bowl.id);if(!old||bowl.rx>old.rx)bowlMap.set(bowl.id,bowl);
   }
   for(const e of trace.edges){
    const reach=Math.max(e.w0,e.w1)*2.32+.65;
    if(!e.chain.some(p=>strWsExtentHit(left,top,right,bottom,p.x,p.y,reach+2.1)))continue;
    const old=edgeMap.get(e.id);
    if(!old){
     const entry={...e};
     if(m.gen>=12){
      entry.bounds=[Math.min(...e.chain.map(p=>p.x)),Math.min(...e.chain.map(p=>p.y)),Math.max(...e.chain.map(p=>p.x)),Math.max(...e.chain.map(p=>p.y))];
      entry.segments=e.chain.slice(1).map((b,i)=>{
       const a=e.chain[i],wx=b.x-a.x,wy=b.y-a.y,n=wx*wx+wy*wy,len=Math.sqrt(n);
       return {a,b,wx,wy,n,u:wx/len,v:wy/len};
      });
     }
     edgeMap.set(e.id,entry);continue;
    }
    old.w0=Math.max(old.w0,e.w0);old.w1=Math.max(old.w1,e.w1);
    old.s0=Math.max(old.s0,e.s0);old.s1=Math.max(old.s1,e.s1);
    old.major||=e.major;
   }
  }
 }
 return strWsSet(cache,id,{edges:[...edgeMap.values()].sort((a,b)=>a.id<b.id?-1:1),bowls:[...bowlMap.values()].sort((a,b)=>a.id<b.id?-1:1)},1024);
}
function strWsBowl(b,x,y){
 const u=x-b.x,v=y-b.y;
 if(b.outer&&u*u+v*v>b.outer*b.outer)return Infinity;
 const c=b.cos??Math.cos(b.angle),s=b.sin??Math.sin(b.angle),a=(c*u+s*v)/b.rx,d=(c*v-s*u)/b.ry;
 const t=Math.atan2(d,a);
 let rim=1+.10*Math.cos(3*t+b.phase)+.063*Math.sin(5*t-b.phase);
 if(b.shape){
  const [a1,a2,a3,a5,a7]=b.shape,p=b.phase,q=b.phase2;
  rim=1+a1*Math.cos(t+p)+a2*Math.sin(2*t+q)+a3*Math.cos(3*t-p)
       +a5*Math.sin(5*t+q)+a7*Math.cos(7*t+p-q);
 }
 return Math.hypot(a,d)/rim;
}
function strWsRiverAt(m,x,y,height){
 const spawn=strEase((Math.hypot(x,y)-17)/12);
 if(spawn<=0)return null;
 const {edges,bowls}=strWsBin(m,x,y);
 const coastal=m.gen>=10;
 let mass=0,head=0,dx=0,dy=0,best=null,closest=Infinity,minHeight=height,kind=null,water=false;
 const deposit=(n,width,z,depth,ux,uy,strength,label,stage,sourceId)=>{
  const bank=strEase((2.11-n)/1.30)*strength*spawn;
  if(bank<=0)return;
  const weight=bank*(1-strEase(n/2.11))**3;
  if(coastal){
   // Keep the edge just above the reference waterline, then blend into
   // untouched land. The center remains full without painting water over it.
   const lip=z+.057;
   const shape=n<=1?strLerp(z-depth,lip,strEase((n-.81)/.28)):
    strLerp(lip,height,strEase((n-1)/(label==='river'?1.11:.36)));
   const cut=strLerp(height,Math.min(height,shape),spawn*strength);
   minHeight=Math.min(minHeight,cut);
  }else minHeight=Math.min(minHeight,strLerp(height,Math.min(height,z-depth),bank));
  if(n<closest){closest=n;best={distance:n*width,width,bank,source:stage,centre:n<.26};if(coastal)best.oceanSource=sourceId;}
  if(weight<=0)return;
  const wet=n<1&&stage>.33;
  if(wet&&!water){mass=head=dx=dy=0;water=true;}
  if(water&&!wet)return;
  if(label!=='river'&&wet&&(!kind||kind==='river'||label==='lake'))kind=label;
  else if(!kind)kind='river';
  mass+=weight;head+=z*weight;dx+=ux*weight;dy+=uy*weight;
 };
 for(const row of edges){
  let t=0,d=Infinity,u=0,v=0;
  if(row.bounds){
   const [left,top,right,bottom]=row.bounds,pad=Math.max(row.w0,row.w1)*2.11;
   if(x<left-pad||x>right+pad||y<top-pad||y>bottom+pad)continue;
   for(const {a,b,wx,wy,n,u:su,v:sv} of row.segments){
    if(n<1e-8)continue;
    const slide=strSat(((x-a.x)*wx+(y-a.y)*wy)/n),sq=(x-a.x-wx*slide)**2+(y-a.y-wy*slide)**2;
    if(sq<d){d=sq;t=strLerp(a.t,b.t,slide);u=su;v=sv;}
   }
  }else for(let i=1;i<row.chain.length;i++){
   const a=row.chain[i-1],b=row.chain[i],wx=b.x-a.x,wy=b.y-a.y,n=wx*wx+wy*wy;
   if(n<1e-8)continue;
   const slide=strSat(((x-a.x)*wx+(y-a.y)*wy)/n),sq=(x-a.x-wx*slide)**2+(y-a.y-wy*slide)**2;
   if(sq<d){d=sq;t=strLerp(a.t,b.t,slide);const length=Math.sqrt(n);u=wx/length;v=wy/length;}
  }
  const strength=strLerp(row.s0,row.s1,t),width=strLerp(row.w0,row.w1,t)*(.58+.42*strength);
  const n=Math.sqrt(d)/width,z=strLerp(row.z0,row.z1,t);
  if(n>=2.11||strength<=0)continue;
  const depth=(.064+(coastal?(row.major?.72:.45):(row.major?.51:.23))*(1-strEase((n-.07)/1.07)))*strength;
  deposit(n,width,z,depth,u,v,strength,'river',strength,row.sourceId);
 }
 for(const b of bowls){
  const n=strWsBowl(b,x,y);
  if(n>1.36)continue;
  // A small falloff outside the shoreline folds the rim into solid ground.
  // The free surface inside the basin stays level, without repeated noise layers.
  const bank=coastal?1:strEase((1.36-n)/.43);
  deposit(n,b.rx,b.z,.054+b.depth*(1-strEase(n)),0,0,bank,b.kind,bank,b.sourceId);
 }
 if(!mass||!best)return null;
 const surface=head/mass,depth=Math.max(0,surface-minHeight),wet=water&&depth>.011;
 return {...best,kind:wet?kind:'river',surface,depth,wet,downX:dx/mass,downY:dy/mass,carved:minHeight};
}
export function strataWatershedBlock(seed,x,y,ox=0,oy=0,gen=9){
 const m=strWorld(seed,ox,oy,gen),bin=strWsBin(m,x,y);
 return bin.edges.length>0||bin.bowls.length>0;
}
// A bounded inspection view for seed verification; no save or camera state.
export function strataWatershedTrace(seed,ox,oy,i,j,major,gen=9){
 const m=strWorld(seed,ox,oy,gen),coastal=gen>=10,trace=(coastal?strCoastTrace:strWsTrace)(m,(coastal?strCoastKinds:strWsKinds)[major?1:0],i,j);
 return {edges:trace.edges.map(e=>({...e,chain:e.chain.map(q=>({...q}))})),bowl:trace.bowl&&{...trace.bowl}};
}

export function strataGeography(seed,x,y,ox=0,oy=0,channels=true,gen=7){
 const m=strWorld(seed,ox,oy,gen);
 const cache=gen>=11&&channels?(m.samples??=new Map()):null;
 const key=cache?x+','+y:null,hit=cache?.get(key);
 if(hit)return {...hit,river:hit.river?{...hit.river}:null};
 const h=strAltitude(m,x,y),height=strShelf(h,gen>=10);
 const river=channels&&h>STRATA_SEA-.03?(gen>=9?strWsRiverAt(m,x,y,height):strRiverAt(m,x,y,height)):null;
 // Fade river cuts smoothly into the continental shelf instead of turning
 // the tributary off at a classification threshold.
 const relief=river?strLerp(height,river.carved,strEase((h-(STRATA_SEA-.03))/(gen>=10?.024:.042))):height;
 if(river)river.wet&&=river.surface-relief>.006;
 if(cache){
  strRetain(cache,98304,8192);
  cache.set(key,{h,height,relief,river:river?{...river}:null});
 }
 return {h,height,relief,river};
}
export function strataDrainageTrace(seed,ox,oy,i,j,gen=7){
 if(gen>=9)return strataWatershedTrace(seed,ox,oy,i,j,true,gen).edges.map(e=>({a:{...e.chain[0],z:e.z0},b:{...e.chain.at(-1),z:e.z1},width:e.w0}));
 return strHeadwater(strWorld(seed,ox,oy,gen),i,j).map(({a,b,width})=>({a:{...a},b:{...b},width}));
}
export function strataEnvironment(seed,x,y,ox=0,oy=0,h=null,gen=7){
 const m=strWorld(seed,ox,oy,gen);
 if(gen<11)return strClimateAt(m,x,y,h??strAltitude(m,x,y));
 const rows=m.climate??=new Map(),key=x+','+y,alt=h??strAltitude(m,x,y);
 const old=rows.get(key);
 if(old?.alt===alt)return {humidity:old.humidity,temperature:old.temperature};
 const value=strClimateAt(m,x,y,alt);
 strRetain(rows,65536,4096);
 rows.set(key,{alt,...value});return value;
}
export function strataResourceMaps(seed,x,y){
 const m=strWorld(seed,0,0);
 const u=x+2.2*strField(m,x,y,28,151,4),v=y+2.2*strField(m,x,y,28,157,4);
 return {
  canopy:strField(m,u,v,22,163,5),stand:strField(m,u,v,4.5,167,4),
  shrubs:strField(m,x,y,3.4,173,4),meadow:strField(m,x,y,5.8,179,4),outcrop:strField(m,u,v,3.8,181,4)
 };
}
