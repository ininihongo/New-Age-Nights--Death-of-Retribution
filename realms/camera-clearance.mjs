// Presentation only. These rays describe the orthographic camera, not an
// actor's eyes; callers continue to use authoritative sight/picking rules.
import {rayMeshContact,renderedBounds} from './object-contact.mjs';
const TILT=.72,RISE=Math.sqrt(1-TILT*TILT);
export const CAMERA_UP_X=RISE*Math.SQRT1_2;
export const CAMERA_UP_Z=TILT;
export const CAMERA_CLEAR_RADIUS=5.8;
const ROOM_WINDOW_SCALE=1.25;
const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);};
const direction=[CAMERA_UP_X,CAMERA_UP_X,CAMERA_UP_Z];
export const CAMERA_OBJECT_OPACITY=.50;

export function buildingBlocksCamera(eye,feet,part){
 if(!part||!Number.isFinite(feet))return false;
 // AABB rejection inside rayMeshContact precedes the exact triangle test.
 // Test low and mid body, not the floor or any object below the character.
 for(const height of [.36,.78])
  if(rayMeshContact({origin:[eye.x,eye.y,feet+height],direction},part,23)<Infinity)return true;
 return false;
}

// Test the actual rendered silhouette on the same world-axis rays as
// terrain clearance. A wide side object or a sprig below the feet is
// not enough to trip a fade. The body need not be centered in the view.
export function objectBlocksCamera(eye,feet,part,low=false,scale=1){
 if(!part?.lo||!Number.isFinite(eye.x+eye.y+feet))return false;
 const upper=feet+(low?.38:.86*scale);
 if(part.hi[2]<feet+.13||part.hi[0]<eye.x-.17||part.hi[1]<eye.y-.17)return false;
 // An AABB crossing is only a quick rejection; thin gaps in the mesh
 // remain visible through this test, unlike transparent-radius checks.
 const edge=low?.13:.135*scale;
 const shots=low?[[0,.15],[-edge,.26],[edge,.26]]:[[0,.24*scale],[0,.55*scale],[0,upper-feet],[-edge,.55*scale],[edge,.55*scale]];
 for(const [side,rise] of shots){
  const ray={origin:[eye.x+side,eye.y-side,feet+rise],direction};
  if(rayMeshContact(ray,part,19)<Infinity)return true;
 }
 return false;
}

const ROOM_EDGE_COUNT=24;
const ROOM_EDGE_NORMALS=Array.from({length:ROOM_EDGE_COUNT},(_,i)=>{
 const a=(i+.5)*2*Math.PI/ROOM_EDGE_COUNT;return [Math.cos(a),Math.sin(a)];
});
const ROOM_SIDE=Math.SQRT1_2,ROOM_DEPTH_SLOP=.018;

// Sample the actual room shell along the same axis as the camera, not
// along the actor's gaze. A doorway is a gap, not an invisible wall.
export function roomWallWindow(eye,feet,height,part){
 if(!part||!Number.isFinite(eye.x+eye.y+feet+height)||height<=0)return null;
 const chest=feet+height*.50,edge=Math.min(.15,height*.18);
 const points=[[0,.08],[0,.15],[0,.32],[0,.40],[0,.48],[0,.66],[0,.83],[0,.96],[-edge,.32],[-edge,.48],[-edge,.66],[edge,.32],[edge,.48],[edge,.66]];
 if(!points.some(([side,y])=>rayMeshContact({
  origin:[eye.x+side,eye.y-side,feet+height*y],direction
 },part,height*2+.30)<Infinity))return null;
 return {x:eye.x,y:eye.y,z:chest,depthBias:height*.5*TILT+.035,radius:ROOM_WINDOW_SCALE*Math.min(.89,Math.max(.46,height*RISE*.5+.24))};
}
function roomPoint(v,cut){
 const dx=v[0]-cut.x,dy=v[1]-cut.y,dz=v[2]-cut.z,forward=(dx+dy)*ROOM_SIDE;
 return [(dx-dy)*ROOM_SIDE,forward*TILT-dz*RISE,forward*RISE+dz*TILT-ROOM_DEPTH_SLOP+(cut.depthBias??0)];
}
function splitRoomPoly(poly,side){
 const pos=[],neg=[];
 let a=poly.at(-1),i=side(a);
 for(const b of poly){
  const j=side(b);
  if((i>=0)!==(j>=0)){
   const t=i/(i-j),p=a.map((v,k)=>v+(b[k]-v)*t);pos.push(p);neg.push(p);
  }
  (j>=0?pos:neg).push(b);
  a=b;i=j;
 }
 return [pos,neg];
}

// Clip only the completed wall triangles in camera space. Both renderers
// get the same small circular feather, while their solid geometry, depth
// tests, hit tests and lighting retain the original world positions.
export function splitRoomWall(source,range,cut){
 const mesh=()=>({values:[],layers:[],opacity:[],roomDepth:new Map()});
 const solid=mesh(),cover=mesh();
 let faceDepth;
 function emit(target,poly,layer,alpha){
  for(let i=1;i+1<poly.length;i++){
   for(const p of [poly[0],poly[i],poly[i+1]])for(let j=0;j<6;j++)target.values.push(p[j]);
   target.roomDepth.set(target.layers.length,faceDepth);
   target.layers.push(layer);target.opacity.push(alpha);
  }
 }
 const r=cut.radius,a=cut.amount??1;
 for(let i=range.start;i<range.end;i+=18){
  const buf=source.values,layer=source.layers[i/18],alpha=source.opacity[i/18]??1;
  const tri=[i,i+6,i+12].map(j=>{const v=Array.from(buf.slice(j,j+6));return [...v,...roomPoint(v,cut)];});
  // Keep all fragments of a source face at its original Canvas painter
  // depth. Re-sorting by clipped centroids would move unrelated walls.
  faceDepth=tri.reduce((sum,v)=>sum+(v[0]+v[1])*ROOM_SIDE*RISE+v[2]*TILT,0)/3;
  const outsideAxis=k=>tri.every(v=>v[k]>r)||tri.every(v=>v[k]<-r);
  if(outsideAxis(6)||outsideAxis(7)||tri.every(v=>v[8]<0)){
   emit(solid,tri,layer,alpha);continue;
  }
  let [front,back]=splitRoomPoly(tri,v=>v[8]);emit(solid,back,layer,alpha);
  const inset=(radius,target,opacity)=>{
   const edge=radius*Math.cos(Math.PI/ROOM_EDGE_COUNT);
   for(const [nx,ny] of ROOM_EDGE_NORMALS){
    if(front.length<3)return;
    let outside;[front,outside]=splitRoomPoly(front,v=>edge-v[6]*nx-v[7]*ny);
    emit(target,outside,layer,alpha*opacity);
   }
  };
  inset(r,solid,1);
  inset(r*.93,cover,1-a*.34);
  inset(r*.87,cover,1-a*.65);
  emit(cover,front,layer,alpha*(1-a*.94));
 }
 return {solid,cover};
}

// Only fragments in the opaque pass stop pointer rays. The same clipped
// triangles used to render the rim keep the feathered opening clickable.
export function roomWallContactBounds(source,range,split){
 if(!split?.cover.values.length)return [renderedBounds(source)];
 const fixed=[
  range.start>0?renderedBounds(source,0,range.start):null,
  range.end<source.values.length?renderedBounds(source,range.end):null
 ].filter(Boolean);
 return split.solid.values.length?[...fixed,renderedBounds(split.solid)]:fixed;
}

export function terrainBlocksCamera(eye,feet,heightAt,charted){
 // Test the feet and chest along the actual camera axis. Ignore uncharted
 // terrain and the player's own footing, and cap all samples per frame.
 for(const lift of [.17,.65]){
  for(let d=.28;d<=16;d+=d<CAMERA_CLEAR_RADIUS?.30:.72){
   const x=eye.x+d*Math.SQRT1_2,y=eye.y+d*Math.SQRT1_2;
   if(!charted(x,y))continue;
   const h=heightAt(x,y);
   if(h>feet+lift+d*CAMERA_UP_Z/RISE+.055)return true;
  }
 }
 return false;
}

export function terrainCameraCoverage(cut,x,y,z){
 if(!cut)return 1;
 const dx=x-cut.x,dy=y-cut.y,d=Math.hypot(dx,dy);
 if(d>=18||z<=cut.z+.08)return 1;
 const along=(dx+dy)*Math.SQRT1_2,across=(dx-dy)*Math.SQRT1_2;
 const lifted=along*TILT-(z-cut.z-.44)*RISE;
 // Tall terrain can project over the player even if its high portions
 // are farther than the base circle. Soften its on-screen overlap too.
 const area=Math.max(1-smooth(2.9,CAMERA_CLEAR_RADIUS,d),
  (1-smooth(1.35,3.4,Math.hypot(across,lifted)))*(1-smooth(15,18,d)));
 const rise=smooth(.08,.31,z-cut.z);
 const front=smooth(-.08,.22,(dx+dy)*Math.SQRT1_2);
 return 1-cut.amount*.97*area*rise*front;
}

// Fade direction may reverse without a jump. Per-canvas cache, independent
// of simulation rate, never part of a save or multiplayer packet.
export function createCameraClearance(){
 let key,time,step=1,ground=0,frame=0;
 const buildings=new Map(),objects=new Map(),rooms=new Map();
 const fade=(entries,id,behind,minimum)=>{
  const old=entries.get(id);
  if(!old&&!behind)return 1;
  const alpha=old?.alpha??1,target=behind?minimum:1;
  const value=target<alpha?Math.max(target,alpha-step):Math.min(target,alpha+step);
  if(value===1&&!behind)entries.delete(id);
  else entries.set(id,{alpha:value,frame});
  return value;
 };
 return {
  begin(next,now){
   if(next!==key||!Number.isFinite(time)||now<time||now-time>2){
    buildings.clear();objects.clear();rooms.clear();ground=0;step=.34;
   }else step=Math.min(1,(now-time)*5);
   key=next;time=now;frame++;
  },
  building(id,behind,inside=false){
   if(inside){buildings.delete(id);return 1;}
   return fade(buildings,id,behind,.18);
  },
  roomWall(id,behind){return 1-fade(rooms,id,behind,0);},
  object(id,behind){return fade(objects,id,behind,CAMERA_OBJECT_OPACITY);},
  hasObject(id){return objects.has(id);},
  clearObjects(){objects.clear();},
  terrain(eye,feet,blocked){
   ground=blocked?Math.min(1,ground+step):Math.max(0,ground-step);
   return ground>.001?{x:eye.x,y:eye.y,z:feet,amount:ground}:null;
  },
  end(){for(const entries of [buildings,objects,rooms])for(const [id,row] of entries)if(row.frame<frame)entries.delete(id);}
 };
}
