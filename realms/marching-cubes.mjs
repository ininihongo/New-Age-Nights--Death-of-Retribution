// Original face-connected Marching Cubes. Samples are signed field values,
// positive inside; corners/edges use a global Cartesian lattice. Ambiguous
// shared faces are decided consistently by the bilinear asymptotic decider,
// rather than selecting a triangle table row separately inside each cube.
const C=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const E=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
// Canonical face winding: the minimum world-plane corner first, followed by
// increasing first in-plane axis, then increasing second. Two cubes sharing
// a face therefore agree even when the determinant is exactly zero.
const F=[
 [[0,1,2,3],[0,1,2,3]],[[4,5,6,7],[4,5,6,7]],
 [[0,1,5,4],[0,9,4,8]],[[3,2,6,7],[2,10,6,11]],
 [[0,3,7,4],[3,11,7,8]],[[1,2,6,5],[1,10,5,9]]
];
const norm=(x,y,z)=>{const l=Math.hypot(x,y,z);return l>1e-20?[x/l,y/l,z/l]:[0,0,0];};
export function marchingCubes({sample,origin=[0,0,0],cells,spacing=1,iso=0,materialAt=null,indexedVertices=false,maxCells=262144}={}){
 if(typeof sample!=='function'||!cells||cells.length!==3||cells.some(v=>!Number.isSafeInteger(v)||v<0)||
    origin.length!==3||origin.some(v=>!Number.isFinite(v))||!(spacing>0&&Number.isFinite(spacing))||!Number.isFinite(iso))
   throw new TypeError('Marching cubes expects finite coordinates, scalar sample, cell counts and positive spacing.');
 const [nx,ny,nz]=cells,n=nx*ny*nz;
 if(n>maxCells||!Number.isSafeInteger(n))throw new RangeError('Marching cubes cell budget exceeded.');
 if(!n)return {positions:new Float32Array(),normals:new Float32Array(),materials:materialAt?[]:null,triangleCount:0,cellCount:n};
 // World-grid integer indexing avoids arithmetic drift at shared chunk edges.
 const grid=origin.map(v=>Math.round(v/spacing)),aligned=origin.every((v,i)=>Math.abs(v-grid[i]*spacing)<1e-7*spacing);
 const coord=(axis,i)=>aligned?(grid[axis]+i)*spacing:origin[axis]+i*spacing;
 const sx=nx+3,sy=ny+3,sz=nz+3,plane=sx*sy;
 // A one-sample halo gives matching gradients on adjacent chunk boundaries.
 // Stamps permit lazy halo sampling: most solid/empty cube corners need no gradients.
 const total=plane*sz;
 if(total>8*(maxCells+64))throw new RangeError('Marching cubes lattice budget exceeded.');
 const scalars=new Float64Array(total),stamps=new Uint8Array(total);
 const idx=(i,j,k)=>(k+1)*plane+(j+1)*sx+i+1;
 function at(i,j,k){
  const id=idx(i,j,k);
  if(!stamps[id]){
   const value=Number(sample(coord(0,i),coord(1,j),coord(2,k)))-iso;
   if(!Number.isFinite(value))throw new TypeError('Marching cubes sample must return finite scalar values.');
   scalars[id]=value;stamps[id]=1;
  }
  return scalars[id];
 }
 const positions=[],normals=[],materials=materialAt?[]:null,vertexIds=indexedVertices?[]:null;
 const vals=new Float64Array(8),edgeVerts=new Array(12),adj=Array.from({length:12},()=>[]);
 const used=new Uint8Array(12),sharedEdges=new Map();
 function emit(a,b,c){
  const p=a.p,q=b.p,r=c.p;
  const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  if(Math.hypot(x,y,z)<=spacing*spacing*1e-10)return;
  const d=x*(a.n[0]+b.n[0]+c.n[0])+y*(a.n[1]+b.n[1]+c.n[1])+z*(a.n[2]+b.n[2]+c.n[2]);
  if(d<0){[b,c]=[c,b];x=-x;y=-y;z=-z;}
  const fallback=norm(x,y,z);
  for(const v of [a,b,c]){
   positions.push(...v.p);
   const hasNormal=v.n[0]||v.n[1]||v.n[2];
   normals.push(...(hasNormal?v.n:fallback));
   if(vertexIds)vertexIds.push(hasNormal?v.id:-1);
  }
  if(materials)materials.push(materialAt((p[0]+q[0]+r[0])/3,(p[1]+q[1]+r[1])/3,(p[2]+q[2]+r[2])/3));
 }
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  let mask=0;
  for(let a=0;a<8;a++){const [u,v,w]=C[a];const value=at(i+u,j+v,k+w);vals[a]=value;if(value>=0)mask|=1<<a;}
  if(!mask||mask===255)continue;
  used.fill(0);edgeVerts.fill(null);for(const a of adj)a.length=0;
  const vertex=e=>{
   if(edgeVerts[e])return edgeVerts[e];
   let [a,b]=E[e];
   // Always interpolate from the smaller lattice coordinate to ensure
   // identical floating-point arithmetic along shared edges.
   if(C[a][0]+C[a][1]+C[a][2]>C[b][0]+C[b][1]+C[b][2])[a,b]=[b,a];
   const A=C[a],B=C[b],u=vals[a]/(vals[a]-vals[b]);
   const [ax,ay,az]=[i+A[0],j+A[1],k+A[2]],[bx,by,bz]=[i+B[0],j+B[1],k+B[2]];
   const edgeId=idx(ax,ay,az)*3+(bx!==ax?0:by!==ay?1:2),prior=sharedEdges.get(edgeId);
   if(prior)return edgeVerts[e]=prior;
   const p=[coord(0,ax)+(coord(0,bx)-coord(0,ax))*u,coord(1,ay)+(coord(1,by)-coord(1,ay))*u,coord(2,az)+(coord(2,bz)-coord(2,az))*u];
   // Negative gradient points out of the solid. Unnormalized endpoint
   // differences are interpolated before normalization.
   const ga=[at(ax-1,ay,az)-at(ax+1,ay,az),at(ax,ay-1,az)-at(ax,ay+1,az),at(ax,ay,az-1)-at(ax,ay,az+1)];
   const gb=[at(bx-1,by,bz)-at(bx+1,by,bz),at(bx,by-1,bz)-at(bx,by+1,bz),at(bx,by,bz-1)-at(bx,by,bz+1)];
   const result={p,id:edgeId,n:norm(ga[0]+(gb[0]-ga[0])*u,ga[1]+(gb[1]-ga[1])*u,ga[2]+(gb[2]-ga[2])*u)};
   sharedEdges.set(edgeId,result);return edgeVerts[e]=result;
  };
  const link=(a,b)=>{adj[a].push(b);adj[b].push(a);};
  for(const [corners,edges] of F){
   let crossings=[];
   for(let e=0;e<4;e++)if((vals[corners[e]]>=0)!==(vals[corners[(e+1)%4]]>=0))crossings.push(edges[e]);
   if(crossings.length===2)link(...crossings);
   else if(crossings.length===4){
    const [a,b,c,d]=corners.map(q=>vals[q]);
    // Normalize scale to avoid overflow in the determinant.
    const m=Math.max(Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d));
    if((a/m)*(c/m)-(b/m)*(d/m)>=0){link(edges[0],edges[1]);link(edges[2],edges[3]);}
    else{link(edges[3],edges[0]);link(edges[1],edges[2]);}
   }
  }
  // Each face crossing has exactly two incident face segments globally
  // around this cube, forming one or more closed polygons. Keep disconnected
  // components separate; this prevents artificial bridges between cavities.
  for(let root=0;root<12;root++){
   if(used[root]||adj[root].length!==2)continue;
   let cur=root,prev=-1,loop=[];
   do{
    if(used[cur])break;
    used[cur]=1;loop.push(vertex(cur));
    const next=adj[cur][0]===prev?adj[cur][1]:adj[cur][0];prev=cur;cur=next;
   }while(cur!==root&&loop.length<12);
   if(cur!==root||loop.length<3)continue;
   // Clip polygon ears with the least bending energy. Restrict diagonals
   // to the cube interior where possible, avoiding an extra triangle edge
   // on a shared face that is not part of its canonical contour.
   while(loop.length>3){
    let best=-1,score=Infinity;
    for(let a=0;a<loop.length;a++){
     const b=loop[(a+loop.length-1)%loop.length],c=loop[a],d=loop[(a+1)%loop.length];
     const facePenalty=[0,1,2].some(axis=>Math.abs(b.p[axis]-d.p[axis])<=spacing*1e-9&&
       (Math.abs(b.p[axis]-coord(axis,[i,j,k][axis]))<=spacing*1e-9||
        Math.abs(b.p[axis]-coord(axis,[i,j,k][axis]+1))<=spacing*1e-9))?100:0;
     const dist=((b.p[0]-d.p[0])**2+(b.p[1]-d.p[1])**2+(b.p[2]-d.p[2])**2)/(spacing*spacing);
     const val=facePenalty+dist+(1-(b.n[0]*d.n[0]+b.n[1]*d.n[1]+b.n[2]*d.n[2]))*.5;
     if(val<score){best=a;score=val;}
    }
    emit(loop[(best+loop.length-1)%loop.length],loop[best],loop[(best+1)%loop.length]);loop.splice(best,1);
   }
   emit(...loop);
  }
 }
 return {positions:Float32Array.from(positions),normals:Float32Array.from(normals),materials,vertexIds:vertexIds?Int32Array.from(vertexIds):null,triangleCount:positions.length/9,cellCount:n};
}
