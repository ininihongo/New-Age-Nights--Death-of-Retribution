// Presentation only. These rays describe the orthographic camera, not an
// actor's eyes; callers continue to use authoritative sight/picking rules.
import {rayMeshContact} from './object-contact.mjs';
const TILT=.72,RISE=Math.sqrt(1-TILT*TILT);
export const CAMERA_UP_X=RISE*Math.SQRT1_2;
export const CAMERA_UP_Z=TILT;
export const CAMERA_CLEAR_RADIUS=5.8;
const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);};
const direction=[CAMERA_UP_X,CAMERA_UP_X,CAMERA_UP_Z];

export function buildingBlocksCamera(eye,feet,part){
 if(!part||!Number.isFinite(feet))return false;
 // AABB rejection inside rayMeshContact precedes the exact triangle test.
 // Test low and mid body, not the floor or any object below the character.
 for(const height of [.36,.78])
  if(rayMeshContact({origin:[eye.x,eye.y,feet+height],direction},part,23)<Infinity)return true;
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
 const buildings=new Map();
 return {
  begin(next,now){
   if(next!==key||!Number.isFinite(time)||now<time||now-time>2){
    buildings.clear();ground=0;step=.34;
   }else step=Math.min(1,(now-time)*5);
   key=next;time=now;frame++;
  },
  building(id,behind,inside=false){
   const old=buildings.get(id);
   if(inside){buildings.delete(id);return 1;}
   if(!old&&!behind)return 1;
   const alpha=old?.alpha??1,target=behind?.18:1;
   const value=target<alpha?Math.max(target,alpha-step):Math.min(target,alpha+step);
   if(value===1&&!behind)buildings.delete(id);
   else buildings.set(id,{alpha:value,frame});
   return value;
  },
  terrain(eye,feet,blocked){
   ground=blocked?Math.min(1,ground+step):Math.max(0,ground-step);
   return ground>.001?{x:eye.x,y:eye.y,z:feet,amount:ground}:null;
  },
  end(){for(const [id,row] of buildings)if(row.frame<frame)buildings.delete(id);}
 };
}
