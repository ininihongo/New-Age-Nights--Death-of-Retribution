import {furnitureContains,furnitureSolidParts,furnitureSurfaces} from './architecture.mjs';
import {ROOM_HEIGHT,reliefHeight,reliefProject,reliefUnproject,perspectiveRay} from './terrain3d.mjs';

export function furnitureFloorHeight(s,room,story,point){
 return room?reliefHeight(s,room.x,room.y)+ROOM_HEIGHT*story:reliefHeight(s,point.x,point.y);
}

// Unlike a terrain/ground pick, an elevated surface has a known plane.
export function furnitureRayAtHeight(s,cam,pixel,height,allowBehind=false){
 if(!Number.isFinite(pixel?.px+pixel?.py+height))return null;
 if(!cam.fp)return reliefUnproject(s,cam,pixel.px,pixel.py,height);
 const [x,y,z]=perspectiveRay(cam,pixel.px,pixel.py);
 if(Math.abs(z)<1e-8)return null;
 const d=(height-cam.h3)/z;
 if(!allowBehind&&(d<.04||d>21))return null;
 return {x:cam.x+x*d,y:cam.y+y*d};
}

function clipFixtureDepth(s,cam,pt,part,base){
 const lo=base+part.z,hi=lo+part.h,c=Math.cos(part.angle??0),sn=Math.sin(part.angle??0);
 const local=(x,y)=>[(x-part.x)*c+(y-part.y)*sn,-(x-part.x)*sn+(y-part.y)*c];
 // Intersect the exact horizontal slabs in world units. With this parameter,
 // the two remaining slabs are t >= 0 and t <= 1 (the part's bottom/top).
 let a=furnitureRayAtHeight(s,cam,pt,lo,true),b=furnitureRayAtHeight(s,cam,pt,hi,true);
 let left=0,right=1;
 if(cam.fp){
  const [dx,dy,dz]=perspectiveRay(cam,pt.px,pt.py);
  if(Math.abs(dz)<1e-8){
   if(cam.h3<lo||cam.h3>hi)return -Infinity;
   a={x:cam.x+dx*.04,y:cam.y+dy*.04};b={x:cam.x+dx*21,y:cam.y+dy*21};
  }else{
   const t0=(lo-cam.h3)/dz,t1=(hi-cam.h3)/dz;
   const u=(.04-t0)/(t1-t0),v=(21-t0)/(t1-t0);
   left=Math.max(left,Math.min(u,v));right=Math.min(right,Math.max(u,v));
  }
 }
 if(!a||!b)return -Infinity;
 const p=local(a.x,a.y),q=local(b.x,b.y);
 for(const [i,half] of [[0,part.w*.5],[1,part.d*.5]]){
  const d=q[i]-p[i];
  if(Math.abs(d)<1e-8){if(Math.abs(p[i])>half)return -Infinity;continue;}
  const u=(-half-p[i])/d,v=(half-p[i])/d;
  left=Math.max(left,Math.min(u,v));right=Math.min(right,Math.max(u,v));
 }
 if(left>right)return -Infinity;
 let nearest=-Infinity;
 for(const t of [left,right]){
  const height=cam.fp&&Math.abs(perspectiveRay(cam,pt.px,pt.py)[2])<1e-8?cam.h3:lo+t*(hi-lo);
  const pos=reliefProject(cam,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,height);
  if(!pos.behind)nearest=Math.max(nearest,pos.depth);
 }
 return nearest;
}
export function furnitureRayDepth(s,cam,pt,o,base){
 let depth=-Infinity;
 for(const part of furnitureSolidParts(o))depth=Math.max(depth,clipFixtureDepth(s,cam,pt,part,base));
 return depth;
}
export function pointedFurnitureSurface(s,cam,pt,fixtures,room,story){
 let hit=null,front=-Infinity;
 for(const f of fixtures){
  const base=furnitureFloorHeight(s,room,story,f);
  for(const top of furnitureSurfaces(f)){
   const height=base+top.z+top.h;
   const point=furnitureRayAtHeight(s,cam,pt,height);
   if(!point||!furnitureContains(top,point.x,point.y))continue;
   const face=reliefProject(cam,point.x,point.y,height);
   if(!face.behind&&face.depth>front){
    front=face.depth;
    hit={...point,height,z:height-furnitureFloorHeight(s,room,story,point),surface:f.id};
   }
  }
 }
 return hit;
}
