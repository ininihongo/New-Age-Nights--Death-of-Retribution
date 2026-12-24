import {wayfarerMesh} from './wayfarer-static.mjs';

const swatches=new Map(),routeTiers=new Set(['home','town','major']);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),lerp=(a,b,t)=>a+(b-a)*t;
const mixed=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const hex=c=>'#'+c.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
const defaults={wood:'#a47149',stone:'#b4aa93'};
const blend=(ink,kind,snow)=>hex(mixed(mixed(rgb(defaults[kind]),rgb(ink),kind==='wood'?.25:.55),
 rgb('#dce1d7'),Math.min(1,Math.max(0,snow??0))*.29));

export function wayfarerBridgeAssetId(kind,tier,deck){
 if(!Object.hasOwn(defaults,kind)||!routeTiers.has(tier))return null;
 return [kind==='wood'?'timber':'stone',deck?'bridge':'crossing',tier,'route'].join('_');
}
function sourceColors(id){
 if(swatches.has(id))return swatches.get(id);
 const obj=wayfarerMesh(id);
 if(!obj)return null;
 const {points,faces,palette,bounds}=obj;
 const sample=(x,y)=>{
  let top=-Infinity,best=null;
  for(let i=0;i<faces.length;i+=4){
   const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
   const dx=points[b]-points[a],dy=points[b+1]-points[a+1],ux=points[c]-points[a],uy=points[c+1]-points[a+1];
   const d=dx*uy-dy*ux;
   if(d<=1e-8)continue; // upward face with nonzero footprint
   const px=x-points[a],py=y-points[a+1],u=(px*uy-py*ux)/d,v=(dx*py-dy*px)/d;
   if(u<0||v<0||u+v>1)continue;
   const z=points[a+2]+u*(points[b+2]-points[a+2])+v*(points[c+2]-points[a+2]);
   if(z<=top)continue;
   top=z;best=palette[faces[i+3]];
  }
  return best;
 };
 const [l,b,,r,t]=bounds;
 const [cx,cy]=[(l+r)*.5,(b+t)*.5],sp=(a,v)=>sample(cx+a*(r-l),cy+v*(t-b));
 // Sample the deck, never the rail edge or support piers. Three swatches
 // preserve authored board/paver tones without importing freestanding steps,
 // railings, arches, or any other geometry into the traversable bridge.
 const entries=[sp(.09,-.32),sp(-.12,.015),sp(.15,.32)].filter(Boolean);
 const found=entries.length?entries:palette.slice(0,3);
 swatches.set(id,found);
 return found;
}
export function paintWayfarerBridge(mesh,bridge,tier,faces,snow=0){
 const id=wayfarerBridgeAssetId(bridge?.kind,tier,bridge?.deck);
 if(!id||!bridge.flat||!faces.length||faces.length%2)return false;
 const colors=sourceColors(id);
 if(!colors?.length)return false;
 const color=colors.map(c=>blend(c,bridge.kind,snow));
 // Flat bridgeSurfaceFaces supplies each half-deck as two adjacent
 // triangles. Subdivide that same surface; no new extent or elevation.
 for(let i=0;i<faces.length;i+=2)if(faces[i][0]!==faces[i+1][0]||faces[i][2]!==faces[i+1][1])return false;
 const wood=bridge.kind==='wood';
 const point=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
 for(let i=0;i<faces.length;i+=2){
  const [a,b,c]=faces[i],d=faces[i+1][2];
  const n=Math.max(1,Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1])/(wood?.15:.25)));
  for(let j=0;j<n;j++){
   const u=j/n,v=(j+1)/n,seam=lerp(u,v,wood?.91:.94);
   const ink=color[(j+i/2)%color.length],shade=hex(mixed(rgb(ink),rgb(j%2?'#c6a480':'#47382c'),wood?.20:.13));
   const left=point(a,d,seam),right=point(b,c,seam);
   mesh.quad(point(a,d,u),point(b,c,u),right,left,shade);
   mesh.quad(left,right,point(b,c,v),point(a,d,v),hex(mixed(rgb(ink),rgb('#45382c'),.29)));
  }
 }
 return true;
}
export function wayfarerWorkedTrailFinish(finish){
 if(finish?.type!=='dirt')return finish;
 const swatch=sourceColors('worked_dirt_trail')?.[0];
 return swatch?{...finish,color:mixed(finish.color,rgb(swatch),.47)}:finish;
}
