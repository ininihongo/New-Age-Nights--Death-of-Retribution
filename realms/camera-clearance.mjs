// Presentation only. These rays describe the orthographic camera, not an
// actor's eyes; callers continue to use authoritative sight/picking rules.
import {rayMeshContact} from './object-contact.mjs';
const TILT=.72,RISE=Math.sqrt(1-TILT*TILT);
export const CAMERA_UP_X=RISE*Math.SQRT1_2;
export const CAMERA_UP_Z=TILT;
export const CAMERA_CLEAR_RADIUS=5.8;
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
 const buildings=new Map(),objects=new Map();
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
    buildings.clear();objects.clear();ground=0;step=.34;
   }else step=Math.min(1,(now-time)*5);
   key=next;time=now;frame++;
  },
  building(id,behind,inside=false){
   if(inside){buildings.delete(id);return 1;}
   return fade(buildings,id,behind,.18);
  },
  object(id,behind){return fade(objects,id,behind,CAMERA_OBJECT_OPACITY);},
  hasObject(id){return objects.has(id);},
  clearObjects(){objects.clear();},
  terrain(eye,feet,blocked){
   ground=blocked?Math.min(1,ground+step):Math.max(0,ground-step);
   return ground>.001?{x:eye.x,y:eye.y,z:feet,amount:ground}:null;
  },
  end(){for(const entries of [buildings,objects])for(const [id,row] of entries)if(row.frame<frame)entries.delete(id);}
 };
}
