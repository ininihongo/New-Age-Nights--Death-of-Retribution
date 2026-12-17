import {humanBodyPresentation} from './appearance.mjs';
// Presentation only. Invisibility for realm operators is a separate system.
export const soulSpectral=o=>o?.soulForm==='ghost'||o?.soulForm==='orb';
export const soulGhostVisible=(viewer,o)=>!soulSpectral(o)||(o.id!=null&&viewer?.id===o.id)||soulSpectral(viewer);
const female=o=>humanBodyPresentation(o.soulGender??o.appearance?.gender??o.gender)==='female';
export const soulHue=o=>o.soulForm==='orb'?'#f4fbff':female(o)?'#ff81d4':'#81ccff';
const soulRim=o=>o.soulForm==='orb'?'#ffffff':female(o)?'#ffd2ef':'#b9eaff';
export const soulVesselLabel=o=>o.soulVessel?(o.soulTethered||o.soulChanneling||o.channeling?'Channeling body':'Empty vessel'):null;
export function* soulSceneActors(s,eye){
 for(const [id,o] of Object.entries(s.soulWorld?.vessels??{})){
  if(!o||o.dead||o.hp===0||!Number.isFinite(o.x)||!Number.isFinite(o.y))continue;
  // A shell uses its own map key, never the original player's scene ID.
  const actor=o.actor??o.body??o,heading=o.heading;
  yield {...actor,...o,id:o.id??id,soulVessel:true,soulTethered:!!(o.soulTetherRole??o.tetherRole??o.tether??o.soulTethered),soulForm:null,
   role:null,creature:false,offline:false,ghost:false,guardHeld:false,guardUntil:0,combatCue:null,presentation:null,stride:0,gait:0,wardHP:0,task:null,sneaking:false,sneakUntil:0,
   hp:o.hp??actor.hp??100,houseHeight:o.houseHeight??o.houseFloor??actor.houseHeight,
   aimX:o.aimX??(Number.isFinite(heading)?Math.cos(heading):actor.aimX),aimY:o.aimY??(Number.isFinite(heading)?Math.sin(heading):actor.aimY)};
 }
 if(soulSpectral(eye))for(const [id,o] of Object.entries(s.soulWorld?.spirits??{})){
  if(!o||o.dead||!Number.isFinite(o.x)||!Number.isFinite(o.y))continue;
  yield {...o,id:o.id??id,soulForm:'ghost',houseHeight:o.houseHeight??o.houseFloor};
 }
}
const TAU=2*Math.PI;
const bob=(o,time)=>.06*Math.sin(time*3+(o.x+o.y)*.43);
function path(ctx,points){
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.closePath();
}
export function drawClassicSoul(ctx,o,x,y,scale,time){
 const orb=o.soulForm==='orb',size=Math.max(5,scale),center=y-size*(.34+bob(o,time)),color=soulHue(o),rim=soulRim(o);
 ctx.save();
 if(orb){
  const radius=size*(.24+.032*Math.sin(time*4)),g=ctx.createRadialGradient(x,center,0,x,center,radius);
  g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#f0fbffe8');g.addColorStop(1,'#d8f0ff00');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,center,radius,0,TAU);ctx.fill();
 }else{
  const drift=.045*Math.sin(time*4+o.x),points=ghostOutline(drift).map(([u,v])=>[x+u*size,center-(v-.35)*size]);
  path(ctx,points);
  const g=ctx.createLinearGradient(x,center-.44*size,x,center+.28*size);
  g.addColorStop(0,rim+'cc');g.addColorStop(.42,color+'ac');g.addColorStop(1,color+'35');
  ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=rim+'68';ctx.lineWidth=Math.max(.45,size*.027);ctx.stroke();
  if(size>=11){
   ctx.fillStyle='#304e78bb';
   for(const side of [-1,1]){ctx.beginPath();ctx.arc(x+side*.057*size,center-.243*size,.023*size,0,TAU);ctx.fill();}
  }
 }
 ctx.restore();
}
function ghostOutline(drift){
 // Contour from shoulders down into a fluttering tail, with a rounded head.
 return [[0,.79],[.095,.77],[.164,.71],[.192,.62],[.184,.56],[.23,.48],[.255,.37],[.213+drift*.33,.29],
  [.185+drift*.7,.23],[.215+drift,.16],[.108+drift,.182],[.041+drift,.104],[-.043+drift,.158],
  [-.153+drift,.123],[-.158+drift*.65,.21],[-.232+drift*.33,.28],[-.258,.37],[-.234,.47],
  [-.184,.56],[-.193,.63],[-.165,.71],[-.093,.77]];
}
export function addReliefSoul(mesh,o,h,time,sideX,sideY){
 const orb=o.soulForm==='orb',color=soulHue(o),rim=soulRim(o),b=bob(o,time);
 const at=(u,v,d=0)=>[o.x+u*sideX+sideY*d,o.y+u*sideY-sideX*d,h+b+v];
 if(orb){
  const center=at(0,.48),outer=.29+.027*Math.sin(time*4),core=.105;
  for(let i=0;i<12;i++){
   const q=i*TAU/12,r=(i+1)*TAU/12;
   const p=(a,rad)=>at(Math.cos(a)*rad,.48+Math.sin(a)*rad);
   const a=p(q,core),b=p(r,core),u=p(q,outer),v=p(r,outer);
   mesh.tri(center,a,b,'#ffffff',.94);
   mesh.tri(a,u,b,color,.24);mesh.tri(b,u,v,'#d8f0ff',.15);
  }
  return;
 }
 const points=ghostOutline(.045*Math.sin(time*4+o.x)),center=at(0,.439);
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],high=(a[1]+b[1])*.5,head=high>.57;
  mesh.tri(center,at(...a),at(...b),head?rim:color,head?.77:high<.28?.40:.67);
 }
 // Small face marks lie just in front of the spectral sheet.
 for(const side of [-1,1]){
  const u=side*.056,v=.593,d=.011,r=.017;
  const a=at(u-r,v,d),b=at(u,v+r*1.4,d),c=at(u+r,v,d),e=at(u,v-r*1.4,d);
  mesh.tri(a,b,c,'#304e78',.78);mesh.tri(a,c,e,'#304e78',.78);
 }
}
