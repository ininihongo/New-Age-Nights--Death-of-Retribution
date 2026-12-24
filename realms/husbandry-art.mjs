import {motionTraits} from './procedural-locomotion.mjs';
import {animal,gaitRise} from './faceted-fauna.mjs';
import {LIVESTOCK,livestockSize} from './husbandry.mjs';

const coat=n=>n.animal==='chicken'&&n.sex==='male'?'#9e5428':tint(LIVESTOCK[n.animal]?.color??'#b5946e',n.traits?.coat??n.coatTrait??.5);
function tint(hex,blend){
 const bump=Math.round((blend-.5)*37);
 return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)+bump)).toString(16).padStart(2,'0')).join('');
}
 // The walking pose follows actual displayed displacement, including slow
// approach, herding and the first step after a forage stop.
const step=(n,t)=>Number.isFinite(n.stride)?Math.sin(n.gait??0)*Math.min(1,n.stride*2.6)*(n.activity==='Fleeing'?.17:.10):
 ['Roaming','Fleeing','Regrouping','Approaching held food'].includes(n.activity)||/^(Walking|Following)/.test(n.activity??'')?Math.sin(t*10+(n.x+n.y)*.4)*(n.activity==='Fleeing'?.145:.085):0;
const nibble=(n,t)=>['Grazing','Pecking','Browsing','Rooting','Drinking','Wallowing','Dust bathing','Sampling held food'].includes(n.activity)? .14+.05*Math.sin(t*7):0;

// The torso, tapered neck and slim muzzle share a connected profile in both views.
function horseProfile(n,t){
 const low=nibble(n,t),bend=low?low*2.5+.17:n.wounds>7||n.illness>8?.10:0;
 return {base:[.30,.79],crest:[.43+bend*.19,1.02-bend*.37],
  poll:[.58+bend*.34,1.26-bend],muzzle:[.84+bend*.31,1.085-bend*.94]};
}
function classicHorseHead(ctx,n,x,y,m,t,oval){
 const {base,crest,poll,muzzle}=horseProfile(n,t),color=coat(n);
 const forward=(Math.sign(n.aimX||n.face||1))*(.50+.50*Math.abs(n.aimX??1));
 const at=(p,shift=0)=>[x+forward*m*p[0],y-m*(p[1]*.68+shift)];
 const side=(a,b,r1,r2,ink)=>{
  const u=at(a),v=at(b),dx=v[0]-u[0],dy=v[1]-u[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  ctx.fillStyle=ink;ctx.beginPath();
  ctx.moveTo(u[0]+nx*r1*m,u[1]+ny*r1*m);ctx.lineTo(v[0]+nx*r2*m,v[1]+ny*r2*m);
  ctx.lineTo(v[0]-nx*r2*m,v[1]-ny*r2*m);ctx.lineTo(u[0]-nx*r1*m,u[1]-ny*r1*m);ctx.closePath();ctx.fill();
 };
 side([base[0]-.032,base[1]-.16],crest,.20,.13,color);
 side(base,crest,.17,.13,color);
 side(crest,poll,.13,.076,color);
 side([base[0]-.075,base[1]+.10],[crest[0]-.074,crest[1]+.08],.038,.037,tint(color,.03));
 side([crest[0]-.074,crest[1]+.08],[poll[0]-.051,poll[1]+.075],.037,.035,tint(color,.03));
 side(poll,muzzle,.102,.060,color);
 const [hx,hy]=at(poll),[mx,my]=at(muzzle);
 oval(hx,hy,m*.087,m*.087,color);oval(mx,my,m*.061,m*.056,'#514034');
 oval(hx-forward*m*.037,hy-m*.094,m*.029,m*.083,tint(color,.13));
 oval(hx+forward*m*.015,hy-m*.089,m*.025,m*.070,tint(color,.29));
 oval(hx+forward*m*.058,hy+m*.017,m*.019,m*.021,'#37261e');
}
export function saddleHeight(n,detail){
 const {run,tempo,seed,effort}=motionTraits(n),stride=n.stride??0;
 const phase=(n.gait??0)*1.05*tempo+seed;
 const rise=detail?Math.min(1,stride*2.5)*(.014-.014*Math.cos((n.gait??0)*2.34-.65)):0;
 return livestockSize(n)*.753*(1.055+rise+gaitRise(phase,run,Math.min(1,stride*2.6)*effort*1.12));
}
export function addReliefLivestock(mesh,n,h,t){
 // The mounted pose seats the hips at about one world unit on a mature horse.
 const m=livestockSize(n)*(n.animal==='horse'?.753:1),u=n.aimX??1,v=n.aimY??0;
 const horse=n.animal==='horse',beat=(n.gait??0)*(horse?1.17:1.65);
 const rise=n.footPlacement?Math.min(1,(n.stride??0)*2.5)*(.014-.014*Math.cos(beat*2-.65)):0;
 const uneasy=n.wounds>7||n.illness>8||n.symptoms?.includes('Listless');
 const bend=horse?1.26-horseProfile(n,t).poll[1]:nibble(n,t)+(uneasy?.065:0);
 animal(mesh,n,h+rise*m,h,Math.atan2(v,u),m,t,n.animal,coat(n),bend);
}
export function drawClassicLivestock(ctx,n,x,y,z,t){
 const m=z*livestockSize(n),go=n.aimX??1,moving=step(n,t),s=n.animal==='chicken',b=n.animal==='cattle';
 const oval=(a,c,w,d,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(a,c,Math.max(.6,w),Math.max(.35,d),0,0,2*Math.PI);ctx.fill();};
 const horse=n.animal==='horse',pig=n.animal==='pig',goat=n.animal==='goat';
 const base=s?.22:horse?.35:pig?.17:.25, wide=s?.23:b?.43:horse?.42:pig?.37:.33;
 oval(x,y,m*wide,m*.12,'#3e382872');
 for(const e of [-1,1]){
  ctx.strokeStyle=s?'#9a713a':'#5a4c45';ctx.lineWidth=Math.max(1,m*.072);ctx.beginPath();
  ctx.moveTo(x+e*m*wide*.64,y-m*.17);ctx.lineTo(x+e*m*(wide*.64+moving),y+m*.03);ctx.stroke();
 }
 oval(x,y-m*base,m*wide,m*(s?.19:.24),coat(n));
 if(horse){
  oval(x-Math.sign(go||1)*m*.39,y-m*.26,m*.045,m*.19,'#392822');
  classicHorseHead(ctx,n,x,y,m,t,oval);return;
 }
 const hx=x+Math.sign(go||1)*m*wide*.94,hy=y-m*(base+.16-nibble(n,t)-(n.wounds>7||n.illness>8||n.symptoms?.includes('Listless')?.055:0));
 oval(hx,hy,m*.15,m*.15,s?'#ead3a4':b?'#80563c':'#b8a689');
 if(s){oval(hx+Math.sign(go||1)*m*.15,hy+m*.02,m*.07,m*.048,'#e4ac39');if(n.sex==='male')oval(hx,hy-m*.14,m*.07,m*.05,'#a44531');}
 if(b)oval(x-m*.13,y-m*.29,m*.13,m*.14,'#e2c6a5');
 if(pig)oval(hx+Math.sign(go||1)*m*.14,hy+m*.045,m*.09,m*.067,'#a65e58');
 if(goat)oval(hx-m*.04,hy-m*.15,m*.095,m*.045,'#e2cda2');
 oval(hx+Math.sign(go||1)*m*.065,hy-m*.03,m*.022,m*.022,'#423624');
}


// Only connect two visible actors from the same scene. A rope is never
// projected through fog to disclose its handler's hidden position.
export function livestockLeashPairs(scene){
 const seen=new Map();
 for(const row of scene)if(row.seen&&row.alpha>.05)seen.set(row.o.id,row);
 const pairs=[];
 for(const row of scene){
  const n=row.o,lead=n.campLeash??n.civicLeash,a=row.seen&&n.animal&&lead&&seen.get(lead);
  if(!a||n.campLeash&&!a.o.creature||a.o.dead||a.o.hp<=0||(n.inside??null)!==(a.o.inside??null))continue;
  const d=Math.hypot(n.x-a.o.x,n.y-a.o.y);
  if(d<=.12||d>3.25)continue;
  pairs.push({animal:n,handler:a.o,alpha:Math.min(row.alpha,a.alpha)});
 }
 return pairs;
}
function leashWorldEnds(n,a,az,nz){
 const dx=n.x-a.x,dy=n.y-a.y,d=Math.hypot(dx,dy)||1,u=dx/d,v=dy/d;
 const aimX=n.aimX??u,aimY=n.aimY??v,m=livestockSize(n);
 const neck=({chicken:.54,cattle:.64,horse:.75,pig:.38,goat:.57,sheep:.56})[n.animal]??.52;
 const lead=({chicken:.17,cattle:.28,horse:.30,pig:.21,goat:.23,sheep:.24})[n.animal]??.22;
 return [[a.x+u*.21-v*.12,a.y+v*.21+u*.12,az+.59],
         [n.x+aimX*m*lead,n.y+aimY*m*lead,nz+neck*m]];
}
export function drawClassicLivestockLeash(ctx,pair,X,Y,scale){
 const [a,b]=leashWorldEnds(pair.animal,pair.handler,0,0);
 const ax=X(a[0]),ay=Y(a[1])-a[2]*scale,bx=X(b[0]),by=Y(b[1])-b[2]*scale;
 ctx.save();ctx.globalAlpha=pair.alpha;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo((ax+bx)/2,(ay+by)/2+Math.min(8,scale*.23),bx,by);
 ctx.strokeStyle='#43311f';ctx.lineWidth=Math.max(1.5,scale*.085);ctx.stroke();
 ctx.strokeStyle='#d2a866';ctx.lineWidth=Math.max(.9,scale*.047);ctx.stroke();ctx.restore();
}
export function addReliefLivestockLeash(mesh,pair,height){
 const {animal,handler,alpha}=pair;
 const [a,b]=leashWorldEnds(animal,handler,height(handler),height(animal));
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
 const w=.026,side=[-dy*w/len,dx*w/len,0],up=[0,0,w];
 const at=f=>[a[0]+f*dx,a[1]+f*dy,a[2]+f*(b[2]-a[2])-4*f*(1-f)*Math.min(.15,len*.09)];
 const edge=(p,v,k)=>p.map((q,i)=>q+v[i]*k);
 for(let i=0;i<4;i++){
  const p=at(i/4),q=at((i+1)/4);
  for(const [v,color] of [[side,'#c89e61'],[up,'#a47a48']]){
   const ends=[edge(p,v,-1),edge(p,v,1),edge(q,v,1),edge(q,v,-1)];
   const [A,B,C,D]=ends;mesh.tri(A,B,C,color,alpha);mesh.tri(A,C,D,color,alpha);
  }
 }
}
