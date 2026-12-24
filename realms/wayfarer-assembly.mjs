import {wayfarerMesh} from './wayfarer-static.mjs';
import {WAYFARER_ASSEMBLY} from './wayfarer-revisions.mjs';

export function wayfarerAssemblyStage(progress,labor){
 if(!Number.isFinite(progress)||!Number.isFinite(labor)||labor<=0||progress>=labor)return 100;
 return Math.max(25,Math.min(75,Math.floor(Math.max(0,progress)/labor*4)*25));
}

// Blender -Y is game +X. Fit all stages to the finished model's placement envelope.
export function addWayfarerAssembly(mesh,id,x,y,z,angle,dimensions,stage){
 if(mesh?.wayfarer!==true||!Object.hasOwn(WAYFARER_ASSEMBLY,id)||!Number.isFinite(x+y+z+angle))return false;
 const final=wayfarerMesh(id),model=stage===100?final:wayfarerMesh(WAYFARER_ASSEMBLY[id][stage]);
 if(!final||!model||!dimensions.every(n=>Number.isFinite(n)&&n>0))return false;
 const [x0,y0,z0,x1,y1,z1]=final.bounds;
 const factor=Math.min(dimensions[0]/(y1-y0),dimensions[1]/(x1-x0),dimensions[2]/(z1-z0));
 if(!Number.isFinite(factor)||factor<=0)return false;
 const centerX=(x1+x0)/2,centerY=(y1+y0)/2,c=Math.cos(angle),s=Math.sin(angle);
 const points=model.points,faces=model.faces,palette=model.palette,world=[];
 for(let i=0;i<points.length;i+=3){
  const u=(centerY-points[i+1])*factor,v=(points[i]-centerX)*factor;
  world.push([x+c*u-s*v,y+s*u+c*v,z+(points[i+2]-z0)*factor]);
 }
 for(let i=0;i<faces.length;i+=4)mesh.tri(world[faces[i]],world[faces[i+1]],world[faces[i+2]],palette[faces[i+3]]);
 return true;
}
