import {warCampObjects} from './war-camp.mjs';
import {explored,houseLevel,listFurniture,visiblePortableLight,realmSneakVisible,realmElementalChannelVisual,realmElementalRetainedGlow,REALM_PLAY_RATE} from './sim.mjs';
import {LIGHT_FIXTURES,buildingSconceLit,buildingSconceWorld} from './architecture.mjs';
import {fogShown} from './distance-fog.mjs';
import {reliefProject,reliefHeight,reliefTravelHeight,reliefVertical,ROOM_HEIGHT} from './terrain3d.mjs';

import {ELEMENTAL_GLOW} from './elemental-catalog.mjs';
import {elementalGlowStrength} from './elemental-channel.mjs';
import {ABILITY_FX,spellProjectileInk} from './ability-fx.mjs';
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
// Point lights are presentation of authoritative effects, not extra spells.
// Radius grows with the actual hit footprint and funded tier. Flash energy
// falls continuously instead of flickering on/off across simulation ticks.
const luminousModes=new Set(['projectile','wave','field','area','ground','impact','end','cone','line','chain','orbit','orb','restore','elementalWard','waterWall','airWall','elementGather','castSignature','telegraph','ricochet','beam','coneRelease','lineRelease','waveRelease','projectileRelease']);
const impactModes=new Set(['area','ground','impact','end','cone','line','chain','ricochet']);
const spellTint=(row,hot)=>{
 if(hot)return [255,174,91];
 const text=row.color??row.signatureInk??'';
 if(/^#[0-9a-f]{6}$/i.test(text)){const n=parseInt(text.slice(1),16);return [n>>16,(n>>8)&255,n&255].map(v=>Math.round(55+v*.78));}
 return [183,203,255];
};
export function spellLightProfile(row,now){
 if(!Number.isFinite(row?.x+row?.y))return null;
 if(row.mode==='worldFlame'){
  const heat=clamp(Number(row.heat)||0,0,5.5);
  if(heat<.08)return null;
  return {radius:2.4+heat*1.48,power:.43+heat*.27,height:.42+heat*.10,tint:[255,153,69],fire:true};
 }
 if(!luminousModes.has(row.mode)||row.signature==='fizzle'||row.signature==='mediaBurn'||row.veilKind==='ichor'||row.veilKind==='gas')return null;
 const burst=Number.isFinite(row.at),life=clamp(Number(row.lifetime)||.33,.04,3),age=burst?(now-row.at)/REALM_PLAY_RATE:0;
 if(burst&&(age<0||age>=life))return null;
 const u=clamp(age/life),impact=impactModes.has(row.mode);
 const hot=row.element==='F'||row.letters?.includes('F')||/flame|fire|ember|explos|detonat|backdraft|pyre|flare|magma|inferno/i.test(row.name??'')||/^#(?:f[ad-f]|e[d-f])[0-9a-f]{4}$/i.test(row.color??'');
 const paid=clamp(Number(row.seconds)||0,0,99),apex=clamp(paid/99),major=paid>=20?(paid-20)/79:0;
 const tier=clamp(Number(row.tier)||1,1,5),mana=clamp(Number(row.mana)||0,0,200),extent=clamp(Number(row.radius)||.35,.12,12);
 const charge=row.mode==='elementGather',ward=row.mode==='elementalWard'||row.mode.endsWith('Wall');
 const scale=(impact?1.2:charge?.66:ward?.72:.94);
 const radius=clamp((1.4+extent*(hot?1.9:1.35)+paid*.068+major*4.0)*scale,1.4,24);
 const energy=(.26+tier*.055+extent*.08+apex*1.28+mana*.0018)*(hot?1.32:1);
 // An impact has a short bright peak and a soft tail measured in the same
 // time units as its VFX. A sustained cast or wave carries its light with it.
 const envelope=burst?(1-u)**1.35*(impact?1.48:1):1;
 const power=clamp(energy*envelope*(charge?.48:ward?.45:1)*clamp(row.opacity??1),0,3.4);
 if(power<.025)return null;
 return {radius,power,height:clamp(row.height??(impact?.65:charge?.9:.72),.18,2.6),tint:spellTint(row,hot),flash:impact&&burst};
}
// Merge nearby burning patches into a broad, steady source rather than
// uploading a light for every blade of grass. The same 8-light GPU limit
// applies to every handheld/desktop renderer.
export function spellLightCandidates(rows,now,accept){
 const result=[],fires=new Map(),seen=new Map();
 for(const row of rows.slice(0,240)){
  const spec=spellLightProfile(row,now);if(!spec)continue;
  const at=row.mode==='impact'&&Number.isFinite(row.tx+row.ty)?{...row,x:row.tx,y:row.ty}:row;
  if(!accept(at))continue;
  const candidate={...spec,at,id:'spell:'+(row.id??row.castId??row.mode+':'+at.x+','+at.y)};
  if(spec.fire){
   const key=Math.floor(at.x/3.2)+','+Math.floor(at.y/3.2),g=fires.get(key);
   if(!g)fires.set(key,{candidate,count:1});
   else{g.count++;if(spec.power>g.candidate.power)g.candidate=candidate;}
  }else{
   // Adjacent impact markers of a single cast can overlap. Keep the strongest
   // per small cell; separate distant contacts and separate casts remain lit.
   const key=(row.castId??candidate.id)+':'+Math.floor(at.x/2)+','+Math.floor(at.y/2);
   const old=seen.get(key);
   if(!old||spec.power*spec.radius>old.power*old.radius)seen.set(key,candidate);
  }
 }
 for(const {candidate,count} of fires.values())result.push({...candidate,radius:Math.min(15,candidate.radius+Math.sqrt(count-1)*1.5),power:Math.min(2.4,candidate.power+Math.sqrt(count-1)*.14)});
 return [...seen.values(),...result];
}
export function realmLights(s,p,eye,cam,units,time,dark,buildings=Object.values(s.buildings??{}),magicRows=[],effectClock=s.time){
 const output=[],room=eye.inside??null,level=room?houseLevel(eye):0;
 const sight=q=>Math.hypot(q.x-cam.x,q.y-cam.y)<42&&fogShown(cam.mist,q.x,q.y,2)&&explored(p,Math.floor(q.x),Math.floor(q.y));
 const eligible=(q,inside,floor)=>room===inside&&floor===level&&sight(q);
 const range=(q,visual,weight,id,actor=false)=>{
  const distance=Math.hypot(q.x-cam.x,q.y-cam.y);
  const n=Math.sin(time*13.64+q.x*.71+q.y*.37)*.6+Math.sin(time*19.7+q.y)*.4;
  const [r,g,b]=visual.tint??fireTint;
  const magic=visual.magic===true;
  const power=(magic?(.72+.28*dark):(.14+.86*dark))*(visual.flash?1:(.965+.035*n))*weight;
  const house=(q.mountedOn??q.inside)&&s.buildings[q.mountedOn??q.inside];
  const floor=house?reliefHeight(s,house.x,house.y)+(q.houseHeight??q.floor??0)*ROOM_HEIGHT:
    actor&&Number.isFinite(q.excavationZ)?q.excavationZ*reliefVertical(s):
    q.bridgeUnder?reliefHeight(s,q.x,q.y):reliefTravelHeight(s,q.x,q.y);
  const z=magic&&Number.isFinite(q.z)?q.z:floor+visual.height;
  output.push({id,actor,magic,flash:visual.flash,x:q.x,y:q.y,z,ground:floor,radius:visual.radius,rgb:[r/255,g/255,b/255],power,rank:distance-visual.radius*.45-(magic?Math.min(12,weight*4):0)});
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
 const emitters=magicRows.slice();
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
  const cast=p.elementalVisual??realmElementalChannelVisual(s,p);
  const light=realmManaLight(s,p,cast);
  if(!light){
   if(cast?.elements?.length&&cast.origin&&cast.dir&&!cast.light){
    const element=cast.elements.includes('F')?'F':cast.elements[0];
    emitters.push({...cast.origin,x:cast.origin.x+cast.dir.x*.6,y:cast.origin.y+cast.dir.y*.6,mode:'elementGather',element,letters:cast.elements,seconds:cast.seconds,tier:cast.tier,mana:cast.mana,radius:.44,color:({F:'#ff993e',W:'#70dfff',A:'#c8f7ff',E:'#c49867'})[element],id:'gather:'+p.id});
   }
   continue;
  }
  const q={...p,x:p.x+.70*light.dir.x,y:p.y+.70*light.dir.y};
  range(q,{radius:light.glow.radius,height:.86,tint:[255,235,182]},light.glow.intensity*light.strength,'mana:'+p.id,true);
  if(raw.id===eye.id)output[output.length-1].rank=-99;
 }
 // Legacy spell VFX already have canonical colour, radius and lifetime.
 for(const f of s.fx??[]){
  if(f.k!=='abilityVisual'||f.ghostRole&&f.ghostRole!==p.role&&p.role!==2)continue;
  const fx=ABILITY_FX[f.visual];if(!fx||!(/^(spell:|impact:)/.test(f.visual)||['burst','quake','renew','aegis','mercy','spring','wind','borrow','reversal'].includes(f.visual)))continue;
  const elapsed=effectClock-f.t;if(elapsed<0||elapsed>=fx[4])continue;
  emitters.push({...f,id:'ability:'+f.impactId,mode:f.visual.startsWith('impact:')||f.visual==='burst'||f.visual==='quake'?'impact':'orb',name:f.visual,color:fx[1],radius:fx[3],lifetime:fx[4]/REALM_PLAY_RATE,at:s.time-elapsed});
 }
 for(const shot of s.shots??[]){
  if(shot.w?.line!=='magic'||shot.free&&effectClock<shot.born)continue;
  const age=Math.max(0,effectClock-(shot.born??effectClock)),travel=shot.free&&Number.isFinite(shot.x0+shot.y0+shot.vx+shot.vy+shot.speed)?Math.min(age*shot.speed,Math.hypot(shot.x-shot.x0,shot.y-shot.y0)+Math.min(shot.left??0,shot.speed*.2)):null;
  const at=travel===null?shot:{...shot,x:shot.x0+travel*shot.vx,y:shot.y0+travel*shot.vy};
  emitters.push({...at,id:'missile:'+shot.id,mode:'projectile',name:shot.w.spellVisual,color:spellProjectileInk(shot.w.spellVisual)[0],radius:.35});
 }
 const choices=spellLightCandidates(emitters,s.time,q=>eligible(q,q.inside??null,q.inside?houseLevel(q):0));
 choices.sort((a,b)=>(Math.hypot(a.at.x-cam.x,a.at.y-cam.y)-a.radius*.45-Math.min(12,a.power*4))-(Math.hypot(b.at.x-cam.x,b.at.y-cam.y)-b.radius*.45-Math.min(12,b.power*4)));
 for(const q of choices.slice(0,REALM_LIGHT_LIMIT))range(q.at,{...q,magic:true},q.power,q.id);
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
 const magic=lights.some(l=>l.magic),ceiling=magic?2.35:1.25;
 if(magic){
  const peak=Math.max(...out.map((v,i)=>v-ambient[i]));
  // Hue-preserving exposure compresses overlapping high-energy sources
  // so a forest blaze brightens broadly without washing the world white.
  const soft=1/(1+.62*peak);
  return out.map((v,i)=>clamp(ambient[i]+(v-ambient[i])*soft,.02,ceiling));
 }
 return out.map(v=>clamp(v,.02,ceiling));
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
   const a=(1-t*t)**2*light.power/(light.magic?1+.40*light.power:1);
   g.addColorStop(t,cssInk(ambient.map((v,i)=>v+a*light.rgb[i])));
  }
  brush.fillStyle=g;brush.fillRect(-r,-r,r*2,r*2);brush.restore();
 }
 ctx.save();ctx.globalCompositeOperation='multiply';ctx.drawImage(canvas,0,0,w,h);ctx.restore();
}

// A local coloured highlights pass lets bright impacts read in daylight in
// Classic and the software orthographic fallback. No full-screen flash
// or extra world geometry.
export function paintRealmSpellHighlights(ctx,cam,lights,relief=false,dark=0){
 if(dark>.60||!lights.some(l=>l.magic))return;
 ctx.save();ctx.globalCompositeOperation='source-atop';
 for(const l of lights){
  if(!l.magic)continue;
  const q=relief?reliefProject(cam,l.x,l.y,l.ground):{x:cam.w/2+(l.x-cam.x)*cam.scale,y:cam.h/2+(l.y-cam.y)*cam.scale};
  const r=l.radius*cam.scale;if(q.behind||r<1||q.x+r<0||q.x-r>cam.w||q.y+r<0||q.y-r>cam.h)continue;
  ctx.save();ctx.translate(q.x,q.y);ctx.scale(1,relief&&!cam.commandTopDown?.73:1);
  const rgb=l.rgb.map(v=>Math.round(135+v*120)),g=ctx.createRadialGradient(0,0,0,0,0,r),a=Math.min(.23,l.power*.085)*(1-dark);
  for(const t of [0,.35,.7,1])g.addColorStop(t,'rgba('+rgb.join(',')+','+(a*(1-t*t)**2)+')');
  ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
 }
 ctx.restore();
}
