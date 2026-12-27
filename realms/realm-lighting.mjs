import {warCampObjects} from './war-camp.mjs';
import {explored,houseLevel,listFurniture,visiblePortableLight,realmSneakVisible,realmElementalChannelVisual,realmElementalRetainedGlow} from './sim.mjs';
import {LIGHT_FIXTURES,buildingSconceLit,buildingSconceWorld} from './architecture.mjs';
import {fogShown} from './distance-fog.mjs';
import {reliefProject,reliefHeight,reliefTravelHeight,reliefVertical,ROOM_HEIGHT} from './terrain3d.mjs';

import {ELEMENTAL_GLOW} from './elemental-catalog.mjs';
import {elementalGlowStrength} from './elemental-channel.mjs';
export const REALM_LIGHT_LIMIT=8;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const ambientNight=[.027,.037,.065], fireTint=[255,164,79];
const fire={radius:3.9,height:.55,tint:fireTint};
export function realmLightAmbient(dark,cloud=0){
 const dim=1-Math.min(.16,cloud*.12);
 return ambientNight.map(n=>dim*(1-dark*(1-n)));
}
// Zoom is not a night-vision switch. Roofed rooms have indirect light;
// an excavated tunnel is dark even at noon.
export const effectiveRealmDarkness=(night,cam,indoors,tunnel=false)=>
 Math.max(night,tunnel?.975:indoors?.74:0);
export const realmSkyColor=dark=>[.38-.374*dark,.55-.539*dark,.66-.638*dark];
// One mana source per actor. A weaker new charge does not blink out a
// previously latched light; releasing it explicitly sets the new tier.
export function realmManaLight(s,p,cast=p?.elementalVisual??realmElementalChannelVisual(s,p)){
 if(!(p?.hp>0)||p.dead||p.ghost||p.soulForm||p.offline||p.rescue)return null;
 const g=realmElementalRetainedGlow(s,p);
 const strength=elementalGlowStrength(s,g),steady=ELEMENTAL_GLOW[(g?.tier??0)-1];
 const charged=ELEMENTAL_GLOW[(cast?.light??0)-1];
 if(charged&&(!steady||charged.intensity>=steady.intensity*strength))
  return {tier:cast.light,dir:cast.dir,glow:charged,strength:1,seconds:cast.seconds};
 if(!steady||strength<=0)return null;
 const x=p.aimX??p.face??1,y=p.aimY??0,len=Math.hypot(x,y)||1;
 return {tier:g.tier,dir:{x:x/len,y:y/len},glow:steady,strength,seconds:0};
}
export function realmLights(s,p,eye,cam,units,time,dark,buildings=Object.values(s.buildings??{})){
 const output=[],room=eye.inside??null,level=room?houseLevel(eye):0;
 const sight=q=>Math.hypot(q.x-cam.x,q.y-cam.y)<42&&fogShown(cam.mist,q.x,q.y,2)&&explored(p,Math.floor(q.x),Math.floor(q.y));
 const eligible=(q,inside,floor)=>room===inside&&floor===level&&sight(q);
 const range=(q,visual,weight,id,actor=false)=>{
  const distance=Math.hypot(q.x-cam.x,q.y-cam.y);
  const n=Math.sin(time*13.64+q.x*.71+q.y*.37)*.6+Math.sin(time*19.7+q.y)*.4;
  const [r,g,b]=visual.tint??fireTint;
  const power=(.14+.86*dark)*(.965+.035*n)*weight;
  const house=(q.mountedOn??q.inside)&&s.buildings[q.mountedOn??q.inside];
  const floor=house?reliefHeight(s,house.x,house.y)+(q.houseHeight??q.floor??0)*ROOM_HEIGHT:
    actor&&Number.isFinite(q.excavationZ)?q.excavationZ*reliefVertical(s):
    q.bridgeUnder?reliefHeight(s,q.x,q.y):reliefTravelHeight(s,q.x,q.y);
  const z=floor+visual.height;
  output.push({id,actor,x:q.x,y:q.y,z,ground:z-visual.height,radius:visual.radius,rgb:[r/255,g/255,b/255],power,rank:distance-visual.radius*.45});
 };
 // Every viewer gets their own room/floor. A torch in another house,
 // behind the map fog, or worn by an invisible actor never leaks a halo.
 if(room){
  const b=s.buildings?.[room];
  if(level===0){
   const f=buildingSconceWorld(b,false);
   if(f&&buildingSconceLit(s,b,f.id)&&eligible(f,room,0))range(f,{...LIGHT_FIXTURES.wallSconce,height:LIGHT_FIXTURES.wallSconce.height+f.z},.88,b.id+'/'+f.id);
  }
  if(b?.hp>0)for(const f of listFurniture(s,b,level)){
   if(!(b.fixtureState?.[f.id]?.litUntil>s.time)||!eligible(f,room,level))continue;
   const visual=LIGHT_FIXTURES[f.kind]??(['brazier','hearth'].includes(f.kind)?fire:null);
   if(visual)range(f,visual,1,b.id+'/'+f.id);
  }
 }else{
  if(dark>.02)for(const b of buildings){
   const f=buildingSconceWorld(b,true);
   if(f&&buildingSconceLit(s,b,f.id)&&eligible(f,null,0))range(f,{...LIGHT_FIXTURES.wallSconce,height:LIGHT_FIXTURES.wallSconce.height+f.z},.88,b.id+'/'+f.id);
  }
  for(const f of warCampObjects(s))if(f.kind==='warFire'&&!f.magicExtinguished&&eligible(f,null,0))range(f,fire,.85,f.id);
  for(const f of Object.values(s.outdoorFurniture??{})){
   if(!(f.state?.litUntil>s.time)||!eligible(f,null,0))continue;
   const visual=LIGHT_FIXTURES[f.kind]??(['brazier','hearth'].includes(f.kind)?fire:null);
   if(visual)range(f,visual,1,f.id);
  }
 }
 const mobile=[...Object.values(s.players??{}),...Object.values(s.people??{}).filter(q=>q.portableLight||q.elementalChannel||q.elementalGlow),
  ...Object.values(s.foes??{}).filter(q=>q.portableLight||q.elementalChannel||q.elementalGlow)];
 for(const raw of mobile){
  if(raw.hp<=0||raw.dead||raw.ghost||raw.offline)continue;
  const view=raw.id===p.id?eye:{...raw,...units?.get(raw.id)},visual=visiblePortableLight(s,{...view,portableLight:raw.portableLight});
  if(!visual||raw.id!==p.id&&(!eligible(view,view.inside??null,view.inside?houseLevel(view):0)||!realmSneakVisible(s,eye,view)))continue;
  range(view,visual,visual.mode==='belt'?.79:1,raw.id,true);
  if(raw.id===p.id)output[output.length-1].rank=-100;
 }
 for(const raw of mobile){
  if(!raw.elementalVisual&&!raw.elementalChannel&&!raw.elementalGlow)continue;
  const p=raw.id===eye.id?{...raw,...eye}:{...raw,...units?.get(raw.id)};
  if(!eligible(p,p.inside??null,p.inside?houseLevel(p):0)||p.id!==eye.id&&!realmSneakVisible(s,eye,p))continue;
  const light=realmManaLight(s,p);if(!light)continue;
  const q={...p,x:p.x+.70*light.dir.x,y:p.y+.70*light.dir.y};
  range(q,{radius:light.glow.radius,height:.86,tint:[255,235,182]},light.glow.intensity*light.strength,'mana:'+p.id,true);
  if(raw.id===eye.id)output[output.length-1].rank=-99;
 }
 return output.sort((a,b)=>a.rank-b.rank||String(a.id).localeCompare(String(b.id))).slice(0,REALM_LIGHT_LIMIT);
}
export function realmLightAt(ambient,lights,x,y,z){
 if(!lights.length)return ambient;
 const out=[...ambient];
 for(const light of lights){
  const r=light.radius,q=((x-light.x)**2+(y-light.y)**2+1.9*(z-light.z)**2)/(r*r);
  if(q>=1)continue;
  const f=(1-q)**2*light.power;
  for(let i=0;i<3;i++)out[i]+=f*light.rgb[i];
 }
 return out.map(v=>clamp(v,.02,1.25));
}
// The classic and fallback renderers multiply a small reusable light map.
// Multiplication cannot reveal an unexplored pixel or leak past the fog mask.
const lightMasks=new WeakMap();
const cssInk=rgb=>'rgb('+rgb.map(v=>Math.round(clamp(v)*255)).join(',')+')';
export function paintRealmLightMap(ctx,owner,cam,dark,lights,relief=false){
 if(dark<.02)return;
 const w=cam.w,h=cam.h,ambient=realmLightAmbient(dark);
 if(!owner?.createElement||!ctx.drawImage||!lights.length){
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle=cssInk(ambient);ctx.fillRect(0,0,w,h);ctx.restore();return;
 }
 let mask=lightMasks.get(ctx);
 if(!mask){
  const canvas=owner.createElement('canvas'),brush=canvas?.getContext?.('2d');
  if(!brush?.createRadialGradient||!brush?.setTransform)return paintRealmLightMap(ctx,null,cam,dark,[],relief);
  mask={canvas,brush};lightMasks.set(ctx,mask);
 }
 const {canvas,brush}=mask,ratio=Math.min(.56,840/w,680/h),mw=Math.max(1,Math.ceil(w*ratio)),mh=Math.max(1,Math.ceil(h*ratio));
 if(canvas.width!==mw)canvas.width=mw;if(canvas.height!==mh)canvas.height=mh;
 brush.setTransform(ratio,0,0,ratio,0,0);brush.globalCompositeOperation='copy';
 const base=cssInk(ambient);brush.fillStyle=base;brush.fillRect(0,0,mw/ratio,mh/ratio);
 brush.globalCompositeOperation='lighten';
 for(const light of lights){
  const q=relief?reliefProject(cam,light.x,light.y,light.ground):{x:w/2+(light.x-cam.x)*cam.scale,y:h/2+(light.y-cam.y)*cam.scale};
  const r=light.radius*cam.scale;
  if(q.behind||r<1||q.x+r<0||q.x-r>w||q.y+r<0||q.y-r>h)continue;
  brush.save();brush.translate(q.x,q.y);brush.scale(1,relief?.73:1);
  const g=brush.createRadialGradient(0,0,0,0,0,r);
  for(const t of [0,.25,.52,.78,1]){
   const a=(1-t*t)**2*light.power;
   g.addColorStop(t,cssInk(ambient.map((v,i)=>v+a*light.rgb[i])));
  }
  brush.fillStyle=g;brush.fillRect(-r,-r,r*2,r*2);brush.restore();
 }
 ctx.save();ctx.globalCompositeOperation='multiply';ctx.drawImage(canvas,0,0,w,h);ctx.restore();
}
