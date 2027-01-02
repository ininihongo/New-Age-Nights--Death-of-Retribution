// Client-only visual contact. No object positions, visibility, or access rules
// are changed by a pointer pulse, and nothing is replicated to another player.
export const CONTACT_MS=440;
export function createObjectContacts(){
 let active=null;
 return {
  press(target,now,owner){
   if(target&&target.sel!=='ground'&&target.kind!=='water')
    active={id:target.id,sel:target.sel,kind:target.kind,furniture:target.furniture,inside:target.inside,x:target.x,y:target.y,at:now,owner};
   else active=null;
  },
  sample(now,owner){
   if(!active||active.owner!==owner||now-active.at>=CONTACT_MS){active=null;return null;}
   const phase=Math.max(0,(now-active.at)/CONTACT_MS);
   return {...active,ink:.16*Math.sin(Math.PI*phase)**2};
  }
 };
}
export function contactMatches(pulse,object,...types){
 if(!pulse?.ink||!object||!types.includes(pulse.sel))return false;
 if(pulse.id!=null&&object.id!=null)return pulse.id===object.id;
 return Math.hypot(pulse.x-object.x,pulse.y-object.y)<.08;
}
export function contactPaint(ctx,pulse,object,types,paint){
 if(!contactMatches(pulse,object,...types)){paint();return;}
 ctx.save();
 if('filter' in ctx)ctx.filter='brightness('+(1+pulse.ink)+')';
 paint();
 ctx.restore();
}
export function brightenContact(mesh,from,ink,end=mesh.used??mesh.values.length){
 const packed=!!mesh.exactRange,values=packed?mesh.exactRange(from,end):mesh.values,base=packed?0:from,limit=packed?end-from:end;
 for(let i=base+3;i<limit;i+=6)for(let j=0;j<3;j++){
  const k=i+j,v=values[k],tag=j===0&&v>=2?Math.floor(v):0;
  const color=tag?(v-tag)*2:v,lit=Math.min(1,color*(1+ink)+ink*.04);
  values[k]=tag?tag+lit*.5:lit;
 }
 if(packed)mesh.updateRange(from,values);
}
export function appendContact(mesh,source,start,end,ink){
 if(mesh.copyVertexRange)mesh.copyVertexRange(source,start,end);
 for(let i=start;i<end;i+=18){
  if(!mesh.copyVertexRange)for(let k=i;k<i+18;k++)mesh.values.push(source.values[k]);
  mesh.layers.push(source.layers[i/18]);mesh.opacity.push(source.opacity[i/18]??1);
 }
 brightenContact(mesh,(mesh.used??mesh.values.length)-end+start,ink);
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
function rayTriangle(origin,direction,a,b,c){
 const e=diff(b,a),f=diff(c,a),p=cross(direction,f),det=dot(e,p);
 if(Math.abs(det)<1e-8)return Infinity;
 const d=diff(origin,a),u=dot(d,p)/det;
 if(u< -1e-6||u>1+1e-6)return Infinity;
 const q=cross(d,e),v=dot(direction,q)/det;
 if(v< -1e-6||u+v>1+1e-6)return Infinity;
 const t=dot(f,q)/det;
 return t>0?t:Infinity;
}
export function renderedBounds(mesh,start=0,end=mesh.used??mesh.values.length){
 const data=mesh.exactRange?.(start,end),v=data??mesh.values,base=data?0:start,limit=data?end-start:end,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=base;i<limit;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[i+j]);hi[j]=Math.max(hi[j],v[i+j]);}
 return {mesh,start,end,lo,hi,...(data?{data}:null)};
}
export function rayMeshContact(ray,part,max=Infinity){
 if(!ray||!part)return Infinity;
 const {mesh,start,end,lo,hi}=part,{origin,direction}=ray;
 let a=0,b=max;
 for(let i=0;i<3;i++){
  const x=origin[i],d=direction[i];
  if(Math.abs(d)<1e-9){if(x<lo[i]||x>hi[i])return Infinity;continue;}
  const u=(lo[i]-x)/d,v=(hi[i]-x)/d;
  a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));
 }
 if(a>b)return Infinity;
 const data=part.data??mesh.exactRange?.(start,end),v=data??mesh.values,base=data?0:start,limit=data?end-start:end;
 let t=max,result=Infinity;
 for(let i=base;i<limit;i+=18){
  const q=rayTriangle(origin,direction,[v[i],v[i+1],v[i+2]],[v[i+6],v[i+7],v[i+8]],[v[i+12],v[i+13],v[i+14]]);
  if(q<t){t=q;result=q;}
 }
 return result;
}
export function triangleContact(x,y,a,b,c){
 const u=b[0]-a[0],v=b[1]-a[1],w=c[0]-a[0],z=c[1]-a[1],d=u*z-v*w;
 if(Math.abs(d)<1e-8)return false;
 const p=x-a[0],q=y-a[1],s=(p*z-q*w)/d,t=(u*q-v*p)/d;
 return s>=-1e-6&&t>=-1e-6&&s+t<=1+1e-6;
}
// The low-detail Classic marks use exactly the same authored fills and
// strokes for picking. No full framebuffer copy or pixel readback is needed.
export function createFlatContact(x,y,doc=null){
 let path=[],hit=false;
 const poses=[];

 const oval=(u,v,w,h)=>{ if(((x-u)/Math.max(.001,w))**2+((y-v)/Math.max(.001,h))**2<=1)hit=true; };
 const line=(a,b,w)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],m=dx*dx+dy*dy;
  if(!m)return;
  const t=((x-a[0])*dx+(y-a[1])*dy)/m;
  if(t>=0&&t<=1&&Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<=w*.5)hit=true;
 };
 return {
  canvas:{ownerDocument:doc},lineWidth:1,fillStyle:'',
  save(){poses.push([x,y,this.lineWidth,this.fillStyle]);},
  restore(){const prior=poses.pop();if(prior)[x,y,this.lineWidth,this.fillStyle]=prior;},
  transform(a,b,c,d,e,f){
   const det=a*d-b*c;if(Math.abs(det)<1e-9){x=y=Infinity;return;}
   const px=x-e,py=y-f;
   x=(px*d-py*c)/det;y=(py*a-px*b)/det;
  },
  beginPath(){path=[];},moveTo(a,b){path=[[a,b]];},

  lineTo(a,b){path.push([a,b]);},closePath(){},arc(u,v,r){oval(u,v,r,r);},ellipse:oval,
  fillRect(u,v,w,h){if(x>=u&&x<=u+w&&y>=v&&y<=v+h)hit=true;},
  fill(){
   for(let i=2;!hit&&i<path.length;i++)if(triangleContact(x,y,path[0],path[i-1],path[i]))hit=true;
  },
  stroke(){for(let i=1;!hit&&i<path.length;i++)line(path[i-1],path[i],this.lineWidth);},
  drawImage(){},
  contactSprite(faces,left,top,scale,size=220){
   const u=(x-left)/scale,v=(y-top)/scale;
   if(u<0||u>size||v<0||v>size)return;
   for(let i=0;i<faces.length;i+=6)if(triangleContact(u,v,[faces[i],faces[i+1]],[faces[i+2],faces[i+3]],[faces[i+4],faces[i+5]])){hit=true;return;}
  },
  hit:()=>hit
 };
}

// A small input-only halo gives naturally thin meshes (especially grass)
// a usable target. Exact visible silhouettes always take precedence.
export function resourceContactGrace(kind,px,py,x,y,scale){
 if(!kind||['water','ice','spring','snowCover','clear'].includes(kind)||!Number.isFinite(px+py+x+y+scale)||scale<8)return Infinity;
 const fine=['grass','reed','wheat','sapling','stump','herb','wildflower'].includes(kind);
 const w=Math.min(25,Math.max(7,scale*(fine?.46:.34)));
 const h=Math.min(22,Math.max(6,scale*(fine?.40:.29)));
 const d=Math.hypot((px-x)/w,(py-y)/h);
 return d<=1?d:Infinity;
}
