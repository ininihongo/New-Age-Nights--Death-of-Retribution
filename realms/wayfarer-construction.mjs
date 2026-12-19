import {addConstructionArt} from './construction-art.mjs';
import {WAYFARER_BUILDINGS} from './wayfarer-world.mjs';

// Reuse the finished, correctly oriented exterior, but reveal it from the
// ground up. Quarter-resolution changes keep this clipped model cacheable.
// Fixtures and collision continue to come from the live construction state.
const quarterHeight=[0,.16,.57,.83,1];
const row=(a,i)=>[a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5]];
const crossing=(a,b,z)=>{
 const t=(z-a[2])/(b[2]-a[2]);
 return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),z,
  a[3]+t*(b[3]-a[3]),a[4]+t*(b[4]-a[4]),a[5]+t*(b[5]-a[5])];
};
export function copyConstructionBelow(mesh,source,z){
 const values=source.values;
 for(let i=0;i<values.length;i+=18){
  const a=values[i+2]<=z,b=values[i+8]<=z,c=values[i+14]<=z,part=i/18;
  if(a&&b&&c){
   for(let j=i;j<i+18;j++)mesh.values.push(values[j]);
   mesh.layers.push(source.layers[part]);mesh.opacity.push(source.opacity[part]??1);
  }else if(a||b||c){
   const v=[row(values,i),row(values,i+6),row(values,i+12)],inside=[a,b,c],points=[];
   for(let n=0;n<3;n++){
    const next=(n+1)%3;
    if(inside[n])points.push(v[n]);
    if(inside[n]!==inside[next])points.push(crossing(v[n],v[next],z));
   }
   for(let n=1;n+1<points.length;n++){
    const [p,q,r]=[points[0],points[n],points[n+1]];
    // A vertex exactly on the cutoff can appear twice. Skip that sliver.
    const u=q[0]-p[0],v=q[1]-p[1],w=q[2]-p[2],x=r[0]-p[0],y=r[1]-p[1],t=r[2]-p[2];
    if((v*t-w*y)**2+(w*x-u*t)**2+(u*y-v*x)**2<1e-20)continue;
    mesh.values.push(...p,...q,...r);
    mesh.layers.push(source.layers[part]);mesh.opacity.push(source.opacity[part]??1);
   }
  }
 }
}

// An upgrade is built around a real, usable older building. Keep its
// scaffolds rather than drawing a solid duplicate over the existing rooms.
export function addWayfarerConstruction(mesh,job,ground,phase,existing,drawShell){
 const step=Math.min(4,Math.max(0,Math.round(phase*4)));
 if(!step||existing?.hp>0||job.campTent||!Object.hasOwn(WAYFARER_BUILDINGS,job.type))return false;
 const shell=drawShell();
 const coords=shell?.values;
 if(!coords?.length)return false;
 let top=ground;
 for(let i=2;i<coords.length;i+=6)top=Math.max(top,coords[i]);
 if(!(top>ground))return false;
 // Stakes stay visible even when the last coat/roof is almost finished.
 addConstructionArt(mesh,job,ground,0,existing);
 if(step===4)mesh.append(shell);
 else copyConstructionBelow(mesh,shell,ground+(top-ground)*quarterHeight[step]);
 return true;
}
