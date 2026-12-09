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
function strNoise(seed,x,y,salt,slope=null){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
 const a=strVectors[Math.floor(strHash(seed,i,j,salt)*8)],b=strVectors[Math.floor(strHash(seed,i+1,j,salt)*8)],
  c=strVectors[Math.floor(strHash(seed,i,j+1,salt)*8)],d=strVectors[Math.floor(strHash(seed,i+1,j+1,salt)*8)];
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
 const latitude=.5-.30*Math.tanh(y/5200);
 const temperature=strSat(latitude+.36*strField(m,x,y,1440,131,4)-.43*strEase((h-.51)/.28));
 return {humidity,temperature};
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
 return strLerp(h,.55+.047*strField(m,x,y,28,137,4),anchor);
}
function strAltitude(m,x,y){
 // This cache is for exact coarse drainage probes, not rounded fine cells.
 if(!Number.isInteger(x)||!Number.isInteger(y))return strTerrainAt(m,x,y);
 const k=x+','+y;
 if(m.heights.has(k))return m.heights.get(k);
 const h=strTerrainAt(m,x,y);
 if(m.heights.size>=16384)m.heights.clear();
 m.heights.set(k,h);return h;
}
function strShelf(h){
 const z=(h-STRATA_SEA)*6,d=Math.abs(z);
 return z-Math.sign(z)*.15*d/(d+.24)*(1-strEase((d-.23)/.51));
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
export function strataGeography(seed,x,y,ox=0,oy=0,channels=true,gen=7){
 const m=strWorld(seed,ox,oy,gen),h=strAltitude(m,x,y),height=strShelf(h);
 const river=channels&&h>STRATA_SEA-.03?strRiverAt(m,x,y,height):null;
 // Fade river cuts smoothly into the continental shelf instead of turning
 // the tributary off at a classification threshold.
 const relief=river?strLerp(height,river.carved,strEase((h-(STRATA_SEA-.03))/.042)):height;
 if(river)river.wet&&=river.surface-relief>.006;
 return {h,height,relief,river};
}
export function strataDrainageTrace(seed,ox,oy,i,j,gen=7){
 return strHeadwater(strWorld(seed,ox,oy,gen),i,j).map(({a,b,width})=>({a:{...a},b:{...b},width}));
}
export function strataEnvironment(seed,x,y,ox=0,oy=0,h=null,gen=7){
 const m=strWorld(seed,ox,oy,gen);
 return strClimateAt(m,x,y,h??strAltitude(m,x,y));
}
export function strataResourceMaps(seed,x,y){
 const m=strWorld(seed,0,0);
 const u=x+2.2*strField(m,x,y,28,151,4),v=y+2.2*strField(m,x,y,28,157,4);
 return {
  canopy:strField(m,u,v,22,163,5),stand:strField(m,u,v,4.5,167,4),
  shrubs:strField(m,x,y,3.4,173,4),meadow:strField(m,x,y,5.8,179,4),outcrop:strField(m,u,v,3.8,181,4)
 };
}
