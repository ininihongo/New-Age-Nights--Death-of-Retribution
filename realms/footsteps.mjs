import {ownsSpecial} from './special-tree.mjs';

export const FOOTSTEP_LIFE=.30;
export const FOOTSTEP_LIMIT=16;
export const footstepPerk='agility-17';
const MAX_WEIGHT=1.38;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const MILLIS=1000;
export const hearingRadius=a=>7.8+Math.min(3.2,Math.max(0,(a?.stats?.perception??1)-1)*.095);
export function footstepWeight(a,crouched,running,agility){
 const base=running?1.16:crouched?.38:.81;
 const gear=a.armor?1.1:1,load=a.bodyCart?1.19:1;
 return Math.min(MAX_WEIGHT,base*gear*load)*(1-Math.min(.68,Math.max(0,agility)*.019))*(ownsSpecial(a,footstepPerk)?.10:1);
}
export const audibleRadius=(eye,weight)=>hearingRadius(eye)*weight/MAX_WEIGHT;
const mixed=(x,y)=>Math.imul(x^(x>>>15),0x2c1b3c6d)^Math.imul(y^(y>>>12),0x297a2d39);
export function anonymizeFootstep(step,seed,listener=null,distance=0){
 const [x,y,time,side,bearing]=step;
 // A broad echo cell points players in the right direction but cannot be
 // replayed as a weapon target or reveal hidden identity/precise motion.
 const gx=Math.round(x*1.5),gy=Math.round(y*1.5);
 const nano=Math.round(time*MILLIS);
 const hash=mixed(gx+Math.imul(gy,401),nano+seed+side);
 const angle=bearing*Math.PI/4,jitter=((hash&255)/255-.5)*.12;
 // Quantize the look of an already-heard cue. Never expose exact load,
 // source coordinates, a target ID, or the true listener distance.
 const weight=clamp((step[6]??step[5]??.81)/.81-.9,-.65,.65);
 const farther=clamp(distance/7.8,0,1)-.35;
 const acuity=clamp((hearingRadius(listener)-7.8)/3.2,0,1);
 const size=Math.round(clamp(1+weight*.33+farther*.24+acuity*.18,.7,1.4)*10)/10;
 return {id:(hash>>>0).toString(36),at:time,side,x:gx/1.5+side*(-Math.sin(angle))*.10+jitter,y:gy/1.5+side*Math.cos(angle)*.10-jitter,size};
}
export function trackFootstep(s,a,ox,oy,{floor,crouched,running,agility,quiet=0},itemWeight=null){
 const dx=a.x-ox,dy=a.y-oy,d=Math.hypot(dx,dy);
 if(d<1e-6)return;
 if(d>.95){delete a.footAudio;return;} // teleport/relocation is not a step.
 const room=a.inside??null;
 const time=Math.round(s.time*MILLIS)/MILLIS;
 let t=a.footAudio;
 if(!t||t.moved>time||time-t.moved>.26||t.room!==room||t.floor!==floor){
  t=a.footAudio={moved:time,room,floor,d:0,side:t?.side??1};
 }
 t.moved=time;t.d+=d;
 const stride=t.step?(crouched?.22:.32):(crouched?.10:.15);
 if(t.d<stride&&(!t.step||time-t.step[2]<.16))return;
 if(t.d<.065||t.step&&time-t.step[2]<.075)return;
 const weight=footstepWeight(a,crouched,running,agility)*(1-clamp(quiet,0,.95));
 if(weight<=.06){t.d=0;return;}
 // The contact time and strength are stored with the stride; later changing
 // stance/perks or simply moving cannot make a past sound louder.
 const bearing=Math.round(Math.atan2(dy,dx)/(Math.PI/4));
 // Extra carried mass is visual only and cannot turn a silent stride
 // into one that can be heard. Evaluate cargo at contact, not per frame.
 const cargo=a.pack||a.carryPacks?itemWeight?.(a,s)??0:0;
 const load=Math.min(.5,Math.max(0,Number.isFinite(cargo)?cargo:0)*.014+(a.bodyCarry?.23:a.carryIce?.17:0));
 t.prev=t.step;t.step=[a.x,a.y,time,t.side,bearing,Math.round(weight*1000)/1000,weight+load];
 t.side*=-1;t.d=Math.min(.08,Math.max(0,t.d-stride));
}
export function recentFootsteps(a,time,room,floor){
 const t=a?.footAudio;
 return t?.room===room&&t.floor===floor&&t.step
  ?[t.step,t.prev].filter(c=>c&&time-c[2]>=-.002&&time-c[2]<FOOTSTEP_LIFE):[];
}
const SEGS=18;
const unitCircle=Array.from({length:SEGS+1},(_,i)=>[Math.cos(i/SEGS*Math.PI*2),Math.sin(i/SEGS*Math.PI*2)]);
export function createFootstepOverlay(){
 const cache=new Map();
 return {
  clear:()=>cache.clear(),
  paint(ctx,now,time,listener,radius,items,project){
   if(!(radius>0)){cache.clear();return;}
   const maxAge=.96,received=new Set();
   for(const q of Array.isArray(items)?items.slice(0,FOOTSTEP_LIMIT):[]){
    if(typeof q?.id!=='string'||!Number.isFinite(q.x+q.y+q.at+q.power)||q.power<=0||
      ![-1,1].includes(q.side)||time-q.at>=FOOTSTEP_LIFE||q.at-time>.03||
      Math.hypot(listener.x-q.x,listener.y-q.y)>radius+.8)continue;
    received.add(q.id);
    if(!cache.has(q.id))cache.set(q.id,{...q,first:now-clamp((time-q.at)/FOOTSTEP_LIFE,0,1)*maxAge});
   }
   const ring=(x,y,size)=>{
    let last=false;
    ctx.beginPath();
    for(const [u,v] of unitCircle){
     const q=project(x+u*size,y+v*size,x,y);
     if(!q||q.behind||!Number.isFinite(q.x+q.y)){last=false;continue;}
     if(last)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);
     last=true;
    }
    ctx.stroke();
   };
   ctx.save();
   ctx.globalAlpha=.24;ctx.lineWidth=1;
   ctx.strokeStyle='#d4e6eb';ctx.setLineDash?.([3,7]);
   ring(listener.x,listener.y,radius);
   ctx.setLineDash?.([]);
   for(const [key,q] of cache){
    const phase=clamp((now-q.first)/maxAge,0,1);
    if(phase>=1||!received.has(key)&&now-q.first>.24){cache.delete(key);continue;}
    ctx.globalAlpha=(1-phase)**1.5*(.44+clamp(q.power,0,1)*.40);
    ctx.strokeStyle=q.side<0?'#c9e8ff':'#eef7ff';ctx.lineWidth=1.45;
    ring(q.x,q.y,(.0275+phase*.1725)*clamp(q.size??1,.7,1.4));
   }
   ctx.restore();
  }
 };
}
