import {resourceBaseDesign,resourceDesignFromRoll,resourceDesignStyle} from './resource-designs.mjs';
// Original procedural field art. Samples are stable per node; no runtime asset fetches.
const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const inkCache=new Map();
export function resourceInk(a,b,t){
 t=Math.round(clamp(t)*20);const key=a+b+t,cached=inkCache.get(key);if(cached)return cached;
 let s='#';for(const i of [1,3,5])s+=Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t/20)).toString(16).padStart(2,'0');
 if(inkCache.size>4096)inkCache.clear();inkCache.set(key,s);return s;
}
const light=(c,t)=>resourceInk(c,t<0?'#202936':'#fff1d0',Math.abs(t));
const seedOf=(s,n)=>{let i=2166136261;for(const ch of s)i=Math.imul(i^ch.charCodeAt(0),16777619); return ((i^n)>>>0);};
function dice(seed,i){
 let h=Math.imul(seed^Math.imul(i+1,0x9e3779b1),0x85ebca6b);h=Math.imul(h^(h>>>15),0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296;
}
const profile={
 Oak:{form:'oak',bark:'#705039',leaf:'#66853d',fall:'#b77a31',width:.56,height:1.65},
 Birch:{form:'birch',bark:'#ded5bf',leaf:'#82a750',fall:'#d4ad42',width:.36,height:1.93},
 Aspen:{form:'aspen',bark:'#abae98',leaf:'#a4b74c',fall:'#e19c31',width:.41,height:1.81},
 Alder:{form:'alder',bark:'#5f5041',leaf:'#4f8450',fall:'#a18741',width:.44,height:1.48},
 Willow:{form:'willow',bark:'#7b6847',leaf:'#9bac53',fall:'#b5a64d',width:.58,height:1.63},
 Spruce:{form:'spruce',bark:'#715343',leaf:'#406e59',fall:'#416d58',width:.43,height:2.13},
 Blackberry:{form:'bramble',leaf:'#42784a',berry:'#362241',height:.44,width:.43},
 Salmonberry:{form:'canes',leaf:'#6c9c46',berry:'#eea246',height:.67,width:.36},
 Huckleberry:{form:'low',leaf:'#5f8050',berry:'#3a4287',height:.32,width:.38},
 Serviceberry:{form:'upright',leaf:'#7b9955',berry:'#713451',height:.60,width:.31},
 Wild:{form:'grain',leaf:'#79964c',berry:'#d7b477',height:.56,width:.36}
};
const stoneShapes=[
 [.43,.28,.26,'#787b71'],[.32,.27,.49,'#7d8687'],[.42,.23,.32,'#8a796b'],[.33,.29,.40,'#8b9090'],
 [.37,.34,.23,'#8c9082'],[.30,.30,.56,'#686e72'],[.44,.26,.33,'#9b917e'],[.32,.32,.36,'#727c76']
];
const rockColors={ore:['#72554d','#ad6749'],gold:['#827866','#d6ae56'],crystal:['#66787d','#a6e2e1']};
const rawIllustrations={
 wood:['logs','#95643e'],stone:['chips','#939e9a'],ore:['chips','#9b5d45'],crystal:['points','#9de1e8'],gold:['coins','#deb447'],
 sand:['heap','#bf9c63'],clay:['clods','#b47154'],dirt:['clods','#8f6d49'],ash:['heap','#9e9992'],
 fiber:['sheaf','#a2a860'],grain:['sheaf','#d0ab62'],seed:['seeds','#a48451'],bark:['bark','#8c5940'],
 hide:['hide','#a77a53'],water:['jug','#72b3c8'],food:['produce','#c48c4e'],
 blackberry:['produce','#583654'],salmonberry:['produce','#e6a653'],huckleberry:['produce','#6364a0'],serviceberry:['produce','#934064']
};
export function resourceBundle(pack){
 const keys=Object.keys(pack??{}).filter(k=>pack[k]>0);
 return keys.length===1&&Object.hasOwn(rawIllustrations,keys[0])?keys[0]:null;
}
const RINGS=Array.from({length:13},(_,n)=>Array.from({length:n},(_,i)=>[Math.cos(TAU*i/n),Math.sin(TAU*i/n)]));
const circle=(a,b,z,r)=>[a+r*Math.cos(z),b+r*Math.sin(z)];
function bands(mesh,rows,col,seed){
 const n=rows[0].length;
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,a=rows[j][i],b=rows[j][k],c=rows[j+1][k],d=rows[j+1][i];
  const brightness=(dice(seed,j*n+i)-.52)*.23+(.5-i/n)*.09+(j===0?-.075:.023);
  mesh.tri(a,b,c,light(col,brightness));mesh.tri(a,c,d,light(col,brightness+.033));
 }
}
function taper(mesh,a,b,r,tip,c,n=5){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],plan=Math.hypot(dx,dy);
 const m=Math.hypot(plan,dz)||1,u=plan>1e-5?[-dy/plan,dx/plan,0]:[1,0,0],
  v=plan>1e-5?[-dx*dz/(m*plan),-dy*dz/(m*plan),plan/m]:[0,1,0];
 const ring=(p,r)=>RINGS[n].map(([x,y])=>p.map((k,i)=>k+(u[i]*x+v[i]*y)*r));
 const lo=ring(a,r),hi=ring(b,tip);
 for(let i=0;i<n;i++){
  const j=(i+1)%n;mesh.tri(lo[i],lo[j],hi[j],light(c,(i/n-.55)*.31));
  if(tip>0)mesh.tri(lo[i],hi[j],hi[i],light(c,(i/n-.52)*.30));
  if(tip>0)mesh.tri(hi[i],hi[j],b,light(c,.18));
 }
}
function body(mesh,x,y,z,w,d,h,c,n,seed,style='stone'){
 const spin=dice(seed,2)*TAU,ca=Math.cos(spin),sa=Math.sin(spin);
 const ratios=style==='leaf'?[[.03,.30],[.32,1],[.70,.88],[.99,.04]]:
   style==='point'?[[0,.76],[.19,1],[.71,.94],[1,.02]]:
   [[0,.63],[.27,1],[.76,.75],[.98,.24]];
 const rows=ratios.map(([q,r],j)=>RINGS[n].map(([a,b],i)=>{
  const k=(.82+dice(seed,i+27*j)*.34)*r,u=a*w*k,v=b*d*k;
  return [x+u*ca-v*sa+w*q*(dice(seed,13)-.5)*.48,y+u*sa+v*ca,z+h*(q+(j===0?0:(dice(seed,i+47*j)-.5)*.13))];
 }));
 bands(mesh,rows,c,seed);
 const top=rows.at(-1);const m=top.reduce((a,p)=>a.map((v,i)=>v+p[i]/n),[0,0,0]);
 for(let i=0;i<n;i++)mesh.tri(top[i],top[(i+1)%n],m,light(c,.17+dice(seed,i+400)*.12));
}
function leaflet(mesh,x,y,z,angle,length,width,rise,c){
 const cs=Math.cos(angle),sn=Math.sin(angle),at=(a,b,h)=>[x+a*cs-b*sn,y+a*sn+b*cs,z+h];
 const a=at(0,0,0),m=at(length*.53,0,rise*.78+.018),b=at(length,0,rise);
 const l=at(length*.46,width,rise*.63),r=at(length*.46,-width,rise*.57);
 mesh.tri(a,l,m,light(c,-.12));mesh.tri(l,b,m,c);mesh.tri(a,m,r,light(c,.19));mesh.tri(m,b,r,light(c,.075));
}
function barkMarks(mesh,zmax,w,seed,bark,form,lean,detail){
 if(detail<2)return;
 for(let i=0;i<(form==='birch'||form==='aspen'?14:8);i++){
  const a=dice(seed,38+i)*TAU,zz=.16+dice(seed,60+i)*(zmax-.23),r=w*mix(1,.6,zz/zmax)*1.06,
   [x,y]=circle(lean*zz/zmax,0,a,r);
  const paper=form==='birch'||form==='aspen';
  leaflet(mesh,x,y,zz,a+Math.PI/2,paper?.072:.025,.012,paper?.014:.16,light(bark,paper?-.54:.21));
 }
}
// A basal tuft fixes the same roots to the ground when the blades are
// clipped. All five layouts grow from that tuft, not from a new anchor.
export function sculptGrass(mesh,variation,climate={},detail=1){
 const style=resourceDesignStyle(variation),turn=variation*TAU;
 const col=resourceInk(climate.index===2?'#bb9757':'#7c974f','#d6e3db',.46*clamp(climate.snowCover??0));
 for(let i=0;i<3;i++){
  const a=i*TAU/3,cs=Math.cos(a),sn=Math.sin(a);
  mesh.tri([-sn*.047,cs*.047,0],[sn*.045,-cs*.045,0],[cs*.076,sn*.076,.085],light(col,-.25));
 }
 const count=detail>0?style.blade:Math.min(style.blade,5);
 for(let i=0;i<count;i++){
  const a=turn+i*2.39996,sx=Math.cos(a),sy=Math.sin(a),spread=(.15+(i%3)*.023)*style.spread,
   h=(.24+(i%3)*.047)*style.height,w=.017+(i%2)*.006;
  const A=[-sy*w,sx*w,.015],B=[sy*w,-sx*w,.015],C=[sx*spread,sy*spread,h];
  if(detail>0){
   if(i===0&&style.blade>=6)leaflet(mesh,C[0],C[1],h,a,.066,.021,.089,'#d6b865');
   const M=[sx*spread*.43,sy*spread*.43,h*.69];
   mesh.tri(A,B,M,light(col,-.13+i*.036));mesh.tri(A,M,C,light(col,-.20+i*.056));mesh.tri(M,B,C,light(col,.24-i*.027));
  }else mesh.tri(A,B,C,light(col,-.23+i*.067));
 }
}
export function sculptResource(mesh,kind,variation=.5,climate={},plant=null,hasFruit=true,deposit=null,detail=1){
 const name=plant?.name?.split(' ')[0]??(kind==='bush'?'Blackberry':'Oak');
 if(kind==='grass')return sculptGrass(mesh,variation,climate,detail);
 // The stripped plant, stump and fresh sapling share one fixed root form.
 // Upper silhouettes use authored proportions plus a sealed design seed.
 const plantedVariation=variation,base=resourceBaseDesign(kind,hasFruit),style=resourceDesignStyle(base?.5:variation);
 if(base)variation=.5;
 else if(['tree','bush','stone','rock','spring','drySpring'].includes(kind)){
  const sink=mesh,maxHeight=kind==='tree'?2:kind==='bush'?.65:.4,lean=kind==='tree'?style.lean:style.lean*.39;
  const at=([x,y,z])=>[x*style.width+z/maxHeight*lean,y*style.depth+z/maxHeight*style.side,z*style.height];
  mesh={tri(a,b,c,col){sink.tri(at(a),at(b),at(c),col);}};
 }
 const seed=seedOf(name,Math.floor(variation*0xffffffff)),m=i=>dice(seed,i),snow=clamp(climate.snowCover??0);
 const p=Object.hasOwn(profile,name)?profile[name]:profile.Oak,form=p.form;
 const foliage=(value=0)=>light(resourceInk(resourceInk(p.leaf,p.fall??'#aa804e',(climate.index===2?.80:climate.blendTo===2?(climate.blend??0)*.55:0)),
  '#d7e5e1',snow*(kind==='tree'?.34:.46)),value);
 const lf=foliage(),low=detail===1;
 if(detail>0){
  const theta=plantedVariation*TAU;
  const frost=snow>.32;
  if(['tree','stump','deadStump','deadTree','sapling'].includes(kind)){
   for(let i=0;i<3;i++){
    const a=theta+i*2.19,r=kind==='sapling'?.066:.129;
    const [x,y]=circle(0,0,a,r);
    taper(mesh,[0,0,.133],[x*1.95,y*1.95,.012],.052,.016,p.bark??'#70523e',4);
    leaflet(mesh,x*1.74,y*1.74,.016,a,.13,.041,.069,frost?'#eef5f5':'#829650');
   }
  }else if(kind==='rock'||kind==='stone'||kind==='fallenTree'){
   for(let i=0;i<3;i++){
    const [x,y]=circle(0,0,theta+i*.47,(kind==='stone'?.232:.313)+i*.032);
    body(mesh,x,y,.036,.082,.055,.068,frost?'#dce4e4':i%2?'#83786e':'#a99e8c',4,seed+i,'rock');
   }
  }else if(kind==='spring'||kind==='drySpring'){
   for(let i=0;i<4;i++){
    const [x,y]=circle(0,0,theta+i*.14,.324);
    leaflet(mesh,x,y,.023,theta+i,.112,.025,.24+i*.047,kind==='spring'?'#869d52':'#ba934f');
   }
  }
 }
 if(kind==='deadTree'||kind==='fallenTree'||kind==='deadStump'){
  const fallen=kind==='fallenTree',stump=kind==='deadStump',spin=variation*TAU;
  const len=(stump?.25:1.32)*style.height,foot=fallen?[-Math.cos(spin)*len*.43,-Math.sin(spin)*len*.43,.14]:[0,0,.012];
  const at=(t,spread=0,z=0)=>[foot[0]+Math.cos(spin)*t*(fallen?1:.12)-Math.sin(spin)*spread,
   foot[1]+Math.sin(spin)*t*(fallen?1:.12)+Math.cos(spin)*spread,foot[2]+z+t*(fallen?.026:1)];
  const bark=resourceInk(p.bark,'#95958b',.64),root=stump?.224:fallen?.121:.133;
  taper(mesh,foot,at(len),root,root*(stump?.68:.58),bark,detail>=2?8:5);
  if(stump){
   for(let i=0;i<(low?3:5);i++){
    const angle=spin+i*TAU/5;
    taper(mesh,[Math.cos(angle)*.27,Math.sin(angle)*.27,.014],at(len*.53),.035,.060,light(bark,-.15),4);
   }
   for(let i=0;i<4;i++){
    const a=spin+i*1.8,[x,y]=circle(.009,-.004,a,.126);
    mesh.tri([x,y,len+.002],[x*.18,y*.18,len+.016],[x+.025,y-.014,len+.006],'#55473d');
   }
   return;
  }
  for(let i=0;i<(low?4:7);i++){
   const j=i%2?1:-1,t=len*(.24+i*.087),span=j*(.12+m(42+i)*.21)*(1-i*.047),
    k=fallen?.11+m(31+i)*.25:.19+m(31+i)*.16;
   const a=at(t),b=at(t+(fallen?.12:k),span,fallen?k:0);
   taper(mesh,a,b,.055-i*.004,.013,light(bark,(m(i)-.5)*.22),4);
   if(detail>=2||i%3===0){const d=at(t+(fallen?.26:k+.12),span*1.37,fallen?k*1.15:0);taper(mesh,b,d,.014,.004,light(bark,.14),4);}
  }
  if(fallen){
   const end=at(len),fungus=at(len*.21,-.083,.08);
   for(let i=0;i<(low?6:10);i++){
    const a=i*TAU/(low?6:10),b=(i+1)*TAU/(low?6:10),side=t=>[-Math.sin(spin)*Math.cos(t),Math.cos(spin)*Math.cos(t),Math.sin(t)];
    const ring=t=>side(t).map((k,j)=>end[j]+k*root*.57);
    mesh.tri(end,ring(a),ring(b),light('#bd9a72',.03+Math.sin(i)*.19));
   }
   body(mesh,...fungus,.09,.056,.07,'#84915c',5,seed,'leaf');
  }
  return;
 }
 if(kind==='tree'||kind==='sapling'){
  const height=p.height*mix(.88,1.11,m(1)),width=p.width*mix(.85,1.13,m(2)),base=(form==='oak'?.13:form==='willow'?.114:form==='spruce'?.069:.080)*mix(.85,1.14,m(10)),
   lean=(m(3)-.5)*.25,spin=m(7)*TAU;
  const trunk=[lean,0,height*(form==='spruce'?.94:.71)];
  taper(mesh,[0,0,0],trunk,base,base*.45,p.bark,low?5:8);
  barkMarks(mesh,trunk[2],base,seed,p.bark,form,lean,detail);
  if(!low&&['oak','willow','alder'].includes(form))for(let i=0;i<4;i++){
   const [x,y]=circle(0,0,spin+i*TAU/4,base*(1.3+m(i)*1.2));
   taper(mesh,[x,y,.012],[0,0,.22],.038,.049,light(p.bark,-.08),4);
  }
  if(form==='spruce'){
   const tiers=(low?4:6)+[0,-1,1,0,1][style.crown];
   for(let j=0;j<tiers;j++){
    const f=j/tiers,z=height*(.20+.71*f),w=width*mix(1,.17,f),n=low?7:11;
    const peak=[lean*(.5+f*.5),0,z+height*mix(.26,.12,f)];
    const tips=RINGS[n].map(([a,b],i)=>{const q=(i%2?.72:1)*mix(.84,1.04,m(j*18+i));return [peak[0]+a*w*q,peak[1]+b*w*q,z+(i%2?.055:-.016)];});
    for(let i=0;i<n;i++){
     const a=tips[i],b=tips[(i+1)%n],col=foliage(m(i+j*26)*.46-.23);
     mesh.tri(a,b,peak,col);
     if(!low){const l=a.map((x,j)=>mix(x,peak[j],.48)),r=b.map((x,j)=>mix(x,peak[j],.48));l[2]+=.006;r[2]+=.006;mesh.tri(l,r,[peak[0],peak[1],peak[2]+.01],resourceInk(col,'#e4edec',snow*.68));}
    }
   }
   return;
  }
  const count=form==='oak'?7:form==='willow'?8:form==='alder'?6:form==='aspen'?5:5;
  const much=Math.max(3,(low?count-2:count)+[0,1,-1,2,-1][style.crown]);
  for(let i=0;i<much;i++){
   const a=spin+i*2.39996,limit=i===0?.11:width*(form==='willow'?mix(.55,.83,m(i+44)):mix(.26,.65,m(i+44)));
   const [x,y]=circle(lean*.65,0,a,limit);
   const z=height*(i===0?.72:form==='birch'||form==='aspen'?mix(.54,.78,m(i+56)):mix(.49,.67,m(i+56)));
   const w=width*(i===0?.69:mix(.32,.57,m(i+72))),d=w*(form==='alder'?.96:.81),long=height*(form==='birch'?.34:form==='willow'?.31:.35);
   taper(mesh,[lean*.45,0,z*.66],[x,y,z+.10],base*(i===0?.49:.36),.008,light(p.bark,-.08),low?4:5);
   if(snow>.27){
    body(mesh,x,y,z-.10+long*.58,w*.78,d*.77,long*.49,resourceInk(lf,'#f1f5fc',snow),5,seed+i*51,'leaf');
   }else if(!low){
    leaflet(mesh,x,y,z+long*.37,a,w*.84,d*.46,long*.23,foliage(.17));
   }
   body(mesh,x,y,z-.10,w,d,long,foliage(m(i+84)*.39-.19),low?5:7,seed+i*193,'leaf');
   if(!low){
    const [u,v]=circle(x,y,a,w*.57);
    body(mesh,u,v,z+(form==='willow'?-.26:long*.21),w*.60,d*.52,long*(form==='willow'?1.03:.69),foliage(m(i+102)*.4-.16),5,seed+i*1531,'leaf');
    for(let j=0;j<(form==='willow'?7:5);j++){
     const dir=a+(j-2.5)*.57,[sx,sy]=circle(x,y,dir,w*(.50+.31*m(i*11+j+18)));
     leaflet(mesh,sx,sy,z+long*(.39+m(j+10)*.22),dir,w*mix(.52,.97,m(j+i*5)),w*(form==='willow'?.125:.216),form==='willow'?-.36:-.036,foliage(m(j+i*8)*.62-.28));
    }
   }
  }
  return;
 }
 if(kind==='bush'){
  const count=hasFruit?style.blade+(low?0:3):low?5:8;
  for(let i=0;i<count;i++){
   const a=i*2.39996+m(7)*TAU,d=p.width*mix(.21,.85,m(i+5)),[x,y]=circle(0,0,a,d);
   const z=p.height*mix(.55,1.04,m(i+21)),stem=form==='grain'?'#a99858':form==='canes'?'#9a6347':'#64543f';
   taper(mesh,[x*.19,y*.19,.018],[x,y,z],form==='grain'?.013:.022,.004,stem,3);
   for(let j=0;j<(low?2:4);j++){
    const f=.25+j*.17,dir=a+(j%2?-.8:.80);
    leaflet(mesh,x*f,y*f,z*f,dir,form==='grain'?.21:.16,form==='grain'?.017:form==='low'?.047:.060,.044,foliage(m(i*8+j+79)*.37-.19));
   }
   if(i%2===0&&snow>.4)body(mesh,x,y,z,.089,.077,.064,'#e9f0eb',4,seed+i,'leaf');
   if(i%2===0&&hasFruit&&form!=='grain')leaflet(mesh,x,y,z,a,.158,.051,.069,foliage(.19));
   if(form==='grain'){
    if(hasFruit)for(let j=0;j<(low?2:4);j++){
     const f=.84+j*.050,dir=a+(j%2?-.9:.90);
     leaflet(mesh,x*f,y*f,z*f,dir,.102,.020,.081,light(p.berry,m(i+j+30)*.30-.1));
    }
   }else{
    const cap=form==='low'?.10:form==='bramble'?.14:.12;
    body(mesh,x,y,z-.054,cap,cap*.79,.11,foliage(m(i+52)*.28-.12),low?4:5,seed+i*193,'leaf');
    if(hasFruit&&(i+m(10))%3<1.75){
     const color=light(p.berry,(m(i+33)-.5)*.37);
     if(form==='canes'||form==='bramble')for(let j=0;j<(low?1:4);j++){
      const [u,v]=circle(x+.064,y-.047,a+j*TAU/4,j===0?.008:.024);
      body(mesh,u,v,z+.037-j*.009,.027,.024,.039,light(color,j*.055),4,seed+i*21+j,'leaf');
     }else body(mesh,x+.051,y-.036,z+.032,.043,.038,.060,color,5,seed+i*101,'leaf');
    }
   }
  }
  return;
 }
 if(kind==='stump'){
  taper(mesh,[0,0,0],[.009,-.004,.249],.215,.146,p.bark??'#79583d',9);
  for(let j=0;j<(low?2:4);j++)for(let i=0;i<9;i++){
   const k=RINGS[9][i],l=RINGS[9][(i+1)%9],r=.149-j*.031,u=r-.031,col=['#a16c45','#e6bf81','#bf8b58','#ddb479'][j];
   const A=[k[0]*r,k[1]*r,.251],B=[l[0]*r,l[1]*r,.251],C=[l[0]*u,l[1]*u,.252],D=[k[0]*u,k[1]*u,.252];
   mesh.tri(A,B,C,col);mesh.tri(A,C,D,col);
  }
  return;
 }
 if(kind==='spring'||kind==='drySpring'){
  const wet=kind==='spring',n=9;
  for(let i=0;i<n;i++){
   const a=i*TAU/n,r=m(i+202)*.058+.27,A=[Math.cos(a)*r,Math.sin(a)*r,.046],B=[Math.cos(a+TAU/n)*r,Math.sin(a+TAU/n)*r,.047];
   mesh.tri([0,0,.036],A,B,wet?light('#5daab0',m(i+13)*.29-.16):light('#6e685a',m(i+17)*.28-.12));
   if(!low||i%2===0)body(mesh,A[0],A[1],.005,mix(.055,.12,m(i+3)),.075,mix(.08,.17,m(i+50)),light('#748778',m(i+26)*.34-.2),5,seed+i,'stone');
  }
  if(wet)for(let j=0;j<(low?1:3);j++){
   const x=-.19+j*.11;
   mesh.tri([x,-.089+j*.086,.052],[x+.168,-.063+j*.086,.053],[x+.029,-.047+j*.086,.053],'#adced0');
  }
  return;
 }
 if(kind==='stone'||kind==='rock'){
  const [w,d,h,bare]=stoneShapes[style.rock],extra=rockColors[deposit];
  const material=extra?.[0]??bare,base=resourceInk(material,'#dbe3de',snow*.20);
  body(mesh,0,0,.007,w,d,h,base,low?6:8,seed);
  for(let i=0;i<(low?1:3);i++){
   const a=m(8)*TAU+i*2.38,[x,y]=circle(0,0,a,w*mix(.55,.88,m(10+i)));
   body(mesh,x,y,0,mix(.08,.17,m(i+21)),mix(.07,.13,m(i+41)),mix(.096,.18,m(i+55)),light(base,m(i+14)*.40-.21),5,seed+i*71);
  }
  if(deposit==='crystal'){
   for(let i=0;i<(low?2:5);i++){
    const [x,y]=circle(-.015,-.014,i*2.396,mix(.02,.18,m(i+201)));
    body(mesh,x,y,h*.54,mix(.040,.070,m(i+24)),.053,mix(.17,.36,m(i+40)),light(extra[1],m(i+17)*.33-.16),6,seed+i*311,'point');
   }
  }else if(extra){
   // Embedded broken seams, not identical gems floating above every boulder.
   const n=low?3:7;
   for(let i=0;i<n;i++){
    const t=(i/(n-1)-.5)*1.64,a=t+m(3)*TAU,[x,y]=circle(0,0,a,w*.63);
    const z=h*mix(.44,.70,m(i+66));body(mesh,x,y,z,.053+(i%2)*.029,.042,.037,light(extra[1],m(i+17)*.49-.23),4,seed+i*177);
   }
  }else if(!low){
   for(let i=0;i<7;i++){
    const a=i*2.3999,[x,y]=circle(0,0,a,w*.58);
    leaflet(mesh,x,y,h*.66,a,.098,.030,.014,light(base,m(i+26)*.64-.31));
   }
  }
  return;
 }
}
export function sculptBundle(mesh,key,variation=.5,detail=1){
 const spec=rawIllustrations[key];if(!spec)return false;
 const [form,col]=spec,seed=seedOf(key,Math.floor(variation*0xffffffff)),m=i=>dice(seed,i);
 if(form==='logs'||form==='bark'){
  for(let i=0;i<4;i++){
   const y=(i%2-.5)*.15,z=.058+Math.floor(i/2)*.102,r=.056;
   taper(mesh,[-.22,y,z],[.22,y-.015,z+.016],r,r*.82,col,6);
   taper(mesh,[.215,y-.015,z+.016],[.225,y-.015,z+.016],r*.77,0,light(col,.43),6);
  }
 }else if(form==='sheaf'){
  for(let i=0;i<7;i++){
   const py=(i-3)*.034;
   taper(mesh,[-.20,py*.72,.035],[.23,py,.092+m(i)*.05],.010,.003,col,3);
   leaflet(mesh,.09,py,.10,m(i+25)*.70-.35,.13,.017,.038,light(col,m(i+2)*.49-.18));
  }
  taper(mesh,[0,-.124,.069],[0,.124,.07],.034,.027,'#6f523b',5);
 }else if(form==='jug'){
  body(mesh,0,0,.005,.15,.14,.22,col,7,seed);
  taper(mesh,[0,0,.15],[0,0,.32],.073,.056,'#d4dbca',7);
  taper(mesh,[0,0,.29],[0,0,.339],.053,.04,'#957049',7);
 }else if(form==='hide'){
  const n=8;
  for(let i=0;i<n;i++){
   const a=i*TAU/n,b=(i+1)*TAU/n;
   mesh.tri([0,0,.106],[Math.cos(a)*.25,Math.sin(a)*.19,.027+m(i)*.058],[Math.cos(b)*.25,Math.sin(b)*.19,.027+m(i+1)*.058],light(col,m(i+21)*.38-.17));
  }
 }else{
  const count=detail===1?4:6;
  for(let i=0;i<count;i++){
   const [x,y]=circle(0,0,i*2.39996,mix(.022,.166,m(i+8))),width=form==='heap'?.15:form==='coins'?.072:mix(.052,.10,m(i+23));
   const h=form==='points'?.23:form==='coins'?.021:form==='heap'?.12:mix(.066,.14,m(i+38));
   body(mesh,x,y,i%2*.024,width,width*.81,h,light(col,m(i)*.42-.18),form==='coins'?8:5,seed+i*321,form==='points'?'point':form==='produce'?'leaf':'stone');
  }
 }
 return true;
}
const spriteBank=new Map(),spriteFaces=new WeakMap(),SIZE=236,UNIT=71,BASE=208;
// Classic view rasterizes the same sculpted forms once per variation.
// Canvas caches keep the shaded detail off the frame-by-frame draw path.
export function drawResourceSprite(ctx,kind,x,y,size,variation,climate,plant=null,hasFruit=true,deposit=null,bundle=null){
 const doc=ctx.canvas?.ownerDocument;
 if(!doc?.createElement||typeof ctx.drawImage!=='function'||!Number.isFinite(size)||size<6)return false;
 const detail=size>=31?2:1,variant=bundle?Math.floor(clamp(variation,0,.999999)*12):resourceBaseDesign(kind,hasFruit)?2:resourceDesignFromRoll(variation),p=plant?.name??'',snow=Math.round((climate?.snowCover??0)*3)/3,
  season=climate?.index??0,seasonTo=climate?.blendTo??season,blend=Math.round((climate?.blend??0)*3)/3;
 const id=[kind,variant,p,+hasFruit,deposit,bundle,detail,snow,season,seasonTo,blend].join('|');
 let sprite=spriteBank.get(id);
 if(!sprite){
  sprite=doc.createElement('canvas');sprite.width=SIZE;sprite.height=SIZE;
  const c=sprite.getContext('2d');if(!c?.createRadialGradient)return false;
  const faces=[],project=p=>[SIZE/2+p[0]*UNIT,BASE+(p[1]*.57-p[2])*UNIT];
  const edge=(a,b,g)=>(b[0]-a[0])*(g[1]-a[1])-(b[1]-a[1])*(g[0]-a[0]);
  const mesh={tri(a,b,d,color){const p=project(a),q=project(b),r=project(d);
   if(Math.abs(edge(p,q,r))<=.006)return;
   faces.push({p,q,r,color,depth:a[1]+b[1]+d[1]+.57*(a[2]+b[2]+d[2])});
  }};
  if(bundle)sculptBundle(mesh,bundle,(variant+.5)/12,detail);
  else sculptResource(mesh,kind,(variant+.5)/5,{snowCover:snow,index:season,blendTo:seasonTo,blend},plant,hasFruit,deposit,detail);
  if(!faces.length)return false;
  const shade=c.createRadialGradient(SIZE/2+4,BASE+2,1,SIZE/2+4,BASE+2,kind==='tree'?36:27);
  shade.addColorStop(0,'#17271bb0');shade.addColorStop(1,'#17271b00');
  c.save();c.translate(SIZE/2+4,BASE+2);c.scale(1,.46);c.translate(-SIZE/2-4,-BASE-2);c.fillStyle=shade;c.fillRect(65,BASE-45,97,90);c.restore();
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {p,q,r,color} of faces){
   c.fillStyle=color;c.strokeStyle=color;c.lineWidth=.55;c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...r);c.closePath();c.fill();c.stroke();
  }
  if(spriteBank.size>=144){const first=spriteBank.keys().next().value,old=spriteBank.get(first);spriteBank.delete(first);old.width=old.height=1;}
  spriteFaces.set(sprite,Float32Array.from(faces.flatMap(f=>[...f.p,...f.q,...f.r])));
  spriteBank.set(id,sprite);
 }else{spriteBank.delete(id);spriteBank.set(id,sprite);}
 const k=size/UNIT,left=x-SIZE*.5*k,top=y-BASE*k;
 if(ctx.contactSprite)ctx.contactSprite(spriteFaces.get(sprite)??[],left,top,k,SIZE);else ctx.drawImage(sprite,left,top,SIZE*k,SIZE*k);
 return true;
}
