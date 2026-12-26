import {FORT_WIDTH,FORT_DECK,FORT_STAIR_WIDTH,FORT_TOWER_DECK,fortStair,fortWallBasis} from './fortifications.mjs';
import {linearConstructionEndpoints} from './construction-art.mjs';
import {BRIDGE_TOP_BIAS} from './terrain3d.mjs';
import {roadFinish} from './road-surfaces.mjs';
import {STREET_WIDTH,bridgeLaneWidth,settlementStreetWidth} from './world.mjs';

const blend=(a,b,t)=>a+(b-a)*t;
const STONE=['#77746a','#999082','#ada293'],WOOD=['#5f432f','#956a48','#b1875f'];

export function linearStage(fraction){
 return fraction<=0?0:fraction>=1?100:Math.min(75,25*Math.ceil(fraction*4));
}

function segment(a,b){
 const f=fortWallBasis({a,b});if(!f)return null;
 return {...f,angle:Math.atan2(f.uy,f.ux),
  at:(u,v,z)=>[f.x+f.ux*u+f.nx*v,f.y+f.uy*u+f.ny*v,z]};
}
function strip(mesh,f,u,v,width,bottom,top,ink){
 const p=(x,y,z)=>f.at(x,y,z);
 const a=p(u,-width/2,bottom(u)),b=p(v,-width/2,bottom(v)),
       c=p(v,width/2,bottom(v)),d=p(u,width/2,bottom(u));
 const e=p(u,-width/2,top(u)),g=p(v,-width/2,top(v)),
       h=p(v,width/2,top(v)),i=p(u,width/2,top(u));
 mesh.quad(e,g,h,i,ink);
 mesh.quad(a,b,g,e,ink);mesh.quad(c,d,i,h,ink);
 mesh.quad(d,a,e,i,ink);mesh.quad(b,c,h,g,ink);
}
export function wallProfile(w,height){
 const f=segment(w.a,w.b);if(!f)return null;
 const n=Math.max(2,Math.ceil(f.length/.31)),r=f.length/2;
 const samples=Array.from({length:n+1},(_,i)=>{
  const u=blend(-r,r,i/n),[x,y]=f.at(u,0,0);return height(x,y);
 });
 const ground=u=>{
  const index=Math.max(0,Math.min(n,(u+r)/f.length*n)),i=Math.min(n-1,Math.floor(index));
  return blend(samples[i],samples[i+1],index-i);
 };
 return {...f,n,r,samples,ground};
}
export function addFittedWall(mesh,w,profile,stage=100,base=0){
 if(!profile)return false;
 const f=profile,{r,n,ground}=f,stone=w.kind==='stone',colors=stone?STONE:WOOD;
 const level=u=>w.walkable?base:ground(u);
 const pen=w.campPen||w.civicPen||w.layer==='livestock-pen';
 const width=w.walkable?FORT_WIDTH:stone?.28:.23;
 if(w.gate)return gate(mesh,w,f,stage,base,width,colors,pen?.72:1.24);
 // The navigable parapet and stairs keep their simulation-defined elevation.
 if(w.walkable&&stage===100){
  for(let i=0;i<n;i++){
   const u=blend(-r,r,i/n),v=blend(-r,r,(i+1)/n);
   if(Math.min(ground(u),ground(v))<base-.02)
    strip(mesh,f,u,v,width*.86,x=>Math.min(ground(x)-.09,base-.012),()=>base+.008,colors[0]);
  }
  return false;
 }
 const height=w.walkable?FORT_DECK:pen?.68:stone?1.11:.94;
 for(let i=0;i<n;i++){
  const u=blend(-r,r,i/n),v=blend(-r,r,(i+1)/n), cap=x=>level(x)+height;
  if(stage<=25){strip(mesh,f,u,v,width*.92,x=>ground(x)-.018,x=>ground(x)+.11,colors[0]);continue;}
  if(!stone&&stage===50){
   const m=(u+v)/2;mesh.box(...f.at(m,0,ground(m)-.04),.11,width,height*.84,colors[0],f.angle);
   strip(mesh,f,u,v,width*.67,x=>level(x)+.28,x=>level(x)+.37,colors[1]);continue;
  }
  const top=stage===50?.50:stage===75?.82:1;
  const trim=stage===100&&stone?.10:0;
  strip(mesh,f,u,v,width,x=>Math.min(ground(x)-.06,level(x)-.035),
        x=>level(x)+height*top-trim,colors[stone?i%2:1+i%2]);
  if(stage===100&&stone){
   strip(mesh,f,u,v,width*1.10,x=>cap(x)-.103,cap,colors[2]);
   strip(mesh,f,u,v,width*1.015,x=>level(x)+.51,x=>level(x)+.54,colors[0]);
  }
  if(stage===100&&!stone){
   strip(mesh,f,u,v,width*1.10,x=>cap(x)-.18,x=>cap(x)-.11,colors[0]);
   const m=(v+u)*.5;
   mesh.box(...f.at(m,0,cap(m)-.067),Math.min(.075,(v-u)*.32),width*1.11,.067,colors[2],f.angle);
  }
 }
 if(stage===100)for(const u of [-r,r]){
  const low=ground(u)-.06;
  mesh.box(...f.at(u,0,low),width*.74,width*.96,height+.075,colors[stone?1:0],f.angle);
 }
 return true;
}
function gate(mesh,w,f,stage,base,width,colors,legacyHeight){
 const r=f.r, jamb=Math.min(.19,r*.30),half=r-jamb;
 const deck=w.walkable?FORT_DECK:legacyHeight, bottom=base+.018;
 const box=(u,v,z,x,y,h,c,a=0)=>mesh.box(...f.at(u,v,z),x,y,h,c,f.angle+a);
 for(const s of [-1,1]){
  const u=s*(r-jamb*.5),z=Math.min(base,f.ground(u))-.068;
  const top=base+(stage<=25?.16:stage===50?deck*.67:deck);
  box(u,0,z,jamb,width,top-z,colors[0]);
 }
 if(stage>=75)box(0,0,base+deck-.095,2*r,width,.095,colors[1]);
 if(stage<100)return true;
 if(w.walkable)for(const side of [-1,1])box(0,side*(width*.5-.052),base+deck,2*r,.104,.16,colors[2]);
 const pairs=w.gate.span==='double'||w.walkable===false?[-1,1]:[-1];
 const angle=w.gate.open?(1-(w.gateClose??0))*Math.PI/2:0;
 for(const sign of pairs){
  const len=(pairs.length===2?half:2*half)-.012;
  if(len<=.02)continue;
  const yaw=sign<0?angle:-angle,hinge=sign*half,h=deck-.15;
  const leaf=(u,v,z,l,d,t,ink)=>box(hinge-sign*Math.cos(angle)*u-Math.sin(yaw)*v,
   Math.sin(angle)*u+Math.cos(yaw)*v,z,l,d,t,ink,yaw);
  const n=Math.max(2,Math.ceil(len/.17));
  for(let i=0;i<n;i++)leaf((i+.5)*len/n,0,bottom,len/n,.087,h,WOOD[1+i%2]);
  for(const z of [.24,.63]){
   leaf(len*.5,-.053,bottom+z*h,len,.035,.055,'#565252');
   for(const u of [.09,.88])leaf(len*u,-.078,bottom+z*h+.011,.031,.018,.032,'#ceaa70');
  }
  leaf(len*.072,0,bottom+.067,len*.073,.122,h-.115,'#60442d');
 }
 return true;
}

export function addBridgeFacing(mesh,bridge,stage=100){
 if(!bridge.deck)return;
 const {x,y,height,edges,kind}=bridge,colors=kind==='stone'?STONE:WOOD;
 for(const e of edges){
  const f=segment({x,y},e);if(!f)continue;
  const z0=height+BRIDGE_TOP_BIAS,z1=e.height+BRIDGE_TOP_BIAS,w=e.width,r=f.length/2;
  if(stage>=75){
   for(const side of [-1,1]){
    const a=f.at(-r,side*w/2,z0),b=f.at(r,side*w/2,z1);
    const c=[b[0],b[1],b[2]-.15],d=[a[0],a[1],a[2]-.15];
    mesh.quad(a,b,c,d,colors[0]);
    if(stage===100){
     const pieces=Math.max(1,Math.ceil(f.length/(kind==='stone'?.32:.51)));
     for(let j=0;j<pieces;j++){
      const t=(j+.5)/pieces;
      const point=f.at((2*t-1)*r,side*w/2,blend(z0,z1,t)-.127);
      mesh.box(...point,Math.min(.154,f.length/pieces*.77),.033,.086,colors[1+j%2],f.angle);
     }
    }
   }
   if(!bridge.approach){
    const [u,v,z]=f.at(0,0,(z0+z1)/2-.23);
    mesh.box(u,v,z,.14,w,.10,colors[0],f.angle);
    for(const side of [-1,1]){
     const [x,y]=f.at(0,side*w*.34,z);
     mesh.box(x,y,z-.46,.19,.19,.49,colors[0],f.angle);
    }
   }
  }else{
   const [u,v,z]=f.at(0,0,(z0+z1)/2-.19);
   mesh.box(u,v,z,.13,w,.12,colors[stage===25?0:1],f.angle);
   for(const side of [-1,1]){
    const [x,y,z]=f.at(0,side*w*.35,(z0+z1)/2-.67);
    mesh.box(x,y,z,.17,.17,.57,colors[0],f.angle);
   }
  }
 }
}
function addFortWork(mesh,wall,f,upgrade,stage,base,height,side){
 const colors=wall.kind==='stone'?STONE:WOOD;
 if(upgrade==='tower'){
  const step=stage<=25?.24:stage===50?.85:FORT_TOWER_DECK;
  mesh.box(f.x,f.y,base-.12,1.72,1.6,step+.12,colors[0],f.angle);
  if(stage>=75)mesh.box(f.x,f.y,base+step,1.77,1.64,.12,colors[2],f.angle);
  return true;
 }
 if(upgrade==='stair'){
  const {foot,lip}=fortStair(wall,side),run=segment(foot,lip);
  const ground=height(foot.x,foot.y),n=stage<=25?2:stage===50?5:9;
  for(let i=0;i<n;i++){
   const u=((i+.5)/9-.5)*run.length,top=blend(ground,base+FORT_DECK,(i+1)/9);
   const [x,y]=run.at(u,0,0),bottom=Math.min(top-.06,height(x,y)-.055);
   mesh.box(x,y,bottom,FORT_STAIR_WIDTH,run.length/9,top-bottom,colors[1+i%2],f.angle);
  }
  return true;
 }
 // Exterior work leaves the existing walk and curtain visible until conversion.
 const depth=FORT_WIDTH*.5+.075,r=f.r;
 for(const end of [-1,1]){
  const u=end*(r-Math.min(.1,r*.22)),[x,y]=f.at(u,depth,0),z=height(x,y)-.035;
  const top=base+(stage<=25?.19:stage===50?.73:FORT_DECK+.10);
  mesh.box(x,y,z,.19,.15,Math.max(.08,top-z),colors[0],f.angle);
 }
 if(stage>=75)mesh.box(...f.at(0,depth,base+FORT_DECK),2*r,.14,.10,colors[2],f.angle);
 return true;
}

export function addFittedLinearSite(mesh,job,tile,stage,{height,paint,vertical,wall}){
 const [a,b]=linearConstructionEndpoints(job,tile);
 if(!a||!b)return false;
 const f=segment(a,b);if(!f)return false;
 if(stage===0){
  const offset=job.project==='wall'?FORT_WIDTH*.52:.38;
  for(const u of [-f.length/2,f.length/2]){
   const [x,y]=f.at(u,offset,0);
   mesh.box(x,y,height(x,y)-.03,.058,.058,.28,WOOD[2],f.angle);
  }
  return true;
 }
 if(job.project==='wall'){
  const profile=wallProfile(tile,height),base=height(f.x,f.y);
  const upgrade=job.fort?.type,kind=upgrade==='stoneGate'?'stone':upgrade==='woodGate'?'wood':job.kind??wall?.kind;
  const w={...tile,...wall,kind,walkable:!!(job.wide||upgrade),gate:null};
  if(upgrade)return addFortWork(mesh,w,profile,upgrade,stage,base,height,job.fort.side);
  return addFittedWall(mesh,w,profile,Math.min(75,stage),base);
 }
 const tier=job.tier??'town',width=job.wideStreets===1?settlementStreetWidth(tier):STREET_WIDTH[tier]??STREET_WIDTH.town;
 const approach=tile.bridgeLanding===1||tile.bridgeLanding===-1;
 const grade=tile.bridgeGrade;
 const bridgeZ=grade?(grade.z0+grade.z1)*.5:tile.bridgeZ??(approach?job.tiles[job.i+tile.bridgeLanding]?.bridgeZ:undefined);
 const surveyed=Number.isFinite(bridgeZ);
 const stagePct=Math.min(75,stage);
 if(surveyed){
  const z=(grade?(approach?(grade.bank?grade.z0:grade.z1):(grade.z0+grade.z1)*.5):bridgeZ)*vertical;
  const span=bridgeLaneWidth(tier,width);
  const edges=(approach?[tile.bridgeLanding===1?b:a]:[a,b]).map(p=>({...p,height:grade?(p===a?grade.z0:grade.z1)*vertical:z,width:span}));
  addBridgeFacing(mesh,{x:f.x,y:f.y,height:z,kind:job.kind,deck:true,edges,approach},stagePct);
  if(stagePct>=50){
   const start=approach&&tile.bridgeLanding===1?0:-f.length/2;
   const end=approach&&tile.bridgeLanding===-1?0:f.length/2,h=z+BRIDGE_TOP_BIAS;
   const lip=stagePct===50?(start+end)/2:end;
   const colors=job.kind==='stone'?STONE:WOOD,n=Math.max(1,Math.ceil((lip-start)/.17));
   for(let i=0;i<n;i++){
    const u=blend(start,lip,i/n),v=blend(start,lip,(i+1)/n);
    const at=t=>grade?blend(grade.z0,grade.z1,(t-start)/(end-start))*vertical+BRIDGE_TOP_BIAS:h;
    mesh.quad(f.at(u,-span/2,at(u)),f.at(v,-span/2,at(v)),f.at(v,span/2,at(v)),f.at(u,span/2,at(u)),colors[1+i%2]);
   }
  }
  if(approach){
   const dry=tile.bridgeLanding===1?a:b;
   paint(mesh,dry.x,dry.y,f.x,f.y,width,roadFinish(stagePct===25?'dirt':job.kind,tier));
  }
  return true;
 }
 // Use the same terrain-clipped road brush as the finished road.
 paint(mesh,a.x,a.y,b.x,b.y,width*(stagePct===25?.55:stagePct===50?.80:1),roadFinish('dirt',tier));
 if(stagePct===75&&job.kind!=='dirt'){
  const [x,y]=f.at(f.length*.26,0,0);
  paint(mesh,a.x,a.y,x,y,width,roadFinish(job.kind,tier));
 }
 return true;
}
