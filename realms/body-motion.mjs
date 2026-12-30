// Renderer-local articulated bodies. Fixed-length links are solved with
// position constraints at 90 Hz. Gameplay still owns the root, hit tests,
// countdowns, loot and the decision to revive or remove an actor.
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.sqrt(dot(a,a));
const unit=a=>mul(a,1/(norm(a)||1));
const mix=(a,b,u)=>plus(mul(a,1-u),mul(b,u));
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const ease=u=>u*u*(3-2*u);
const dt=1/90;
function frame(a,b,reference){
 const z=unit(minus(b,a)),v=cross(z,reference);
 const x=unit(norm(v)<.001?cross(z,Math.abs(z[2])<.7?[0,0,1]:[1,0,0]):v);
 return [x,cross(z,x),z];
}
function build(mesh,o,hit){
 const values=mesh.values,rig=mesh.captureBones,limbs=mesh.captureLimbs;
 const yaw=Math.atan2(o.aimY??0,o.aimX??1),front=[Math.cos(yaw),Math.sin(yaw),0],side=[-front[1],front[0],0];
 let size=.08,rear=0,nose=0;
 for(let i=0;i<values.length;i+=6){
  size=Math.max(size,values[i+2]);
  const u=front[0]*values[i]+front[1]*values[i+1];rear=Math.min(rear,u);nose=Math.max(nose,u);
 }
 const quad=!!(o.wild||o.animal)&&!String(o.creature??'').includes('Goblin');
 const local=(x,y,z)=>plus(plus(mul(front,x),mul(side,y)),[0,0,z*size]);
 const nodes=[],constraints=[],bones=[];
 function node(at,r,mass=1){
  const i=nodes.length,p=at.slice();
  const later=dot(side,p),d=hit??mul(front,-1);
  const velocity=plus(mul(d,(p[2]/size-.28)*1.77),mul(side,(quad?.94:.37)*p[2]/size+later*.7));
  velocity[2]=.13+later*.75;
  nodes.push({p,bind:at.slice(),prev:minus(p,mul(velocity,dt)),r:r*size,w:1/mass});
  return i;
 }
 const pos=i=>nodes[i].p;
 function link(a,b,paint=true,lo=1,hi=1){
  const length=norm(minus(pos(a),pos(b)));
  if(length<1e-6)return;
  constraints.push({a,b,lo:lo*length,hi:hi*length});
  if(paint)bones.push({a,b});
 }
 const hip=node(rig.pelvis?.[0]??(quad?local(rear*.48,0,.51):local(0,0,.41)),quad?.16:.11,4);
 const chest=node(rig.chest?.[1]??(quad?local(nose*.38,0,.59):local(0,0,.696)),quad?.18:.129,4);
 const head=node(rig.head?.[1]??(quad?local(nose*.83,0,.79):local(.025*size,0,.92)),.108,1.55);
 link(hip,chest);link(chest,head);link(hip,head,false,.85,1.03);
 const roots=[],ends=[];
 for(let leg=0;leg<2;leg++)for(const sign of [-1,1]){
  const suffix=sign<0?'.R':'.L',arm=!!leg;
  const upper=rig[(arm?'upper_arm':'thigh')+suffix],lower=rig[(arm?'forearm':'shin')+suffix];
  const captured=limbs[(arm?'arm':'leg')+sign];
  const x=quad?(arm?nose*.35:rear*.48):0;
  const y=sign*size*(quad?.13:arm?.185:.095);
  const root=node(upper?.[0]??captured?.[0]??local(x,y,quad?.54:arm?.64:.414),.068,1.7);
  const mid=node(lower?.[0]??captured?.[1]??local(x+(arm?-.048:.047)*size,y*1.14,quad?.29:arm?.49:.245),.054);
  const end=node(lower?.[1]??captured?.[2]??local(x,y*1.21,quad?.065:arm?.34:.071),arm&&!quad?.052:.063,.72);
  roots.push(root);ends.push(end);
  link(root,mid);link(mid,end);link(root,end,false,.39,1.04);
  link(root,arm?chest:hip,false);link(root,arm?hip:chest,false);
  link(arm?chest:hip,mid,false,.47,1.37);
  if(!quad&&rig['foot'+suffix]&&!arm)link(end,node(rig['foot'+suffix][1],.035,.45));
 }
 for(let i=1;i<roots.length;i++)for(let j=0;j<i;j++)link(roots[i],roots[j],false);
 link(roots[2],head,false,.76,1.16);link(roots[3],head,false,.76,1.16);
 link(ends[0],ends[1],false,.43,3.2);
 const reference=()=>unit(minus(pos(roots[3]),pos(roots[2])));
 for(const b of bones)b.frame=frame(pos(b.a),pos(b.b),reference());
 const points=[],unique=new Map(),indices=[];
 for(let i=0;i<values.length;i+=6){
  const v=values.slice(i,i+3),key=v.join(',');
  if(!unique.has(key)){
   const rows=[];
   for(const b of bones){
    const d=minus(v,pos(b.a)),axis=minus(pos(b.b),pos(b.a));
    const off=minus(d,mul(axis,clamp(dot(d,axis)/dot(axis,axis),0,1)));
    const r=dot(off,off)+size*size*.00045;
    rows.push({b,weight:1/(r*r),local:b.frame.map(a=>dot(a,d))});
   }
   const nearest=rows.sort((a,b)=>b.weight-a.weight).slice(0,3);
   const sum=nearest.reduce((n,a)=>n+a.weight,0);
   for(const r of nearest)r.weight/=sum;
   unique.set(key,points.length);points.push({v,nearest});
  }
  indices.push(unique.get(key));
 }
 return {nodes,constraints,bones,points,indices,mesh,reference,size,age:0,lag:0};
}
function advance(body,seconds,ground,air){
 const {nodes,constraints,size}=body;
 body.lag+=seconds;
 while(body.lag>=dt&&body.age<2.45){
  body.lag-=dt;body.age+=dt;
  for(const n of nodes){
   const p=n.p,old=n.prev;n.prev=p.slice();
   for(let i=0;i<3;i++)p[i]+=(p[i]-old[i])*(air?.984:.993);
   p[2]-=9.81*dt*dt;
   if(n.sx==null||Math.abs(n.sx-p[0])+Math.abs(n.sy-p[1])>.022||air||body.air!==air){
    n.floor=ground(p[0],p[1])+n.r;n.sx=p[0];n.sy=p[1];
   }
  }
  body.air=air;
  for(let it=0;it<7;it++){
   for(const c of constraints){
    const a=nodes[c.a],b=nodes[c.b],v=minus(b.p,a.p),l=norm(v);
    if(l<1e-8)continue;
    const f=(l-clamp(l,c.lo,c.hi))/(l*(a.w+b.w));
    for(let k=0;k<3;k++){a.p[k]+=v[k]*a.w*f;b.p[k]-=v[k]*b.w*f;}
   }
   // The flight path is authoritative. Let the limbs rotate freely
   // around the pelvis, then return control to gravity at touchdown.
   const p=nodes[0].p;
   if(air)p[2]+=(nodes[0].bind[2]-p[2])*.32;
   const gap=Math.hypot(p[0],p[1]);
   if(gap>size*.32){const f=size*.32/gap;p[0]*=f;p[1]*=f;}
   for(const n of nodes)if(n.p[2]<n.floor){
    n.p[2]=n.floor;
    n.prev[2]=n.floor;
    for(let k=0;k<2;k++)n.prev[k]+=(n.p[k]-n.prev[k])*.42;
   }
  }
 }
}
function deform(body,blend){
 const {bones,nodes,points,mesh,indices}=body;
 const ref=body.reference();
 for(const b of bones)b.frame=frame(nodes[b.a].p,nodes[b.b].p,ref);
 for(const p of points){
  let v=[0,0,0];
  for(const {b,local,weight} of p.nearest){
   const origin=nodes[b.a].p;
   for(let j=0;j<3;j++)v[j]+=weight*(origin[j]+b.frame[0][j]*local[0]+b.frame[1][j]*local[1]+b.frame[2][j]*local[2]);
  }
  p.out=mix(p.v,v,blend);
 }
 for(let i=0;i<indices.length;i++){
  const v=points[indices[i]].out;
  for(let j=0;j<3;j++)mesh.values[6*i+j]=v[j];
 }
}
export function createBodyMotion(){
 const bodies=new Map(),flight=new Map();
 let scope;
 return function draw(mesh,o,h,clock,now,realm,ground,make){
  if(scope!==realm){bodies.clear();flight.clear();scope=realm;}
  const corpse=o.corpse,dead=!!corpse,down=o.rescue?.state==='downed';
  const rise=o.elementalRise,launched=rise?.to>clock&&rise.from<=clock&&!(o.subclassPierVaultUntil>clock);
  const inAir=!dead&&(launched||o.subclassWingLift>.04||o.subclassRopeLift>.04);
  const key=dead?'body:'+o.id:o.id;
  if(inAir&&!flight.has(key))flight.set(key,now);
  if(!inAir)flight.delete(key);
  if(flight.size>256)flight.delete(flight.keys().next().value);
  const prone=o.elementalStatuses?.prone?.until>clock;
  const hit=o.bodyImpulse,impact=hit&&clock>=hit.at&&clock-hit.at<.36;
  const authoritative=Number.isFinite(o.ragdollUntil)&&Number.isFinite(o.ragdollRecoverAt);
  const locked=authoritative&&clock<o.ragdollUntil,settling=locked&&clock<o.ragdollRecoverAt;
  const active=dead||down||prone||impact||launched||settling||inAir&&now-flight.get(key)>=1.5;
  let body=bodies.get(key);
  if(!active&&!locked&&Number.isFinite(body?.authorityUntil)&&clock>=body.authorityUntil){bodies.delete(key);return false;}
  if(!active&&!locked&&!body)return false;
  if(!dead&&(o.livestockMount||o.ghost||o.subclassSwimPose||o.rescue&& !down||o.bed)){
   bodies.delete(key);return false;
  }
  if(body&&(now<body.last||now-body.last>1&& !dead||body.dead&&!dead)){
   bodies.delete(key);body=null;
  }
  if(!body){
   if(!active&&!locked)return false;
   const angle=corpse?.angle??Math.atan2(o.aimY??0,o.aimX??1);
   const model=dead?{id:key,name:corpse.name,...(corpse.livestock?{animal:corpse.wild,...corpse.portrait}:corpse.wild?{wild:corpse.wild}:corpse.person?{}:{creature:corpse.hostileType??corpse.name}),...corpse.model,aimX:Math.cos(angle),aimY:Math.sin(angle)}:o;
   const source=make({...model,x:0,y:0,dead:false,rescue:null,hp:10,rest:null,footPlacement:null,
    elementalStatuses:null,elementalRise:null,stride:0,gait:0,combatCue:null,presentation:null,guardHeld:false,weapon:null,offhand:null,backWeapon:null,hipWeapon:null,pack:{},gearEquipped:{}});
   if(!source.values.length)return false;
   const impulse=impact?unit([hit.x,hit.y,0]):null;
   body=build(source,model,impulse);
   if(bodies.size>=96){
    // Prefer offscreen entries to avoid re-simulating the same crowded battlefield.
    let victim;
    for(const [k,b] of bodies)if(now-b.last>.25){victim=k;break;}
    if(victim===undefined)return false;
    bodies.delete(victim);
   }
   bodies.set(key,body);body.last=now;body.dead=dead;
   if(dead&&(!Number.isFinite(corpse.fellAt)||clock-corpse.fellAt>.8))advance(body,2.46,ground,false);
  }
  if(dead)body.dead=true;
  if(locked)body.authorityUntil=o.ragdollUntil;else if(active)delete body.authorityUntil;
  if(impact&&body.impact!==hit.at){
   if(body.impact!=null||body.age>.02){
    const push=unit([hit.x,hit.y,0]);
    for(const n of body.nodes)n.prev=minus(n.p,mul(push,dt*(n.bind[2]/body.size)*1.6));
    body.age=0;body.lag=0;
   }
   body.impact=hit.at;
  }
  if(active)body.recover=null;
  else body.recover??=now;
  const blend=active?1:locked?1-ease(clamp((clock-o.ragdollRecoverAt)/Math.max(.001,o.ragdollUntil-o.ragdollRecoverAt),0,1)):1-ease(clamp((now-body.recover)/.52,0,1));
  if(!blend){bodies.delete(key);return false;}
  const age=body.age;
  if(inAir){body.age=Math.min(body.age,.9);body.lag=Math.min(dt,body.lag);}
  advance(body,Math.min(.11,now-body.last),ground,inAir);
  body.last=now;
  if(!body.ready||age!==body.age||!active){
   deform(body,blend);body.ready=true;
   // Keep the outside of the skinned mesh above the contact plane,
   // including boots, long hair and broad animal shoulders.
   const m=body.mesh.values;
   let low=0;
   for(let i=2;i<m.length;i+=6)low=Math.min(low,m[i]);
   const lift=clamp(-low,0,body.size*.115);
   if(lift>0&&!inAir)for(let i=2;i<m.length;i+=6)m[i]+=lift;
   if(dead&&body.age>=2.45){
    body.points=null;body.indices=null;body.mesh.captureBones=null;body.mesh.captureLimbs=null;
   }
  }
  const at=mesh.values.length;
  mesh.append(body.mesh);
  for(let i=at;i<mesh.values.length;i+=6){mesh.values[i]+=o.x;mesh.values[i+1]+=o.y;mesh.values[i+2]+=h;}
  return true;
 };
}
